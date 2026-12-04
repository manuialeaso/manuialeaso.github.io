/* 合併檔（發版時自動產生，原始檔在各自的 .js）：afk-dreamhell.js, afk-cardplus.js, afk-droplog.js, afk-dropcount.js, afk-rotation.js, afk-worldchat-data1.js, afk-worldchat-data2.js, afk-worldchat-data3.js, afk-worldchat-data4.js, afk-worldchat.js, afk-buyerprice.js, afk-wcroster.js, afk-autotaunt.js, afk-marketnocard.js, afk-synccompress.js, afk-fastlz.js, afk-clanroster.js, afk-allyslim.js, afk-ui.js, afk-extradata.js */
;try{/*@ afk-dreamhell.js */
/* ============================================================================
 * afk-dreamhell.js — 席琳夢域鏡模式（玩家 2026-10-21 指定）
 *
 * 開啟方式：跟席琳世界一樣，到席琳神殿向席琳祈禱（第三個選項）；開啟後套用到所有地圖。
 *   以「瘋狂的席琳世界」為底（開啟時會一併開啟瘋狂席琳），再加上以下規則。
 *
 * 怪物（攻城區、血盟敵人除外，與席琳世界相同）
 *   ‧全部處於「席琳的恩賜」狀態：HP 再 ×10（瘋狂 ×5 × 恩賜 ×10＝×50）
 *   ‧AC：一般怪 −20、頭目 −50（再加在瘋狂席琳之後），最低 −300
 *   ‧魔防：一般怪 +20、頭目 +50，最高 500（2026-10-25；四龍最終龍每階 +50，第七階 850）
 *   ‧命中：基礎命中 ×3（瘋狂席琳是 ×2）
 *   ‧額外減傷：等級 ÷ 3 ＋ 15；迴避率 +20%（2026-11-03：原本 +15）。打牠的角色面板命中（近／遠距離命中＋額外命中）≥ 800 時只算 +18%。
 *     攻擊當下才換算（包 playerAttack／allyAttackOnce，判定完還原）；window.__afkDreamEvaReduce(角色, 怪) 回傳要再扣幾 %（給之後的裝備用）。
 *   ‧一般攻擊與技能傷害：一般怪 再 ×2、頭目 再 ×5（瘋狂席琳的 ×3 之外）；怪物施加的持續傷害 再 ×5
 *   ‧全部隨時處於狂暴狀態（同吉爾塔斯：命中與傷害 ×1.2）
 *   ‧一般怪出生時隨機免疫「物理」或「魔法」傷害 10 秒（血壁空間型免疫；持續傷害、寵物、召喚不受影響）
 *     小怪不反彈（玩家 2026-10-24 關閉）：60 級以上的夢域反射移除，一般怪自己的血壁空間在席琳夢域鏡也不反彈
 *   ‧回血：頭目每秒回最大 HP 0.1%；一般怪原本有回血的每秒 +100，沒有的每秒 +500
 *   ‧出怪等待再 −3 秒（下限 0.5 秒）
 *   ‧場上最多 3 隻；王出現時其他怪物離場，王在場時不再出怪（攻城區除外）
 *     2026-10-22：場上的王保持 1 隻；用傳送控制戒指找來的王一次出 3 隻同名王（每隻登場、每次變身都各打一次衝擊）。
 *     傲慢之塔（含支配者傲慢之塔）與時空裂痕不限制；副本（王房、四大龍副本）維持舊規則
 *     有轉生狀態者（2026-10-22）：解除限制，場上 5 隻、王在場照樣出小怪；
 *   ‧王登場（不論是否轉生；2026-10-24 起）：不論怎麼出現（自然出怪、傳送控制戒指、王房、變身成下一階都算）先對全隊
 *     （你＋傭兵＋寵物＋召喚物）造成最大 HP 10% 的真實傷害，每隻王（每一階）一次；傳送控制戒指引來的那一波改為 15%
 * 報酬
 *   ‧經驗 ×10、金幣 ×3（2026-10-28 改：原本經驗 0、金幣 0）；每殺一隻 0.1% 機率掉龍之鑽石（掉的時候一半是 1～499 隨機、一半是 500）
 *   ‧掉落機率 ×8（玩家 2026-10-29：原本 ×50）；裝備掉落 50% 祝福（2026-10-28 改：原本 100%）；席琳結晶掉率＝瘋狂 ×2、時空裂縫裡再 ×3（11-19，原本 ×5）
 *   ‧新掉落：夢艷結晶（一般怪 10%、頭目必掉 3 顆）、地獄精華（頭目必掉）、
 *            80 級以上的頭目必掉四屬性滅魔蔑視水晶（隨機一種屬性）；一般怪固定 1% 掉滅魔蔑視水晶碎片（100 個合 1 顆）
 *   ‧白金卡全部收集滿：每殺一隻 0.05% 掉昇華支配強化石、0.1% 掉昇華支配碎片
 *   ‧被侵蝕的瘋狂安塔瑞斯（任何模式）：必掉 滅魔蔑視水晶(地)
 *   ‧四大龍副本任何怪：瘋狂席琳 0.01%、席琳夢域鏡 1% 掉境滅亡域鑰匙
 * 新道具（昇華支配材料）：夢艷結晶、地獄精華、滅魔蔑視水晶(地／水／風／火)、至暗星塵、夢域塵、境滅亡域鑰匙
 * 核心掛點：補丁 18（掉落 ×8、結晶 ×5、出怪 −3 秒、phys 免疫）；其餘包 applySherineBuff／killMob／tick／席琳祈禱介面。
 * ========================================================================== */
(function () {
  'use strict';
  var T = window.AFK_TOGGLES;
  if (T && !T.enabled('dreamhell')) return;
  if (typeof DB === 'undefined' || typeof window.applySherineBuff !== 'function' || typeof window.killMob !== 'function') {
    try { console.warn('[AFK-dreamhell] 找不到核心函式，未啟用'); } catch (e) {}
    return;
  }

  // ── 新道具 ──
  var ITEMS = {
    afk_dream_crystal: { n: '夢艷結晶', c: 'text-fuchsia-300', d: '惡夢裡開出的花，凝成一顆妖豔的結晶，摸起來仍是溫的。昇華支配的材料。（席琳夢域鏡：一般怪隨機掉落、頭目必掉）' },
    afk_hell_essence: { n: '地獄精華', c: 'text-red-400', d: '地獄之主心臟裡淬出的一滴精華，靠近時能聽見遙遠的哀嚎。昇華支配的材料；20 個可在哈瑪大師合成至暗星塵。（席琳夢域鏡頭目必掉）' },
    afk_contempt_earth: { n: '滅魔蔑視水晶(地)', c: 'text-amber-300', d: '吞下安塔瑞斯怒火的大地水晶，對一切魔力都不屑一顧。昇華支配的材料。（被侵蝕的瘋狂安塔瑞斯、席琳夢域鏡 80 級以上的頭目；碎片 100 個合成）' },
    afk_contempt_water: { n: '滅魔蔑視水晶(水)', c: 'text-sky-300', d: '凍住法利昂潮息的水之水晶，對一切魔力都不屑一顧。昇華支配的材料。（破滅的瘋狂法利昂、席琳夢域鏡 80 級以上的頭目；碎片 100 個合成）' },
    afk_contempt_wind: { n: '滅魔蔑視水晶(風)', c: 'text-emerald-300', d: '封著林德拜爾風暴的水晶，對一切魔力都不屑一顧。昇華支配的材料。（災厄的瘋狂林德拜爾、席琳夢域鏡 80 級以上的頭目；碎片 100 個合成）' },
    afk_contempt_fire: { n: '滅魔蔑視水晶(火)', c: 'text-orange-400', d: '燒著巴拉卡斯烈焰的水晶，對一切魔力都不屑一顧。昇華支配的材料。（深淵的瘋狂巴拉卡斯、席琳夢域鏡 80 級以上的頭目；碎片 100 個合成）' },
    afk_dark_stardust: { n: '至暗星塵', c: 'text-violet-300', d: '把地獄的精華壓碎、再壓碎，最後只剩比夜更暗的星塵。以 20 個地獄精華合成（成功率 70%），昇華支配升級的材料。' },
    afk_dream_dust: { n: '夢域塵', c: 'text-pink-300', d: '從暗夢星迴帶回的夢之塵，撒在爐火上，命運便會偏向你一點。每顆使昇華支配成功率 +10%，一次最多 5 顆。' },
    afk_abyss_key: { n: '境滅亡域鑰匙', c: 'text-rose-400', d: '刻著四大龍紋章的鑰匙，據說能打開「境界盡頭」的門。四大龍副本（侵蝕安塔瑞斯、破滅法利昂、災厄林德拜爾、深淵巴拉卡斯）掉落（瘋狂席琳 0.01%、席琳夢域鏡 1%；暗夢星迴頭目也會掉）。昇華支配 +5 的材料。' },
    afk_contempt_shard: { n: '滅魔蔑視水晶碎片', c: 'text-amber-200', d: '滅魔水晶崩落的碎屑，仍倔強地排斥著魔力。席琳夢域鏡的一般怪固定 1% 掉落。100 個可在哈瑪大師合成 1 顆指定屬性的滅魔蔑視水晶。' },
    afk_ts_contempt_earth: { n: '滅魔蔑視水晶(地)(時空)', c: 'text-amber-300', d: '被時空扭曲過的水晶，影子總是比本體慢半拍。暗夢星迴頭目掉落；集齊六種時空材料可開啟「時空裂痕-冥王域」。' },
    afk_ts_contempt_water: { n: '滅魔蔑視水晶(水)(時空)', c: 'text-sky-300', d: '被時空扭曲過的水晶，影子總是比本體慢半拍。暗夢星迴頭目掉落；集齊六種時空材料可開啟「時空裂痕-冥王域」。' },
    afk_ts_contempt_wind: { n: '滅魔蔑視水晶(風)(時空)', c: 'text-emerald-300', d: '被時空扭曲過的水晶，影子總是比本體慢半拍。暗夢星迴頭目掉落；集齊六種時空材料可開啟「時空裂痕-冥王域」。' },
    afk_ts_contempt_fire: { n: '滅魔蔑視水晶(火)(時空)', c: 'text-orange-400', d: '被時空扭曲過的水晶，影子總是比本體慢半拍。暗夢星迴頭目掉落；集齊六種時空材料可開啟「時空裂痕-冥王域」。' },
    afk_ts_dark_stardust: { n: '暗星塵(時空)', c: 'text-violet-300', d: '在裂隙裡逆著時間閃爍的星塵。暗夢星迴頭目掉落；集齊六種時空材料可開啟「時空裂痕-冥王域」。' },
    afk_ts_dream_dust: { n: '夢域塵(時空)', c: 'text-pink-300', d: '不屬於這個時代的夢之塵，觸碰時會短暫看見前世。暗夢星迴頭目掉落；集齊六種時空材料可開啟「時空裂痕-冥王域」。' },
    afk_cancel_scroll: { n: '相消術卷軸', c: 'text-emerald-300', d: '寫著古老相消咒文的卷軸，能讓任何聖光瞬間黯淡。哈瑪大師販售（10 龍鑽）。帶在身上時，暗夢星迴的頭目一張開聖結界就會自動使用 1 張把它打破。' },
    afk_asc_stone_wpn: { n: '昇華支配強化石(武器)', c: 'text-fuchsia-300', d: '浸透支配意志的強化石，能讓兵刃心甘情願地臣服。在哈瑪大師對遺物武器做昇華支配 +1～+5 時使用：不需要其他材料、必定成功。' },
    afk_asc_stone_arm: { n: '昇華支配強化石(防具)', c: 'text-fuchsia-300', d: '浸透支配意志的強化石，能讓鎧甲心甘情願地臣服。在哈瑪大師對遺物防具做昇華支配 +1～+5 時使用：不需要其他材料、必定成功。' },
    afk_asc_stone_acc: { n: '昇華支配強化石(飾品)', c: 'text-fuchsia-300', d: '浸透支配意志的強化石，能讓飾品心甘情願地臣服。在哈瑪大師對遺物飾品做昇華支配 +1～+5 時使用：不需要其他材料、必定成功。' },
    afk_asc_shard: { n: '昇華支配碎片', c: 'text-fuchsia-200', d: '強化石碎裂後殘留的意志，仍在尋找可以支配的東西。白金卡收集全滿後，席琳夢域鏡每殺一隻 0.1% 掉落。100 個可在哈瑪大師換一顆自選的昇華支配強化石。' }
  };
  Object.keys(ITEMS).forEach(function (id) {
    if (DB.items[id]) return;
    var x = ITEMS[id];
    DB.items[id] = { n: x.n, type: 'etc', p: 0, c: x.c, noUse: true, gachaWeight: 0, d: x.d, img: 'assets/icons/items/' + x.n + '.png' };   // 圖示：scratchpad mkicons.py 產生（缺圖時遊戲本身會退回預設圖）
  });
  var CONTEMPT = ['afk_contempt_earth', 'afk_contempt_water', 'afk_contempt_wind', 'afk_contempt_fire'];
  // 刻著四大龍紋章的鑰匙，據說能打開「境界盡頭」的門。四大龍副本（侵蝕安塔瑞斯、破滅法利昂、災厄林德拜爾、深淵巴拉卡斯）地圖（目前只有安塔瑞斯；法利昂／巴拉卡斯／林德拜爾做好後加進來）
  var CORRUPT_MAPS = ['antharas_nest_1', 'antharas_nest_2', 'antharas_nest_3', 'antharas_lair'];
  window.__afkCorruptDragonMaps = CORRUPT_MAPS;

  var dreamOn = function () { return !!(typeof player !== 'undefined' && player && player.sherineDream && player.sherineMad); };

  // ── 出怪時套用 ──
  var scaleAtk = function (o, k) {
    if (!o) return o;
    if (Array.isArray(o.dmg) && o.dmg.length >= 2) o.dmg = [Math.max(1, Math.round(o.dmg[0] * k)), o.dmg[1]];
    if (typeof o.db === 'number') o.db = Math.round(o.db * k);
    return o;
  };
  var scaleDot = function (sk, k) {
    if (!sk) return;
    if (typeof sk.d === 'number' && sk.type && /poison|burn|scald|bleed/.test(sk.type)) sk.d = Math.round(sk.d * k);
    if (sk.sec && typeof sk.sec.d === 'number') sk.sec.d = Math.round(sk.sec.d * k);
  };
  var ANT_STAGE = { ant_antharas_eroded: 1, ant_antharas_fury: 2, ant_antharas_mad: 3, ant_antharas_s4: 4, ant_antharas_s5: 5, ant_antharas_s6: 6, ant_antharas_s7: 7 };
  var stageByName = null;
  var dragonStage = function (m) {
    if (!m) return 0;
    if (!stageByName) {
      stageByName = {};
      Object.keys(DB.mobs).forEach(function (id) { var k = ANT_STAGE[id] || (function () { var mm = /^cr_[a-z]+_d([1-7])$/.exec(id); return mm ? Number(mm[1]) : 0; })(); if (k && DB.mobs[id] && DB.mobs[id].n) stageByName[DB.mobs[id].n] = k; });
    }
    return stageByName[m.n] || 0;
  };
  // ── 夢域怪物的迴避（玩家 2026-11-03）：+20%；打的角色面板命中 ≥ 800 → +18%。__afkDreamEvaReduce 可再往下扣（之後的裝備用） ──
  var DREAM_EVA = 20, EVA_HIT = 800, EVA_HIT_CUT = 2;
  if (typeof window.__afkDreamEvaReduce !== 'function') window.__afkDreamEvaReduce = function () { return 0; };
  var panelHitOf = function (a) {
    var d = a && a.d; if (!d) return 0;
    var e = a.eq && a.eq.wpn, w = e && DB.items[e.id], r = !!(w && (w.isBow || w.ranged));
    return (Number(r ? d.rangedHit : d.meleeHit) || 0) + (Number(d.extraHit) || 0);
  };
  var dreamEvaFor = function (a, m) {
    if (!m || !m._dreamEva) return 0;
    var v = m._dreamEva - (panelHitOf(a) >= EVA_HIT ? EVA_HIT_CUT : 0);
    try { v -= Number(window.__afkDreamEvaReduce(a, m)) || 0; } catch (e) {}
    return Math.max(0, Math.min(m._dreamEva, v));
  };
  // 攻擊當下把目標的迴避換成「對這個角色」的值，打完還原（只有 playerAttack／allyAttackOnce 會讀怪物迴避）
  var withEva = function (a, fn, self, args) {
    var t = null; try { t = typeof getTarget === 'function' ? getTarget() : mapState.mobs[mapState.targetIdx]; } catch (e) {}
    if (!t || !t._dreamEva || t._dead) return fn.apply(self, args);
    var cut = t._dreamEva - dreamEvaFor(a, t);
    if (!(cut > 0)) return fn.apply(self, args);
    t.er = (t.er || 0) - cut;
    try { return fn.apply(self, args); } finally { t.er = (t.er || 0) + cut; }
  };
  if (typeof window.playerAttack === 'function') {
    var oPA = window.playerAttack;
    window.playerAttack = function () { return withEva(typeof player !== 'undefined' ? player : null, oPA, this, arguments); };
    try { (0, eval)('playerAttack = window.playerAttack'); } catch (e) {}
  }
  if (typeof window.allyAttackOnce === 'function') {
    var oAA = window.allyAttackOnce;
    window.allyAttackOnce = function (ally) { return withEva(ally, oAA, this, arguments); };
    try { (0, eval)('allyAttackOnce = window.allyAttackOnce'); } catch (e) {}
  }
  window.__afkDreamEva = { BASE: DREAM_EVA, HIT: EVA_HIT, CUT: EVA_HIT_CUT, evaFor: dreamEvaFor, panelHit: panelHitOf };

  function applyDream(m) {
    if (!m || m._dream || !m._sherine) return;
    var boss = !!m.boss;
    m._dream = true;
    // 恩賜狀態
    if (!m._grace) { m._grace = true; m.hp = Math.floor(m.hp * 10); }
    m.curHp = m.hp;
    m.ac = Math.max(-300, (m.ac || 0) - (boss ? 50 : 20));
    m.mr = Math.min(500, (m.mr || 0) + (boss ? 50 : 20));   // 玩家 2026-10-25：魔防上限 300 → 500
    // 四龍／安塔瑞斯的七階最終龍：第 k 階魔防 = 500 + 50k（最後一階 850）
    var dk = dragonStage(m); if (dk) m.mr = 500 + 50 * dk;
    var baseHit = Number((DB.mobs[m.id] || {}).hit);
    m.hit = Math.floor((isFinite(baseHit) && baseHit > 0 ? baseHit : (m.hit || 0) / 2) * 3);
    m.dr = (m.dr || 0) + 15;
    m.er = (m.er || 0) + DREAM_EVA; m._dreamEva = DREAM_EVA;   // 玩家 2026-11-03：迴避 +15 → +20%（打的角色面板命中 800 以上時只算 +18%，見上方 dreamEvaFor）
    // 傷害：複製後再改，避免動到 DB.mobs 共用的陣列與物件
    var k = boss ? 5 : 2;
    var dotMult = window.TwistedSpace?.here() ? 5 * TwistedSpace.X.dmg : 5;
    if (Array.isArray(m.dmg)) m.dmg = m.dmg.slice();
    scaleAtk(m, k);
    Object.keys(m).forEach(function (f) {
      if (/^mag\d*$/.test(f) && m[f] && typeof m[f] === 'object') {
        m[f] = JSON.parse(JSON.stringify(m[f]));
        scaleAtk(m[f], k);
        scaleDot(m[f], dotMult);
      }
    });
    if (m.onHitPoison && typeof m.onHitPoison === 'object') { m.onHitPoison = JSON.parse(JSON.stringify(m.onHitPoison)); if (typeof m.onHitPoison.d === 'number') m.onHitPoison.d = Math.round(m.onHitPoison.d * dotMult); }
    // 隨時狂暴（吉爾塔斯：命中與傷害 ×1.2）
    m.rageHpPct = 1.01; m.rageHitMult = Math.max(Number(m.rageHitMult) || 1, 1.2); m.rageDmgMult = Math.max(Number(m.rageDmgMult) || 1, 1.2);
    // 報酬
    // 玩家 2026-10-28：經驗 ×10、金幣 ×3（以怪物原本的數值為準）。瘋狂席琳已經把經驗、金幣各 ×10 → 經驗維持、金幣 ×0.3
    m.goldMin = Math.floor((Number(m.goldMin) || 0) * 0.3); m.goldMax = Math.floor((Number(m.goldMax) || 0) * 0.3);
    // 一般怪：出生 10 秒隨機免疫物理或魔法
    if (!boss) {
      var kind = Math.random() < 0.5 ? 'phys' : 'magic';
      m._reflectWall = { kind: kind, until: ((typeof state !== 'undefined' && state.ticks) || 0) + 100, block: true };
      // 60 級以上：同時反射另一類傷害（魔法免疫→物理反射；物理免疫→魔法反射）
      // （60 級以上小怪的夢域反射已於 2026-10-24 依玩家要求關閉）
    }
    m._dreamRegen = boss ? 0 : (m.regenHp ? 100 : 500);
  }
  var oBuff = window.applySherineBuff;
  window.applySherineBuff = function (idx) {
    var r = oBuff.apply(this, arguments);
    try { if (dreamOn()) { applyDream(mapState.mobs[idx]); if (window.TwistedSpace?.here()) TwistedSpace.scale(mapState.mobs[idx]); } } catch (e) {}
    return r;
  };
  // 恩賜每次刷新的 1%：席琳夢域鏡全部已是恩賜，不再重複 ×10
  if (typeof window.applySherineGrace === 'function') {
    var oGrace = window.applySherineGrace;
    window.applySherineGrace = function () { if (dreamOn()) return; return oGrace.apply(this, arguments); };
  }

  // ── 場上怪物上限：最多 3 隻；有王的時候場上只有王（玩家 2026-10-21 指定）──
  var reborn = function () { try { return !!(player && player.rebirth > 0); } catch (e) { return false; } };
  // 王登場先給全隊一波真實傷害：最大 HP 10%；傳送控制戒指找來的王 15%
  //   玩家 2026-10-24：不分是否轉生，席琳夢域鏡的王每次登場都算（原本只有轉生者）
  // 扭亂時空的登場傷害使用同一個最大 HP 下限。
  var bossEntryBlast = function (nm, pct, floor) {
    pct = pct || 0.1;
    var cut = function (cur, mx) { var d = Math.max(1, Math.floor(mx * pct)); if (floor) d = Math.min(d, Math.max(0, Math.floor(cur - mx * floor))); return d; };
    try {
      var hit = [];
      if (!player.dead) {
        var d0 = cut(player.hp, player.mhp || 1); player.hp -= d0; hit.push('你 ' + d0);
        if (player.hp <= 0 && typeof killPlayer === 'function') killPlayer();
      }
      GiranPartyView.combatAllies().forEach(function (x) {
        if (!x || x._downed || !(x.curHp > 0)) return;
        var d = cut(x.curHp, x.mhp || x.curHp || 1); x.curHp -= d; hit.push((x._allyName || '傭兵') + ' ' + d);
        if (x.curHp <= 0) { x.curHp = 0; x._downed = true; x._reviveCd = 150; }
      });
      // 寵物
      try {
        (typeof petsOutList === 'function' ? petsOutList() : []).forEach(function (pt) {
          if (!pt || pt._downed || !(pt.hp > 0)) return;
          var mh = typeof petMhpEff === 'function' ? petMhpEff(pt) : (pt.mhp || pt.hp);
          var d = cut(pt.hp, mh); pt.hp -= d; hit.push('寵物' + pt.form + ' ' + d);
          if (pt.hp <= 0 && typeof _petDown === 'function') _petDown(pt, nm.n + '降臨的衝擊');
        });
        if (typeof petMarkDirty === 'function') petMarkDirty();
      } catch (e) {}
      // 召喚物（召喚術／造屍術／屬性精靈）
      try {
        (player.summonsV2 || []).forEach(function (sm) {
          if (!sm || sm._downed || !(sm.hp > 0)) return;
          var d = cut(sm.hp, sm.mhp || sm.hp); sm.hp -= d; hit.push('召喚' + sm.form + ' ' + d);
          if (sm.hp <= 0) { sm.hp = 0; sm._downed = true; sm._diedAt = Date.now(); }
        });
        if (!state.ff && typeof renderSummonPanel === 'function') renderSummonPanel();
      } catch (e) {}
      if (!state.ff) logCombat('<span class="text-fuchsia-300 font-bold">' + nm.n + ' 降臨的衝擊席捲全隊' + (pct > 0.1 ? '（被傳送控制戒指引來，怒意更盛）' : '') + '。</span>最大 HP ' + Math.round(pct * 100) + '% 真實傷害（' + hit.join('、') + '）', 'enemy');
    } catch (e) {}
  };
  // 不管用什麼方式出場（自然出怪、傳送控制戒指、王房、變身成下一階…），只要場上出現沒放過衝擊的王就放一次
  var scanBossEntry = function () {
    try {
      // 11-30 Ping：GD之子的期待——每隻王出場扣全隊最大 HP 10%、暈 3 秒，連續出場最多扣到剩 50%（取代這裡原本的裂痕出場衝擊）
      if (window.TwistedSpace && TwistedSpace.gdHere && TwistedSpace.gdHere()) {
        var gms = mapState.mobs || [];
        for (var gi = 0; gi < gms.length; gi++) {
          var gm = gms[gi];
          if (!gm || !gm.boss || gm._dead || !(gm.curHp > 0) || gm._afkEntryBlast || gm.race === '血盟' || gm.race === '建築') continue;
          gm._afkEntryBlast = true;
          bossEntryBlast(gm, TwistedSpace.R3.entryPct, TwistedSpace.R3.gdEntryFloor);
          TwistedSpace.bossEntryStun(gm);
        }
        return;
      }
      if (!dreamOn() || siege()) return;
      if (typeof window.__afkGraceOn === 'function' && window.__afkGraceOn()) return;   // 開場保護中：衝擊延到保護結束（afk-bossrules）
      var ms = mapState.mobs || [], ring = !!mapState._afkRingBoss, any = false;
      for (var i = 0; i < ms.length; i++) {
        var m = ms[i];
        if (!m || !m.boss || m._dead || !(m.curHp > 0) || m._afkEntryBlast || m.race === '血盟' || m.race === '建築') continue;
        m._afkEntryBlast = true; any = true;
        // 時空裂痕裡頭目一半機率出場、很快就一隻接一隻：登場衝擊最多每 10 秒一次（2026-10-29 晚，裂痕有自己的暴走與崩塌）
        if (window.TwistedSpace && TwistedSpace.here()) {
          bossEntryBlast(m, TwistedSpace.R3.entryPct, TwistedSpace.R3.entryFloor);
          TwistedSpace.bossEntryStun(m);
          continue;
        }
        if (state.riftRun) { if ((state.ticks || 0) < (state._dhBlastCd || 0)) continue; state._dhBlastCd = (state.ticks || 0) + 100; }
        if (typeof window.__afkBossRankOk === 'function' && !window.__afkBossRankOk(m)) continue;   // 多王：第二、三隻不放（afk-bossrules）
        // 2026-10-31 12:53：夢域鏡頭目強化（afk-dreamboss）開著、這隻王歸它管時，只吃那邊的出場傷害（30 秒冷卻），不再兩種疊加
        try { var DBo = window.__afkDreamBoss; if (DBo && DBo.on && DBo.on() && DBo.classify && DBo.classify(m)) continue; } catch (e) {}
        bossEntryBlast(m, ring ? 0.15 : 0.10);
      }
      if (any && ring) mapState._afkRingBoss = false;   // 戒指引來的那一波（可能 3 隻同時）都算 15%
    } catch (e) {}
  };
  if (typeof window.doMobTransform === 'function') {   // 變身當下就算登場（同一 tick 連續變身也每階各打一次）
    var oTf = window.doMobTransform;
    window.doMobTransform = function () { var r = oTf.apply(this, arguments); if (dreamOn()) scanBossEntry(); return r; };
  }
  if (typeof window.tick === 'function') {
    var oTickE = window.tick;
    window.tick = function () { var r = oTickE.apply(this, arguments); if (dreamOn() || (window.TwistedSpace && TwistedSpace.gdHere && TwistedSpace.gdHere())) scanBossEntry(); return r; };
  }
  if (typeof window.doTeleport === 'function') {   // 傳送控制戒指：記下「下一波王是戒指引來的」（換地圖或傳送沒戒指就清掉）
    var oTp = window.doTeleport;
    window.doTeleport = function (forceBoss) { var r = oTp.apply(this, arguments); try { mapState._afkRingBoss = !!forceBoss; } catch (e) {} return r; };
  }
  if (typeof window.changeMap === 'function') {
    var oCmR = window.changeMap;
    window.changeMap = function () { try { mapState._afkRingBoss = false; } catch (e) {} return oCmR.apply(this, arguments); };
  }
  var siege = function () { try { return typeof isSiegeArea === 'function' && isSiegeArea(mapState.current); } catch (e) { return false; } };
  // ── 場上規則（2026-10-22 改）──
  //   ‧傲慢之塔（舊 100 樓、支配者傲慢之塔）與時空裂痕（含暗夢星迴）：不限制，照一般出怪
  //   ‧副本（四軍王之室等王房、四大龍副本）：維持舊規則（未轉生：最多 3 隻、有王只剩王；轉生：5 格）
  //   ‧其他地區：場上的王保持 1 隻；用傳送控制戒指找來的王一次出 3 隻同名王
  //     未轉生：最多 3 隻、有王只剩王、王在場不再出怪；轉生：5 格、王在場照樣出小怪
  var curMap = function () { try { return String(mapState.current || ''); } catch (e) { return ''; } };
  var exemptArea = function () {
    var c = curMap();
    try { if (state.riftRun || state.dreamStar || state.prideClimb) return true; } catch (e) {}
    return c.indexOf('pride_') === 0 || c === 'town_pride' || c.indexOf('dom_tower_') === 0;
  };
  var instanceArea = function () {
    var c = curMap();
    try { if (typeof KING_ROOMS !== 'undefined' && KING_ROOMS[c]) return true; } catch (e) {}
    try { if (typeof ANTHARAS_AREA_BOSS !== 'undefined' && ANTHARAS_AREA_BOSS[c]) return true; } catch (e) {}
    try { if (state.antharas) return true; } catch (e) {}
    return false;
  };
  var noMultiBoss = false;   // 內部用：讓核心這一次出怪不能再抽到第二隻王
  if (typeof window.backSlotsActive === 'function') {
    var oBack = window.backSlotsActive;
    window.backSlotsActive = function () {
      if (noMultiBoss) return false;
      if (dreamOn() && !siege() && !reborn() && !exemptArea() && !(typeof window.__afkHostileCall === 'function' && window.__afkHostileCall())) return false;   // 敵對血盟呼朋引伴時開滿 5 格（afk-castlewar）
      return oBack.apply(this, arguments);
    };
  }
  if (typeof window.spawnMob === 'function') {
    var oSpawn = window.spawnMob;
    var live = function (m) { return m && !m._dead && m.curHp > 0; };
    var bossIdOf = function (m) { var ks = Object.keys(DB.mobs); for (var i = 0; i < ks.length; i++) { var b = DB.mobs[ks[i]]; if (b && b.boss && b.n === m.n) return ks[i]; } return null; };
    // 傳送控制戒指：同名王再補 2 隻（總共 3 隻）
    var cloneBoss = function (nm, idx) {
      var bid = bossIdOf(nm), base = bid && DB.mobs[bid]; if (!base) return 0;
      var ms = mapState.mobs, slots = backSlotsActive() ? 5 : 3, want = 2, made = 0, order = [];
      for (var j = 0; j < slots; j++) if (j !== idx && !live(ms[j])) order.push(j);
      for (var k = 0; k < slots; k++) if (k !== idx && live(ms[k]) && !ms[k].boss && !ms[k].trollPlayer && order.indexOf(k) < 0) order.push(k);
      for (var q = 0; q < order.length && made < want; q++) {
        var s = order[q], seq = 0;
        try { seq = ++_mobBornSeq; } catch (e) { seq = Date.now(); }
        ms[s] = Object.assign({}, base, { curHp: base.hp, uid: (typeof uid === 'function' ? uid() : 'c' + Math.random()), _born: seq, _bornMs: Date.now(), _magCd: {}, justHit: false, st: newMobStatus(), _afkRingTrio: true });   // 每隻各算一次衝擊（玩家 2026-10-22）
        try { applySherineBuff(s); } catch (e) {}
        try { if (ms[s].hard && typeof initHardSkin === 'function') initHardSkin(ms[s]); } catch (e) {}
        made++;
      }
      if (made) { try { logSys('<span class="text-fuchsia-300">戒指的符文一閃，' + (made + 1) + ' 隻' + nm.n + '自夢魘中同時現身。</span>'); } catch (e) {} if (!state.ff) { try { renderMobs(); } catch (e) {} } }
      return made;
    };
    var dualRoom = function () {   // 雙頭目祭壇（底比斯、提卡爾）：兩位神本來就要同時在場（玩家 2026-10-30：剛進場兩隻，之後只剩一隻）
      try { var kr = typeof KING_ROOMS !== 'undefined' && KING_ROOMS[curMap()]; return !!(kr && kr.dual); } catch (e) { return false; }
    };
    var oldRule = function (idx, args) {   // 副本：舊規則
      if (reborn()) { var r0 = oSpawn.apply(null, args); scanBossEntry(); return r0; }
      if (dualRoom() && (idx === 0 || idx === 1)) return oSpawn.apply(null, args);   // 祭壇的兩個頭目格不受「王在場不再出怪」限制
      if (typeof window.__afkWantHostile === 'function' && window.__afkWantHostile(idx)) return oSpawn.apply(null, args);
      var ms = mapState.mobs;
      if (ms.some(function (m, j) { return j !== idx && live(m) && m.boss; })) return;
      if (ms.filter(function (m, j) { return j !== idx && live(m); }).length >= 3) return;
      var r = oSpawn.apply(null, args); clearForBoss(idx); return r;
    };
    var clearForBoss = function (idx) {   // 未轉生：王出現時其他小怪離場
      var ms = mapState.mobs, nm = ms[idx];
      if (!nm || !nm.boss) return;
      var gone = 0;
      for (var j = 0; j < ms.length; j++) if (j !== idx && live(ms[j]) && !ms[j].boss && !ms[j].trollPlayer) { ms[j] = null; gone++; }
      if (gone) {
        if (mapState.targetIdx >= 0 && !ms[mapState.targetIdx]) mapState.targetIdx = idx;
        try { logSys('<span class="text-fuchsia-300">' + nm.n + ' 降臨，周遭的魔物畏懼地四散奔逃。（席琳夢域鏡：王在場時只有王）</span>'); } catch (e) {}
        if (!state.ff) { try { renderMobs(); } catch (e) {} }
      }
    };
    window.spawnMob = function (idx) {
      var args = arguments;
      if (!dreamOn() || siege() || window.TwistedSpace?.here()) return oSpawn.apply(this, args);
      if (exemptArea()) { var re = oSpawn.apply(this, args); if (reborn()) scanBossEntry(); return re; }
      if (instanceArea()) return oldRule(idx, args);
      var ms = mapState.mobs, ring = !!mapState.forceBoss;
      var bossLive = ms.some(function (m, j) { return j !== idx && live(m) && m.boss; });
      if (!reborn()) {
        if (typeof window.__afkWantHostile === 'function' && window.__afkWantHostile(idx)) return oSpawn.apply(this, args);   // 宣戰：王在場也會出敵對血盟 NPC（afk-castlewar）
        if (bossLive) return;                                                                   // 王在場：不再出怪
        if (ms.filter(function (m, j) { return j !== idx && live(m); }).length >= 3) return;
      }
      var r;
      if (bossLive && !ring) { noMultiBoss = true; try { r = oSpawn.apply(this, args); } finally { noMultiBoss = false; } }   // 王保持 1 隻
      else r = oSpawn.apply(this, args);
      var nm = ms[idx];
      if (nm && nm.boss && live(nm)) {
        if (!reborn()) clearForBoss(idx);
        if (ring) cloneBoss(nm, idx);
      }
      if (reborn()) scanBossEntry();
      return r;
    };
  }

  // ── 席琳夢域鏡的小怪不反彈（玩家 2026-10-24：就算 1 秒也會秒殺人 → 全部關閉）──
  //   60 級以上小怪原本的「夢域反射」已移除；一般怪自己放的血壁空間（非免疫型）在席琳夢域鏡也不反彈。
  //   隨機免疫（block 型）照舊；頭目的反彈不受影響。
  //   例外：傳送控制戒指的王出場時給其他怪物的 1 秒物理魔法反彈（afk-dreamboss，玩家 2026-10-30 19:09）照常反彈。
  if (typeof window.reflectWallOnDamage === 'function') {
    var oRW = window.reflectWallOnDamage;
    window.reflectWallOnDamage = function (mob) {
      var w = mob && mob._reflectWall;
      if (w && !w.block && !w.afkDb && !mob.boss && dreamOn()) {   // afkDb＝夢域鏡頭目強化：傳送控制戒指的王出場給的 1 秒反彈（玩家 2026-10-30 19:09 指定，照常反彈）
        mob._reflectWall = null;
        try { return oRW.apply(this, arguments); } finally { if (!mob._reflectWall) mob._reflectWall = w; }
      }
      return oRW.apply(this, arguments);
    };
  }

  // ── 出怪等待 −3 秒 ──
  window.__afkSpawnDelayAdj = function (delay) {
    if (!dreamOn()) return delay;
    try { if (typeof isSiegeArea === 'function' && isSiegeArea(mapState.current)) return delay; } catch (e) {}
    return Math.max(5, delay - 30);
  };

  // ── 回血：每秒一次 ──
  if (typeof window.tick === 'function') {
    var oTick = window.tick;
    window.tick = function () {
      try { return oTick.apply(this, arguments); }
      finally { regen(); }
    };
    var lastRegen = -1;
    var regen = function () {
      try {
        if (state.ticks === lastRegen) return;   // tick 提早返回（例如玩家倒地）時 ticks 不會前進 → 同一個 tick 只回一次血
        lastRegen = state.ticks;
        if (state.ticks % 10 === 0 && mapState && mapState.mobs) {
          for (var i = 0; i < mapState.mobs.length; i++) {
            var m = mapState.mobs[i];
            if (!m || !m._dream || m._dead || m.curHp <= 0 || m.curHp >= m.hp || m._noBossRegen) continue;   // 暗夢星迴試煉頭目不回血
            var add = m.boss ? (m._twisted ? 5 * Math.max(1, Math.floor(m.hp / TwistedSpace.X.hp * 0.001)) : Math.max(1, Math.floor(m.hp * 0.001))) : (m._dreamRegen || 0);
            m.curHp = Math.min(m.hp, m.curHp + add);
          }
        }
      } catch (e) {}
    };
  }

  // ── 席琳夢域鏡：所有王 5% 機率發動看破——這一下對玩家的傷害 ×2（任何傷害都算，只有一下；玩家 2026-10-24）──
  var insightDepth = 0;
  var snapTeam = function () { var a = [[player, player.hp]]; GiranPartyView.combatAllies().forEach(function (x) { if (x && !x._downed) a.push([x, x.curHp]); }); return a; };
  ['enemyPhysicalAttack', 'enemyAttackAlly', 'applyMobMagic', 'applyMobMagicToAlly'].forEach(function (fn) {
    var o = window[fn]; if (typeof o !== 'function') return;
    window[fn] = function (mob) {
      if (insightDepth > 0 || !mob || !mob.boss || !mob._dream || !dreamOn() || Math.random() >= 0.05) return o.apply(this, arguments);
      var snap = snapTeam(), r; insightDepth++;
      try { r = o.apply(this, arguments); } finally { insightDepth--; }
      try {
        var hitAny = false;
        snap.forEach(function (row) {
          var e = row[0], lost = row[1] - (e === player ? player.hp : e.curHp); if (!(lost > 0)) return;
          hitAny = true;
          if (e === player) { player.hp -= lost; if (player.hp <= 0 && typeof killPlayer === 'function') killPlayer(); }
          else { e.curHp -= lost; if (e.curHp <= 0) { e.curHp = 0; e._downed = true; e._reviveCd = 150; } }
        });
        if (hitAny && !state.ff) logCombat('<span class="font-bold" style="color:#f472b6;">【看破】</span>' + mob.n + ' 看穿了你們的破綻，這一擊的傷害加倍。', 'enemy');
      } catch (e) {}
      return r;
    };
  });

  // ── 擊殺：50% 祝福（2026-10-28：原本 100%）、龍鑽、新掉落 ──
  var dreamKill = 0;
  if (typeof window.rollAffixesNew === 'function') {
    var oRollD = window.rollAffixesNew;
    window.rollAffixesNew = function () { var r = oRollD.apply(this, arguments); try { if (dreamKill > 0 && r && r.bless !== true && r.bless !== 'cursed' && Math.random() < 0.5) r.bless = true; } catch (e) {} return r; };
  }
  var addDia = function (n) { try { if (typeof window.pandoraAdjustSharedDiamonds === 'function') return !!(window.pandoraAdjustSharedDiamonds(n) || {}).ok; } catch (e) {} return false; };
  var oKill = window.killMob;
  window.killMob = function (idx) {
    var m = (typeof mapState !== 'undefined' && mapState.mobs) ? mapState.mobs[idx] : null;
    var dream = !!(m && m._dream && !m._dead);
    if (dream) dreamKill++;   // 每件裝備各自 50% 祝福
    var r;
    try { r = oKill.apply(this, arguments); }
    finally { if (dream) dreamKill--; }
    try {
      if (m && m._dead && !m._twisted && !m._afkDreamPaid) {
        m._afkDreamPaid = true;
        if (m.n === (window.__afkAntFinal || '被侵蝕的瘋狂安塔瑞斯') && !(typeof window.__afkDimRiftOn === 'function' && window.__afkDimRiftOn())) gainItem('afk_contempt_earth', 1);
        // 境滅亡域鑰匙：四大龍副本——瘋狂席琳 0.01%、席琳夢域鏡 1%（固定，不吃倍率）
        if (CORRUPT_MAPS.indexOf(mapState.current) >= 0 && m._sherineMad && Math.random() < (dream ? 0.01 : 0.0001)) {
          var keepInfo = (typeof _lootMobInfo !== 'undefined') ? _lootMobInfo : null;
          try { _lootMobInfo = { n: m.n, lv: m.lv, boss: !!m.boss }; } catch (e) {}
          try { gainItem('afk_abyss_key', 1); } finally { try { _lootMobInfo = keepInfo; } catch (e) {} }
        }
        if (dream && !(m.race === '建築' && m.noAutoTeleport)) {   // 2026-10-31：傲慢之塔的樓梯、遺忘之島傳送門不掉夢域材料
          var savedInfo = (typeof _lootMobInfo !== 'undefined') ? _lootMobInfo : null;
          try { _lootMobInfo = { n: m.n, lv: m.lv, boss: !!m.boss }; } catch (e) {}
          try {
            // Ping 11-12：次元裂縫裡不掉夢艷結晶、地獄精華、滅魔蔑視水晶（含碎片）
            var inRift = typeof window.__afkDimRiftOn === 'function' && window.__afkDimRiftOn();
            if (!inRift) {
            if (m.boss) { gainItem('afk_dream_crystal', 3); gainItem('afk_hell_essence', 1); }
            else if (Math.random() < 0.10) gainItem('afk_dream_crystal', 1);
            if (m.boss && (m.lv || 0) >= 80) gainItem(CONTEMPT[Math.floor(Math.random() * 4)], 1);
            if (!m.boss && Math.random() < 0.01) gainItem('afk_contempt_shard', 1);
            }   // 一般怪：固定 1% 碎片（玩家 2026-10-21 改）
            if (window.__afkCardPlus && window.__afkCardPlus.platFull()) {   // 白金卡全滿
              if (Math.random() < 0.0005) gainItem(['afk_asc_stone_wpn', 'afk_asc_stone_arm', 'afk_asc_stone_acc'][Math.floor(Math.random() * 3)], 1);
              if (Math.random() < 0.001) gainItem('afk_asc_shard', 1);
            }
          } finally { try { _lootMobInfo = savedInfo; } catch (e) {} }
          if (Math.random() < 0.001) {
            var n = Math.random() < 0.5 ? 1 + Math.floor(Math.random() * 499) : 500;
            if (addDia(n) && typeof logSys === 'function') logSys('<span class="text-cyan-300 font-bold">' + m.n + ' 的殘骸裡散落著龍之鑽石 × ' + n + '。</span>');
          }
        }
      }
    } catch (e) {}
    return r;
  };

  // ── 席琳祈禱：第三個選項 ──
  var toggleDream = function () {
    if ((player.lv || 1) < 80) { logSys('<span class="text-red-400">你的力量尚淺（需 Lv80），席琳對你的祈禱置若罔聞。</span>'); return; }
    player.sherineDream = !player.sherineDream;
    if (player.sherineDream) { player.sherineMad = true; player.sherineWorld = false; }
    try { applySherineTheme(); } catch (e) {}
    logSys(player.sherineDream
      ? '<span class="c-sherine font-bold">席琳睜開了雙眼。</span><span class="text-fuchsia-300">妖豔的夢魘吞沒了世界——經驗 ×10、金幣 ×3，還有昇華支配的材料與無盡的試煉。（席琳夢域鏡已開啟）</span>'
      : '<span class="text-slate-300">夢魘退去。（席琳夢域鏡已關閉）</span>');
    try { saveGame(); } catch (e) {}
    try { renderMobs(); } catch (e) {}
    var el = document.getElementById('interaction-content'); if (el) { try { renderSherinePray(el); } catch (e) {} }
  };
  window.toggleSherineDream = toggleDream;
  ['toggleSherineWorld', 'toggleSherineMad'].forEach(function (fn) {
    var o = window[fn]; if (typeof o !== 'function') return;
    window[fn] = function () { var r = o.apply(this, arguments); try { if (!player.sherineMad) player.sherineDream = false; } catch (e) {} try { var el = document.getElementById('interaction-content'); if (el && document.getElementById('afk-dream-card')) renderSherinePray(el); } catch (e) {} return r; };
  });
  if (typeof window.renderSherinePray === 'function') {
    var oPray = window.renderSherinePray;
    window.renderSherinePray = function (div) {
      var r = oPray.apply(this, arguments);
      try {
        var on = dreamOn(), lvOk = (player.lv || 1) >= 80;
        var box = div.querySelector('.flex.flex-col.gap-3') || div;
        box.insertAdjacentHTML('beforeend',
          '<div id="afk-dream-card" class="bg-slate-950/80 border ' + (on ? 'border-fuchsia-500' : 'border-slate-700') + ' rounded p-3 text-sm leading-relaxed">'
          + '<div class="font-bold mb-1 ' + (on ? 'text-fuchsia-300' : 'text-fuchsia-200') + '">🌙 席琳夢域鏡：目前 ' + (on ? '<span class="text-fuchsia-300">開啟</span>' : '<span class="text-slate-400">關閉</span>') + '</div>'
          + '<div class="afk-lore">「再深一點……讓你的夢，也染上我的顏色。」——席琳</div><div class="text-slate-200 text-xs">全部怪物處於恩賜狀態（HP 共 ×50）、隨時狂暴、AC/魔防再提高、命中 ×3、減傷 +15、迴避率 +20%、傷害（一般怪 ×2／頭目 ×5）、持續傷害 ×5、會回血；'
          + '一般怪出生 10 秒隨機免疫物理或魔法。經驗 ×10、金幣 ×3，每殺 0.1% 掉龍之鑽石；掉落 ×7、裝備 50% 祝福、席琳結晶是瘋狂席琳的 2 倍（時空裂縫裡再 ×3），'
          + '並掉落<span class="text-fuchsia-300 font-bold">夢艷結晶</span>、<span class="text-red-300 font-bold">地獄精華</span>、<span class="text-amber-300 font-bold">滅魔蔑視水晶</span>與碎片（昇華支配材料）。</div></div>'
          + '<button type="button" class="btn py-3 text-base font-bold ' + (!lvOk ? 'bg-slate-600 border-slate-500 opacity-60 cursor-not-allowed' : (on ? 'bg-slate-700 hover:bg-slate-600 border-slate-500' : 'bg-fuchsia-950 hover:bg-fuchsia-900 border-fuchsia-600'))
          + '" ' + (!lvOk ? 'disabled' : '') + ' onclick="toggleSherineDream()">' + (!lvOk ? '等級不足（需 Lv80）' : (on ? '🙏 祈禱：關閉席琳夢域鏡' : '🌙 祈禱：開啟席琳夢域鏡')) + '</button>');
      } catch (e) {}
      return r;
    };
  }

  // ── 畫面主題：席琳夢域鏡改黑金色（玩家 2026-10-26；原本沿用瘋狂席琳的猩紅色）──
  (function () {
    var css = document.createElement('style'); css.id = 'afk-dream-theme';
    css.textContent =
      'body.sherine-dream,body.game-bg-dim.sherine-dream{background-image:linear-gradient(rgba(10,8,3,.9),rgba(2,2,1,.96)),url("assets/background/background.webp")}' +
      'body.sherine-dream #map-view-panel{border-color:#8a6a24!important;box-shadow:inset 0 0 0 1px rgba(14,10,3,.94),inset 0 0 10px rgba(138,106,36,.18),0 0 9px rgba(161,124,42,.45),0 8px 16px rgba(0,0,0,.65)}' +
      'body.sherine-dream .mob-target{background:#0f0b04;border-color:#8a6a24}' +
      'body.sherine-dream .mob-target.active{background:#2a1f08;border-color:#facc15;box-shadow:0 0 12px rgba(250,204,21,.5)}' +
      'body.sherine-dream .mob-target:hover:not(.active){background:#1c1507}' +
      'body.sherine-dream #battle-view.has-bg .mob-target,body.sherine-dream #battle-view.has-bg .mob-target.active{background:transparent!important;border-color:transparent!important;box-shadow:none}' +
      'body.sherine-dream #m-status .ms-sherine.ms-sherine-mad{color:#fde68a;text-shadow:0 0 7px rgba(234,179,8,.9)}';
    (document.head || document.documentElement).appendChild(css);
    var sync = function () { try { document.body.classList.toggle('sherine-dream', dreamOn() && document.body.classList.contains('sherine-mad')); } catch (e) {} };
    if (typeof window.applySherineTheme === 'function') { var oTheme = window.applySherineTheme; window.applySherineTheme = function () { var r = oTheme.apply(this, arguments); sync(); return r; }; }
    if (typeof window.returnToCharacterSelect === 'function') { var oRet = window.returnToCharacterSelect; window.returnToCharacterSelect = function () { var r = oRet.apply(this, arguments); try { document.body.classList.remove('sherine-dream'); } catch (e) {} return r; }; }
    if (typeof window.tick === 'function') { var oTT = window.tick; window.tick = function () { var r = oTT.apply(this, arguments); try { if ((state.ticks || 0) % 10 === 0) sync(); } catch (e) {} return r; }; }
  })();

  // ── 幻術士：席琳夢域鏡中幻覺（歐吉／巫妖／鑽石高崙）每打中一下，全隊（自己＋傭兵）各回復 30 MP（玩家 2026-10-28）──
  var ILLU_MP = 30, illuStat = { hits: 0 };
  if (typeof window.illuSummonTick === 'function') {
    var oIllu = window.illuSummonTick;
    window.illuSummonTick = function (owner) {
      if (!dreamOn()) return oIllu.apply(this, arguments);
      var hits = 0, cc = window.AFK_CARD_COMBAT, oDmg = cc && cc.damage, oLog = window.logCombat;
      if (cc && typeof oDmg === 'function') cc.damage = function () { hits++; return oDmg.apply(this, arguments); };
      else if (typeof oLog === 'function') window.logCombat = function (msg) { if (/【幻覺：[^】]*】<\/span>對 /.test(String(msg))) hits++; return oLog.apply(this, arguments); };
      var r;
      try { r = oIllu.apply(this, arguments); }
      finally {
        if (cc && oDmg) cc.damage = oDmg; if (window.logCombat !== oLog && oLog) window.logCombat = oLog;
        if (hits > 0) {
          illuStat.hits += hits;
          var add = ILLU_MP * hits;
          try {
            if (player && !player.dead) player.mp = Math.min(player.mmp || 0, (player.mp || 0) + add);
            GiranPartyView.combatAllies().forEach(function (a) { if (a && !a._downed) a.mp = Math.min(a.mmp || 0, (a.mp || 0) + add); });
          } catch (e) {}
        }
      }
      return r;
    };
  }
  // 席琳結晶掉率（Ping 2026-11-19）：瘋狂席琳＝一般 ×3；夢域鏡＝瘋狂 ×2；夢域鏡裡的時空裂縫再 ×3（＝瘋狂 ×6）。
  //   隊伍加成上限 16 人：partyDropRate 在夢域鏡裡不算人數（afk-fix1102），結晶例外，這裡補成「你＋傭兵」最多 16。核心掛點：補丁 patchCrystalRate1119。
  var CRYSTAL = { mad: 3, dream: 2, rift: 3, partyCap: 16 };
  window.__afkCrystalRate = function (mob, rate) {
    try {
      if (!mob || !mob._sherine) return rate;
      var base = (mob.boss ? 0.0001 : 0.00001) * (mob.lv || 1), mult = mob._sherineMad ? CRYSTAL.mad : 1;
      if (mob._dream) {
        mult = CRYSTAL.mad * CRYSTAL.dream;
        var inRift = typeof state !== 'undefined' && state && state.riftRun && typeof mapState !== 'undefined' && mapState.current === 'rift_battle';
        if (inRift) mult *= CRYSTAL.rift;
      }
      var r = base * mult;
      var core = typeof partyRewardMult === 'function' ? Math.max(1, Number(partyRewardMult()) || 1) : 1;
      var n = Math.min(CRYSTAL.partyCap, 1 + ((typeof player !== 'undefined' && player && player.allies) || []).filter(function (a) { return a && !a._downed; }).length);
      if (typeof player !== 'undefined' && player && !player.classicMode && n > core) r *= n / core;   // 結晶一律吃隊伍加成到 16 人（夢域鏡裡隊伍人數本來不加掉寶，結晶例外）
      return r;
    } catch (e) { return rate; }
  };
  window.__afkCrystalRate.TUNE = CRYSTAL;
  window.__afkDreamHell = { on: dreamOn, applyDream: applyDream, items: Object.keys(ITEMS), illuStat: illuStat, illuMp: ILLU_MP };
  console.log('[AFK-dreamhell] 已啟用：席琳夢域鏡模式（在席琳神殿開啟）');
})();

}catch(e){try{console.error("[pack] afk-dreamhell.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-cardplus.js */
/* ============================================================================
 * afk-cardplus.js — 白金卡／鑽石卡、圖鑑全滿夢域 ×3、鑽白金幻化（玩家 2026-10-21 指定）
 *
 * 卡片新增兩階（在金卡之上）：
 *   ‧白金卡：瘋狂席琳（含席琳夢域鏡）中掉落；鑽石卡：只有瘋狂席琳席琳夢域鏡掉落
 *   ‧掉落率：白金、鑽石都是 0.001%，乘隊伍人數（最高 ×8）；視為遺物掉落，裝備幸運爆走兔腳時再 ×2（兩個 ×4）
 *     不吃席琳／席琳夢域鏡的掉落倍率
 *   ‧白金卡 20 張 → 自選一隻五階魔法娃娃；鑽石卡 20 張 → 七階魔法娃娃「哈瑪」（九隻五階娃娃能力融合）
 *     在威頓村魔法娃娃商人兌換（只算已登錄到該階的重複卡）
 *   ‧地區完成加成「往上一階」：照該地區原本每一階的增加幅度再加（例：AC 1/2/3 → 白金 4、鑽石 5；HP 3/5/10 → 15、20）
 *   ‧圖鑑積分：白金 = 1000、鑽石 = 10000（沿用原本的共用圖鑑桶，只增不減，跨角色共用）
 *   ‧取得白金／鑽石卡：該怪還沒到這一階 → 自動登錄；已經到了 → 實體卡進背包
 *
 * 圖鑑全滿 ×3（只在瘋狂席琳席琳夢域鏡、只算你本人）：
 *   ‧裝備收集冊所有部位全收集、道具收集冊所有類別全收集 → 各自的完成加成 ×3
 *   ‧卡片：全部怪物都到白金卡 → 卡片地區加成 ×3
 *   ‧白金卡全滿另外解鎖席琳夢域鏡的昇華支配強化石／碎片掉落（在 afk-dreamhell.js）
 *
 * 變身怪：每次變身／進入下一型態時，用變身前那一階的名字擲一次卡片（原本中間階完全不掉卡）。
 *
 * 鑽白金幻化（暗夢星迴 0.01%）：使用後自選任一隻怪，獲得牠的鑽石卡。
 * 核心掛點：補丁 20（卡片冊顯示五階）；其餘包 rollCardDrops／acquireCard／useCardItem／cardDexTier／cardRegionTier／各圖鑑加成函式／useItem。
 * ========================================================================== */
(function () {
  'use strict';
  var T = window.AFK_TOGGLES;
  var enabled = function () { return !T || T.enabled('cardplus'); };
  var disabledMessage = function () { try { logSys('白金／鑽石卡功能目前停用，持有的卡片與道具仍會保留。'); } catch (e) {} };
  var installed = false;
  // Definitions must exist even while disabled: native loadGame removes items
  // missing from DB.items, including items in the shared warehouse. Install
  // once in the original script order; every optional action checks the toggle.
  function install() {
  if (installed) return;
  if (typeof CARD_TIERS === 'undefined' || typeof CARD_MOB_INFO === 'undefined' || typeof window.acquireCard !== 'function') {
    console.warn('[AFK-cardplus] 找不到卡片系統，略過'); return;
  }
  installed = true;

  // ── 新階級 ──
  var PLUS = [
    { t: 4, key: 'w', sfx: '白金卡', col: 'c-card-plat', img: 'assets/icons/items/白金卡.png', price: 100000, weight: 0, score: 1000, rate: 0.00001 },
    { t: 5, key: 'd', sfx: '鑽石卡', col: 'c-card-diamond', img: 'assets/icons/items/鑽石卡.png', price: 1000000, weight: 0, score: 10000, rate: 0.00001 }
  ];
  PLUS.forEach(function (x) { if (!CARD_TIERS[x.t - 1]) CARD_TIERS.push({ t: x.t, key: x.key, sfx: x.sfx, col: x.col, img: x.img, price: x.price, weight: x.weight }); });
  try {
    var st = document.createElement('style');
    st.textContent = '.c-card-plat{color:#e2e8f0;text-shadow:0 0 7px #94a3b8}.c-card-diamond{color:#67e8f9;text-shadow:0 0 8px #06b6d4}';
    document.head.appendChild(st);
  } catch (e) {}
  Object.keys(CARD_MOB_INFO).forEach(function (nm) {
    PLUS.forEach(function (x) {
      var id = cardId(nm, x.t);
      if (DB.items[id]) return;
      DB.items[id] = { n: nm + ' 的' + x.sfx, type: 'misc', eff: 'card', cardTier: x.t, cardMob: nm, c: x.col, img: x.img, p: x.price, gachaWeight: 0,
        d: '怪物卡片。使用以在卡片收集冊中登錄「' + nm + '」（' + x.sfx + '效果）。' };
    });
  });
  // 地區完成加成往上一階
  CARD_REGIONS.forEach(function (r) {
    if (!r.vals || r.vals.length !== 3) return;
    var step = (r.vals[2] - r.vals[1]) || 1;
    r.vals.push(r.vals[2] + step, r.vals[2] + 2 * step);
  });

  // ── 階級判定 ──
  var SCORE = { 4: 1000, 5: 10000 };
  var oTier = window.cardDexTier;
  window.cardDexTier = function (name) {
    if (!enabled()) return oTier.apply(this, arguments);
    var s = (player && player.cardDex && player.cardDex[name]) || 0;
    if (s >= 10000) return 5;
    if (s >= 1000) return 4;
    return oTier.apply(this, arguments);
  };
  window.cardRegionTier = function (key) {
    var names = CARD_REGION_MOBS[key]; if (!names || !names.length) return 0;
    var minT = 5;
    for (var i = 0; i < names.length; i++) { var t = cardDexTier(names[i]); if (t < minT) minT = t; if (minT === 0) return 0; }
    return minT;
  };
  var platCache = { at: 0, v: false };
  var platFull = function () {
    if (!enabled()) return false;
    var now = Date.now();
    if (now - platCache.at < 2000) return platCache.v;
    var names = Object.keys(CARD_MOB_INFO), ok = names.length > 0;
    for (var i = 0; i < names.length && ok; i++) if (cardDexTier(names[i]) < 4) ok = false;
    platCache = { at: now, v: ok };
    return ok;
  };
  var bump = function () { platCache.at = 0; };
  var setScore = function (name, t) {
    if (!player.cardDex) player.cardDex = {};
    if ((player.cardDex[name] || 0) < SCORE[t]) player.cardDex[name] = SCORE[t];
    bump();
    try { saveCardDex(); } catch (e) {}
    try { if (typeof calcStats === 'function') calcStats(); } catch (e) {}
    try { if (typeof _cardBookOpen !== 'undefined' && _cardBookOpen && typeof renderCardBook === 'function') renderCardBook(); } catch (e) {}
  };

  // ── 取得／使用 ──
  var oAcq = window.acquireCard;
  window.acquireCard = function (name, tier, count) {
    if (tier < 4) return oAcq.apply(this, arguments);
    if (!enabled()) return false;
    count = Math.max(1, count || 1);
    if (!DB.items[cardId(name, tier)]) return;
    if (cardDexTier(name) >= tier) { gainItem(cardId(name, tier), count); return; }
    setScore(name, tier);
    if (count > 1) gainItem(cardId(name, tier), count - 1);
    var ct = CARD_TIERS[tier - 1];
    try { logSys('<span class="' + ct.col + ' font-bold">🎴 自動登錄「' + name + '」（' + ct.sfx + '）！</span>'); } catch (e) {}
  };
  var oUse = window.useCardItem;
  window.useCardItem = function (item) {
    var d = DB.items[item.id];
    if (!d || !(d.cardTier >= 4)) return oUse.apply(this, arguments);
    if (!enabled()) { disabledMessage(); return false; }
    var nm = d.cardMob, ct = CARD_TIERS[d.cardTier - 1];
    if (cardDexTier(nm) >= d.cardTier) { logSys('<span class="' + ct.col + ' font-bold">「' + nm + '」</span><span class="text-slate-400"> 已經登錄到' + ct.sfx + '（或更高），無法使用。</span>'); try { closeModal(); } catch (e) {} return; }
    var c = Math.max(1, Math.floor(Number(item.cnt) || 1));
    if (c > 1) item.cnt = c - 1; else player.inv = player.inv.filter(function (i) { return i.uid !== item.uid; });
    setScore(nm, d.cardTier);
    logSys('<span class="' + ct.col + ' font-bold">卡片收集冊登錄了「' + nm + '」（' + ct.sfx + '）！</span>');
    try { renderTabs(true); updateUI(); saveGame(); closeModal(); } catch (e) {}
  };

  // ── 掉落 ──
  var oRoll = window.rollCardDrops;
  window.rollCardDrops = function (mob) {
    var r = oRoll.apply(this, arguments);
    if (!enabled()) return r;
    try {
      if (!mob || !mob._sherineMad || mob.race === '血盟' || mob.race === '建築' || mob.transformTo) return r;
      var nm = (typeof CARD_DROP_ALIAS !== 'undefined' && CARD_DROP_ALIAS[mob.n]) || mob.n;
      if (!CARD_MOB_INFO[nm]) return r;
      var pool = (typeof CARD_CHAIN_BY_FINAL !== 'undefined' && CARD_CHAIN_BY_FINAL[nm]) || null;
      var rx = (typeof window.__afkRelicDropMult === 'function') ? window.__afkRelicDropMult() : 1;   // 視為遺物：幸運爆走兔腳 ×2
      if (mob._dream) _cardDropRoll(nm, 5, PLUS[1].rate * rx, pool);
      _cardDropRoll(nm, 4, PLUS[0].rate * rx, pool);
    } catch (e) {}
    return r;
  };

  // ── 變身／進入第二型態時也擲一次卡片（玩家 2026-10-21：沒被秒殺進入型態的話，中間階永遠打不到卡）──
  if (typeof window.doMobTransform === 'function') {
    var oTrans = window.doMobTransform;
    window.doMobTransform = function (idx) {
      var before = mapState.mobs[idx];
      var r = oTrans.apply(this, arguments);
      try {
        if (!window.TwistedSpace?.here() && enabled() && before && mapState.mobs[idx] !== before && CARD_MOB_INFO[before.n]) {
          var stage = Object.assign({}, before); delete stage.transformTo;
          rollCardDrops(stage);
        }
      } catch (e) {}
      return r;
    };
  }

  // ── 圖鑑全滿：席琳夢域鏡 ×3 ──
  var dreamOn = function () { return enabled() && !!(window.__afkDreamHell && window.__afkDreamHell.on()); };
  var equipFull = function () { try { return EQUIP_CATEGORIES.every(function (c) { return equipCatComplete(c.key); }); } catch (e) { return false; } };
  var miscFull = function () { try { return MISC_CATEGORIES.every(function (c) { return miscCatComplete(c.key); }); } catch (e) { return false; } };
  var snap = function (o) { var s = {}; for (var k in o) { if (typeof o[k] === 'number') s[k] = o[k]; } return s; };
  var triple = function (fnName, full, resets) {
    var orig = window[fnName]; if (typeof orig !== 'function') return;
    window[fnName] = function (p, d) {
      if (!(p === player && d && dreamOn() && full())) return orig.apply(this, arguments);
      resets.forEach(function (rz) { (rz[0] === 'p' ? p : d)[rz[1]] = 0; });
      var bp = snap(p), bd = snap(d);
      var r = orig.apply(this, arguments);
      [[p, bp], [d, bd]].forEach(function (pair) {
        var o = pair[0], b = pair[1];
        for (var k in o) { if (typeof o[k] !== 'number') continue; var delta = o[k] - (b[k] || 0); if (delta) o[k] += 2 * delta; }
      });
      return r;
    };
  };
  triple('cardCollectionBonus', platFull, [['d', '_cardWeightBonus']]);
  triple('equipCollectionBonus', equipFull, [['d', '_equipWeightBonus'], ['p', '_equipPetHit']]);
  triple('miscCollectionBonus', miscFull, [['d', '_miscWeightBonus'], ['p', '_miscPotionBonus']]);

  // ── 鑽白金幻化 ──
  DB.items.afk_card_pick = DB.items.afk_card_pick || { n: '鑽白金幻化', type: 'misc', eff: 'afk_card_pick', c: 'c-card-diamond', img: 'assets/icons/items/鑽白金幻化.png', p: 0, gachaWeight: 0,
    d: '暗夢星迴頭目 0.01% 掉落。使用後可以自選任一隻怪物，獲得牠的鑽石卡（未登錄會自動登錄到鑽石卡）。' };
  var pickLayer = null;
  var hidePick = function () { var m = document.getElementById('afk-cardpick'); if (m) m.remove(); pickLayer = null; };
  var closePick = function () { var layer = pickLayer; pickLayer = null; if (layer && window.AFK_UI) { try { AFK_UI.closeLayer(layer); } catch (e) {} } hidePick(); };
  var openPick = function (uid) {
    if (!enabled()) { disabledMessage(); return false; }
    closePick();
    var names = Object.keys(CARD_MOB_INFO).sort(function (a, b) { return (CARD_MOB_INFO[a].mob.lv || 0) - (CARD_MOB_INFO[b].mob.lv || 0); });
    var m = document.createElement('div'); m.id = 'afk-cardpick';
    m.style.cssText = 'position:fixed;inset:0;top:var(--orig-bar-h,0px);z-index:9999;background:rgba(2,6,23,.75);display:flex;align-items:center;justify-content:center';
    m.innerHTML = '<div style="background:#0f172a;border:1px solid #0891b2;border-radius:12px;width:min(560px,94vw);max-height:calc((100dvh - var(--orig-bar-h,0px)) * .88);display:flex;flex-direction:column;color:#e2e8f0">'
      + '<div style="padding:12px 14px;font-weight:700;color:#67e8f9;display:flex;justify-content:space-between">💎 鑽白金幻化：選一隻怪物獲得鑽石卡<button type="button" id="afk-cp-x" style="color:#94a3b8">✕</button></div>'
      + '<input id="afk-cp-q" placeholder="搜尋怪物名稱" style="margin:0 14px 8px;padding:6px 10px;border-radius:8px;border:1px solid #334155;background:#020617;color:#e2e8f0">'
      + '<div id="afk-cp-list" style="overflow:auto;padding:0 14px 14px;display:flex;flex-wrap:wrap;gap:6px"></div></div>';
    document.body.appendChild(m);
    var list = m.querySelector('#afk-cp-list');
    var draw = function (q) {
      list.innerHTML = names.filter(function (n) { return !q || n.indexOf(q) >= 0; }).slice(0, 400).map(function (n) {
        var t = cardDexTier(n);
        return '<button type="button" data-n="' + n.replace(/"/g, '&quot;') + '" style="padding:4px 8px;border-radius:7px;border:1px solid #155e75;background:#083344;font-size:12px">' + n + ' <span style="color:#94a3b8">Lv' + (CARD_MOB_INFO[n].mob.lv || '?') + (t ? '・' + CARD_TIERS[t - 1].sfx : '') + '</span></button>';
      }).join('') || '<div style="color:#64748b">找不到</div>';
    };
    draw('');
    m.querySelector('#afk-cp-q').addEventListener('input', function (e) { draw(e.target.value.trim()); });
    m.querySelector('#afk-cp-x').onclick = closePick;
    m.addEventListener('click', function (e) { if (e.target === m) closePick(); });
    list.addEventListener('click', function (e) {
      var b = e.target.closest('[data-n]'); if (!b) return;
      var nm = b.getAttribute('data-n');
      var go = function () { pickCard(uid, nm); closePick(); };
      var msg = '用鑽白金幻化換取「' + nm + ' 的鑽石卡」？';
      if (window.AFK_UI && AFK_UI.confirm) AFK_UI.confirm({ title: '鑽白金幻化', message: msg, okText: '確定', cancelText: '取消', onOk: go });
      else if (confirm(msg)) go();
    });
    pickLayer = (window.AFK_UI && AFK_UI.openLayer) ? AFK_UI.openLayer(hidePick) : null;
  };
  var pickCard = function (uid, nm) {
    if (!enabled()) { disabledMessage(); return false; }
    var it = player.inv.find(function (i) { return i.uid === uid; });
    if (!it || it.id !== 'afk_card_pick' || !CARD_MOB_INFO[nm]) return false;
    var c = Math.max(1, Math.floor(Number(it.cnt) || 1));
    if (c > 1) it.cnt = c - 1; else player.inv = player.inv.filter(function (i) { return i.uid !== uid; });
    acquireCard(nm, 5, 1);
    try { logSys('<span class="c-card-diamond font-bold">💎 鑽白金幻化成了「' + nm + ' 的鑽石卡」！</span>'); } catch (e) {}
    try { renderTabs(true); updateUI(); saveGame(); } catch (e) {}
    return true;
  };
  var oUseItem = window.useItem;
  window.useItem = function (u, silent) {
    var it = (player && player.inv) ? player.inv.find(function (i) { return i.uid === u; }) : null;
    if (it && it.id === 'afk_card_pick') { if (!enabled()) { if (!silent) disabledMessage(); return false; } if (!silent) { try { closeModal(); } catch (e) {} openPick(u); } return; }
    return oUseItem.apply(this, arguments);
  };


  // ── 魔法娃娃：白金卡 20 張換自選五階、鑽石卡 20 張換七階「哈瑪」──
  var HAMA = 'doll_哈瑪', NEED = 20;
  try { if (!document.getElementById('afk-doll7-css')) { var cs7 = document.createElement('style'); cs7.id = 'afk-doll7-css'; cs7.textContent = '.c-doll7{color:#8b46c9!important;text-shadow:0 0 1px #000,0 0 6px rgba(126,34,206,.55)}'; (document.head || document.documentElement).appendChild(cs7); } } catch (e) {}   // 七階娃娃名稱：暗紫色
  try { if (typeof DOLL_BY_TIER !== 'undefined' && !DOLL_BY_TIER[7]) DOLL_BY_TIER[7] = []; } catch (e) {}
  var T5 = (typeof DOLL_BY_TIER !== 'undefined' && DOLL_BY_TIER[5]) ? DOLL_BY_TIER[5].slice() : [];
  (function buildHama() {
    if (DB.items[HAMA] || !T5.length) return;
    var SKIP = { p: 1, safe: 1, dollTier: 1, gachaWeight: 0, procRateBase: 1 };
    var d = { n: '魔法娃娃：哈瑪', type: 'acc', slot: 'doll', req: 'all', safe: 0, p: 0, doll: true, dollTier: 7, noEnhance: true, gachaWeight: 0, c: 'c-doll7', afkHama: true, noTrade: true };   // 11-23 20:13 Ping：不算 GM 道具（不封印），但不能兌換、不能交易   // 名稱暗紫色（玩家 2026-10-27）   // 七階（玩家 2026-10-24：原版六階之上）
    var procs = [], parts = [];
    T5.forEach(function (id) {
      var x = DB.items[id]; if (!x) return;
      parts.push(x.n.replace('魔法娃娃：', ''));
      Object.keys(x).forEach(function (k) {
        if (SKIP[k] != null) return;
        if (typeof x[k] === 'number') d[k] = (d[k] || 0) + x[k];
        else if (k === 'procSkill') procs.push(x[k]);
        else if (typeof x[k] === 'boolean' && x[k] && !(k in d)) d[k] = true;
        else if (k === 'procDmgReduce' || k === 'procBonusDmg') d[k] = d[k] || JSON.parse(JSON.stringify(x[k]));
      });
    });
    if (procs.length) { d.procSkill = procs[0]; d.procRateBase = 1; d.afkExtraProcs = procs.slice(1); }
    d.d = '七階魔法娃娃。融合全部五階魔法娃娃（' + parts.join('、') + '）的能力'
      + (procs.length ? '，攻擊時各自 1% 觸發 ' + procs.map(function (sk) { return (DB.skills[sk] || {}).n || sk; }).join('、') : '') + '。裝於魔法娃娃欄，游標變成哈瑪大師。';
    d.img = 'assets/icons/accessories/魔法娃娃：哈瑪.png';
    try { if (typeof DOLL_BY_TIER !== 'undefined' && DOLL_BY_TIER[7].indexOf(HAMA) < 0) DOLL_BY_TIER[7].push(HAMA); } catch (e) {}
    DB.items[HAMA] = d;
  })();
  // 哈瑪的額外觸發魔法（核心只讀一個 procSkill）
  if (typeof window.weaponSpellProc === 'function') {
    var oWsp = window.weaponSpellProc;
    window.weaponSpellProc = function (target) {
      var r = oWsp.apply(this, arguments);
      if (!enabled()) return r;
      try {
        var dl = player.eq && player.eq.doll ? DB.items[player.eq.doll.id] : null;
        if (dl && dl.afkExtraProcs && !arguments[2]) dl.afkExtraProcs.forEach(function (sk) {
          if (Math.random() * 100 >= (dl.procRateBase || 1)) return;
          var t2 = (target && target.curHp > 0) ? target : null;
          if (!t2) { var al = mapState.mobs.filter(function (m) { return m && m.curHp > 0; }); if (al.length) t2 = al[Math.floor(Math.random() * al.length)]; }
          if (t2) procFreeMagicSkill(t2, sk, 0, false, dl);
        });
      } catch (e) {}
      return r;
    };
  }
  // 哈瑪不當六階重組的材料、也不算在六階數量裡
  var hamaCnt = function () { return player.inv.reduce(function (a, i) { return a + (i.id === HAMA && !i.lock ? (i.cnt || 1) : 0); }, 0); };
  if (typeof window.dollTierCount === 'function') {
    var oDtc = window.dollTierCount;
    window.dollTierCount = function (t) { return oDtc.apply(this, arguments); };   // 哈瑪改為七階後，六階數量不必再扣它
  }
  ['dollRerollT6', 'dollRerollT6All'].forEach(function (fn) {
    var o = window[fn]; if (typeof o !== 'function') return;
    window[fn] = function () {
      var locked = player.inv.filter(function (i) { return i.id === HAMA && !i.lock; });
      locked.forEach(function (i) { i.lock = true; });
      try { return o.apply(this, arguments); } finally { locked.forEach(function (i) { if (player.inv.indexOf(i) >= 0) i.lock = false; }); }
    };
  });
  var excess = function (tier) { return player.inv.filter(function (it) { var d = DB.items[it.id]; return d && d.eff === 'card' && !it.lock && d.cardTier === tier && cardDexTier(d.cardMob) >= tier; }); };
  var excessCnt = function (tier) { return excess(tier).reduce(function (a, i) { return a + (i.cnt || 1); }, 0); };
  var takeCards = function (tier, n) {
    var pool = excess(tier); if (pool.reduce(function (a, i) { return a + (i.cnt || 1); }, 0) < n) return false;
    var rm = [];
    pool.forEach(function (it) { if (n <= 0) return; var c = it.cnt || 1; if (c <= n) { n -= c; rm.push(it.uid); } else { it.cnt = c - n; n = 0; } });
    player.inv = player.inv.filter(function (i) { return rm.indexOf(i.uid) < 0; });
    return true;
  };
  var after = function () { try { renderTabs(true); updateUI(); saveGame(); } catch (e) {} var c = document.getElementById('interaction-content'); if (c && typeof renderCardSynth === 'function') { try { renderCardSynth(c); } catch (e) {} } };
  window.afkPlatToDoll = function (dollId) {
    if (!enabled()) return { ok: false, msg: '白金／鑽石卡功能目前停用。' };
    if (T5.indexOf(dollId) < 0) return { ok: false, msg: '請選一隻五階魔法娃娃。' };
    if (!takeCards(4, NEED)) { logSys('<span class="text-red-400">需要 ' + NEED + ' 張已登錄白金階的重複白金卡。</span>'); return { ok: false }; }
    gainItem(dollId, 1, true, true);
    logSys('🎴 → 🪆 用 <span class="c-card-plat font-bold">' + NEED + ' 張白金卡</span> 兌換了 <span class="text-orange-300 font-bold">' + DB.items[dollId].n + '</span>。');
    after(); return { ok: true };
  };
  window.afkDiamondToHama = function () {
    return { ok: false, msg: '哈瑪不能用鑽石卡兌換。' };   // 11-23 Ping：停止兌換
    if (!enabled()) return { ok: false, msg: '白金／鑽石卡功能目前停用。' };
    if (!DB.items[HAMA]) return { ok: false };
    if (!takeCards(5, NEED)) { logSys('<span class="text-red-400">需要 ' + NEED + ' 張已登錄鑽石階的重複鑽石卡。</span>'); return { ok: false }; }
    gainItem(HAMA, 1, true, true);
    logSys('🎴 → 🪆 用 <span class="c-card-diamond font-bold">' + NEED + ' 張鑽石卡</span> 兌換了 <span class="c-doll7 font-bold">魔法娃娃：哈瑪</span>！');
    after(); return { ok: true };
  };
  if (typeof window.renderCardSynth === 'function') {
    var oSynth = window.renderCardSynth;
    window.renderCardSynth = function (div) {
      var r = oSynth.apply(this, arguments);
      if (!enabled()) { var hidden = div.querySelector('#afk-cp-doll'); if (hidden) hidden.remove(); return r; }
      try {
        var pc = excessCnt(4), dc = excessCnt(5), okP = pc >= NEED, okD = dc >= NEED;
        var html = '<div id="afk-cp-doll" class="px-4 pb-3 pt-2 border-t border-slate-700/60 space-y-2">'
          + '<div class="text-sm text-slate-300">💎 <b>白金卡兌換</b> <span class="text-xs text-slate-400">（已登錄到該階的重複卡・只算背包）</span></div>'
          + '<div class="bg-slate-900/50 border border-slate-700 rounded px-3 py-2 text-sm"><div><span class="c-card-plat font-bold">白金卡</span> ' + NEED + ' 張 → 自選一隻五階魔法娃娃　持有：<span class="' + (okP ? 'c-card-plat' : 'text-slate-500') + ' font-bold">' + pc + '</span> 張</div>'
          + '<div class="flex flex-wrap gap-1 mt-2">' + T5.map(function (id) { return '<button class="btn px-2 py-1 text-xs ' + (okP ? 'bg-slate-600 hover:bg-slate-500 border-slate-400' : 'bg-slate-700 border-slate-600 opacity-50 cursor-not-allowed') + '" ' + (okP ? '' : 'disabled ') + 'onclick="afkPlatToDoll(\'' + id + '\')">' + DB.items[id].n.replace('魔法娃娃：', '') + '</button>'; }).join('') + '</div></div></div>';
        var old = div.querySelector('#afk-cp-doll'); if (old) old.remove();
        div.insertAdjacentHTML('beforeend', html);
      } catch (e) {}
      return r;
    };
  }

  window.__afkCardPlus = { enabled:enabled, baseRates:PLUS.map(x => [x.t,x.rate]), platFull: platFull, equipFull: equipFull, miscFull: miscFull, pickCard: pickCard, openPick: openPick, closePick: closePick, bump: bump, HAMA: HAMA, T5: T5 };
  console.log('[AFK-cardplus] 資料已登錄；功能依白金／鑽石卡開關啟停。');
  }
  if (T && typeof T.set === 'function') {
    var oldSet = T.set;
    T.set = function (id, on) {
      var result = oldSet.apply(this, arguments);
      if (id === 'cardplus') {
        var wasInstalled = installed;
        install();
        if (!wasInstalled && installed && window.AFK_DEX_API && AFK_DEX_API.refresh) AFK_DEX_API.refresh();
        if (window.__afkCardPlus) { __afkCardPlus.bump(); if (!on) __afkCardPlus.closePick(); }
        if (typeof player !== 'undefined' && player && player.cls && typeof calcStats === 'function') calcStats();
      }
      return result;
    };
  }
  install();
})();

}catch(e){try{console.error("[pack] afk-cardplus.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-droplog.js */
/* ============================================================================
 * afk-droplog.js — 補跑期間的擊殺／掉落記錄與背包同步（只改顯示）
 *
 * 問題（原作者核心 js/03 gameLoop 的規則，原版與 pp771007 外掛版都一樣）：
 *   主迴圈每 100ms 跑一次；畫面卡住 ≥0.2 秒、或分頁在背景，就改走「補跑」追回進度。
 *   補跑期間 state.ff = true，核心的 logCombat / logSys 一律不寫。結果：
 *     ‧不到 3 秒的補跑：什麼都不印 → 掉落進了背包，記錄裡卻沒有
 *     ‧3 秒以上的補跑：只印一行「掛機期間獲得」，而且是「補跑前後背包相減」，
 *       中途被自動賣掉／用掉的、或疊在同一格的，彙整裡會少算或不見
 *
 * 做法（不改核心、不碰掉落機率與背包內容）：
 *   補跑中（前景或背景）每次 killMob 結算時，把「這次擊殺本來要寫的每一則日誌」原樣攔下暫存
 *   （擊敗了…／…給你…／攜帶物掉落／遺物／卡片登錄／席琳結晶…全部，用核心自己產生的文字），
 *   並以核心的掉落統計掛點 auditTrackGain 逐筆累計「真正進背包的東西」。
 *   補跑結束時：
 *     ‧逐筆補印暫存的日誌（行首 ⏩ 表示是補跑期間發生的），短補跑全部補印；
 *       長補跑只補印最近 15 隻（日誌本身也只留 50～150 行），更早的併入彙整
 *     ‧長補跑：核心那行「掛機期間獲得」（背包相減）換成逐筆累計的準確彙整
 *   暫存有上限（最近 150 隻），背景掛幾小時也不會一直長。
 * ========================================================================== */
(function () {
  'use strict';
  var T = window.AFK_TOGGLES;
  if (T && !T.enabled('droplog')) return;
  if (typeof window.killMob !== 'function' || typeof window._ffFinishCatchup !== 'function' ||
      typeof window.logSys !== 'function' || typeof window.logCombat !== 'function' || typeof window.auditTrackGain !== 'function') {
    try { console.warn('[AFK-droplog] 找不到核心函式，未啟用'); } catch (e) {}
    return;
  }

  var KEEP = 150;          // 暫存最近幾隻的完整日誌
  var REPLAY_LONG = 15;    // 長補跑時補印最近幾隻（日誌一般只留 50 行，留空間給彙整）
  var kills = [];          // { msgs: [[kind, args]] }
  var total = 0;           // 本段補跑擊殺總數
  var byMob = {};          // 怪名 → 隻數
  var gains = {};          // 物品 id → 數量（逐筆累計，真正進背包的）
  var cur = null;          // 正在結算的那隻
  var swapping = false;    // 核心收尾時，替換它的「背包相減」彙整行
  var st = { bursts: 0, replayedKills: 0, replayedMsgs: 0, longBursts: 0 };

  var inFF = function () { return typeof state !== 'undefined' && state && state.ff; };
  var reset = function () { kills = []; total = 0; byMob = {}; gains = {}; };

  // ── 擊殺：補跑中才記錄 ──
  var oKill = window.killMob;
  window.killMob = function (idx) {
    if (!inFF()) return oKill.apply(this, arguments);
    var m = (typeof mapState !== 'undefined' && mapState.mobs) ? mapState.mobs[idx] : null;
    var rec = (m && !m._dead) ? { n: m.n, msgs: [] } : null;
    var prev = cur; cur = rec;
    try { return oKill.apply(this, arguments); }
    finally {
      cur = prev;
      if (rec && m._dead) {   // 真的結算了（變身／安塔重試等提前 return 的不算）
        total++; byMob[rec.n] = (byMob[rec.n] || 0) + 1;
        if (rec.msgs.length) { kills.push(rec); if (kills.length > KEEP) kills.shift(); }
      }
    }
  };

  // ── 日誌：結算中被核心擋掉的訊息原樣暫存 ──
  var oSys = window.logSys, oCom = window.logCombat;
  window.logSys = function (msg) {
    if (swapping && /掛機期間獲得：/.test(String(msg))) return;   // 由下方準確彙整取代
    if (cur && inFF()) { cur.msgs.push(['sys', Array.prototype.slice.call(arguments)]); return; }
    return oSys.apply(this, arguments);
  };
  window.logCombat = function (msg) {
    if (cur && inFF()) { cur.msgs.push(['com', Array.prototype.slice.call(arguments)]); return; }
    return oCom.apply(this, arguments);
  };

  // ── 背包：核心掉落統計掛點（gainItem 與攜帶物直推都會呼叫）──
  var oAudit = window.auditTrackGain;
  window.auditTrackGain = function (res) {
    try { if (cur && inFF() && res && res.id) gains[res.id] = (gains[res.id] || 0) + (Number(res.cnt) || 1); } catch (e) {}
    return oAudit.apply(this, arguments);
  };

  var MARK = '<span class="text-slate-400" title="卡頓或背景補跑期間發生">⏩</span> ';
  var replay = function (list) {
    for (var i = 0; i < list.length; i++) {
      var ms = list[i].msgs;
      for (var j = 0; j < ms.length; j++) {
        var a = ms[j][1].slice(); a[0] = MARK + a[0];
        try { (ms[j][0] === 'sys' ? window.logSys : window.logCombat).apply(window, a); st.replayedMsgs++; } catch (e) {}
      }
      st.replayedKills++;
    }
  };
  var summary = function () {
    var ids = Object.keys(gains);
    var mobs = Object.keys(byMob).sort(function (a, b) { return byMob[b] - byMob[a]; });
    var color = function (id) { try { return getItemColor({ id: id, en: 0 }); } catch (e) { return ''; } };
    var name = function (id) { return (DB.items[id] && DB.items[id].n) || id; };
    var txt = '<span class="sys-item-gain">⏩ 補跑期間擊敗 ' + total + ' 隻'
      + (mobs.length ? '（' + mobs.slice(0, 6).map(function (n) { return n + ' ×' + byMob[n]; }).join('、') + (mobs.length > 6 ? '…' : '') + '）' : '')
      + (ids.length ? '，掉落：' + ids.sort(function (a, b) { return gains[b] - gains[a]; })
          .map(function (id) { return '<span class="' + color(id) + ' font-bold">' + name(id) + ' ×' + gains[id] + '</span>'; }).join('、')
        : '，沒有掉落') + '。</span>';
    window.logSys(txt);
  };

  var oFinish = window._ffFinishCatchup;
  window._ffFinishCatchup = function () {
    var acc = (typeof _ffAcc !== 'undefined') ? _ffAcc : null;
    var longOne = !!(acc && acc.ticks >= 30);   // 與核心同門檻：≥3 秒核心會印彙整
    var list = kills, n = total, hadGains = Object.keys(gains).length > 0;
    if (n > 0) {
      st.bursts++;
      if (longOne) {
        st.longBursts++;
        var recent = list.slice(-REPLAY_LONG);
        if (n > recent.length) { try { window.logSys('<span class="text-slate-400">⏩ 補跑期間共擊敗 ' + n + ' 隻，以下補上最近 ' + recent.length + ' 隻的記錄，全部掉落見最後的彙整。</span>'); } catch (e) {} }
        replay(recent);
      } else {
        replay(list);
      }
    }
    swapping = longOne && n > 0;
    var r;
    try { r = oFinish.apply(this, arguments); }
    finally {
      swapping = false;
      if (longOne && n > 0) { try { summary(); } catch (e) {} }
      reset();
    }
    return r;
  };

  window.__afkDropReplay = { stats: function () { return Object.assign({ pendingKills: total, kept: kills.length }, st); } };
  console.log('[AFK-droplog] 已啟用：補跑期間的擊殺／掉落記錄會補上，與背包同步');
})();

}catch(e){try{console.error("[pack] afk-droplog.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-dropcount.js */
/* ============================================================================
 * afk-dropcount.js — 統計分頁「本圖掉落物品」顯示本次實際打到幾個（×N）
 *
 * 玩家需求（2026-10-20）：系統記錄只留 50 行、很快被洗掉沒關係；
 *   在統計分頁（DPS 那一區）的「掉落物」檢視，用本圖掉落清單直接標上打到的數量，持續累加，
 *   離開地圖就清除。例：BOSS 房列出所有掉落，打到一個就顯示 ×1。
 *
 * 做法：
 *   ‧killMob 結算期間，用核心的掉落統計掛點 auditTrackGain 逐筆記下「哪隻怪 → 哪個物品 × 幾個」
 *     （補跑／背景期間也算，跟背包同步；只有真正進背包的才會呼叫這個掛點）
 *   ‧核心 auditReset（換地圖、進傲慢之塔樓層／遺忘之島／時空裂痕、按「重置」）時一併清除
 *   ‧取代核心 renderAuditDrops 的畫面：版面相同，每個物品後面加 ×N（有打到才顯示），
 *     怪名旁加擊殺數；有卡片的怪多一行「卡片：普卡、銀卡、金卡」（圖鑑未開通時卡片直接自動登錄、不進背包，
 *     所以另外在 acquireCard 計數）；不在掉落表上的額外掉落（碎片、萬能藥…）列在「其他掉落」
 *   統計分頁開著時核心每 2 秒重繪一次，數字會自己往上加。
 * ========================================================================== */
(function () {
  'use strict';
  var T = window.AFK_TOGGLES;
  if (T && !T.enabled('dropcount')) return;
  if (typeof window.killMob !== 'function' || typeof window.auditTrackGain !== 'function' ||
      typeof window.auditReset !== 'function' || typeof window.renderAuditDrops !== 'function') {
    try { console.warn('[AFK-dropcount] 找不到核心函式，未啟用'); } catch (e) {}
    return;
  }

  var got = {};     // 怪名 → { 物品id: 數量 }
  var cards = {};   // 怪名 → [普, 銀, 金] 張數（含自動登錄進圖鑑、沒有進背包的）
  var inCard = 0;
  var kills = {};   // 怪名 → 擊殺數
  var since = Date.now();
  var cur = null;

  var oKill = window.killMob;
  window.killMob = function (idx) {
    var m = (typeof mapState !== 'undefined' && mapState.mobs) ? mapState.mobs[idx] : null;
    var name = (m && !m._dead) ? m.n : null;
    var prev = cur; cur = name;
    try { return oKill.apply(this, arguments); }
    finally {
      cur = prev;
      if (name && m._dead) kills[name] = (kills[name] || 0) + 1;   // 真的結算才算（變身中間階不算）
    }
  };

  var oAudit = window.auditTrackGain;
  window.auditTrackGain = function (res) {
    try {
      if (cur && !inCard && res && res.id) {
        var g = got[cur] || (got[cur] = {});
        g[res.id] = (g[res.id] || 0) + (Number(res.cnt) || 1);
      }
    } catch (e) {}
    return oAudit.apply(this, arguments);
  };

  // 卡片：圖鑑未開通時會直接自動登錄、不進背包，原本的統計掛點看不到 → 在 acquireCard 計數
  //   （開通時退回的溢出實體卡屬於換算，不算掉落，所以整段期間不走上面的物品計數）
  if (typeof window.acquireCard === 'function') {
    var oCard = window.acquireCard;
    window.acquireCard = function (name, tier, count) {
      if (!cur) return oCard.apply(this, arguments);
      try {
        var t = Number(tier) || 1;
        if (t >= 1 && t <= 5) { var c = cards[cur] || (cards[cur] = [0, 0, 0, 0, 0]); c[t - 1] += Math.max(1, Number(count) || 1); }   // 4／5＝白金／鑽石（afk-cardplus）
      } catch (e) {}
      inCard++;
      try { return oCard.apply(this, arguments); } finally { inCard--; }
    };
  }

  var oReset = window.auditReset;
  window.auditReset = function () { got = {}; kills = {}; cards = {}; since = Date.now(); return oReset.apply(this, arguments); };

  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var itemColor = function (id) { try { return getItemColor({ id: id }); } catch (e) { return ''; } };
  var badge = function (n) { return n > 0 ? ' <b class="text-green-400">×' + n.toLocaleString() + '</b>' : ''; };
  var sumOver = function (names) {
    var out = {}, k = 0, cd = [0, 0, 0, 0, 0];
    names.forEach(function (n) {
      k += kills[n] || 0;
      if (cards[n]) for (var i = 0; i < 5; i++) cd[i] += cards[n][i] || 0;
      var g = got[n]; if (!g) return;
      for (var id in g) out[id] = (out[id] || 0) + g[id];
    });
    return { items: out, kills: k, cards: cd };
  };
  var otherHtml = function (items, listed) {
    var ids = Object.keys(items).filter(function (id) { return listed.indexOf(id) === -1 && DB.items[id]; })
      .sort(function (a, b) { return items[b] - items[a]; });
    if (!ids.length) return '';
    return '<div class="text-xs leading-relaxed mt-1"><span class="text-slate-500">其他掉落：</span>'
      + ids.map(function (id) { return '<span class="' + itemColor(id) + '">' + esc(DB.items[id].n) + '</span>' + badge(items[id]); }).join('、') + '</div>';
  };

  // 這隻怪（或變身鏈）有沒有卡片可掉
  var hasCard = function (names) {
    if (typeof CARD_MOB_INFO === 'undefined') return false;
    return names.some(function (n) { var a = (typeof CARD_DROP_ALIAS !== 'undefined' && CARD_DROP_ALIAS[n]) || n; return !!CARD_MOB_INFO[a]; });
  };
  var TIER_CLS = ['c-card-common', 'c-card-silver', 'c-card-gold', 'c-card-plat', 'c-card-diamond'], TIER_N = ['普卡', '銀卡', '金卡', '白金卡', '鑽石卡'];
  var cardHtml = function (cd, show) {
    if (!show && !(cd[0] + cd[1] + cd[2] + cd[3] + cd[4])) return '';
    return '<div class="text-xs leading-relaxed mt-1"><span class="text-slate-500">卡片：</span>'
      + [0, 1, 2, 3, 4].filter(function (i) { return i < 3 || cd[i] > 0; }).map(function (i) { return '<span class="' + TIER_CLS[i] + '">' + TIER_N[i] + '</span>' + badge(cd[i]); }).join('、') + '</div>';
  };

  window.renderAuditDrops = function (el) {
    var pool = (typeof DB !== 'undefined' && DB.maps && typeof mapState !== 'undefined') ? (DB.maps[mapState.current] || null) : null;
    var body = '', used = {};
    if (!pool || !pool.length) {
      body = '<div class="text-slate-500 text-sm">目前地圖沒有怪物掉落資料。</div>';
    } else {
      var sorted = pool.slice().sort(function (a, b) { return ((DB.mobs[a] && DB.mobs[a].lv) || 0) - ((DB.mobs[b] && DB.mobs[b].lv) || 0); });
      body = sorted.map(function (mid) {
        var mob = DB.mobs[mid]; if (!mob) return '';
        var drops = _auditMobDrops(mob.n);
        var names = [mob.n];
        // 變身鏈（玉藻→九尾→殺生石）：後續階併入鏈根顯示，數量也一併加總
        var seen = {}; seen[mid] = 1; var t = mob.transformTo;
        while (t && DB.mobs[t] && !seen[t]) {
          seen[t] = 1; names.push(DB.mobs[t].n);
          _auditMobDrops(DB.mobs[t].n).forEach(function (id) { if (drops.indexOf(id) === -1) drops.push(id); });
          t = DB.mobs[t].transformTo;
        }
        names.forEach(function (n) { used[n] = 1; });
        var s = sumOver(names);
        var dropHtml = drops.length
          ? drops.map(function (id) { return '<span class="' + itemColor(id) + '">' + esc(DB.items[id].n) + '</span>' + badge(s.items[id] || 0); }).join('、')
          : '<span class="text-slate-500">（無掉落物）</span>';
        var nameCls = mob.boss ? 'text-orange-400' : getMobColor(mob.lv);
        return '<div class="bg-slate-800/60 rounded p-2">'
          + '<div class="font-bold ' + nameCls + ' mb-1">' + (mob.boss ? '👑 ' : '') + esc(mob.n) + ' <span class="text-slate-500 text-xs">Lv.' + mob.lv + '</span>'
          + (s.kills ? ' <span class="text-slate-300 text-xs font-normal">擊殺 <b class="text-green-400">' + s.kills.toLocaleString() + '</b></span>' : '') + '</div>'
          + '<div class="text-xs leading-relaxed">' + dropHtml + '</div>'
          + cardHtml(s.cards, hasCard(names))
          + otherHtml(s.items, drops)
          + '</div>';
      }).join('');
    }
    // 不在本圖出怪清單裡的擊殺（頭目事件、白目玩家等）
    var extra = Object.keys(kills).filter(function (n) { return !used[n]; });
    if (extra.length) {
      body += extra.map(function (n) {
        var s = sumOver([n]);
        return '<div class="bg-slate-800/40 rounded p-2"><div class="font-bold text-slate-300 mb-1">' + esc(n)
          + ' <span class="text-slate-300 text-xs font-normal">擊殺 <b class="text-green-400">' + s.kills.toLocaleString() + '</b></span></div>'
          + cardHtml(s.cards, false)
          + (otherHtml(s.items, []) || ((s.cards[0] + s.cards[1] + s.cards[2] + s.cards[3] + s.cards[4]) ? '' : '<div class="text-xs text-slate-500">（沒有掉落）</div>')) + '</div>';
      }).join('');
    }
    var mins = Math.max(0, (Date.now() - since) / 60000);
    el.innerHTML = '<div class="flex flex-col gap-3 text-sm">'
      + '<div class="flex items-center justify-between">'
      + '<span class="text-purple-300 font-bold text-base">本圖掉落物品</span>'
      + '<div class="flex items-center gap-2">'
      + '<button onclick="toggleAuditView()" class="btn px-3 py-1 text-xs bg-indigo-900 border-indigo-600 text-indigo-200 font-bold">統計表</button>'
      + '<button onclick="auditReset()" class="btn px-3 py-1 text-xs bg-slate-700 border-slate-500 text-slate-200">重置</button>'
      + '</div></div>'
      + '<div class="text-slate-400 text-xs">目前地圖出沒的怪物與其掉落物品；<b class="text-green-400">×數字</b>＝本次在這張圖實際打到的數量（已觀測 ' + mins.toFixed(1) + ' 分鐘，離開地圖自動清除）。</div>'
      + body + '</div>';
  };

  window.__afkDropCount = { data: function () { return { kills: kills, got: got, cards: cards }; } };
  console.log('[AFK-dropcount] 已啟用：統計分頁的本圖掉落物品會標上實際打到的數量');
})();

}catch(e){try{console.error("[pack] afk-dropcount.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-rotation.js */
/* ============================================================================
 * afk-rotation.js — 世界頻道／收購 NPC 共用的「6 區塊輪替」時鐘（基礎設施，不列開關）
 *
 * 玩家規格（2026-10-20）：內容切成 6 個區塊；每 4 小時隨機換一個區塊，抽過的不重複；
 *   抽滿 3 次（12 小時）後 6 個區塊全部放回去重新抽。
 * 做法：完全由時間決定（決定論），同一時刻所有分頁、重新整理前後都是同一區塊，不必存檔。
 *   cycle  = floor(現在 / 12 小時)       → 以 cycle 當種子把 [0..5] 洗牌
 *   period = floor(現在 / 4 小時) % 3     → 取洗牌結果的第 period 個
 * 用法：AFK_ROTATION.block() → 0～5；AFK_ROTATION.info() → 除錯資訊
 * ========================================================================== */
(function () {
  'use strict';
  if (window.AFK_ROTATION) return;
  var PERIOD_MS = 4 * 3600 * 1000, PER_CYCLE = 3, BLOCKS = 6;
  // 以時間軸為準的偏移：讓換區塊的時間落在台灣時間 00/04/08/12/16/20 點
  var OFFSET_MS = 8 * 3600 * 1000;
  var hash = function (n) {   // 32-bit 整數雜湊（mulberry32 一步）
    var t = (n + 0x6D2B79F5) | 0;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  var order = function (cycle) {
    var a = [0, 1, 2, 3, 4, 5];
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(hash(cycle * 31 + i) * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  };
  var at = function (now) {
    var p = Math.floor(((now == null ? Date.now() : now) + OFFSET_MS) / PERIOD_MS);
    var cycle = Math.floor(p / PER_CYCLE);
    var o = order(cycle);
    return { block: o[p % PER_CYCLE], cycle: cycle, step: p % PER_CYCLE, order: o.slice(0, PER_CYCLE),
             nextChangeAt: (p + 1) * PERIOD_MS - OFFSET_MS };
  };
  window.AFK_ROTATION = {
    BLOCKS: BLOCKS,
    block: function (now) { return at(now).block; },
    info: at,
    // 物品 id → 0～5（穩定雜湊），讓物品池也能依區塊切成 6 份
    bucketOf: function (key) { var h = 2166136261; key = String(key); for (var i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) % BLOCKS; }
  };
})();

}catch(e){try{console.error("[pack] afk-rotation.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-worldchat-data1.js */
/* afk-worldchat-data1.js — 世界頻道擴充對話（區塊 0：網咖日常／區塊 1：攻城血盟嗆聲）
 * 全部原創文字。結構：lines 單句、pairs 兩人一來一往、stories 同一人連續說的小故事、songs 亂唱的原創歪歌。 */
(window.AFK_WC_DATA = window.AFK_WC_DATA || [])[0] = {
  name: '網咖日常',
  lines: [
    '網咖老闆剛剛跑來說再五分鐘要關機器，我王才打一半欸。',
    '隔壁桌泡麵的味道整個飄過來，我的紅水突然不香了。',
    '包台十二小時剩兩小時，我現在每秒都在算經驗。',
    '有人知道怎麼跟網咖老闆凹延長嗎？用天幣付可以嗎。',
    '網咖斷線三次了，我的角色在說話之島應該已經變成雕像。',
    '剛剛去倒個飲料回來，角色已經躺在古魯丁門口了。',
    '網咖這台滑鼠的滾輪壞掉，我回卷都按不到。',
    '鍵盤的 W 鍵黏黏的，不知道上一個人吃了什麼。',
    '隔壁小學生一直偷看我螢幕，說我的騎士好帥，好啦有眼光。',
    '我媽打電話來問我在哪，我說在圖書館，背景一直有人喊攻城。',
    '網咖冷氣開超強，我穿外套打火龍窟。',
    '網咖的耳機一邊有聲音一邊沒聲音，我只聽得到半個世界。',
    '剛剛有人在網咖大喊「誰偷我的帳號」，全場安靜三秒。',
    '老闆說今天點數加送，結果是加送十分鐘，好大方。',
    '我坐的這台常常當機，大家都叫它「被詛咒的 17 號機」。',
    '網咖的螢幕有一條綠線，剛好擋在我的血條上。',
    '有沒有人在台中某間網咖？我在角落那排，戴帽子那個。',
    '我在網咖認識的盟友，結果是坐我對面那位大叔。',
    '下課直接衝網咖，書包裡只有課本跟一包乖乖。',
    '網咖的椅子會自己慢慢降低，打一小時變成跪著玩。',
    '網咖老闆也在玩天堂，剛剛他在頻道上喊收紅水。',
    '包夜的時候最怕睡著，醒來角色被打到剩一件內衣。',
    '剛剛網咖跳電，全場一起發出慘叫，很有團結感。',
    '有人在網咖用喇叭放音樂，整排都在聽他的歌單。',
    '我把帳號密碼寫在發票背面，結果發票被老闆收走了。',
    '網咖的熱狗堡比天堂的寶還難搶，五點一到就沒了。',
    '我每次來網咖都坐同一台，因為只有這台的滑鼠是好的。',
    '有人知道網咖可以帶外食嗎？我想帶鹽酥雞來打王。',
    '我在網咖打到忘記吃晚餐，紅水喝太多肚子好餓。',
    '剛剛有人問老闆怎麼加速，老闆說：買綠水。',
    '網咖開到凌晨三點，整間只剩我跟一堆在掛機的螢幕。',
    '網咖的廁所門壞了，我只好邊上廁所邊用手機看頻道。',
    '網咖會員卡集點可以換一杯紅茶，比天堂的獎勵實在。',
    '剛剛網咖有人打翻可樂，噴到旁邊人的鍵盤，他立刻斷線。',
    '老闆說再吵就把電源拔掉，大家瞬間變成模範生。',
    '我在網咖看到有人用兩台電腦雙開，好專業。',
    '網咖的燈太暗，我按錯把加速藥水賣掉了。',
    '週末網咖爆滿，我只能坐在最旁邊那台舊電腦，跑起來像幻燈片。',
    '我朋友說在網咖打天堂比在家打還有氣氛，因為有人一起罵。',
    '剛剛老闆在廣播：「某某某你媽來了」，三個人同時下線。',
    '我的角色在網咖練的，帳號在家練的，兩邊的我都很累。',
    '在網咖打天堂最痛苦的是，點數剩一分鐘王剛好出來。',
    '網咖的螢幕亮度調不了，我的夜晚地圖什麼都看不到。',
    '有人知道網咖的電腦會不會中木馬嗎？我好怕帳號不見。',
    '網咖的阿姨每次都問我「同學今天又來喔」，我好像住在這裡。',
    '老闆說今天新裝了一台電腦，大家搶著坐，結果顯示卡比舊的還爛。',
    '剛剛有人在網咖大喊「出了！」，我以為是寶，原來是泡麵好了。',
    '網咖的鍵盤空白鍵很大聲，我每按一次全場都知道我在攻擊。',
    '在網咖遇到同學，他在打天堂，我也在打天堂，我們假裝不認識。',
    '我的網咖點數比我的天幣還少。',
    '剛剛去網咖櫃台買點數，老闆問要幾點，我說要能打到王出來。',
    '網咖隔壁的阿伯在玩踩地雷，玩得比我們打天堂還認真。',
    '在網咖最怕的就是背後有人說「借看一下」。',
    '我的帳號在網咖被盜過，現在連打密碼都用手遮著。',
    '有人在網咖用麥克風開團，聲音大到整間都在聽他指揮。',
    '剛剛老闆把冷氣關掉，大家一起流汗打攻城，氣氛超熱血。',
    '網咖的耳機線被扯斷了，我現在只能看字。',
    '我發現網咖最受歡迎的不是遊戲，是飲料機的冰紅茶。',
    '我在網咖交到的朋友，比在學校交到的還多。',
    '網咖的電腦開機要五分鐘，我先開天堂再去買飲料。',
    '今天網咖人好少，大家應該都在家打攻城吧。',
    '我坐的位置後面就是櫃台，老闆一直在看我打王，好有壓力。',
    '剛剛有人在網咖玩到睡著，角色被怪打死，他醒來還繼續玩。',
    '網咖的滑鼠墊上面有一層油，我的游標會自己滑走。',
    '有沒有人跟我一樣，網咖跟家裡的電腦設定不一樣，一直按錯快捷鍵。',
    '網咖老闆剛剛幫我修好電腦，我決定送他一瓶紅水表示感謝。',
    '剛剛有人在網咖問：「天堂可以存檔嗎？」全場沉默。',
    '我在網咖待太久，回家我媽以為我去當兵。',
    '我把網咖當成第二個家，老闆把我當成第二個兒子在念。',
    '網咖今天在辦活動，打贏老闆送一小時，我輸了三次。',
    '剛剛停電五秒，回來的時候我已經在村莊重生了。',
    '在網咖最怕的聲音是「嗶」一聲，那是點數用完的聲音。',
    '有人知道網咖的電腦為什麼都裝一堆奇怪的工具列嗎？',
    '我在網咖看到一個人打天堂打到哭，原來是他的武器爆了。',
    '網咖的阿姨很好，看到我沒吃飯會塞一顆茶葉蛋給我。',
    '我跟朋友約在網咖，結果他去另一間，我們各自打了一晚上。',
    '網咖的電腦桌面上有一堆前一個人沒關的視窗，好可怕。',
    '我在網咖把作業寫完了，用天堂的對話框打的。',
    '剛剛網咖有人放鞭炮慶祝攻城成功，被老闆趕出去。',
    '我在網咖的位置旁邊就是飲水機，喝水比喝紅水還方便。',
    '網咖的螢幕太小，我的角色跟怪物擠在一起分不清楚。',
    '我在網咖的時候最專心，在學校的時候最想睡。',
    '剛剛網咖的電腦自己重開機，我差點把鍵盤吃下去。',
    '網咖的燈突然全亮，原來是警察臨檢，大家都在找身分證。',
    '我在網咖遇過最扯的事，是有人帶枕頭來包夜。',
    '網咖的老闆說他以前也是血盟盟主，現在只能看我們打。',
    '有人在網咖的電腦上留言「此機打寶運差」，我不信邪，結果真的。',
    '網咖的鍵盤少了一個 Q，我所有的快捷鍵都要重設。',
    '我在網咖待了一整天，出門發現天已經黑了兩次。',
    '剛剛有人在網咖喊「誰有多的瞬移卷」，現實中的人都轉頭看他。',
    '網咖今天特價，三小時只要五十元，我把整個週末都賣給它了。',
    '網咖的位子貼著「請勿占位」，我的外套已經占了三個小時。',
    '剛剛在網咖看到有人在抄攻略，筆記本寫得比我國文課本還滿。',
    '老闆你那台印表機可以借印一下血盟名單嗎。',
    '我在網咖認識一個高手，他說他練到現在還沒換過武器。',
    '在網咖遇到停電，最慘的不是斷線，是剛衝裝衝到一半。',
    '網咖的電腦都設定好自動登出，我上個廁所回來要重新登入。',
    '我發現網咖最吵的不是遊戲，是那些在喊「快點補我」的人。',
    '網咖今天爆滿，我只能坐在門口那台會吹到熱風的電腦。'
  ],
  pairs: [
    ['老闆，這台電腦為什麼一直當？', '因為你一直在打火龍窟，它太熱了。'],
    ['誰在網咖偷吃我的雞排？', '它在召喚我，我只是回應牠的呼喚。'],
    ['我點數用完了，誰可以借我十分鐘？', '十分鐘的利息是一瓶白水。'],
    ['你在哪間網咖？我去找你 PK。', '你來啊，我坐的位置後面就是老闆。'],
    ['網咖的耳機為什麼都有怪味？', '那是前一位勇者的汗水，請尊重。'],
    ['我家沒網路，只好來網咖練功。', '我家有網路，但我媽有拔網路線的技能。'],
    ['老闆說包夜送泡麵耶。', '上次送的是過期三天的那種。'],
    ['剛剛誰在網咖大喊我的名字？', '是你媽，她在門口。'],
    ['網咖的電腦可以裝外掛嗎？', '可以，裝了老闆就會親自幫你登出。'],
    ['我在網咖打到天亮，好有成就感。', '我在網咖打到天亮，然後被教官抓到。'],
    ['有人要一起包夜嗎？', '包夜可以，包我的泡麵錢不行。'],
    ['網咖這台的螢幕怎麼是黃色的？', '那是懷舊濾鏡，免費提供。'],
    ['剛剛停電誰沒存到檔？', '天堂沒有存檔啦，你在說什麼。'],
    ['老闆，我的帳號怎麼登不進去？', '你打的是我家 wifi 的密碼。'],
    ['你們網咖有沒有人在賣天幣？', '有，但價格比雞排還貴。'],
    ['我坐的位子剛剛有人哭過。', '應該是衝裝爆掉的那位，請節哀。'],
    ['網咖今天怎麼這麼安靜？', '因為大家都在等王重生，沒人敢說話。'],
    ['為什麼網咖的椅子都會轉？', '方便你轉身躲避老闆的視線。'],
    ['我想在網咖開一個血盟聚會。', '可以啊，費用從每個人的點數扣。'],
    ['老闆說他以前是攻城高手。', '那他為什麼現在在顧網咖？']
  ],
  stories: [
    ['說個網咖的故事。', '有一次我包夜打到凌晨，旁邊的人突然站起來大喊「出了！」', '全網咖的人都圍過去看，以為他打到什麼神裝。', '結果他打到的是一張普通的瞬移卷軸，他只是太久沒掉東西了。'],
    ['我以前在網咖認識一個阿伯。', '他每天早上八點就來，打到晚上八點才走，比上班還準時。', '有一天他沒來，大家都很擔心。', '隔天他來了，說昨天是他孫子生日，他把帳號借孫子練了一天。'],
    ['講一個我被網咖老闆救的故事。', '那天我衝 +8 的武器，手一直在抖，不敢按下去。', '老闆走過來說：「怕什麼，爆了請你喝飲料。」', '我按了，爆了，他真的請我喝了一杯冬瓜茶，那是我喝過最苦的冬瓜茶。'],
    ['我在網咖遇過最感人的事。', '有個小朋友的點數用完了，可是他的血盟在攻城。', '旁邊幾個不認識的大哥一人出十塊幫他加點數。', '後來那個小朋友的血盟贏了，他整個網咖跑一圈跟大家道謝。'],
    ['以前網咖有一台電腦特別快。', '大家都搶著坐，每天早上門一開就有人衝過去。', '後來老闆在上面貼了一張紙：「本機限攻城使用」。', '結果攻城那天，整間網咖的人都說自己在攻城。']
  ],
  songs: [
    '♪網咖的燈～照著我的臉～包夜包到～天又亮一遍～♪',
    '♪泡麵泡麵～三分鐘好了～我的王呢～還要再等一下～♪',
    '♪點數點數～快要用完了～老闆老闆～拜託再給一點～♪',
    '♪我坐在十七號機～它當機的次數比我死的次數還多～♪',
    '♪網咖的冷氣～吹得我好冷～可是攻城的心～永遠那麼熱～♪',
    '♪啦啦啦～我的滑鼠滾輪壞了～往上滑往下滑～回卷都按不到～♪',
    '♪老闆你別看我～我真的在寫作業～只是作業的名字～叫做天堂～♪',
    '♪雞排雞排～你是我的寶～比+9的武器～還要好～♪',
    '（哼著自己亂編的調）♪包夜一晚～回家一頓罵～可是我的騎士～又升了一級啦～♪',
    '♪鍵盤喀喀喀～滑鼠點點點～我的人生～都在這台電腦前面～♪',
    '♪今天的網咖～特別擠～可是我的位子～永遠留在這裡～♪',
    '♪斷線斷線～你為什麼又斷線～我的王我的寶～都在螢幕的另一邊～♪',
    '♪冰紅茶一杯～十塊錢～打王打到～忘記時間～♪',
    '♪老闆老闆～你也來打一場～我們一起～衝去龍之谷～♪',
    '♪耳機只有一邊響～我的世界只剩一半～可是另一半～還是在打怪～♪'
  ]
};

(window.AFK_WC_DATA = window.AFK_WC_DATA || [])[1] = {
  name: '攻城血盟嗆聲',
  lines: [
    '今晚攻城誰要來？我們盟缺坦缺補缺腦。',
    '我們血盟招人，條件很簡單：會上線、會說話、會跑。',
    '剛剛那個盟主喊宣戰，結果攻城時間到了他還在睡覺。',
    '肯特城城主每次都說要減稅，最後都減到自己的口袋。',
    '奇岩城今晚誰打？我負責在城門口哭。',
    '攻城的時候最怕的不是敵人，是自己人誤點把城門打掉。',
    '有沒有人要組隊去奪城？輸了算我的，贏了算你的。',
    '我們盟主說今晚一定要拿下城堡，然後他就斷線了。',
    '宣戰訊息一出來，頻道瞬間變成辯論大會。',
    '攻城最好笑的是，兩邊都說自己是正義的一方。',
    '我們盟人數不多，但是嘴砲的火力全伺服器第一。',
    '剛剛有個盟在頻道喊要清場，結果被一個法師清掉了。',
    '攻城前大家都很勇，攻城後大家都在村莊補血。',
    '我們盟規第一條：攻城不准偷懶。第二條：輸了不准怪盟主。',
    '有人說我們盟是廢物盟，我們只是比較擅長撤退。',
    '城門被打掉的那一刻，全盟的人都在頻道打一排驚嘆號。',
    '盟主說攻城要準時，結果他自己遲到半小時說網咖排隊。',
    '剛剛有人在城門口擺攤賣紅水，攻城的人都去買了。',
    '我們盟的口號是：打不過就加入，加入了也打不過。',
    '攻城的時候誰在亂放火牢？把自己人燒成一排烤肉。',
    '昨天攻城輸了，盟主說是因為天氣不好。',
    '有人要轉盟嗎？我們盟福利超好，每天都有人發紅水。',
    '那個紅名的又在說話之島殺新手了，有人要去處理一下嗎？',
    '我們盟最強的不是盟主，是那個每次都準時上線的補師。',
    '奇岩城的守城方今天全員上線，看來是真的怕了。',
    '攻城時最怕聽到的一句話：「守護塔快爆了！」',
    '剛剛有人在頻道喊單挑，結果帶了一整盟的人去。',
    '我們盟主的武器是+9的，可是他的判斷力是+0的。',
    '攻城戰報：我們打掉了三座守護塔，和自己盟友的一座帳篷。',
    '大家冷靜，攻城只是遊戲，輸了明天再打回來。',
    '剛剛那個盟主說要和平，下一秒就宣戰了，翻臉比翻書還快。',
    '有人知道海音城今天誰在守嗎？我想去參觀一下。',
    '我們盟的人都很佛系，攻城的時候大家都在打坐。',
    '攻城之前先吃飯，打到一半餓了只能喝紅水撐著。',
    '那個說要洗我們盟的人，現在在哪裡？出來單挑啊。',
    '我們盟主打字很慢，等他下指令城都已經被打下來了。',
    '攻城最熱血的是喊口號，最累的是跑回去拿裝備。',
    '剛剛有人在攻城區迷路，跑到敵人的城堡裡面去了。',
    '城主說今天開放城堡參觀，結果大家都在搶他的寶箱。',
    '我們盟的紀律很嚴格，遲到的人要負責買全盟的紅水。',
    '攻城輸了不可怕，可怕的是盟主開始發表感言。',
    '剛剛那個紅名法師說他是正義的，我看他的名字顏色不太同意。',
    '有沒有人跟我一樣，攻城的時候都在後面撿東西？',
    '我們盟最近在研究新戰術：大家一起衝，誰死了算誰的。',
    '攻城的時候網路延遲，我的角色在城門口跳舞跳了十秒。',
    '那個盟每次都說要來打我們，然後每次都說下次。',
    '剛剛有人在頻道公布我們盟的戰術，原來是我們自己人。',
    '攻城勝利的那一刻，全盟的人都在打「GG」。',
    '我們盟主說要招收高手，結果招到的都是嘴砲高手。',
    '剛剛有人在城牆上掛機，被當成守護塔打了半小時。',
    '我們盟的口號又改了：今天不打城，明天也不打。',
    '攻城的時候最好用的技能，叫做「快跑」。',
    '剛剛那個盟在頻道說我們偷襲，我們只是剛好路過。',
    '我們盟有一個人專門負責在頻道罵人，其他人專心打。',
    '攻城的時候我的手機一直響，原來是我媽在問我吃飯了沒。',
    '那個盟主每次都喊「衝啊」，然後自己站在最後面。',
    '我們盟最近人很少，攻城的時候只能派一個人去插旗。',
    '剛剛有人在攻城區開商店，賣「攻城必勝符」，其實是白紙。',
    '城堡被打下來的時候，城主在頻道說：「我只是借你們玩一下。」',
    '我們盟主的名言：「輸了不要緊，重要的是我們輸得很帥。」',
    '有人要去打紅名的嗎？聽說他身上有一把好武器。',
    '剛剛那個紅名被正義的人追了三張地圖。',
    '攻城的時候最怕斷線，回來的時候城已經換人了。',
    '我們盟主今天在頻道發誓要拿城，明天應該會發誓要退休。',
    '剛剛有人說我們盟是殭屍盟，因為我們一直死一直復活。',
    '攻城前一晚，全盟的人都在衝裝，攻城當天一半的人裝備都爆了。',
    '我們盟最強的戰術：讓敵人笑到忘記打我們。',
    '那個盟每次攻城都帶一堆小號，看起來人很多，其實都是同一個人。',
    '攻城的時候我負責補血，可是我自己的血都快沒了。',
    '我們盟主說他打字太慢，所以改用語音，結果他的麥克風壞了。',
    '剛剛有人在攻城區撿到一把武器，原來是敵方盟主的。',
    '城主今天心情很好，宣布全城的人都可以免費進城堡參觀。',
    '我們盟的人都很有禮貌，殺人之前都會先說「不好意思」。',
    '攻城輸了以後，我們盟開了一場檢討會，檢討了三小時，結論是下次再說。',
    '那個說要洗頻道的人，現在在洗什麼？洗碗嗎？',
    '我們盟主每次都說最後一次攻城，已經說了二十次了。',
    '剛剛有人在頻道說他一個人打下了一座城，大家都在問他吃了什麼。',
    '攻城的時候我們盟的人都穿一樣的衣服，結果打成一團分不清楚誰是誰。',
    '那個盟的人很團結，連退盟都一起退。',
    '我們盟的補師很厲害，可以一邊補血一邊罵人。',
    '剛剛有人說要拿我們的城，我們的城說牠不想被拿。',
    '攻城的時候誰把城門打開的？給我出來負責。',
    '我們盟主今天的宣戰文寫了三百字，對方只回了一個字：「好」。',
    '剛剛那個紅名說他要改過自新，下一秒又殺了一個新手。',
    '攻城最痛苦的不是輸，是打了三小時對方只來了兩個人。',
    '我們盟的人都很老實，被打了只會說「好痛」。',
    '剛剛有個盟說他們是全伺服器最強的，然後被我們盟的新手打敗了。',
    '攻城的時候網咖的人都在幫我加油，老闆還幫我開了冷氣。',
    '那個盟主說他要退休，然後隔天又開了一個新盟。',
    '我們盟的攻城計畫書寫了十頁，實際執行的只有第一頁。',
    '剛剛有人在頻道說要單挑我們盟主，我們盟主說他今天身體不舒服。',
    '攻城的時候最可靠的不是盟友，是你包包裡的回卷。',
    '那個盟的口號是「團結就是力量」，可是他們的力量都用在吵架。',
    '我們盟主說贏了請全盟吃雞排，大家打得特別認真。',
    '剛剛有個新手問攻城要準備什麼，我說準備好被打死。',
    '城主的寶箱裡只有一張紙條：「下次再來」。',
    '我們盟的戰術板上寫著：「先衝，再說」。',
    '攻城的時候有人在城牆上釣魚，說是在等敵人上鉤。',
    '剛剛那個盟的盟主跟我們盟主私訊吵架，吵到最後變成朋友。'
  ],
  pairs: [
    ['你們盟今晚還敢來攻城嗎？', '我們不是不敢，是怕你們輸了又哭。'],
    ['你那把武器是撿來的吧？', '撿的也比你衝爆的強。'],
    ['你們盟主是不是在睡覺？', '他在夢裡已經拿下三座城了。'],
    ['你一個法師也敢來城門口？', '我來幫你們放火，不用謝。'],
    ['昨天是誰在背後偷打我？', '是正義，正義從來不需要從正面來。'],
    ['你們盟人好少喔。', '少才好，分寶的時候不用排隊。'],
    ['城主大人今天心情好嗎？', '本來很好，看到你們之後就不好了。'],
    ['你敢單挑嗎？', '敢啊，我單挑你們全盟。'],
    ['你們盟是不是又輸了？', '我們是戰略性撤退，不懂不要亂說。'],
    ['你的裝備好爛喔。', '我的裝備爛，可是我的嘴不爛。'],
    ['你們盟主講話好大聲。', '他只是想讓敵人聽得清楚一點。'],
    ['你知道我是誰嗎？', '知道，昨天被我打回村的那位。'],
    ['我們盟今天要拿下你們的城！', '好啊，我們先去吃個宵夜，等你們。'],
    ['紅名的那個，你給我站住！', '我站住你也打不過我啊。'],
    ['你們盟的補師怎麼都不補我？', '因為你上次罵她，她說要讓你好好反省。'],
    ['城門快破了，大家快回來守！', '我在網咖買飲料，再等我五分鐘。'],
    ['你們是不是用外掛？', '我們用的是團隊精神，你們沒有。'],
    ['下次攻城我們一定贏。', '這句話我聽了三年了。'],
    ['你們盟主是女生嗎？', '是男生，但他說話比女生還溫柔。'],
    ['我要退盟！', '退了就不能回來喔，我們的紅水也不會再分你了。']
  ],
  stories: [
    ['講一個攻城的故事。', '那年我們盟只有十二個人，對方有四十個。', '盟主說：「我們不用贏，只要讓他們記住我們。」', '最後我們輸了，但是對方盟主在頻道說他打得很累，這就夠了。'],
    ['我遇過最好笑的攻城。', '兩個盟同時宣戰同一座城，結果在城門口遇到。', '兩邊盟主吵了半小時誰先來的。', '吵完攻城時間已經結束了，城主在城牆上看戲看得很開心。'],
    ['以前有個紅名法師很有名。', '他每天都在說話之島殺新手，大家都很怕他。', '有一天一群新手組隊去找他，把他打回村莊。', '從那天起，那群新手就成了伺服器最團結的血盟。'],
    ['我們盟主是一個很神奇的人。', '他每次攻城都會準備一篇很長的演講。', '演講完大家都很感動，然後一起衝出去被打死。', '可是隔天大家還是會準時上線，因為想聽他的下一篇演講。'],
    ['我記得有一次守城。', '我們只剩三個人，守護塔都快沒了。', '突然網咖老闆在現實中大喊：「我也來幫忙！」', '原來他也在玩，他的騎士衝進來，我們守住了。']
  ],
  songs: [
    '♪攻城攻城～衝衝衝～城門一破～大家都成功～♪',
    '♪我是盟主～我最大～可是攻城的時候～我在家～♪',
    '♪城牆高高～守護塔亮～我們的血盟～永遠不投降～♪',
    '♪紅名紅名～你別跑～正義的刀～已經在磨了～♪',
    '♪宣戰書寫了～三百字～對方只回～一個好字～♪',
    '♪補師補師～拜託補我～我願意請你～吃一碗麵～♪',
    '（用攻城口號的調子亂唱）♪輸了不要緊～帥最重要～明天再來～我們還在～♪',
    '♪城主城主～寶箱借我看～裡面有什麼～讓我開一開～♪',
    '♪我們盟人少～可是嘴巴很多～打不贏的時候～就用罵的～♪',
    '♪城門開開～快點進來～我們準備了～熱騰騰的火牢～♪',
    '♪回卷一按～回到村莊～攻城的痛～留給明天想～♪',
    '♪血盟的旗子～在風中飄～我們的盟主～在網咖睡著～♪',
    '♪單挑單挑～你敢不敢～我帶一整盟～跟你單挑～♪',
    '♪守城的夜～好漫長～守護塔的光～照著我的臉龐～♪',
    '♪今天的城～是我們的～明天的城～是誰的都可以～♪'
  ]
};

}catch(e){try{console.error("[pack] afk-worldchat-data1.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-worldchat-data2.js */
/* afk-worldchat-data2.js — 世界頻道擴充對話（區塊 2：打寶衝裝交易／區塊 3：冷笑話諧音梗）全部原創。 */
(window.AFK_WC_DATA = window.AFK_WC_DATA || [])[2] = {
  name: '打寶衝裝交易',
  lines: [
    '剛剛衝 +7 爆了，我決定今天不再碰卷軸。',
    '出一把 +6 的骰子匕首，價格好談，不要問我為什麼不衝。',
    '收祝福的對武器施法的卷軸，價錢好說，人在奇岩。',
    '有人知道現在紅水一瓶多少嗎？我覺得又漲了。',
    '剛剛有人說他連續衝了五次都成功，我不信。',
    '我的武器 +8，我不敢再衝了，就讓它當傳家寶。',
    '黑市今天又上架了一把好劍，可惜我只有三百塊。',
    '交易前請先確認，上次有人用 +0 冒充 +7 騙我。',
    '衝裝的秘訣：選一個好時辰，洗手，深呼吸，然後爆掉。',
    '我打了一整晚的王，掉了一瓶紅水。',
    '有人要收屍體嗎？我是說，有人要收我剛爆掉的裝備殘骸嗎？',
    '我的運氣都用在衝裝上了，所以考試都考不好。',
    '剛剛黑市有人賣金卡，我看了一下價格，決定回去繼續打怪。',
    '交易請找有名字的人，不要找名字是一串亂碼的。',
    '我把全部家當拿去衝裝，現在只剩一套新手裝。',
    '有人知道哪裡掉變形控制戒指嗎？我找了三天。',
    '出清背包，所有東西一律半價，只要你肯來拿。',
    '剛剛我在說話之島撿到一把匕首，原來是新手掉的。',
    '衝裝衝到手軟，結果一件都沒成功，我的手是不是有詛咒。',
    '收 +5 武官護鎧，有的密我，價格比黑市好。',
    '有人在賣假的祝福卷軸，大家交易要小心。',
    '我的背包裡有一百張瞬移卷軸，但是我捨不得用。',
    '打寶的時候最怕的是背包滿了，好東西掉在地上撿不起來。',
    '剛剛有人說他打到遺物了，全頻道都在恭喜他。',
    '衝 +9 前我先去廟裡拜拜，結果還是爆了，神明可能不玩天堂。',
    '我的龍鑽都拿去找遺物了，現在窮到只能喝白水。',
    '出售：一顆破碎的心，因為我的 +8 剛剛爆了。',
    '收：一個好運氣，價格隨便開。',
    '有人知道怎麼把 +0 衝到 +10 不爆嗎？我付錢學。',
    '我打寶打了三個月，掉最好的東西是一張普卡。',
    '有沒有人要合買一把武器？我出一半，你出一半，我用一半的時間。',
    '剛剛黑市的老闆看到我就把好東西收起來了。',
    '交易的時候不要急，看清楚強化值，+6 跟 +9 差很多。',
    '我的倉庫裡都是捨不得賣的垃圾。',
    '有人收卡片嗎？我有一疊普卡，可以換一碗泡麵就好。',
    '衝裝成功的那一刻，我在網咖大叫，老闆以為我中樂透。',
    '剛剛有人用祝福卷軸一次跳了三級，我嫉妒到不行。',
    '我把武器衝到 +7 就收手了，做人要知足。',
    '收購的 NPC 又來了，可惜他要的東西我都沒有。',
    '打寶最開心的不是掉寶，是掉寶的時候旁邊沒人。',
    '我的武器名字太長了，因為前面一堆祝福遠古屬性。',
    '有人知道遺物要怎麼弄比較快嗎？我已經打了一個禮拜。',
    '剛剛跟人交易，他給我的是詛咒的卷軸，我差點哭出來。',
    '我決定以後衝裝前先存檔，喔對，天堂不能存檔。',
    '收：+10 以上的武器，用龍鑽收，有的密我。',
    '黑市的東西越來越貴，我的錢包越來越薄。',
    '打寶的時候我都會帶一瓶綠水，跑得比較快，撿得比較多。',
    '有人在賣天幣，一百萬換一頓麥當勞。',
    '我的盔甲 +4 了，下一步要不要衝，我已經想了三天。',
    '剛剛我衝了一個飾品，一次就成功，我是不是要去買彩券。',
    '有人要跟我交換卡片嗎？我缺一張銀卡就集滿了。',
    '交易的時候被騙了，現在我只相信盟友。',
    '我打王掉了一個寶箱，打開裡面是另一個寶箱。',
    '剛剛有人說他的武器是 +15，我請他截圖，他就下線了。',
    '我的背包整理了三次，還是一樣亂。',
    '出：各種藥水，收：各種好運。',
    '衝裝衝到最後，我發現最強的武器是放棄。',
    '剛剛我把一件裝備賣給 NPC，賣完才發現它是祝福的。',
    '有人知道收購 NPC 什麼時候會換東西嗎？我等了好久。',
    '打寶的時候最討厭的是，好東西都掉在怪物堆裡。',
    '我把所有的運氣都用在抽卡上，結果抽到一堆普卡。',
    '剛剛有人在頻道炫耀他的 +9，我默默把我的 +5 收起來。',
    '交易的時候要記得確認數量，上次有人給我一瓶紅水說是一百瓶。',
    '我的倉庫滿了，背包也滿了，我的心也滿了，都是垃圾。',
    '收：龜裂之核，價格好談，有的快密。',
    '打寶打到天亮，掉了一堆材料，可是我不會做東西。',
    '我的武器爆了以後，我改用拳頭打怪，效果其實還不錯。',
    '剛剛黑市上架了一件我找很久的裝備，可是我的錢不夠。',
    '有人知道怎麼把卡片變成龍鑽嗎？聽說收購 NPC 有收。',
    '衝裝的時候我都閉著眼睛按，這樣爆了比較不會難過。',
    '我的盟友說他從來不衝裝，所以他的裝備都是 +0，但是都還在。',
    '剛剛有人送我一把武器，說是爆剩的，我很感動。',
    '交易請在安全區進行，上次有人在野外交易被紅名搶了。',
    '我打了三天的王，終於掉了一個戒指，結果是我已經有的。',
    '有人要收我的盾牌嗎？它擋過很多刀，很有經驗。',
    '衝裝的機率是假的，我的人生才是真的。',
    '剛剛我在想，如果天堂的機率跟考試一樣，我早就 +15 了。',
    '收購 NPC 說要收 +7 的，我手上只有 +9 的，算了還是賣吧。',
    '打寶的時候，我都會跟怪物說：拜託掉一點好東西。',
    '我的錢都花在紅水上了，因為我很容易死。',
    '有人知道遺物可以合成嗎？聽說以後可以 +1。',
    '剛剛我撿到一張金卡，我以為我在做夢，結果是普卡反光。',
    '交易的時候我都會說「謝謝老闆」，這樣比較不會被騙。',
    '我把裝備賣了換紅水，換了紅水去打王，打了王掉裝備，人生就是一個循環。',
    '衝裝衝到一半網咖停電，我到現在都不知道有沒有成功。',
    '剛剛有人在頻道問「這個值多少錢」，結果沒說是什麼東西。',
    '收：一個願意陪我打寶的朋友，薪水是平分掉寶。',
    '我的武器是 +6，安定值是 6，所以我一直不敢再按。',
    '剛剛黑市的老闆跟我說：「年輕人，衝裝要量力而為。」',
    '打寶最痛苦的不是沒掉，是掉了你不能用的職業裝。',
    '有人要買我的帳號嗎？開玩笑的，我捨不得。',
    '我的龍鑽數量比我的朋友數量還多。',
    '剛剛我把一件 +9 的裝備當成 +0 賣掉了，我需要冷靜一下。',
    '衝裝前我都會先跟武器說對不起，以防萬一。',
    '收購的 NPC 都很挑，可是他們給的錢真的很多。',
    '打寶打到眼睛花，看到什麼都覺得是寶。',
    '有人知道哪裡可以打到 8 級以上的法術書嗎？聽說龍鑽收得很高。'
  ],
  pairs: [
    ['你的 +9 是怎麼衝的？', '先爆三把 +8，第四把就成功了，很簡單。'],
    ['這把武器賣多少？', '對你的話，算你兩倍價。'],
    ['我剛剛衝成功了！', '恭喜，記得截圖，不然沒人信。'],
    ['有人收卡片嗎？', '有，收購 NPC 用龍鑽收，比賣黑市好多了。'],
    ['你的武器怎麼不見了？', '它去了一個更好的地方，叫做爆裝天堂。'],
    ['交易嗎？我給你一百萬。', '一百萬天幣還是一百萬冥紙？'],
    ['你背包怎麼那麼多垃圾？', '那不是垃圾，那是我的回憶。'],
    ['你相信衝裝有技巧嗎？', '我相信，技巧就是不要衝。'],
    ['你剛剛賣掉的是祝福的耶！', '……我可以假裝沒聽到嗎？'],
    ['黑市的價格怎麼又漲了？', '因為你看起來很有錢。'],
    ['你打王掉了什麼？', '掉了一條命跟一堆面子。'],
    ['可以借我一張卷軸嗎？', '可以，爆了不要怪我。'],
    ['這件裝備是真的 +7 嗎？', '你可以拿去收購 NPC 那邊驗一下。'],
    ['我要把全部家當拿去衝！', '那你先把網咖的點數存好，等一下會需要哭的時間。'],
    ['你為什麼都不衝裝？', '因為我的裝備是我老婆，不能冒險。'],
    ['有人要合買遺物嗎？', '合買可以，可是誰要穿？'],
    ['我剛剛撿到一張金卡！', '恭喜，記得拿去龍鑽收購，一千顆耶。'],
    ['你的裝備好閃喔。', '因為是借來的，要還的。'],
    ['你知道哪裡打得到好東西嗎？', '知道，在別人的背包裡。'],
    ['我的 +8 爆了……', '節哀，下一把會更好的。']
  ],
  stories: [
    ['說一個衝裝的故事。', '我有一個朋友，他把一把武器從 +0 衝到 +9，一次都沒爆。', '他很得意，說要衝到 +10 給大家看。', '按下去的那一刻，他的武器發出強烈的銀光，然後就消失了，他到現在還在用那把武器的名字當暱稱。'],
    ['我被騙過一次。', '有人說要用一千萬跟我買一把 +7 的劍。', '交易的時候他放了一千萬，我放了劍，按下確認的那一刻他把錢改成一千。', '從那天起，我交易都會看三遍數字。'],
    ['講一個打寶的奇蹟。', '有一天我在打一隻很弱的怪，打了一整個下午。', '傍晚的時候，牠掉了一張金卡。', '我把那張卡供在倉庫裡，每次登入都會去看它一眼。'],
    ['以前黑市有一個傳說。', '據說每天凌晨三點，黑市會上架一件神裝。', '很多人熬夜等，可是從來沒有人看到。', '後來有人發現，那個傳說是黑市老闆自己放的，為了讓大家熬夜買東西。'],
    ['我爸以前也玩天堂。', '他說他那個年代衝裝要去廟裡求籤。', '我問他準不準，他說求到上上籤那次，他的武器爆了。', '他說從那天起，他就不信神，只信運氣。']
  ],
  songs: [
    '♪衝衝衝～衝裝衝衝衝～成功的時候～我是英雄～♪',
    '♪爆爆爆～我的武器又爆了～銀色的光～帶走了它～♪',
    '（把情歌裡的愛都唱成錢）♪錢錢錢～我的天幣在哪裡～打了一整晚～只有幾個硬幣～♪',
    '♪卷軸一張～兩張～三張～我的武器～還是一樣～♪',
    '♪黑市黑市～你好貴～我的錢包～在流眼淚～♪',
    '♪金卡金卡～快出來～我等了你～一整年～♪',
    '♪+7 +8 +9～我的心跳～越來越快～拜託不要爆～♪',
    '♪收購收購～龍鑽收購～我的卡片～變成財富～♪',
    '♪打寶打寶～打到天亮～掉了一堆～不能用的裝～♪',
    '♪祝福卷軸～跳三級～我的運氣～今天特別好～♪',
    '♪倉庫滿了～背包滿了～我的心～也被垃圾塞滿了～♪',
    '♪遺物遺物～你在哪～我找了三天～還是沒有找到它～♪',
    '♪衝裝之前～先拜拜～神明說～你自己保重吧～♪',
    '♪交易交易～看清楚～不然你的寶～就變成別人的～♪',
    '♪我的武器～是我的命～可是它～比我更容易死～♪'
  ]
};

(window.AFK_WC_DATA = window.AFK_WC_DATA || [])[3] = {
  name: '冷笑話諧音梗',
  lines: [
    '為什麼騎士都不怕冷？因為他們都有「盔」暖。',
    '法師最討厭什麼水果？「沒」果，因為沒魔了。',
    '妖精射箭都很準，因為她們從小就「精」準。',
    '黑暗妖精為什麼不交朋友？因為他們很「暗」靜。',
    '王族為什麼都很有錢？因為他們有「王」牌。',
    '紅水為什麼是紅的？因為它很「害羞」。',
    '綠水喝了會跑很快，因為它「綠」燈。',
    '瞬移卷軸最怕什麼？怕被「卷」進去。',
    '回卷為什麼叫回卷？因為它會「回」你家。',
    '怪物為什麼都站在原地？因為牠們在「等」級。',
    '我昨天夢到我變成史萊姆，醒來發現只是被子太軟。',
    '古魯丁的居民最喜歡什麼運動？「古」爾夫球。',
    '說話之島為什麼叫說話之島？因為島上的人都很愛聊天。',
    '火龍窟的火龍為什麼不感冒？因為牠一直在「發燒」。',
    '騎士的馬為什麼跑不快？因為它是「騎」士的馬，不是「快」士的馬。',
    '為什麼盟主都很累？因為他們要「盟」著頭做事。',
    '傲慢之塔為什麼那麼高？因為它很「傲」。',
    '法師施法的時候為什麼要唸咒語？因為怕忘記。',
    '天幣為什麼叫天幣？因為它來自「天」堂。',
    '我問怪物為什麼不掉寶，牠說「沒寶」可以掉。',
    '卷軸爆了以後去哪裡？去「卷」土重來。',
    '我的武器很怕熱，因為它是「冷」兵器。',
    '紅名的人為什麼都很生氣？因為他們「紅」了眼。',
    '為什麼補師都很溫柔？因為她們「補」心。',
    '弓箭手最喜歡什麼食物？「箭」餅。',
    '史萊姆最喜歡什麼運動？跳跳跳。',
    '骷髏為什麼不去打架？因為牠沒有「膽」。',
    '殭屍為什麼走很慢？因為牠「死」氣沉沉。',
    '我昨天跟怪物講笑話，牠笑到掉了一瓶紅水。',
    '衝裝為什麼叫衝裝？因為衝完就「裝」不下去了。',
    '黑市為什麼叫黑市？因為價格黑到不行。',
    '收購 NPC 為什麼都很有錢？因為他們「收」了很多。',
    '我的角色很胖，因為他每天都在「吃」經驗。',
    '盾牌最喜歡說什麼？「擋」然啊。',
    '劍跟刀吵架，劍說：你很「鈍」。',
    '為什麼魔法書很重？因為裡面有很多「法」量。',
    '龍為什麼都住在洞裡？因為牠們很「龍」宅。',
    '我問 NPC 為什麼一直站著，他說他在「站」崗。',
    '史萊姆跟水說：我們是一家人。水說：你比較黏。',
    '我去買紅水，老闆說：要「紅」包嗎？',
    '為什麼妖精的耳朵那麼長？因為她們很會「聽」話。',
    '騎士為什麼都很老實？因為他們有「騎」士精神。',
    '法師最怕什麼？怕「魔」力用完。',
    '我的帳號為什麼叫阿明？因為我很「明」白。',
    '天堂裡最冷的地方在哪裡？在我的錢包裡。',
    '為什麼怪物都很醜？因為牠們沒有化妝。',
    '我昨天打了一隻怪，牠說：「你好兇」。',
    '回城的時候我都會說「我回來了」，雖然沒人在家。',
    '為什麼頻道都那麼吵？因為大家都很「頻」繁。',
    '我把冷笑話講給盟友聽，他說他要退盟。',
    '有一隻怪物去看醫生，醫生說：你「怪」怪的。',
    '紅水跟白水吵架，紅水說：你很「白」目。',
    '我問盟主要去哪打王，他說：「王」哪裡就去哪裡。',
    '為什麼瞬移卷軸都很貴？因為它很「瞬」間。',
    '我的角色很會跳舞，因為他是「舞」者，不是武者。',
    '史萊姆為什麼不會生氣？因為牠很「軟」。',
    '我昨天跟補師說謝謝，她說「不客氣，補你應該的」。',
    '弓箭手跟騎士說：「你的盾好大。」騎士說：「你的箭好細。」',
    '為什麼法師都戴帽子？因為怕頭「冷」掉。',
    '我去黑市買東西，老闆說：「黑」你沒商量。',
    '為什麼攻城都在晚上？因為白天大家要上班上課。',
    '我的武器叫小黑，因為它很黑，常常爆。',
    '為什麼網咖的泡麵特別好吃？因為是在打王的時候吃的。',
    '我問怪物：你為什麼不還手？牠說：我在「讓」你。',
    '龍說：我不是在噴火，我是在「火」大。',
    '為什麼騎士的盔甲都很亮？因為他們每天都在擦。',
    '我昨天跟NPC聊天，他說他已經站了三年了。',
    '黑暗妖精說：我不是黑，我是「暗」光。',
    '為什麼大家都要變身？因為原本的樣子太「平」凡。',
    '我昨天跟怪物說「對不起」，牠還是把我打死了。',
    '紅名的人為什麼要去教堂？因為想要「洗」白。',
    '為什麼經驗值那麼難升？因為它很「經」貴。',
    '我的盟友叫我「寶」，因為我都不掉寶。',
    '為什麼收購的人都喊「意者密」？因為他們很「密」切。',
    '為什麼卡片都很薄？因為牠們很「卡」。',
    '老人家都說：年輕人，衝裝要衝在「安」定值以內。',
    '我阿公說他以前打天堂都用「腳」打，因為手要拿飯。',
    '阿伯說他年輕的時候，天堂的怪物都很有禮貌。',
    '我阿嬤看我打天堂，問我那個是不是在演布袋戲。',
    '為什麼老玩家都很慢？因為他們在「回」憶。',
    '我爸說他以前練功都是用走的，沒有綠水。',
    '阿伯說：「我們那個年代，掉一瓶紅水都要開慶功宴。」',
    '老盟主說：「以前的攻城，大家都是用手打字罵人的。」',
    '我問老玩家為什麼還在玩，他說：「習慣了，戒不掉。」',
    '阿公說他以前打王，打了三天三夜，最後王自己累死了。',
    '老人家說：「年輕人不要一直衝裝，要多練功。」然後他自己衝爆了三把。',
    '我阿伯說他以前是伺服器第一騎士，可是沒人記得他的名字。',
    '老玩家說：「以前頻道很安靜，大家都在專心打怪。」',
    '阿公說：「我以前打天堂的時候，網咖一小時要四十塊。」',
    '老人家說：「以前沒有收購 NPC，東西都要自己喊。」',
    '我爸說他以前的騎士，現在還在他的舊電腦裡面。',
    '阿伯說：「年輕人，你知道什麼是真正的攻城嗎？就是一整晚不睡覺。」',
    '老盟主說他退休以後，最想念的不是城，是那些一起打城的人。',
    '我問阿公最好的裝備是什麼，他說：「是陪你一起打的朋友。」',
    '老人家都說：「天堂沒有存檔，人生也沒有。」',
    '阿伯說：「我們以前衝裝都要先洗澡，代表誠意。」',
    '我阿嬤說：「打電動可以，但是要記得吃飯。」',
    '老玩家說：「以前的新手都很有禮貌，會說請跟謝謝。」',
    '阿公最後說了一句：「玩遊戲開心最重要。」然後他就去睡了。'
  ],
  pairs: [
    ['你知道為什麼史萊姆不會游泳嗎？', '因為牠本身就是水。'],
    ['你知道騎士最怕什麼嗎？', '怕「騎」不起來。'],
    ['為什麼法師都很瘦？', '因為他們都在「減」魔。'],
    ['你知道紅水為什麼那麼好喝嗎？', '因為它是用經驗值泡的。'],
    ['你講的笑話好冷。', '對啊，我是冰系法師。'],
    ['為什麼你的角色叫「冷笑話王」？', '因為我說的笑話讓怪物都凍住了。'],
    ['你知道什麼東西越衝越少嗎？', '我的武器。'],
    ['你知道為什麼怪物都不笑嗎？', '因為牠們聽不懂我們的梗。'],
    ['你好像很閒。', '我在等王重生，順便等你笑。'],
    ['講一個好笑的。', '我的 +9 武器。'],
    ['你知道哪個職業最會唱歌嗎？', '妖精，因為她們有「精」靈的聲音。'],
    ['為什麼你一直講冷笑話？', '因為攻城太熱了，我幫大家降溫。'],
    ['阿伯你以前很強嗎？', '我以前很強，現在是很強的回憶。'],
    ['阿公你玩幾年了？', '比你的年紀還多兩年。'],
    ['你知道什麼東西最怕冷嗎？', '我的冷笑話，因為它自己都會發抖。'],
    ['為什麼頻道上都沒人笑？', '他們在心裡笑，只是不好意思打出來。'],
    ['你的笑話可以賣錢嗎？', '可以，一則一瓶白水。'],
    ['老人家都怎麼打王？', '慢慢打，王會先睡著。'],
    ['為什麼你的笑話都那麼舊？', '因為它們是傳家寶。'],
    ['你可以停止講冷笑話嗎？', '可以，等我講完這一千則。']
  ],
  stories: [
    ['來說一個冷笑話故事。', '有一天，一隻史萊姆去網咖。', '老闆問牠要包幾小時，牠說：「包到我融化為止。」', '老闆說：「那你現在就可以走了，冷氣很強。」'],
    ['我阿公以前的故事。', '他說他年輕的時候，整個伺服器只有一把 +10 的武器。', '大家都很想看那把武器，所以那個人每天都在城鎮中間站著。', '後來那個人去上廁所，回來發現大家都在對著他的角色拍照。'],
    ['有一個騎士很喜歡講冷笑話。', '他每次打王都會跟王講笑話。', '有一次王聽了他的笑話，竟然笑到掉了一把武器。', '從此以後，全伺服器的人都在練冷笑話。'],
    ['講一個老玩家的故事。', '有個阿伯玩天堂玩了十年，從來沒有衝過裝。', '大家問他為什麼，他說：「我的武器是我老婆送的，不能爆。」', '後來他的老婆也開始玩，第一天就把那把武器衝到 +9。'],
    ['以前有一個法師很怕冷。', '他每次去冰之女王的地方都會穿三件斗篷。', '別人問他為什麼，他說：「我是火系法師，我怕冷。」', '後來他學會了冰系魔法，就再也不怕冷了，因為他自己就是冷的。']
  ],
  songs: [
    '♪冷笑話～一則一則～講到大家～都在發抖～♪',
    '♪史萊姆～跳跳跳～跳到網咖～老闆叫牠滾～♪',
    '♪紅水白水～都是水～喝了以後～都想睡～♪',
    '♪阿公阿公～你好強～以前打王～現在打蒼蠅～♪',
    '♪騎士騎士～盔甲亮亮～可是裡面～全身是傷～♪',
    '（用老歌的調子亂哼）♪想當年～我們打天堂～網咖一小時～四十塊錢啊～♪',
    '♪諧音梗～扣分扣分～可是我還是～一直說一直說～♪',
    '♪法師法師～魔力沒了～只好拿起～法杖敲怪～♪',
    '♪冷冷冷～我的笑話好冷～可是你的心～被我溫暖了～♪',
    '♪老玩家～慢慢走～他的故事～說不完～♪',
    '♪妖精的耳朵～長長～聽得到～你的冷笑話～♪',
    '♪龍說～我不是噴火～我只是～火大了～♪',
    '♪回卷回卷～帶我回家～家裡有阿嬤～煮的飯～♪',
    '♪今天的笑話～特別冷～明天的笑話～會更冷～♪',
    '♪哈哈哈～你笑了沒～沒笑的話～我再講一遍～♪'
  ]
};

}catch(e){try{console.error("[pack] afk-worldchat-data2.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-worldchat-data3.js */
/* afk-worldchat-data3.js — 世界頻道擴充對話（區塊 4：迷因亂唱夜／區塊 5：老玩家講古）全部原創。 */
(window.AFK_WC_DATA = window.AFK_WC_DATA || [])[4] = {
  name: '迷因亂唱夜',
  lines: [
    '偶今天粉開心，因為衝裝成功了 XD',
    '3Q 大大的紅水，886 我去打王了。',
    '有沒有人跟偶一樣，覺得今天的怪特別兇 orz',
    '醬子不行啦，攻城要準時啊 = =',
    '你很機車耶，搶我的怪 囧',
    '蝦米？你說 +9 要用龍鑽收？',
    '大大們好，小弟新手一枚，請多指教 m(_ _)m',
    '有人在嗎？頻道好安靜，好像只剩我一個人在打字 ...',
    '剛剛那個人打字全部用注音，我看了十分鐘才看懂。',
    'GG 了，我的武器爆了，誰來救救我 QQ',
    '樓上的你說的對，可是我就是不想聽 XD',
    '不要問，很可怕，我剛剛衝了五次。',
    '我就是這麼帥，連怪物都不敢打我（並沒有）。',
    '今天的運氣是：大凶。今天的心情是：打王。',
    '有圖有真相，沒圖我不信。',
    '頻道上的大大們，有人知道這個怎麼過嗎？謝謝 ^^',
    '推推推，這個盟主講得太好了。',
    '我只是路過，順便打個卡。',
    '這個時候就是要放一個大絕招，可是我的魔力沒了。',
    '我覺得我的角色在對我笑，可能是我太累了。',
    '可愛的妖精妹妹，可以跟我組隊嗎 ^_^',
    '人生就像衝裝，你永遠不知道下一次會不會爆。',
    '剛剛有人說我是神，我說我只是一個普通的騎士。',
    '有人在練火星文嗎？我看不懂你們在說什麼。',
    '我今天心情好，誰跟我說話我都回。',
    '大家晚安，我要去睡了，明天還要上課 zzZ',
    '我又回來了，睡不著，繼續打王。',
    '這個遊戲讓我學會了打字很快，可是錯字很多。',
    '我每次打字都會打錯，可是大家都看得懂，真是太感動了。',
    '有人跟我一樣，在頻道上打字的時候都會配表情嗎 =)',
    '我的角色叫做「天下無敵」，可是我常常死。',
    '頻道上都是高手，只有我是菜鳥 T_T',
    '樓上的大大，你的裝備好閃喔，可以借我看一下嗎？',
    '我今天打了一整天，升了一級，好感動 QQ',
    '有沒有人要一起去看夕陽？在說話之島的海邊。',
    '我覺得天堂的月亮比現實的還漂亮。',
    '剛剛有人在頻道求婚，全頻道都在起鬨。',
    '求婚成功了！恭喜他們，網路情緣萬歲。',
    '有人要結拜嗎？我們一起打天下。',
    '我跟我的網婆認識三年了，還沒見過面。',
    '網路上的愛情就像衝裝，很刺激，可是常常爆。',
    '我的網公說他是帥哥，可是他的角色是一個胖胖的矮人。',
    '有人知道怎麼在天堂裡結婚嗎？我想給她一個驚喜。',
    '我今天被分手了，原因是我打王沒有找她。',
    '剛剛那個人在頻道上唱歌，我覺得他唱得比原唱還好笑。',
    '大家一起來接龍：我今天打王，然後……',
    '……然後王跑了，我追了三張地圖。',
    '……然後我的紅水喝完了，只好回城。',
    '……然後我在城裡遇到網公，他說他也在打王。',
    '……然後我們一起去打，結果王已經被別人打掉了。',
    '這個接龍好真實，我差點哭了。',
    '有人在頻道問「這個遊戲好玩嗎」，大家都沒回，因為都在玩。',
    '我覺得頻道上最可愛的就是那些新手，什麼都問。',
    '新手：請問怎麼回城？老手：按回卷。新手：回卷是什麼？',
    '剛剛有人問我要不要加入他的盟，我說我已經有盟了，他說：「那就雙開吧」。',
    '有人知道最近流行什麼嗎？我好像跟不上了。',
    '最近流行的是：衝裝爆掉以後在頻道打一排 QQ。',
    '我今天學了一個新詞：「顆顆」，聽說是開心的意思。',
    '有人在頻道打「挖哩咧」，我笑到從椅子上掉下來。',
    '剛剛有人說「我很重要」，然後就斷線了。',
    '我覺得頻道上的人都很有才華，只是沒有用在正確的地方。',
    '有沒有人要跟我一起練歌？我們可以在頻道開演唱會。',
    '我的歌聲很好聽，可是打出來就變成一堆波浪號～～～',
    '剛剛那個人唱歌唱到一半，被王打斷了。',
    '我要點歌！我要聽那首「打王打到天亮」。',
    '這首歌是我自己寫的，叫做「我的武器又爆了」。',
    '有沒有人要合唱？我唱高音，你唱低音，王唱慘叫。',
    '剛剛有人在城門口開演唱會，敵人都停下來聽。',
    '頻道上的演唱會比攻城還熱鬧。',
    '我的偶像是那個每天都在頻道唱歌的騎士。',
    '有人知道他今天會唱什麼嗎？我好期待。',
    '他說今天要唱一首情歌，獻給他的武器。',
    '他的武器上個禮拜爆了，所以這是一首悼念的歌。',
    '好感人，我在網咖聽得眼淚都流下來了。',
    '其實我是被泡麵的辣椒辣到流眼淚的。',
    '頻道上的大家都好有趣，我好喜歡這裡。',
    '我覺得天堂最好玩的不是打怪，是跟大家聊天。',
    '如果有一天天堂關了，我最想念的會是這個頻道。',
    '不要說這麼傷感的話啦，我們都還在啊。',
    '對啊，只要大家還在，天堂就不會關。',
    '我決定今天不打王了，在頻道陪大家聊天。',
    '我也是，王每天都有，朋友不是每天都有。',
    '剛剛那句話好有哲理，我要抄下來。',
    '我把那句話設成我的簽名檔了。',
    '我的簽名檔是：「爆了就爆了，人生還是要繼續」。',
    '我的簽名檔是：「我是騎士，我不怕死，我怕沒紅水」。',
    '有人的簽名檔是：「誰偷了我的瞬移卷軸」，好真實。',
    '大家的簽名檔都好有個性，我的是空白的。',
    '空白也是一種個性，代表你很神秘。',
    '我覺得頻道上的人都很溫暖，比網咖的冷氣溫暖多了。',
    '那是因為大家都在講冷笑話，所以要互相取暖。',
    '我今天要在頻道上待到天亮，誰要陪我？',
    '我陪你，反正我也睡不著。',
    '我也陪你，我的點數還有很多。',
    '我們三個組一個「熬夜盟」好了。',
    '熬夜盟成立！盟規：不准睡覺，不准不說話。',
    '熬夜盟的第一個任務：等王重生。',
    '熬夜盟的第二個任務：吃泡麵。',
    '熬夜盟的第三個任務：在天亮的時候一起說早安。'
  ],
  pairs: [
    ['你為什麼都用注音打字？', 'ㄅㄧㄢˋ ㄉㄚˇ ㄅㄧˇ ㄐㄧㄠˋ ㄎㄨㄞˋ。'],
    ['樓上的你在說什麼？', '我也不知道，我只是想說話。'],
    ['你們聽得懂火星文嗎？', '偶粉懂，因為偶就是火星人。'],
    ['你的表情符號好多喔。', '因為我的臉在螢幕後面看不到 ^^'],
    ['可以不要一直 orz 嗎？', '不行，因為我一直在跪。'],
    ['你唱歌好難聽。', '謝謝，我練了很久。'],
    ['你會唱什麼歌？', '我只會唱一首，叫做「我的紅水又沒了」。'],
    ['有人要點歌嗎？', '我要點「安靜」這首。'],
    ['你剛剛說的那句好經典。', '我也覺得，我要申請專利。'],
    ['你是新手嗎？', '不是，我只是看起來很新。'],
    ['你的網婆是誰？', '是我的武器，我們每天在一起。'],
    ['你為什麼一直在頻道說話？', '因為王還沒重生，我很無聊。'],
    ['大大可以教我嗎？', '可以，第一課：不要叫我大大。'],
    ['熬夜對身體不好喔。', '我知道，可是王對我的心很好。'],
    ['你覺得我們的演唱會怎麼樣？', '很棒，王都被嚇跑了。'],
    ['你今天幾點睡？', '看王幾點死。'],
    ['你的簽名檔好好笑。', '那是我人生的真實寫照。'],
    ['我想加入熬夜盟！', '歡迎，先交一碗泡麵當入會費。'],
    ['XD 是什麼意思？', '就是一個人笑到眼睛瞇起來，嘴巴張很大。'],
    ['你剛剛那句是在嗆我嗎？', '沒有啦，我只是很誠實 =)']
  ],
  stories: [
    ['講一個頻道的故事。', '以前有一個人每天晚上十點都會在頻道說晚安。', '他說了一年，從來沒有斷過。', '有一天他沒有出現，隔天大家都在頻道說晚安，等他回來，他回來的時候哭了。'],
    ['我在頻道上認識的朋友。', '我們一開始只是互相嗆聲，嗆了一個月。', '後來有一次我被紅名追，他跑來救我。', '從那天起我們就變成朋友了，現在還在同一個盟。'],
    ['頻道上的求婚。', '有一個騎士在頻道上跟一個妖精求婚。', '全頻道的人都在等妖精的回答，安靜了五分鐘。', '最後妖精說：「好，可是你要先把你的 +9 武器送我。」大家都笑翻了。'],
    ['我在頻道上辦過一場演唱會。', '一開始只有我一個人在唱，大家都叫我閉嘴。', '唱到第三首的時候，有人開始跟著唱。', '唱到最後，全頻道的人都在唱，那是我玩天堂最快樂的一天。'],
    ['熬夜盟的故事。', '有一次熬夜盟的人一起等王，等到天亮王都沒出現。', '大家都很累，可是都捨不得下線。', '最後太陽出來了，大家一起在頻道說早安，然後才發現王其實早就被別人打掉了。']
  ],
  songs: [
    '（用某首經典情歌的調子，把每個「愛」都唱成「錢」）♪錢啊錢～你跑去哪裡了～我的口袋～只剩下空氣～♪',
    '（用某首經典情歌的調子，把每個「愛」都唱成「錢」）♪有錢的日子～天空都是藍的～沒錢的日子～紅水都是貴的～♪',
    '♪XD XD～我笑到眼睛瞇瞇～你的冷笑話～讓我好開心～♪',
    '♪orz orz～我跪在地上～我的武器～又不見了～♪',
    '♪熬夜熬夜～我們不睡覺～等到天亮～一起說早安～♪',
    '♪偶粉開心～偶粉快樂～因為偶的網公～送偶紅水～♪',
    '♪網路情緣～像衝裝一樣～很刺激～可是常常爆～♪',
    '♪我的簽名檔～是一首詩～寫著我的武器～和我的悲傷～♪',
    '♪頻道上的你～打字好快～我看不懂～可是我好愛～♪',
    '♪～～～～～～（打出一整排波浪號代表高音）♪',
    '♪大大大大～你好厲害～可以教我～怎麼打王嗎～♪',
    '（假裝在唱卡拉 OK）♪接下來這首～獻給我爆掉的 +8～它走得很安詳～沒有痛苦～♪',
    '♪泡麵泡麵～陪我熬夜～比網公還要～貼心～♪',
    '♪Q Q Q～我好難過～可是看到頻道～我又笑了～♪',
    '♪今晚的頻道～像一場派對～每個人都在唱～每個人都在醉～♪'
  ]
};

(window.AFK_WC_DATA = window.AFK_WC_DATA || [])[5] = {
  name: '老玩家講古',
  lines: [
    '想當年，說話之島的新手都會互相分紅水。',
    '以前的伺服器剛開的時候，大家都在古魯丁門口排隊打怪。',
    '我記得第一次看到龍的時候，整個網咖都在尖叫。',
    '以前沒有那麼多傳送，去哪裡都要用走的，走到腿軟。',
    '那時候一把 +7 的武器就可以在伺服器橫著走。',
    '以前攻城的時候，大家都會在頻道上直播戰況。',
    '我第一個角色是妖精，因為我覺得她的耳朵很可愛。',
    '那時候的網咖，一到週末就要排隊等位子。',
    '以前的盟主都很有威嚴，說一句話大家都會聽。',
    '我還記得第一次衝裝成功的感覺，比考試一百分還開心。',
    '以前的紅名很可怕，大家看到都會繞路走。',
    '那時候我們會為了一隻王，在地圖上守一整晚。',
    '以前的頻道沒有那麼多嗆聲，大家都很客氣。',
    '好啦，其實以前的嗆聲比現在還兇。',
    '我記得以前有一個盟，全盟的人都穿一樣的衣服。',
    '那時候的騙子很多，交易都要找朋友當見證人。',
    '以前的攻城，打完以後兩邊的盟主會在頻道上互相道謝。',
    '我第一次被紅名殺的時候，在網咖哭了半小時。',
    '以前的伺服器只有一隻龍，大家搶得頭破血流。',
    '那時候的寶都很少，掉一個戒指就要開慶功宴。',
    '以前我們會在說話之島的海邊開盟會，邊看夕陽邊討論攻城。',
    '我記得有一個玩家，每天都在城鎮中間幫新手補血。',
    '那時候的天幣很值錢，一百萬就可以買一把好武器。',
    '以前的網咖都很吵，大家都在喊「補我」「快跑」。',
    '我記得以前有一個人，全身都是 +0 的裝備，可是他打王都打第一。',
    '那時候大家都沒有攻略，都是自己摸索。',
    '以前的新手都很有禮貌，會跟老玩家說「前輩好」。',
    '我記得第一次加入血盟，盟主送我一把武器，我到現在還留著。',
    '以前的攻城很熱血，大家都會熬夜準備。',
    '那時候的網路很慢，打王的時候常常卡住。',
    '以前我們會用網咖的電話打給盟友，叫他們快上線。',
    '我記得有一次攻城，整個網咖的人都是同一個盟的。',
    '那時候的老闆也會一起玩，還會幫我們加點數。',
    '以前的伺服器有一個傳說，說只要在某個地方站一整晚，就會遇到神秘商人。',
    '我真的去站了一整晚，結果只遇到一隻史萊姆。',
    '以前的頻道上，大家都會分享自己的打王心得。',
    '我記得有一個高手，他打王都不用喝紅水。',
    '那時候大家都說他是外掛，後來才知道他只是很會走位。',
    '以前的血盟都會辦聚會，大家約在網咖見面。',
    '我第一次見到網路上的盟友，發現他是我的國中老師。',
    '那時候他叫我好好讀書，然後一起打了一整晚的王。',
    '以前的妖精都很漂亮，因為大家都花很多時間挑臉。',
    '我記得以前有一個騎士，他的名字叫做「永遠的守護者」。',
    '他真的守護了我們盟三年，後來他去當兵就沒回來了。',
    '聽說他退伍以後有回來看一下，可是伺服器已經變了。',
    '以前的天堂沒有那麼多系統，可是大家都玩得很開心。',
    '那時候最好的禮物，就是盟友送的一瓶紅水。',
    '我記得以前有一個人，他每天都在頻道上說笑話。',
    '他的笑話都很冷，可是大家都很喜歡聽。',
    '後來他不玩了，頻道變得好安靜。',
    '以前的伺服器開服第一天，網咖的人比過年還多。',
    '我記得那天我排了兩個小時才拿到位子。',
    '以前我們會在攻城前一起吃宵夜，吃完再一起衝。',
    '那時候的宵夜是鹽酥雞，現在的宵夜還是鹽酥雞。',
    '以前的玩家都很團結，有人被欺負，全伺服器的人都會去幫忙。',
    '我記得有一次，一個新手被騙了，大家一起湊錢幫他買回裝備。',
    '那時候我才知道，天堂最寶貴的不是寶，是人。',
    '以前的網咖都有一個角落，專門給玩天堂的人坐。',
    '那個角落的空氣裡，都是泡麵和汗水的味道。',
    '可是那是我最懷念的味道。',
    '以前我們會把截圖印出來，貼在網咖的牆上。',
    '牆上貼滿了大家打王成功的照片，像是一面榮譽牆。',
    '我記得我的照片也在上面，是我第一次打到王的那張。',
    '後來網咖倒了，那面牆也不見了。',
    '可是那些回憶都還在我的心裡。',
    '以前的伺服器有一個老玩家，大家都叫他「阿伯」。',
    '阿伯每天都會在頻道上教新手怎麼玩。',
    '他說他玩天堂是為了陪他的兒子。',
    '後來他的兒子不玩了，阿伯還是每天上線。',
    '他說他已經習慣了在這裡跟大家聊天。',
    '以前我們會在新年的時候，在城鎮中間放煙火。',
    '那時候的煙火只是一堆魔法特效，可是大家都覺得好漂亮。',
    '我記得有一年新年，全伺服器的人都在同一個地方倒數。',
    '那是我第一次覺得，網路上的人也可以這麼溫暖。',
    '以前的攻城結束以後，大家都會在頻道上打「辛苦了」。',
    '不管贏還是輸，大家都會互相說辛苦了。',
    '現在想想，那時候的我們，真的很單純。',
    '以前我們會為了一張卡片，在怪物旁邊守一整天。',
    '那時候的卡片很少，有一張普卡就可以炫耀很久。',
    '現在收購 NPC 用一百顆龍鑽收普卡，以前的我一定不敢相信。',
    '以前的我們，最大的煩惱就是網咖的點數不夠。',
    '現在的我們，最大的煩惱是沒有時間玩。',
    '可是只要有空，我還是會回來看看。',
    '因為這裡有我的青春。',
    '以前我的角色是全伺服器最弱的法師，可是我最快樂。',
    '那時候我每天都在想，明天要去哪裡打怪。',
    '現在我每天都在想，明天要去哪裡上班。',
    '有時候我會打開舊電腦，看看我以前的角色。',
    '他還站在那裡，跟以前一模一樣。',
    '只是他身邊的朋友，都已經不在了。',
    '好啦，不要那麼傷感，我們現在不是還在嗎？',
    '對啊，我們還在，天堂也還在。',
    '那我們就繼續打吧，把以前的遺憾都打回來。',
    '今晚有人要一起去打龍嗎？就像以前一樣。',
    '我去！我帶紅水，你帶勇氣。',
    '我也去！我帶泡麵，你帶回憶。',
    '那就這樣說定了，今晚十點，古魯丁門口見。',
    '老地方，老時間，老朋友。'
  ],
  pairs: [
    ['前輩，以前的天堂好玩嗎？', '好玩，因為那時候的我們很年輕。'],
    ['以前的攻城跟現在有什麼不一樣？', '以前是用手打，現在是用心打。'],
    ['阿伯，你玩多久了？', '從你還沒出生就在玩了。'],
    ['以前的網咖一小時多少錢？', '四十塊，可是那四十塊比現在的四百塊還珍貴。'],
    ['你還記得你第一把武器嗎？', '記得，它現在還在我的倉庫裡，+0，可是我捨不得賣。'],
    ['以前的盟主都很兇嗎？', '很兇，可是都很照顧我們。'],
    ['你為什麼還在玩？', '因為這裡有我的朋友，和我的青春。'],
    ['以前的紅名可怕嗎？', '可怕，可是現在想起來也有點懷念。'],
    ['以前有收購 NPC 嗎？', '沒有，以前都是自己在城鎮中間喊。'],
    ['以前的寶好打嗎？', '不好打，所以每次掉寶都很開心。'],
    ['前輩，可以跟我說一個以前的故事嗎？', '可以，可是你要先幫我買一瓶紅水。'],
    ['以前的新手也會被騙嗎？', '會，可是那時候大家都會幫忙找騙子。'],
    ['你以前是什麼職業？', '騎士，因為我想保護別人。'],
    ['以前的頻道也這麼吵嗎？', '更吵，可是吵完大家還是朋友。'],
    ['你有遇過網路情緣嗎？', '有，她現在是我老婆。'],
    ['真的嗎？好浪漫！', '是啊，可是她現在都不讓我玩了。'],
    ['以前打王都要多久？', '一整晚，有時候還要打到隔天。'],
    ['以前的你會熬夜嗎？', '每天都熬，所以現在都有黑眼圈。'],
    ['你覺得天堂最好的是什麼？', '是那些一起走過的人。'],
    ['那我們以後也會變成回憶嗎？', '會的，所以現在要好好珍惜。']
  ],
  stories: [
    ['講一個以前的故事。', '那時候伺服器剛開，我是第一批進來的玩家。', '我們在說話之島一起打史萊姆，打了一整天。', '晚上大家一起在海邊坐著，看著遊戲裡的月亮，說以後要一起去打龍。'],
    ['我的第一個盟主。', '他是一個很溫柔的人，每次攻城前都會說：「大家安全第一」。', '有一次我們被打得很慘，他一個人擋在最後面讓大家逃。', '後來我才知道，那天是他的最後一天，他隔天就去當兵了。'],
    ['一個關於紅水的故事。', '我剛玩的時候很窮，連紅水都買不起。', '有一個不認識的騎士經過，送了我十瓶紅水，什麼都沒說就走了。', '我到現在都不知道他是誰，可是我現在也會送新手紅水，什麼都不說就走。'],
    ['以前網咖的那面牆。', '網咖老闆會把大家打王的截圖貼在牆上。', '我的截圖貼在最角落，因為我打的是最弱的王。', '可是每次我去網咖，都會偷偷看一眼，覺得那是我最驕傲的時刻。'],
    ['伺服器的最後一天。', '有一年我們的伺服器要合併，大家都在最後一天上線。', '我們在城鎮中間排成一個愛心，在頻道上說謝謝。', '然後伺服器關了，可是我們的群組到現在都還在。']
  ],
  songs: [
    '♪想當年～我們在網咖～一碗泡麵～打到天亮～♪',
    '♪說話之島～海邊的月亮～照著我們～年輕的臉龐～♪',
    '♪老地方～老時間～老朋友～我們再見～♪',
    '♪那一年～我是騎士～我想保護～每一個你～♪',
    '♪榮譽牆上～貼著我們的照片～雖然網咖倒了～回憶還在～♪',
    '♪阿伯阿伯～你還在嗎～頻道上～大家都在等你說話～♪',
    '♪紅水一瓶～送給你～不用謝謝～這是天堂的禮物～♪',
    '♪攻城以後～說一聲辛苦了～不管輸贏～我們都是朋友～♪',
    '♪新年煙火～在城鎮中間～全伺服器～一起倒數～♪',
    '♪我的青春～在這裡～我的朋友～也在這裡～♪',
    '（用懷舊的調子慢慢唱）♪那些年～我們一起打的王～現在想起來～還是好燙～♪',
    '♪伺服器關了～可是心還開著～我們的故事～還沒說完～♪',
    '♪今晚十點～古魯丁門口～帶著紅水～帶著回憶～一起走～♪',
    '♪老玩家～慢慢說～新玩家～慢慢聽～這就是天堂～♪',
    '♪謝謝你～陪我走過～這麼多年的～天堂歲月～♪'
  ]
};

}catch(e){try{console.error("[pack] afk-worldchat-data3.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-worldchat-data4.js */
/* afk-worldchat-data4.js — 世界頻道／血盟對話補充（玩家 2026-11-11 04:08：加入最新的時事與迷因）。
 * 全部原創台詞，只借流行用語的說法：硬控、破防、質疑理解成為、i人／e人、很有觸（True）、尊嘟假嘟、脆（Threads）、
 * 甄嬛傳重播爆紅的梗（Ven 來 Ven 去、大清皮克敏、五星好蘋）、LCK 季後賽、Hololive 直播。不放政治題材。
 * 補進區塊 1「攻城血盟嗆聲」與區塊 4「迷因亂唱夜」；NPC 血盟盟主的求和、嘲諷也各多幾句。 */
(function () {
  'use strict';
  var D = window.AFK_WC_DATA = window.AFK_WC_DATA || [];
  var add = function (i, k, arr) { if (!D[i]) return; D[i][k] = (D[i][k] || []).concat(arr); };

  // ── 區塊 1：攻城血盟嗆聲（血盟對話） ──
  add(1, 'lines', [
    '今晚攻城的集合點在城門口左邊那棵樹，i 人站樹後面就好，我們懂。',
    '盟主說今天一定要拿下城，我先質疑，等等理解，十點成為攻城仔。',
    '敵盟的守護塔被我們硬控了整整三分鐘，塔都快破防了。',
    '我們盟的 e 人負責在頻道喊宣戰，i 人負責默默把城門打掉。',
    '剛剛被敵盟嘲諷說我們只會躺，說實話，很有觸。',
    '攻城前十分鐘全盟都在問尊嘟假嘟今天真的要打。',
    '我們盟主開會像在發脆文，一句話分十則，每則都在碎碎念。',
    '城門打不破的時候，全盟一起破防，畫面非常整齊。',
    '敵盟盟主的宣戰文寫得好長，我們盟只回了三個字：看城門。',
    '新加入的盟友問攻城要帶什麼，我說帶紅水、帶腦、帶網路。',
    '盟主說贏了每人發一顆五星好蘋，大家都問蘋果能不能換龍鑽。',
    '我們盟的補師一路低頭跟在坦後面，被敵盟笑說是大清皮克敏。',
    '攻城輸了沒關係，我們盟最擅長的是隔天再 Ven 回來。',
    '剛剛敵盟喊一句「就這？」，我們盟主當場被硬控五秒說不出話。',
    '攻城排程跟 LCK 季後賽撞期，盟裡一半人說要看比賽。',
    '有人在頻道問我們盟招不招人，盟主說：e 人優先，會補血的 i 人也可以。',
    '敵盟每次被打回村莊都說是網路延遲，這藉口我們已經理解並成為了。',
    '今天攻城的 MVP 是那個站在城門口一直放加速術的法師，默默硬控全場節奏。',
    '盟主說今晚不准有人掛機看直播，結果他自己開著 Hololive 在攻城。',
    '城堡拿下來的那一刻，全盟的頻道訊息多到像脆的留言區。'
  ]);
  add(1, 'pairs', [
    ['你們盟就這點人也敢宣戰？', '人少才好，分城堡稅的時候不用排隊。'],
    ['城門你們打了一小時還沒破，是在跟它談戀愛嗎？', '慢慢打才有感情，打太快城門會破防。'],
    ['我們盟主說今晚一定拿城。', '質疑、理解、等著看你們成為頻道笑話。'],
    ['你們補師怎麼都低頭跟在後面？', '那是陣型，你不懂大清皮克敏的戰術。'],
    ['宣戰文寫那麼長，誰看得完？', '我們盟主是 e 人，話多是天生的。'],
    ['剛剛那波你們怎麼全滅？', '被你們法師硬控了，不是我們菜。'],
    ['尊嘟假嘟？你們真的要打奇岩城？', '真的，連紅水都買好了，只差盟主上線。'],
    ['你們盟招人嗎？', '招，會說話的 e 人跟會補血的 i 人都要。'],
    ['輸了就輸了，為什麼還要嘴？', '嘴輸了才是真的輸。'],
    ['你們城主今天又加稅了。', '那是城堡維護費，五星好蘋要錢的。'],
    ['你們盟為什麼都在晚上十點後才出現？', '十點前要看 LCK，十點後才是我們的主場。'],
    ['城被拿走了，你們盟主說什麼？', '他說：很有觸，明天 Ven 回來。']
  ]);
  add(1, 'stories', [
    ['盟主：今晚八點城門口集合。', '盟員甲：收到，我先去看 LCK。', '盟員乙：收到，我先去看直播。', '盟主：……八點半集合。', '（八點半，城門口只有盟主跟一隻大清皮克敏站在一起。）'],
    ['敵盟：你們這種小盟也想攻城？', '我們盟主：質疑。', '（城門破了）', '敵盟：……理解。', '（隔天，敵盟一半的人加入了我們盟——成為。）']
  ]);

  // ── 區塊 4：迷因亂唱夜 ──
  add(4, 'lines', [
    '這把武器的特效太硬控了，我盯著它看了三分鐘忘記打怪。',
    '衝 +10 失敗的那一刻我直接破防，現在還在村莊坐著。',
    '我一開始質疑掛機遊戲，後來理解了，現在成為了掛機仔。',
    '我是 i 人，所以我都在頻道打字，不開麥。',
    '樓上說的那句太有觸了，我截圖了。',
    '尊嘟假嘟？吉爾塔斯真的掉了第二把？',
    '你這發言好脆，一看就知道剛被怪打完。',
    '皇上：Ven 來 Ven 去，朕的龍鑽呢？',
    '打完王後全隊排排站撿東西，好像一排大清皮克敏。',
    '剛剛有人送我一顆紅水，我給他五星好評……喔不，五星好蘋。',
    '今天的運勢：適合衝裝，不適合看結果。',
    '我的角色每天上線八小時，比我本人還勤勞。',
    '只要不看強化結果，就不會破防，這是我的人生哲學。',
    '凌晨三點還在頻道聊天的，都是同一群 e 人。',
    '這個王的血條太長了，我的耐心先破防。',
    '我宣布今天是「不衝裝日」，然後五分鐘後我去衝裝了。',
    '每次掉寶頻道就會出現一排「尊嘟假嘟」。',
    '你這波操作直接把我硬控了，我還在想你怎麼做到的。'
  ]);
  add(4, 'pairs', [
    ['我衝 +9 又爆了。', '破防嗎？'],
    ['你相信掛機一晚上可以升兩級嗎？', '質疑、理解、成為。'],
    ['你是 i 人還是 e 人？', '打王的時候是 e 人，分寶的時候是 i 人。'],
    ['這把武器的光效好帥。', '硬控我了，我也想要。'],
    ['尊嘟假嘟？你抽到神話卡了？', '尊的，截圖給你看。'],
    ['剛剛那段話好有觸。', '有觸就按讚，不要只截圖。']
  ]);
  add(4, 'songs', [
    '♪質疑～理解～成為掛機仔～一覺醒來～又升了兩級～♪',
    '♪尊嘟假嘟～尊嘟假嘟～ +10 的光～真的還假的～♪'
  ]);

  // ── NPC 血盟盟主的求和、嘲諷（核心的常數陣列，補幾句） ──
  try {
    if (typeof NPC_CLAN_MERCY_LINES !== 'undefined' && Array.isArray(NPC_CLAN_MERCY_LINES)) NPC_CLAN_MERCY_LINES.push(
      '我們盟已經破防了，這場就到此為止吧。',
      '質疑過你們，也理解了，現在只想停戰。',
      '盟裡的 e 人都不敢說話了，談和吧。',
      '再打下去我們連城門口的樹都保不住，停手吧。');
    if (typeof NPC_CLAN_TAUNT_LINES !== 'undefined' && Array.isArray(NPC_CLAN_TAUNT_LINES)) NPC_CLAN_TAUNT_LINES.push(
      '這就破防了？我還沒開始硬控。',
      '質疑、理解、成為手下敗將。',
      '尊嘟假嘟？你們真的要停戰？',
      '求和文寫得好脆，我截圖收藏了。');
  } catch (e) {}
})();

}catch(e){try{console.error("[pack] afk-worldchat-data4.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-worldchat.js */
/* ============================================================================
 * afk-worldchat.js — 世界頻道擴充（玩家 2026-10-20 指定）
 *
 * ‧對話內容：原有的閒聊 107 句＋互嗆 301 組，再加上擴充資料（afk-worldchat-data1～3.js）
 *   約 1,000 句：網咖時事、攻城嗆聲、打寶衝裝、冷笑話諧音梗、迷因亂唱、老玩家講古；
 *   每一區塊都有單句、兩人一來一往、連續小故事、原創歪歌。
 * ‧6 區塊輪替：AFK_ROTATION（每 4 小時隨機換一區塊、抽滿 3 次後重新抽）；
 *   原有的句子平均分進 6 個區塊，跟著一起輪替。
 * ‧對話量：平均每分鐘約 15 句（原本每分鐘 1～3 句）。最近說過的句子 150 句內不重複。
 * ‧收購 NPC 每分鐘說 3 句（只有目前在場的收購者會講，內容帶他要收的東西／價格／地點）。
 * ‧關閉世界頻道（外掛面板「世界頻道靜音」或頻道輸入列旁的按鈕）：
 *   閒聊全部停止、世界頻道內容收起；11-18 起置頂的收購訊息也收起，收購者不喊話、照樣出現在村莊。
 * ‧效能：每 4 秒左右寫一行，日誌最多保留 60 行（核心上限），分頁在背景或補跑時不產生。
 * ========================================================================== */
(function () {
  'use strict';
  var T = window.AFK_TOGGLES;
  var DATA = window.AFK_WC_DATA || [];
  var R = window.AFK_ROTATION;
  if (T && !T.enabled('worldchat')) return;
  if (!R || DATA.length < 6 || typeof window.logWorld !== 'function' || typeof window._wcSpawnNpc !== 'function' || typeof window._wcNameHtml !== 'function') {
    try { console.warn('[AFK-worldchat] 缺少資料或核心函式，未啟用'); } catch (e) {}
    return;
  }

  var MUTE_KEY = 'afk_world_mute';
  var muted = false;
  try { muted = localStorage.getItem(MUTE_KEY) === '1'; } catch (e) {}

  // ── 把原有內容平均分進 6 區塊 ──
  var CORE_LINES = [], CORE_PAIRS = [];
  try { if (typeof WC_CHAT_LINES !== 'undefined' && Array.isArray(WC_CHAT_LINES)) CORE_LINES = WC_CHAT_LINES.slice(); } catch (e) {}
  try { if (typeof WC_TRASH_TALK_PAIRS !== 'undefined' && Array.isArray(WC_TRASH_TALK_PAIRS)) CORE_PAIRS = WC_TRASH_TALK_PAIRS.slice(); } catch (e) {}
  var blocks = DATA.map(function (b, i) {
    return {
      name: b.name,
      lines: (b.lines || []).concat(CORE_LINES.filter(function (_, k) { return k % 6 === i; })),
      pairs: (b.pairs || []).concat(CORE_PAIRS.filter(function (_, k) { return k % 6 === i; })),
      stories: b.stories || [],
      songs: b.songs || []
    };
  });

  var esc = function (s) { try { return _wcEsc(s); } catch (e) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); } };
  var recent = [], RECENT_MAX = 150;
  var fresh = function (list, keyFn) {
    var pool = list.filter(function (x) { return recent.indexOf(keyFn(x)) < 0; });
    if (!pool.length) pool = list;
    var x = pool[Math.floor(Math.random() * pool.length)];
    recent.push(keyFn(x)); if (recent.length > RECENT_MAX) recent.shift();
    return x;
  };
  var canTalk = function () {
    if (muted || document.hidden) return false;
    var g = document.getElementById('game-screen');
    if (!g || g.classList.contains('hidden')) return false;
    if (typeof player === 'undefined' || !player || !player.cls) return false;
    if (typeof state !== 'undefined' && state && state.ff) return false;
    return true;
  };
  var say = function (id, text, extra) {
    logWorld('<span class="wc-answer wc-idle-chat' + (extra ? ' ' + extra : '') + '">' + _wcNameHtml(id) + '：' + esc(text) + '</span>');
  };
  var later = function (ms, fn) { setTimeout(function () { if (canTalk()) fn(); }, ms); };

  // ── 一則「事件」：單句／一來一往／小故事／歪歌 ──
  var postEvent = function () {
    // 三成改成 afk-wcroster 的連貫對話（常駐玩家一來一往，用遊戲裡真的地圖／怪物／掉落）
    try { if (typeof window.__afkWcThread === 'function' && Math.random() < 0.3 && window.__afkWcThread()) return; } catch (e) {}
    var b = blocks[R.block()] || blocks[0];
    var r = Math.random();
    if (r < 0.58 && b.lines.length) {
      say(_wcSpawnNpc(), fresh(b.lines, function (x) { return x; }));
    } else if (r < 0.80 && b.pairs.length) {
      var p = fresh(b.pairs, function (x) { return x[0]; });
      var a = _wcSpawnNpc(), c = _wcSpawnNpc();
      for (var g = 0; g < 6 && c === a; g++) c = _wcSpawnNpc();
      say(a, p[0]);
      later(1200 + Math.random() * 1500, function () { say(c, p[1]); });
    } else if (r < 0.88 && b.stories.length) {
      var s = fresh(b.stories, function (x) { return x[0]; });
      var who = _wcSpawnNpc();
      s.forEach(function (line, k) { if (k === 0) say(who, line); else later(k * (2200 + Math.random() * 800), function () { say(who, line); }); });
    } else if (b.songs.length) {
      say(_wcSpawnNpc(), fresh(b.songs, function (x) { return x; }), 'afk-wc-song');
    } else if (b.lines.length) {
      say(_wcSpawnNpc(), fresh(b.lines, function (x) { return x; }));
    }
  };
  // 平均每則事件約 1.45 句 → 間隔 4～7.5 秒（平均 5.75 秒）≈ 每分鐘 15 句
  var loop = function () {
    try { if (canTalk()) postEvent(); } catch (e) {}
    setTimeout(loop, 4000 + Math.random() * 3500);
  };

  // ── 收購 NPC 閒聊：每分鐘 3 句 ──
  var BUYER_LINES = {
    gold: [
      '還在收 {item}，{price} 金幣現金交易，人在 {town}。',
      '{item} 有的快來 {town}，{price} 金幣不囉嗦。',
      '收 {item}，價錢是 {price}，比黑市實在多了。',
      '剛剛有人問我收不收別的，不收，我只要 {item}。',
      '{town} 這裡人好多，有 {item} 的直接點我名字。',
      '強化值比我要的高也可以賣喔，只是我照 {item} 的價格算。',
      '再一下我就要走了，{item} 有的把握時間。',
      '{price} 金幣收 {item}，這價格你在別處找不到。',
      '有人說我收太貴？貴的是 {item}，不是我。',
      '等了半小時還沒人賣 {item}，大家是捨不得嗎？'
    ],
    diamond: [
      '鑽收 {item}，{price}，人在 {town}，意者密。',
      '{item} 用 {price} 收，龍鑽直接給，不拖拖拉拉。',
      '還是在找 {item}，有的人快來 {town}。',
      '龍鑽我多的是，{item} 我缺的是。',
      '{price} 收 {item}，這個價錢可以搜好幾次遺物了。',
      '剛剛有人拿假的來，我只收真的 {item}。',
      '強化值比我要的高也收，不過照 {item} 的價格給。',
      '再等一下我就收攤了，{item} 有的快。',
      '有人問我為什麼要 {item}？收藏啦，不要問。',
      '{town} 的朋友們，{item} 換 {price}，划算吧？'
    ]
  };
  var buyerName = function (w) {
    try { return pvpNameHtml(w.name, w.alignmentValue || 0, 'font-bold'); } catch (e) { return '<span class="font-bold">' + esc(w.name) + '</span>'; }
  };
  var postBuyer = function () {
    if (!canTalk() || typeof window.pandoraListWanderers !== 'function') return;
    var list = [];
    try { list = (window.pandoraListWanderers() || []).filter(function (w) { return w && !w.broadcastStopped && !w.dismissed; }); } catch (e) {}
    if (!list.length) return;
    var w = list[Math.floor(Math.random() * list.length)];
    var d = DB.items[w.itemId]; if (!d) return;
    var gold = w.currency === 'gold';
    var item = (w.en == null ? '' : '+' + w.en + ' ') + d.n;
    var price = gold ? (Math.max(1, Math.floor(Number(w.price) || 1))).toLocaleString() : ('龍之鑽石 ' + Math.max(1, Math.floor(Number(w.reward) || 1)) + ' 顆');
    var town = (DB.towns && DB.towns[w.townId]) ? DB.towns[w.townId].n : w.townId;
    var t = fresh(BUYER_LINES[gold ? 'gold' : 'diamond'], function (x) { return x; })
      .replace(/\{item\}/g, item).replace(/\{price\}/g, price).replace(/\{town\}/g, town);
    logWorld('<span class="wc-answer wc-idle-chat afk-wc-buyer"><button type="button" class="wander-broadcast-name" onclick="openWanderingShoutMenu(\'' + esc(w.id) + '\',event)">' + buyerName(w) + '</button>：' + esc(t) + '</span>');
  };
  var buyerLoop = function () {
    try { postBuyer(); } catch (e) {}
    setTimeout(buyerLoop, 14000 + Math.random() * 12000);   // 平均 20 秒一句＝每分鐘 3 句
  };

  // ── 停掉核心原本「每分鐘 1～3 句＋三成互嗆」，改由這裡統一出（避免重複又失控） ──
  window._wcCanIdleChat = function () { return false; };

  // ── 靜音（11-18 18:28 Ping）：背景閒聊、收購喊話全部不出現（連置頂的收購兩行也收起）；收購者照樣會到村莊，只是不喊話 ──
  //   關著的時候，不是你自己發起的世界頻道訊息一律不寫進日誌（打開後也不會一次冒出一堆舊的閒聊）。
  if (typeof window.logWorld === 'function' && !window.logWorld.__afkMute) {
    var oLW = window.logWorld;
    var fLW = function (html) { if (muted && !/wc-ask|wc-sys|wander-chat-out|wander-chat-in|wc-mock/.test(String(html || ''))) return; return oLW.apply(this, arguments); };
    fLW.__afkMute = true; window.logWorld = fLW; try { (0, eval)('logWorld = window.logWorld'); } catch (e) {}
  }
  var STYLE_ID = 'afk-wc-mute-style';
  var applyMute = function () {
    document.documentElement.classList.toggle('afk-wc-muted', muted);
    var btn = document.getElementById('afk-wc-mute-btn');
    if (btn) { btn.textContent = muted ? '🔈 開啟頻道' : '🔇 關閉頻道'; btn.title = muted ? '恢復世界頻道閒聊與收購喊話' : '關閉世界頻道：閒聊、收購喊話都不出現（收購者照樣會來）'; }
  };
  window.afkWorldMute = function (on) {
    muted = (on == null) ? !muted : !!on;
    try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch (e) {}
    applyMute();
    return muted;
  };
  var setupUi = function () {
    if (!document.getElementById(STYLE_ID)) {
      var st = document.createElement('style'); st.id = STYLE_ID;
      st.textContent = 'html.afk-wc-muted #world-log{display:none!important}'
        + 'html.afk-wc-muted #world-input-row > :not(#afk-wc-mute-btn){display:none!important}'
        + 'html.afk-wc-muted #sys-log-pins{display:none!important}'
        + '#afk-wc-mute-btn{flex:0 0 auto;padding:2px 8px;margin-right:6px;font-size:12px;border-radius:6px;border:1px solid #475569;background:#1e293b;color:#cbd5e1;cursor:pointer;white-space:nowrap}'
        + '.afk-wc-song{font-style:italic}';
      document.head.appendChild(st);
    }
    var row = document.getElementById('world-input-row');
    if (row && !document.getElementById('afk-wc-mute-btn')) {
      var btn = document.createElement('button');
      btn.type = 'button'; btn.id = 'afk-wc-mute-btn';
      btn.onclick = function () { window.afkWorldMute(); };
      row.insertBefore(btn, row.firstChild);
    }
    applyMute();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setupUi); else setupUi();

  setTimeout(loop, 3000);
  setTimeout(buyerLoop, 8000);

  var total = blocks.reduce(function (s, b) { return s + b.lines.length + b.pairs.length * 2 + b.stories.reduce(function (t, x) { return t + x.length; }, 0) + b.songs.length; }, 0);
  window.__afkWorldChat = {
    total: total,
    blocks: function () { return blocks.map(function (b) { return { name: b.name, lines: b.lines.length, pairs: b.pairs.length, stories: b.stories.length, songs: b.songs.length }; }); },
    now: function () { var i = R.info(); return { 區塊: blocks[i.block].name, 本輪順序: i.order.map(function (k) { return blocks[k].name; }), 下次換區塊: new Date(i.nextChangeAt).toLocaleString() }; },
    postEvent: postEvent, postBuyer: postBuyer
  };
  console.log('[AFK-worldchat] 已啟用：世界頻道共 ' + total + ' 句，目前區塊「' + blocks[R.block()].name + '」');
})();

}catch(e){try{console.error("[pack] afk-worldchat.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-buyerprice.js */
/* ============================================================================
 * afk-buyerprice.js — 收購 NPC 新規則（玩家 2026-10-20 指定）
 *
 * 玩家 2026-10-24：收購 NPC 一律在「1～原定價」之間亂數出價；賣給商人（含自動賣出、一鍵賣出）才是固定價。
 *   龍鑽收購另外也收遺物（+0）：1～500 顆（500＝商人收 +0 遺物的固定價）。
 * 金幣收購（「收」）——以下是各類的上限（原定價），實際出價 1～上限
 *   ‧可強化裝備：低於安定值 200 萬；剛好安定值 500 萬；安定值以上每 +1 再加 500 萬
 *       例：精靈鏈甲(安定 6) +0～+5＝200 萬、+6＝500 萬、+8＝1500 萬；飾品(安定 0) +0＝500 萬、+1＝1000 萬
 *     金幣收購最高只收到 +9（+10 以上改由龍鑽收購）
 *   ‧不能強化的東西（材料、藥水、7 級以下法術書…）維持原本定價：物品基本價 × 1～50 倍
 *   ‧卡片、8 級以上法術書不再用金幣收（改龍鑽）
 * 龍鑽收購（「鑽收」）收四類（實際出價 1～上限）：
 *   ‧8 級以上法術書：上限 8 級 50、9 級 100、10 級 300 顆
 *   ‧+10 以上裝備：+10＝100 顆，之後每 +1 再加 10 顆（只挑強化上限 ≥10 的裝備，飾品上限 +5 不會出現）
 *   ‧怪物卡片：普卡 100、銀卡 500、金卡 1000 顆
 *   ‧遺物（+0、實際掉得到的）：500 顆
 * 每位收購者停留 1 小時（原本 2 小時）＝收購物品每小時換一輪。
 * 物品池依 AFK_ROTATION 的 6 區塊切開，每 4 小時換一批想收的東西。
 * 「身上強化值比要求高也能賣、照要求的價格算」由既有的 afk-buyercompat 負責（確認視窗會寫清楚）。
 *
 * 掛點：核心補丁 14 的 window.__afkWandererMake(buyer, helpers)，只在叫賣者「剛生成」時改寫一次；
 *   已在場的叫賣者不變。隨機數用核心的種子亂數（helpers.rand），多開分頁結果一致。
 * ========================================================================== */
(function () {
  'use strict';
  var T = window.AFK_TOGGLES;
  if (T && !T.enabled('buyerprice')) return;

  var LIFE_MS = 60 * 60 * 1000;
  var M = 10000;
  var GOLD_LOW = 200 * M, GOLD_SAFE = 500 * M, GOLD_STEP = 500 * M;
  var BOOK_RANGE = { 8: [10, 50], 9: [50, 100], 10: [200, 300] };
  var CARD_REWARD = { p: 100, s: 500, g: 1000 };
  var RELIC_TOP = 500;   // 遺物 +0 的商人收購價（afk-relicsell：+0＝500、每 +1 多 100）

  var D = function (id) { return (typeof DB !== 'undefined' && DB.items) ? DB.items[id] : null; };
  var isCard = function (d) { return !!(d && d.eff === 'card'); };
  var bookTier = function (d) {
    if (!d || d.type !== 'skillbk' || !d.sk || typeof DB === 'undefined' || !DB.skills || !DB.skills[d.sk]) return 0;
    return Math.floor(Number(DB.skills[d.sk].tier) || 0);
  };
  var capOf = function (d) { try { return enhanceCap(d); } catch (e) { return 10; } };

  // 規則本身（也給測試／小百科用）
  function goldPriceFor(d, en, safe) {
    en = Math.max(0, Math.floor(Number(en) || 0));
    if (en < safe) return GOLD_LOW;
    return GOLD_SAFE + (en - safe) * GOLD_STEP;
  }
  function diamondEquipReward(en) { return 100 + Math.max(0, en - 10) * 10; }

  // 實際掉得到的物品（避免收根本拿不到的東西）
  var _obtainable = null;
  function obtainable() {
    if (_obtainable) return _obtainable;
    var set = new Set();
    var add = function (tbl) { if (!tbl) return; Object.keys(tbl).forEach(function (k) { (tbl[k] || []).forEach(function (e) { var id = Array.isArray(e) ? e[0] : e; if (id) set.add(id); }); }); };
    try { add(MOB_DROPS); } catch (e) {}
    try { add(DARK_WEAPON_DROPS); } catch (e) {}
    try { add(DARK_CRYSTAL_DROPS); } catch (e) {}
    try { add(DRAGON_DROPS); } catch (e) {}
    try { add(WARRIOR_DROPS); } catch (e) {}
    try { add(MEM_DROPS); } catch (e) {}
    Object.keys(DB.items).forEach(function (id) { var d = DB.items[id]; if (d && Number(d.gachaWeight) > 0) set.add(id); });
    _obtainable = set;
    return set;
  }

  var pools = null;
  function buildPools(h) {
    if (pools) return pools;
    var ob = obtainable();
    var gold = [], book = [], equip = [], relic = [], card = { p: [], s: [], g: [] };
    Object.keys(DB.items).forEach(function (id) {
      var d = DB.items[id];
      if (d && d.n && d.relic && !d.gmOnly && id.indexOf('~') < 0 && !d.isArrow && (d.type === 'wpn' || d.type === 'arm' || d.type === 'acc') && ['pet', 'petwpn', 'petarm', 'doll'].indexOf(d.slot) < 0 && ob.has(id)) { relic.push(id); return; }
      if (!d || !d.n || d.relic) return;
      var w = Math.floor(Number(d.gachaWeight) || 0);
      if (isCard(d)) { var k = (id.match(/^card_([psg])_/) || [])[1]; if (k) card[k].push(id); return; }
      var bt = bookTier(d);
      if (bt >= 8) { if (ob.has(id)) book.push(id); return; }
      if (w >= 1 && w <= 80) gold.push(id);
      if (h.isEnhanceable(d) && capOf(d) >= 10 && w >= 1 && w <= 80) equip.push(id);
    });
    pools = { gold: gold, book: book, equip: equip, card: card, relic: relic };
    return pools;
  }

  function inBlock(list) {
    var R = window.AFK_ROTATION;
    if (!R) return list;
    var b = R.block();
    var sub = list.filter(function (id) { return R.bucketOf(id) === b; });
    return sub.length ? sub : list;
  }
  function pickWeighted(list, rnd) {
    var tot = 0, i;
    for (i = 0; i < list.length; i++) tot += Math.max(1, Number(D(list[i]).gachaWeight) || 1);
    var r = rnd * tot;
    for (i = 0; i < list.length; i++) { r -= Math.max(1, Number(D(list[i]).gachaWeight) || 1); if (r < 0) return list[i]; }
    return list[list.length - 1];
  }
  function pickUniform(list, rnd) { return list[Math.min(list.length - 1, Math.floor(rnd * list.length))]; }

  function makeGold(b, h) {
    var p = buildPools(h);
    var id = pickWeighted(inBlock(p.gold), h.rand('afk-bp-gold-item'));
    if (!id) return false;
    var d = D(id);
    b.itemId = id;
    b.weight = Math.max(1, Math.min(80, Math.floor(Number(d.gachaWeight) || 10)));
    if (h.isEnhanceable(d)) {
      var safe = h.safeValue(d);
      var max = Math.min(safe + 3, capOf(d), 9);
      b.en = Math.floor(h.rand('afk-bp-gold-en') * (max + 1));
      b.price = 1 + Math.floor(h.rand('afk-bp-gold-rnd') * goldPriceFor(d, b.en, safe));   // 玩家 2026-10-24：1～原定價亂數
    } else {
      b.en = null;
      var base = Math.max(1, Math.floor(Number(d.p) || 1));
      b.price = 1 + Math.floor(h.rand('afk-bp-gold-price') * base * 50);   // 原版定價方式
    }
    delete b.reward;
    return true;
  }

  function makeDiamond(b, h) {
    var p = buildPools(h);
    var roll = h.rand('afk-bp-dia-kind');
    var kind = roll < 0.30 ? 'book' : roll < 0.60 ? 'equip' : roll < 0.85 ? 'card' : 'relic';
    if (kind === 'relic' && !p.relic.length) kind = 'card';
    if (kind === 'book' && !p.book.length) kind = 'equip';
    if (kind === 'equip' && !p.equip.length) kind = 'card';
    var id, d;
    if (kind === 'book') {
      id = pickUniform(p.book, h.rand('afk-bp-book'));   // 法術書只有十幾本，不再依區塊切
      d = D(id);
      var r = BOOK_RANGE[Math.min(10, bookTier(d))] || BOOK_RANGE[8];
      b.en = null;
      b.reward = 1 + Math.floor(h.rand('afk-bp-book-r') * r[1]);   // 1～該級上限
    } else if (kind === 'equip') {
      id = pickWeighted(inBlock(p.equip), h.rand('afk-bp-equip'));
      d = D(id);
      var top = Math.min(13, capOf(d));
      var x = h.rand('afk-bp-equip-en');
      b.en = 10 + Math.floor(x * x * (top - 10 + 1));   // 越高越少見
      b.reward = 1 + Math.floor(h.rand('afk-bp-equip-r') * diamondEquipReward(b.en));
    } else if (kind === 'relic') {
      id = pickWeighted(inBlock(p.relic), h.rand('afk-bp-relic'));
      d = D(id);
      b.en = null;
      b.reward = 1 + Math.floor(h.rand('afk-bp-relic-r') * RELIC_TOP);   // +0 遺物：1～500（商人固定價）
    } else {
      var t = h.rand('afk-bp-card-tier');
      var key = t < 0.70 ? 'p' : t < 0.95 ? 's' : 'g';
      var list = p.card[key].length ? p.card[key] : p.card.p;
      if (!list.length) return false;
      id = pickUniform(inBlock(list), h.rand('afk-bp-card'));
      key = (id.match(/^card_([psg])_/) || [])[1] || 'p';
      d = D(id);
      b.en = null;
      b.reward = 1 + Math.floor(h.rand('afk-bp-card-r') * CARD_REWARD[key]);
    }
    b.itemId = id;
    b.weight = Math.max(1, Math.min(10, Math.floor(Number(d.gachaWeight) || 10)));
    delete b.price;
    return true;
  }

  window.__afkWandererMake = function (b, h) {
    if (!b || !h || typeof DB === 'undefined' || !DB.items) return;
    var ok = b.currency === 'gold' ? makeGold(b, h) : makeDiamond(b, h);
    if (!ok) return;   // 池子空了 → 保留原版內容
    b.expiresAt = (Number(b.spawnedAt) || Date.now()) + LIFE_MS;
  };

  window.__afkBuyerPrice = { RELIC_TOP: RELIC_TOP, CARD_REWARD: CARD_REWARD, goldPriceFor: goldPriceFor, diamondEquipReward: diamondEquipReward, pools: function () { return pools; } };
  console.log('[AFK-buyerprice] 已啟用：收購 NPC 新定價（1～原定價亂數；+10／8 級書／卡片／遺物收龍鑽、每小時換一輪）');
})();

}catch(e){try{console.error("[pack] afk-buyerprice.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-wcroster.js */
/* ============================================================================
 * afk-wcroster.js — 世界頻道常駐玩家 200 人＋收購 NPC 共用同一批名字（玩家 2026-10-21 指定）
 *
 * ‧一批 200 位「常駐玩家」：名字第一次開遊戲時隨機產生，之後存在這台電腦，同一批人會一直出現
 * ‧對話更連貫：三成的閒聊改成 2～3 人一來一往的對話（接在 afk-worldchat 的閒聊迴圈裡）（問路、問掉寶、組隊、收購、打招呼），
 *   用遊戲裡真的地圖、怪物、掉落物；之後還會接續前面的話題（「剛從 X 回來了…」）
 * ‧世界頻道發言時 75% 從常駐玩家裡挑人、25% 是路過的新面孔 → 同一批人會反覆出現，看起來像熱鬧的伺服器
 * ‧收購 NPC 也從這 100 人裡取名（同時在線的收購者不會撞名）→ 你在頻道看到的人，就是在村子裡收東西的人
 * ‧名字走核心同一套產生器，血盟歸屬／性向值以名字為 key，世界頻道、收購、野外遭遇看到的是同一個人
 * 跟著「世界頻道」開關（worldchat）。須排在 afk-buyerprice 之後（包它的 __afkWandererMake）。
 * ========================================================================== */
(function () {
  'use strict';
  var T = window.AFK_TOGGLES;
  if (T && !T.enabled('worldchat')) return;
  if (typeof window.pvpRandomNameWith !== 'function') return;

  var SIZE = 200;
  // 種子：第一次隨機產生、存在這台電腦（mulberry32）
  var seed = 0;
  try { seed = Number(localStorage.getItem('afk_wc_roster_seed')) || 0; if (!seed) { seed = (Math.floor(Math.random() * 0x7fffffff) | 1); localStorage.setItem('afk_wc_roster_seed', String(seed)); } } catch (e) { seed = 0x5eed1021; }
  var rnd = function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  var roster = [], seen = {};
  for (var g = 0; roster.length < SIZE && g < SIZE * 20; g++) {
    var n = window.pvpRandomNameWith(rnd);
    if (n && !seen[n]) { seen[n] = 1; roster.push(n); }
  }

  var forced = null;
  // 世界頻道：75% 常駐玩家
  if (typeof window._wcMakeName === 'function') {
    var oMake = window._wcMakeName;
    window._wcMakeName = function () {
      if (forced) { var f = forced; forced = null; return f; }
      if (roster.length && Math.random() < 0.75) return roster[Math.floor(Math.random() * roster.length)];
      return oMake.apply(this, arguments);
    };
  }

  // 收購 NPC：從常駐玩家取名（避開目前在線的其他收購者）
  var oWand = window.__afkWandererMake;
  var hash = function (s) { var h = 2166136261; s = String(s || ''); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  window.__afkWandererMake = function (b, h) {
    var r = (typeof oWand === 'function') ? oWand.apply(this, arguments) : undefined;
    try {
      if (b && roster.length) {
        var busy = {};
        try { (window.pandoraListWanderers ? window.pandoraListWanderers() : []).forEach(function (w) { if (w && w.name) busy[w.name] = 1; }); } catch (e) {}
        var start = hash(b.id) % roster.length;
        for (var k = 0; k < roster.length; k++) { var nm = roster[(start + k) % roster.length]; if (!busy[nm]) { b.name = nm; break; } }
      }
    } catch (e) {}
    return r;
  };

  // ── 連貫對話 ──
  var memo = Object.create(null);   // 名字 → { map, mob, item, at }
  var pickOne = function (a) { return a && a.length ? a[Math.floor(Math.random() * a.length)] : null; };
  var other = function (not) { for (var i = 0; i < 8; i++) { var n = pickOne(roster); if (n && not.indexOf(n) < 0) return n; } return null; };
  var facts = function () {
    var lv = 20 + Math.floor(Math.random() * 70);
    try { if (typeof player !== 'undefined' && player && player.lv && Math.random() < 0.5) lv = Math.min(95, Math.max(10, player.lv + Math.floor(Math.random() * 11) - 5)); } catch (e) {}
    var spot = null; try { spot = pickOne(_wcSpotsForLevel(lv)); } catch (e) {}
    var mobs = spot ? (DB.maps[spot.key] || []).map(function (k) { return DB.mobs[k]; }).filter(function (m) { return m && m.n && !m.trollPlayer && m.race !== '建築'; }) : [];
    var mob = pickOne(mobs.filter(function (m) { return !m.boss; })) || pickOne(mobs);
    var drops = (mob && typeof MOB_DROPS !== 'undefined' && MOB_DROPS[mob.n]) || [];
    var it = pickOne(drops.map(function (x) { return DB.items[x[0]]; }).filter(function (d) { return d && d.n && d.type !== 'etc'; })) || pickOne(drops.map(function (x) { return DB.items[x[0]]; }).filter(Boolean));
    return { lv: lv, map: spot ? spot.name : '妖魔森林', mob: mob ? mob.n : '妖魔', item: it ? it.n : '好東西' };
  };
  var THREADS = [
    [[0, '{map} 現在人多嗎？想去打 {mob}'], [1, '@{A} 剛從那邊回來，{mob} 不難打，記得多帶紅水'], [0, '感謝 @{B}，等等過去']],
    [[0, '有人打過 {mob} 嗎？會不會掉 {item}'], [1, '@{A} 會掉，但機率很低，我打一整晚才出一個'], [2, '我昨天連出兩個 XD 臉好而已'], [0, '酸了……']],
    [[0, '{lv} 等該去哪練？'], [1, '@{A} {map} 吧，{mob} 經驗不錯'], [2, '+1，{map} 很適合，順便撿 {item}']],
    [[0, '收 {item}，價錢好談'], [1, '@{A} 我倉庫好像有一個，等等密你'], [0, '好 等你 @{B}']],
    [[0, '組隊打 {mob}，缺一個補師'], [1, '@{A} 我妖精可以跟'], [0, '+1 集合在 {map} 入口']],
    [[0, '早安各位'], [1, '@{A} 早'], [2, '早～今天也要掛滿']],
    [[0, '{mob} 是不是改版變硬了？'], [1, '@{A} 沒感覺耶，你裝備是不是該升了'], [0, '……被看穿了']],
    [[0, '剛在 {map} 被 {mob} 圍毆死了，好痛'], [1, '@{A} 那邊要開範圍技啦'], [2, '我也死過三次，習慣就好']],
    [[0, '有人要一起去 {map} 嗎？'], [1, '@{A} 我 {lv} 等可以嗎'], [0, '可以啊，一起來']]
  ];
  var FOLLOW = [
    [[0, '從 {map} 回來了，{mob} 打了一堆，{item} 一個都沒掉'], [1, '@{A} 正常，那東西本來就難出']],
    [[0, '{map} 掛了一晚，終於出 {item} 了！'], [1, '@{A} 恭喜！請吃飯'], [2, '歐皇出現了']],
    [[0, '還在 {map} 打 {mob}……眼睛快閉上了'], [1, '@{A} 加油，撐住']]
  ];
  var canTalk = function () {
    try {
      if (document.hidden || localStorage.getItem('afk_world_mute') === '1') return false;
      var g = document.getElementById('game-screen'); if (!g || g.classList.contains('hidden')) return false;
      if (typeof player === 'undefined' || !player || !player.cls) return false;
      return !(typeof state !== 'undefined' && state && state.ff);
    } catch (e) { return false; }
  };
  var say = function (name, text) {
    try {
      forced = name; var id = _wcSpawnNpc(); forced = null;
      logWorld('<span class="wc-answer wc-idle-chat">' + _wcNameHtml(id) + '：' + _wcEsc(text) + '</span>');
    } catch (e) { forced = null; }
  };
  var runThread = function (turns, names, f) {
    var fill = function (t) { return t.replace(/\{A\}/g, names[0]).replace(/\{B\}/g, names[1] || '').replace(/\{map\}/g, f.map).replace(/\{mob\}/g, f.mob).replace(/\{item\}/g, f.item).replace(/\{lv\}/g, String(f.lv)); };
    var delay = 0;
    turns.forEach(function (tn) {
      var who = names[tn[0]]; if (!who) return;
      setTimeout(function () { if (!canTalk()) return; say(who, fill(tn[1])); }, delay);
      delay += 1100 + Math.floor(Math.random() * 1300);
    });
  };
  var postThread = function () {
    if (!roster.length) return false;
    var now = Date.now(), olds = Object.keys(memo).filter(function (n) { return now - memo[n].at > 120000 && now - memo[n].at < 3600000; });
    if (olds.length && Math.random() < 0.35) {
      var a0 = pickOne(olds), f0 = memo[a0]; delete memo[a0];
      var b0 = other([a0]); runThread(pickOne(FOLLOW), [a0, b0, other([a0, b0])], f0); return true;
    }
    var f = facts(), a = pickOne(roster), b = other([a]), c = other([a, b]);
    runThread(pickOne(THREADS), [a, b, c], f);
    memo[a] = { map: f.map, mob: f.mob, item: f.item, lv: f.lv, at: now };
    var keys = Object.keys(memo); if (keys.length > 40) delete memo[keys[0]];
    return true;
  };
  if (typeof window._wcPostIdleChat === 'function') {
    var oIdle = window._wcPostIdleChat;
    window._wcPostIdleChat = function () {
      try { if (canTalk() && Math.random() < 0.5 && postThread()) return; } catch (e) {}
      return oIdle.apply(this, arguments);
    };
  }

  window.__afkWcThread = function () { return canTalk() && postThread(); };
  window.__afkWcRoster = { list: function () { return roster.slice(); }, postThread: postThread, facts: facts, memo: memo };
  console.log('[AFK-wcroster] 已啟用：世界頻道常駐玩家 ' + roster.length + ' 人（收購 NPC 共用）');
})();

}catch(e){try{console.error("[pack] afk-wcroster.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-autotaunt.js */
/* ============================================================================
 * afk-autotaunt.js — 「自動嗆聲」設定（玩家 2026-11-03 21:57）
 *
 * 核心 logTrollEncounterTrashTalk（js/03）：野外出現玩家 NPC 時，你的角色會自動在世界頻道嗆對方一句、對方回嗆一句。
 * 設定分頁（回選角／NPC AI 對話那一列）多一個勾選「自動嗆聲」：預設勾著＝原本的行為；取消勾選＝不再自動嗆聲
 *   （玩家 NPC 照常出現、照常打，只是世界頻道不會多那兩句）。
 * 只是介面偏好，存在這台電腦（localStorage afk_auto_taunt：'0'＝關），不進存檔。不改核心檔，包核心函式。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, KEY = 'afk_auto_taunt';
  var on = function () { try { return localStorage.getItem(KEY) !== '0'; } catch (e) { return true; } };
  var set = function (v) { try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) {} };
  if (typeof W.logTrollEncounterTrashTalk === 'function') {
    var o = W.logTrollEncounterTrashTalk;
    W.logTrollEncounterTrashTalk = function () { if (!on()) return; return o.apply(this, arguments); };
    try { (0, eval)('logTrollEncounterTrashTalk = window.logTrollEncounterTrashTalk'); } catch (e) {}
  } else { try { console.warn('[AFK-autotaunt] 找不到 logTrollEncounterTrashTalk，未啟用'); } catch (e) {} }

  var inject = function () {
    var anchor = document.getElementById('npc-language-setting');
    if (!anchor || !anchor.parentNode) return false;
    if (document.getElementById('afk-auto-taunt')) return true;
    var lab = document.createElement('label');
    lab.id = 'afk-auto-taunt';
    lab.className = 'btn min-w-32 py-1 px-3 text-sm font-bold bg-slate-700 hover:bg-slate-600 border-slate-500 text-rose-100 cursor-pointer flex items-center justify-center gap-2';
    lab.title = '遇到玩家時，自動在世界頻道嗆對方一句';
    lab.innerHTML = '<input type="checkbox" class="w-4 h-4"><span>自動嗆聲</span>';
    var cb = lab.querySelector('input');
    cb.checked = on();
    cb.addEventListener('change', function () { set(cb.checked); });
    anchor.parentNode.insertBefore(lab, anchor.nextSibling);
    return true;
  };
  var tries = 0;
  (function retry() { if (inject()) return; if (++tries < 40) setTimeout(retry, 500); })();
  W.__afkAutoTaunt = { on: on, set: function (v) { set(!!v); var el = document.querySelector('#afk-auto-taunt input'); if (el) el.checked = !!v; } };
})();

}catch(e){try{console.error("[pack] afk-autotaunt.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-marketnocard.js */
/* ============================================================================
 * afk-marketnocard.js — 潘朵拉黑市不再隨機上架怪物卡片（玩家 2026-10-20 指定）
 *
 * 卡片改由龍鑽收購 NPC 高價收（普 100／銀 500／金 1000 鑽），黑市若還能用金幣買卡就變成無限套利，
 * 所以黑市隨機輪換不再出卡片。保留：
 *   ‧玩家自己掛的「收購單」（指定卡片也可以，命中照常上架）
 *   ‧金幣收購／龍鑽收購 NPC
 * 做法：只在黑市上架（_pandoraStock）期間，把抽獎的「排除卡片」參數強制打開；
 *   血盟野外掉寶等其他用到同一抽獎函式的地方不受影響。
 *   已經在架上的卡片（不是收購單）會在下一次檢查時換成別的商品。
 * ========================================================================== */
(function () {
  'use strict';
  var T = window.AFK_TOGGLES;
  if (T && !T.enabled('marketnocard')) return;
  if (typeof window._pandoraStock !== 'function' || typeof window.getWeightedGachaResult !== 'function' || typeof window.refreshPandoraMarket !== 'function') {
    try { console.warn('[AFK-marketnocard] 找不到黑市函式，未啟用'); } catch (e) {}
    return;
  }
  var stocking = 0;
  var oGacha = window.getWeightedGachaResult;
  window.getWeightedGachaResult = function (doubleNonRare, excludeCards) {
    if (stocking > 0) return oGacha.call(this, doubleNonRare, true);
    return oGacha.apply(this, arguments);
  };
  var oStock = window._pandoraStock;
  window._pandoraStock = function () {
    stocking++;
    try { return oStock.apply(this, arguments); } finally { stocking--; }
  };
  var isCardSlot = function (s) { return !!(s && !s.buyOrder && DB.items[s.id] && DB.items[s.id].eff === 'card'); };
  var sweep = function () {
    try {
      var m = (typeof player !== 'undefined' && player) ? player.pandoraMarket2 : null;
      if (!m || !Array.isArray(m.slots)) return false;
      var nowT = (typeof state !== 'undefined' && state) ? (state.ticks || 0) : 0;
      var n = 0;
      for (var i = 0; i < m.slots.length; i++) if (isCardSlot(m.slots[i])) { m.slots[i] = window._pandoraStock(nowT, m, i); n++; }
      return n > 0;
    } catch (e) { return false; }
  };
  var oRefresh = window.refreshPandoraMarket;
  window.refreshPandoraMarket = function () {
    var r = oRefresh.apply(this, arguments);
    if (sweep()) { try { renderSyslogPandora(); } catch (e) {} r = true; }
    return r;
  };
  console.log('[AFK-marketnocard] 已啟用：黑市隨機輪換不再上架卡片（收購單與收購 NPC 照常）');
})();

}catch(e){try{console.error("[pack] afk-marketnocard.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-synccompress.js */
/* ============================================================================
 * afk-synccompress.js — 存檔即時壓縮（11-17 起預設開，可在 🎚️ 介面 取消）
 *
 * 為什麼需要:上游 commit d8e583539(2026-07-11)把 _lzSet 從「同步壓縮」改成
 *   「先寫原文、背景 Worker 事後壓」以避免大存檔壓縮卡主線。立意雖好,卻引進一個空窗:
 *   存檔到「Worker 壓完」之間,頁面若被登出/重整/關閉 → Worker 連同還沒壓的工作一起被殺
 *   → 那格永遠留在「未壓縮原文」(比壓縮版大 ~10 倍)。
 *   手機 PWA 每次登出(存檔後 ~32ms 就 location.reload)、多開狂存,都會讓「當前活躍存檔格」
 *   卡在原文 → localStorage 迅速爆滿 → setItem 失敗 → 角色/倉庫資料消失(已有玩家中獎)。
 *
 * 做法:開啟後把 _lzSet 的「網頁路徑」換回作者 d8e583539 之前的同步壓縮——存檔當下就壓成
 *   LZ1 再寫入,沒有非同步空窗;不論登出/關頁/多開,存進去的一定是壓縮版。
 *   關閉(預設)時完全透明放行上游原版(非同步)行為,一個 byte 都不改。
 *
 * 取捨:開啟後每次存檔會當場壓一次(桌機約 17~92ms、手機大存檔可達 ~425ms),故預設關,
 *   讓有「爆滿/存檔消失」困擾的重度或多開玩家自行開啟(在「檢查存檔大小」看到很多「未壓縮」時)。
 *   打包版(window.fableStore=檔案存檔·不受 localStorage 配額限制)不插手。
 *
 * 掛接:在 index.html </body> 前、afk-toggles 之後、任何會存檔的外掛之前載入(緊接 afk-lzcache)。
 * ========================================================================== */
(function () {
  'use strict';

  if (window.AFK_TOGGLES) AFK_TOGGLES.register({
    id: 'synccompress', name: '存檔即時壓縮', group: '系統與其他', def: true,
    desc: '避免存檔爆掉害角色或倉庫消失；代價是存檔時多花一點時間（建議開著）'
  });
  // 玩家 11-17：改成全部強制開一次——舊的「關」設定清掉一次（之後玩家在 🎚️ 介面 自己取消勾選才會關）
  try { if (!localStorage.getItem('afk_synccompress_on1117')) { if (window.AFK_TOGGLES && AFK_TOGGLES.set) AFK_TOGGLES.set('synccompress', true); else localStorage.removeItem('afk_toggle_synccompress'); localStorage.setItem('afk_synccompress_on1117', '1'); } } catch (e) {}

  if (typeof _lzSet !== 'function' || typeof LZString === 'undefined' || typeof LZString.compressToUTF16 !== 'function') {
    console.warn('[AFK-synccompress] 找不到 _lzSet / LZString，停用（遊戲照常運作）。');
    return;
  }
  if (_lzSet.__afkSync) { console.log('[AFK-synccompress] hooks OK'); return; }   // 冪等:重複載入不疊包

  var _orig = _lzSet;

  // ── 11-28（Ping 15:50 同意）：一般自動存檔改成背景壓縮 ──
  //   只限「目前角色的存檔」、畫面開著、不是關頁／切背景的最後存檔。做法跟原本的空窗問題不同：
  //   不先寫原文；磁碟上保留上一份壓縮存檔，背景壓好才換上去（所以不會留下未壓縮的大存檔）。
  //   壓好時若磁碟已被別的寫入換掉（別的分頁、還原備份、職業變更、之後又存了一次）就放棄這份。
  //   代價（Ping 已接受）：剛存完零點幾秒內頁面當掉，這一次不算；正常關頁、切背景、登出都會當場重存。
  var CSRC = LZString._compress.toString(), USRC = LZString.compressToUTF16.toString();   // 在 afk-fastlz 換掉之前記下原版（Worker 用，輸出逐位元相同）
  var bgW = null, bgBad = false, bgSeq = 0, pend = {};
  var slotKey = function () { return typeof currentSlot !== 'undefined' ? 'lineage_idle_save_' + currentSlot : ''; };
  var revOf = function (k) { try { return (_lzWorkerRev && _lzWorkerRev[k]) || 0; } catch (e) { return 0; } };
  var bump = function (k) { try { _lzWorkerRev[k] = (_lzWorkerRev[k] || 0) + 1; return _lzWorkerRev[k]; } catch (e) { return 0; } };
  var writePacked = function (k, job, packed) {
    if (pend[k] !== job) return false;
    delete pend[k];
    if (revOf(k) !== job.rev || rawGet(k) !== job.disk) return false;   // 期間有別的寫入 → 放棄（不能蓋掉比較新的資料）
    var ok = _lsSet(k, packed);
    if (!ok) ok = _lsSet(k, job.json);
    try { if (ok && job.fp && window.__afkSaveLite && __afkSaveLite.adopt) __afkSaveLite.adopt(k, rawGet(k), job.fp); } catch (e) {}
    return ok;
  };
  var syncFinish = function (k) {   // Worker 壞掉或要關頁：當場壓完寫入
    var job = pend[k]; if (!job) return;
    var packed = null; try { packed = 'LZ1:' + LZString.compressToUTF16(job.json); } catch (e) { packed = null; }
    if (packed == null) packed = job.json;
    writePacked(k, job, packed);
  };
  var worker = function () {
    if (bgW || bgBad) return bgW;
    try {
      var src = 'var f=String.fromCharCode,LZString={};\nLZString._compress=' + CSRC + ';\nLZString.compressToUTF16=' + USRC + ';\n'
        + 'self.onmessage=function(e){var d=e.data;try{self.postMessage({id:d.id,packed:"LZ1:"+LZString.compressToUTF16(d.value)});}catch(err){self.postMessage({id:d.id,error:true});}};';
      bgW = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
      bgW.onmessage = function (e) {
        var d = e.data || {}; var k = null; for (var x in pend) if (pend[x].id === d.id) k = x;
        if (k == null) return;
        if (d.error || typeof d.packed !== 'string') { syncFinish(k); return; }
        writePacked(k, pend[k], d.packed);
      };
      bgW.onerror = function () { bgBad = true; try { bgW.terminate(); } catch (e) {} bgW = null; Object.keys(pend).forEach(syncFinish); };
    } catch (e) { bgBad = true; bgW = null; }
    return bgW;
  };
  var flushAll = function () { Object.keys(pend).forEach(function (k) { if (pend[k] && revOf(k) === pend[k].rev) syncFinish(k); else delete pend[k]; }); };
  window.addEventListener('pagehide', flushAll); window.addEventListener('beforeunload', flushAll);
  document.addEventListener('visibilitychange', function () { if (document.hidden) flushAll(); });
  var bgOk = function (key, jsonStr) {
    if (!window.AFK_TOGGLES || !AFK_TOGGLES.enabled('synccompress') || window.fableStore) return false;
    if (key !== slotKey() || window.__fb5CloseFlush || document.hidden || typeof jsonStr !== 'string' || jsonStr.length < 100000) return false;
    var disk = rawGet(key); if (disk == null || disk.slice(0, 4) !== 'LZ1:') return false;   // 第一次存、或磁碟上不是壓縮版：照舊當場存
    return worker() ? disk : false;
  };
  // 讀到排隊中的那一格（例如存完馬上讀回檢查）：先當場壓完寫入再讀，讀到的一定是剛存的
  var rawGet = _lsGet;
  _lsGet = function (k) { if (pend[k]) syncFinish(k); return rawGet.apply(this, arguments); };
  try { window._lsGet = _lsGet; } catch (e) {}
  window.__afkBgSave = { pending: function () { return Object.keys(pend).length; }, flush: flushAll, broken: function () { return bgBad; } };

  var _syncLzSet = function (key, jsonStr) {
    // 開關關 / 讀不到開關中樞 / 打包版 → 完全用回上游原版(非同步)行為,不改任何 byte
    if (!window.AFK_TOGGLES || !AFK_TOGGLES.enabled('synccompress') || window.fableStore) return _orig(key, jsonStr);
    var disk = bgOk(key, jsonStr);
    if (disk) {
      var fp = ''; try { fp = (typeof _roleFingerprint === 'function' && player) ? _roleFingerprint(player) : ''; } catch (e) {}
      var job = { id: ++bgSeq, rev: bump(key), json: jsonStr, disk: disk, fp: fp };
      pend[key] = job;
      try { bgW.postMessage({ id: job.id, value: jsonStr }); return true; } catch (e) { delete pend[key]; }
    }
    if (pend[key]) delete pend[key];   // 這次當場存：之前排隊的背景結果作廢
    // 同步壓縮(還原作者 d8e583539 之前的版本):存檔當下就壓成 LZ1,無非同步空窗
    try { if (typeof _lzWorkerRev !== 'undefined' && _lzWorkerRev) _lzWorkerRev[key] = (_lzWorkerRev[key] || 0) + 1; } catch (e) {}   // 讓任何在途的舊 Worker 結果失效(rev 不符→其 onmessage 放棄),不會回頭用舊原文蓋掉我們剛壓好的版本
    var packed = null;
    try { packed = 'LZ1:' + LZString.compressToUTF16(jsonStr); } catch (e) { packed = null; }
    if (packed != null && _lsSet(key, packed)) return true;
    if (_lsSet(key, jsonStr)) return true;   // 壓縮或寫入失敗 → 退原文(與作者原版 fallback 一致)
    if (typeof logSys === 'function') logSys('<span class="text-red-400 font-bold">⚠ 儲存空間不足，存檔可能未完整寫入。</span>');
    return false;
  };
  _syncLzSet.__afkSync = true;
  _lzSet = _syncLzSet;   // 覆寫全域:核心 saveGame/saveWarehouse/血盟… 呼叫的 _lzSet 都會指到這裡

  console.log('[AFK-synccompress] hooks OK');
})();

}catch(e){try{console.error("[pack] afk-synccompress.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-fastlz.js */
/* ==========================================================================
 * afk-fastlz.js — 存檔壓縮加速（玩家 2026-10-27：回城卡頓 ~0.5 秒）
 *
 * 回城會結算傭兵經驗並立刻存檔；開著「存檔即時壓縮」時，這次存檔要當場把整份存檔
 * 用 LZString.compressToUTF16 壓一次，量到佔了回城停頓的一半（約 200ms）。
 *
 * 原版 LZString._compress 用「字串當字典鍵」：每讀一個字就串一個新字串去查物件，
 * 大存檔會產生大量暫存字串（又慢又吃 GC）。這裡改用「字典樹」（每個節點用 Map 以字碼查子節點），
 * 演算法、編碼位元與輸出逐位元完全相同——舊存檔照常讀，新存檔原版也讀得回來。
 *
 * 安全網：
 *   ‧輸入含「__proto__」時，原版的物件字典有已知怪癖（那個鍵寫不進去），為了逐位元一致直接交給原版。
 *   ‧載入時用幾段樣本（含中文、表情符號、長重複字串）跟原版比對，任何一段不同就整個不啟用。
 *   ‧只換壓縮；解壓、背景 Worker、存檔格式全部不動。
 * 11-15 第二版：字典樹的節點改用型別陣列（第一個子節點／兄弟／字碼）、輸出先收字碼再一次轉字串；
 *   2.6 MB 存檔 約 600 → 360 毫秒（node）。getCharFromInt 不是單一字元時交回原版。
 * ========================================================================== */
(function () {
  'use strict';
  if (typeof LZString === 'undefined' || typeof LZString._compress !== 'function') { console.warn('[AFK-fastlz] 找不到 LZString，略過'); return; }
  if (LZString._compress.__afkFast) return;
  var orig = LZString._compress;

  var BAD = {};
  function fast(uncompressed, bitsPerChar, getCharFromInt) {
    try { return fast0.apply(this, arguments); } catch (e) { if (e === BAD) return orig.apply(this, arguments); throw e; }
  }
  function fast0(uncompressed, bitsPerChar, getCharFromInt) {
    if (uncompressed == null) return '';
    if (uncompressed.indexOf('__proto__') >= 0) return orig.apply(this, arguments);
    // 單字：字碼 → 字典編號（-1＝還沒見過）；pending＝還沒輸出過字面值的單字
    var single = new Int32Array(65536).fill(-1), pending = new Uint8Array(65536);
    // 字典樹改成型別陣列（11-15 第二版）：first＝第一個子節點、sib＝下一個兄弟、chr＝這個節點的最後一個字碼；不夠就加倍
    var cap = 4096; while (cap < (uncompressed.length >> 2)) cap <<= 1; var first = new Int32Array(cap).fill(-1), sib = new Int32Array(cap), chr = new Int32Array(cap);
    var grow = function () { var nc = cap * 2, f2 = new Int32Array(nc).fill(-1), s2 = new Int32Array(nc), c2 = new Int32Array(nc); f2.set(first); s2.set(sib); c2.set(chr); first = f2; sib = s2; chr = c2; cap = nc; };            // (片段編號 × 65536 ＋ 下一字碼) → 新片段編號
    var dictSize = 3, numBits = 2, enlargeIn = 2;
    var lut = new Int32Array(1 << bitsPerChar).fill(-1), out = new Uint16Array(Math.max(1024, uncompressed.length)), on = 0, val = 0, pos = 0, last = bitsPerChar - 1, ch;
    var w = -1, wcc = -1;             // 目前片段的編號；wcc＝片段是單字時的字碼（否則 -1）
    var n = uncompressed.length, i, k, value, cc, code, key, nx;
    for (i = 0; i <= n; i++) {
      if (i < n) {
        cc = uncompressed.charCodeAt(i); code = single[cc];
        if (code < 0) { if (dictSize + 2 >= cap) grow(); code = single[cc] = dictSize++; pending[cc] = 1; }
        if (w < 0) { w = code; wcc = cc; continue; }
        nx = first[w]; while (nx >= 0 && chr[nx] !== cc) nx = sib[nx];
        if (nx >= 0) { w = nx; wcc = -1; continue; }
      } else if (w < 0) break;
      // 輸出目前片段 w
      if (wcc >= 0 && pending[wcc] === 1) {
        if (wcc < 256) {
          for (k = 0; k < numBits; k++) { val = val << 1; if (pos === last) { pos = 0; ch = lut[val]; if (ch < 0) { var s1 = getCharFromInt(val); if (typeof s1 !== 'string' || s1.length !== 1) throw BAD; ch = lut[val] = s1.charCodeAt(0); } if (on === out.length) { var o2 = new Uint16Array(on * 2); o2.set(out); out = o2; } out[on++] = ch; val = 0; } else pos++; }
          value = wcc;
          for (k = 0; k < 8; k++) { val = (val << 1) | (value & 1); if (pos === last) { pos = 0; ch = lut[val]; if (ch < 0) { var s1 = getCharFromInt(val); if (typeof s1 !== 'string' || s1.length !== 1) throw BAD; ch = lut[val] = s1.charCodeAt(0); } if (on === out.length) { var o2 = new Uint16Array(on * 2); o2.set(out); out = o2; } out[on++] = ch; val = 0; } else pos++; value >>= 1; }
        } else {
          value = 1;
          for (k = 0; k < numBits; k++) { val = (val << 1) | value; if (pos === last) { pos = 0; ch = lut[val]; if (ch < 0) { var s1 = getCharFromInt(val); if (typeof s1 !== 'string' || s1.length !== 1) throw BAD; ch = lut[val] = s1.charCodeAt(0); } if (on === out.length) { var o2 = new Uint16Array(on * 2); o2.set(out); out = o2; } out[on++] = ch; val = 0; } else pos++; value = 0; }
          value = wcc;
          for (k = 0; k < 16; k++) { val = (val << 1) | (value & 1); if (pos === last) { pos = 0; ch = lut[val]; if (ch < 0) { var s1 = getCharFromInt(val); if (typeof s1 !== 'string' || s1.length !== 1) throw BAD; ch = lut[val] = s1.charCodeAt(0); } if (on === out.length) { var o2 = new Uint16Array(on * 2); o2.set(out); out = o2; } out[on++] = ch; val = 0; } else pos++; value >>= 1; }
        }
        enlargeIn--; if (enlargeIn === 0) { enlargeIn = Math.pow(2, numBits); numBits++; }
        pending[wcc] = 0;
      } else {
        value = w;
        for (k = 0; k < numBits; k++) { val = (val << 1) | (value & 1); if (pos === last) { pos = 0; ch = lut[val]; if (ch < 0) { var s1 = getCharFromInt(val); if (typeof s1 !== 'string' || s1.length !== 1) throw BAD; ch = lut[val] = s1.charCodeAt(0); } if (on === out.length) { var o2 = new Uint16Array(on * 2); o2.set(out); out = o2; } out[on++] = ch; val = 0; } else pos++; value >>= 1; }
      }
      enlargeIn--; if (enlargeIn === 0) { enlargeIn = Math.pow(2, numBits); numBits++; }
      if (i === n) break;
      if (dictSize + 2 >= cap) grow(); nx = dictSize++; chr[nx] = cc; sib[nx] = first[w]; first[w] = nx;
      w = code; wcc = cc;
    }
    // 結束記號（2）
    value = 2;
    for (k = 0; k < numBits; k++) { val = (val << 1) | (value & 1); if (pos === last) { pos = 0; ch = lut[val]; if (ch < 0) { var s1 = getCharFromInt(val); if (typeof s1 !== 'string' || s1.length !== 1) throw BAD; ch = lut[val] = s1.charCodeAt(0); } if (on === out.length) { var o2 = new Uint16Array(on * 2); o2.set(out); out = o2; } out[on++] = ch; val = 0; } else pos++; value >>= 1; }
    while (true) { val = val << 1; if (pos === last) { ch = lut[val]; if (ch < 0) { var s1 = getCharFromInt(val); if (typeof s1 !== 'string' || s1.length !== 1) throw BAD; ch = lut[val] = s1.charCodeAt(0); } if (on === out.length) { var o2 = new Uint16Array(on * 2); o2.set(out); out = o2; } out[on++] = ch; break; } else pos++; }
    var parts = []; for (k = 0; k < on; k += 8192) parts.push(String.fromCharCode.apply(null, out.subarray(k, Math.min(on, k + 8192)))); return parts.join('');
  }

  // 自我驗證：跟原版逐字比對
  var samples = ['', 'a', 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', 'abababababcabcabcabcd', '{"n":"席琳結晶","cnt":12,"lv":80}',
    '😀😀😀 混合 ascii 和中文 中文中文 ' + Array(60).join('{"id":"wpn_aden_sword","en":9,"bless":true},'),
    JSON.stringify({ a: [1, 2, 3, 'abc', '天堂透視鏡'], b: Array(300).join('xĀy￿z') }),
    (function () { var t = '', x = 7; for (var q = 0; q < 3000; q++) { x = (x * 1103515245 + 12345) & 0x7fffffff; t += String.fromCharCode(32 + (x % 90), 0x4e00 + (x % 40)); } return t; })()];   // 會讓字典樹加倍
  var ok = true;
  try {
    var f16 = function (a) { return String.fromCharCode(a + 32); }, f64 = function (a) { return 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/='.charAt(a); };
    for (var s = 0; s < samples.length && ok; s++) {
      if (fast(samples[s], 15, f16) !== orig(samples[s], 15, f16)) ok = false;
      else if (fast(samples[s], 6, f64) !== orig(samples[s], 6, f64)) ok = false;
      else if (fast(samples[s], 16, String.fromCharCode) !== orig(samples[s], 16, String.fromCharCode)) ok = false;
    }
  } catch (e) { ok = false; }
  if (!ok) { console.warn('[AFK-fastlz] 自我驗證不一致，維持原版壓縮'); return; }
  fast.__afkFast = true;
  LZString._compress = fast;
  window.__afkFastLz = { orig: orig, fast: fast };
  console.log('[AFK-fastlz] 已啟用：存檔壓縮改用型別陣列字典樹（輸出與原版逐位元相同）');
})();

}catch(e){try{console.error("[pack] afk-fastlz.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-clanroster.js */
/* ============================================================================
 * afk-clanroster.js — 血盟名冊瘦身（限制記住的路過玩家人數）
 *
 * 名冊是什麼：核心把「遇過的玩家型 NPC」逐一登記在血盟共用桶
 *   （fb5_clan_state_v1 的 npcWorlds.*.memberships），記下他的職業、性向、等級偏移、
 *   隸屬血盟，好讓同一個名字下次再遇到還是同一個人。
 *
 * 為什麼要瘦身：那份名冊**只增不減**（核心只在「血盟消失」時清掉該盟成員，沒血盟的
 *   路人永遠留著），上限一萬筆。而野外 PVP 開著時，**每生成一個對手就要把整包名冊
 *   讀出來、改完、再寫回去**，一小時離線約 157 次 —— 名冊越大，每一次都越貴。
 *
 *   實測（玩家真實存檔·每 1 小時離線時間）：
 *     名冊 6,189 筆（未壓縮 826 KB）→ 20.0 秒；灌到上限 10,000 筆（1.29 MB）→ 36.6 秒。
 *     所以這是個「越玩越慢、慢到撞上限才停」的性質，不是固定成本。
 *
 * 留多少才夠：用核心真正的名字產生規則模擬 20 萬次遭遇（相異名字 29,080 個），
 *   以「最近遇過優先」保留 N 筆時，再遇到時認得出來的比例是
 *     100 筆 31% ／ 200 筆 39.5% ／ 500 筆 44% ／ 1,000 筆 50% ／ 10,000 筆 82%。
 *   曲線在 200 筆就轉彎（前 40% 幾乎都是那批短名字，它們佔 45% 的抽中機率、本來就一直重複）。
 *   200 → 10,000 是大 50 倍、每次寫貴 50 倍，只換到 42 個百分點的「路人職業跟上次一樣」。
 *   對照組：一位一切正常的玩家實際就只有 609 筆，離線結算 0.2~2.9 秒／離線小時。
 *
 * 保留規則（照「玩家感覺得到什麼」排）：
 *   - 盟主一律留：那是各血盟的固定門面，核心也會自己重建，砍了只是白費工。
 *   - 每個血盟留最近 KEEP_PER_CLAN 個成員：「敵盟固定班底」的體感來自這裡。
 *   - 沒血盟的路人留最近 KEEP_STRANGERS 個：這批是量最大、也最沒人記得的。
 *
 * 🚨 不動玩家自己的東西：被追殺清單／報復清單／擊殺密語／社交聯絡人都各自把完整資料
 *   存在角色存檔裡（見 js/03 的 pvpEnsureState、js/26 的 socialNpcContacts），
 *   不依賴這份名冊 —— 所以瘦身不會讓追你的人換一個職業，也不會弄丟你的聯絡人。
 *
 * 掛接：包住 _clanWriteState（寫入前修剪）與 pvpCreateRandomOpponent（記下「最後一次遇到」）。
 * ========================================================================== */
(function () {
    'use strict';

    if (window.AFK_TOGGLES) AFK_TOGGLES.register({
        id: 'clanroster', name: '血盟名冊瘦身', group: '系統與其他', def: true,
        desc: '只記住最近遇過的玩家，離線結算才不會越玩越慢；關掉會慢慢累積到一萬人'
    });

    if (typeof _clanWriteState !== 'function') {
        console.warn('[AFK-clanroster] 找不到 _clanWriteState，瘦身停用（遊戲照常運作）。');
        return;
    }
    if (_clanWriteState.__afkRoster) { console.log('[AFK-clanroster] hooks OK'); return; }   // 冪等：重複載入不疊包

    var KEEP_PER_CLAN  = 20;    // 每個血盟保留幾個非盟主成員（20 盟 → 最多 400 筆；夠撐起「固定班底」的體感）
    var KEEP_STRANGERS = 200;   // 沒血盟的路人保留幾個（模擬曲線的轉彎點，見檔頭）

    // 「最後一次遇到」：核心的 assignedAt 只在**第一次**登記時寫入，之後重複遇到不會更新，
    //   直接拿它當「最近」用會把「最常遇到的那批」（最早登記）優先砍掉——正好砍反。
    //   故自己記一份最後使用時間，寫入前套用到名冊上（assignedAt 沒有任何地方拿來做判斷，
    //   只在 npcClanSocialRoster 原樣回傳，改它是安全的）。
    var _lastSeen = Object.create(null);

    if (typeof pvpCreateRandomOpponent === 'function' && !pvpCreateRandomOpponent.__afkRoster) {
        var _origCreate = pvpCreateRandomOpponent;
        pvpCreateRandomOpponent = function () {
            var entry = _origCreate.apply(this, arguments);
            try { if (entry && entry.n) _lastSeen[String(entry.n).slice(0, 24)] = Date.now(); } catch (e) {}
            return entry;
        };
        pvpCreateRandomOpponent.__afkRoster = true;
    }

    // 一份名冊 → 修剪後的新名冊（回傳 null 代表沒超量、不必動）
    function trimMemberships(mem) {
        var names = Object.keys(mem);
        var byClan = Object.create(null), strangers = [], keep = Object.create(null), n, rec, i;
        for (i = 0; i < names.length; i++) {
            n = names[i]; rec = mem[n];
            if (!rec) continue;
            if (rec.leader) { keep[n] = rec; continue; }                 // 盟主無條件留
            if (rec.clanId) (byClan[rec.clanId] || (byClan[rec.clanId] = [])).push(n);
            else strangers.push(n);
        }
        var over = strangers.length > KEEP_STRANGERS;
        var clanIds = Object.keys(byClan);
        for (i = 0; i < clanIds.length; i++) if (byClan[clanIds[i]].length > KEEP_PER_CLAN) over = true;
        if (!over) return null;   // 沒超量：連排序都不做（一般玩家平常走這條，零成本）

        function recent(a, b) { return seenAt(b) - seenAt(a); }
        function seenAt(name) { return Math.max(_lastSeen[name] || 0, (mem[name] && mem[name].assignedAt) || 0); }
        for (i = 0; i < clanIds.length; i++) {
            byClan[clanIds[i]].sort(recent).slice(0, KEEP_PER_CLAN).forEach(function (nm) { keep[nm] = mem[nm]; });
        }
        strangers.sort(recent).slice(0, KEEP_STRANGERS).forEach(function (nm) { keep[nm] = mem[nm]; });
        return keep;
    }

    var _origWrite = _clanWriteState;
    _clanWriteState = function (st) {
        if (window.AFK_TOGGLES && !AFK_TOGGLES.enabled('clanroster')) return _origWrite(st);
        try {
            var worlds = st && st.npcWorlds;
            for (var mode in worlds) {
                var w = worlds[mode];
                if (!w || !w.memberships) continue;
                for (var nm in _lastSeen) if (w.memberships[nm]) w.memberships[nm].assignedAt = _lastSeen[nm];
                var trimmed = trimMemberships(w.memberships);
                if (trimmed) w.memberships = trimmed;
            }
        } catch (e) { /* 修剪失敗就照原樣寫入，絕不可因此讓血盟資料存不進去 */ }
        return _origWrite(st);
    };
    _clanWriteState.__afkRoster = true;

    window.AFK_CLANROSTER = {   // 供 afk-diag／問題回報取證（唯讀）
        keepPerClan: KEEP_PER_CLAN,
        keepStrangers: KEEP_STRANGERS,
        counts: function () {
            var out = {};
            try {
                var st = _clanReadState(), worlds = st && st.npcWorlds;
                for (var mode in worlds) if (worlds[mode] && worlds[mode].memberships) out[mode] = Object.keys(worlds[mode].memberships).length;
            } catch (e) {}
            return out;
        }
    };

    console.log('[AFK-clanroster] hooks OK');
})();

}catch(e){try{console.error("[pack] afk-clanroster.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-allyslim.js */
/* ============================================================================
 * afk-allyslim.js — 傭兵快照瘦身（把「沒有人讀」的欄位清空，不進存檔）
 *
 * 傭兵是「來源角色的深拷貝快照」，所以隊長的存檔裡，每個傭兵都各帶一份完整的角色資料——
 * 包含一堆對傭兵毫無意義的東西。實測三位玩家的全部存檔位（未壓縮 5,299 KB）：
 *   傭兵快照佔 1,644 KB（31%），其中光「廢品標記」就 824 KB（傭兵快照的一半）。
 *   單看最肥的一格：玩家A 存檔1 未壓縮 368 KB，其中玩家自己的廢品標記 48 KB
 *   ＋三個傭兵各帶一份共 122 KB ＝ 170 KB（46%）都是廢品標記。
 *
 * 上游本來就在做同一件事，只是漏了幾個：buildAlly 尾端 `delete ally.summonsV2 … relicDex`
 * （註解寫「無人讀取·純存檔肥大」）、_allyLevelRecompute 尾端 delete 四個收集冊桶。
 * 這支把同一個處理補到剩下的大戶身上。
 *
 * 怎麼確認「沒有人讀」（新增欄位到 DEAD 之前，這三關都要過）：
 *   1. `player = ally` 的視窗裡只跑 recomputeStats()（buildAlly 與 _allyLevelRecompute 皆然）
 *      → js/02 整份不能出現該欄位。
 *   2. js/06（傭兵專屬邏輯）整份不能出現。
 *   3. 全 repo 搜 `.<欄位>` 只能出現在 `player.` 前綴（也就是永遠只對主玩家操作）。
 *   目前 DEAD 這六個都是三關全過；`config` 是反例（js/06:788 會讀 ally.config）故不能清。
 *
 * 🚨 為什麼清空而不是 delete：萬一哪天上游新增一段在 player=ally 視窗裡讀它的程式碼，
 *   `{}` 只是讀到空的、`undefined` 會直接丟例外。留著空殼幾乎不佔位元組，卻換掉一整類崩潰。
 *
 * 🚨 為什麼不會弄壞來源角色的資料：解雇／刷新傭兵時寫回來源存檔的是 _settleAllyExpDirect，
 *   它用 _allyManagerSource 從 localStorage **重新讀一份**來源存檔再改 exp/lv/性向
 *   （js/06:3697），從來不是把傭兵快照整個寫回去。所以清空快照動不到來源角色的廢品標記。
 *
 * 掛接：包 saveGame（存檔前清一次）——一個掛點就涵蓋所有產生傭兵的路徑，
 *   而且**既有存檔的舊快照也會在下一次存檔時自動瘦身**，不必等傭兵被重建。
 * ========================================================================== */
(function () {
    'use strict';

    if (window.AFK_TOGGLES) AFK_TOGGLES.register({
        id: 'allyslim', name: '傭兵快照瘦身', group: '系統與其他', def: true,
        desc: '存檔小三成左右；關掉會讓存檔空間吃緊得更快'
    });

    if (typeof window.saveGame !== 'function') {
        console.warn('[AFK-allyslim] 找不到 saveGame，瘦身停用（遊戲照常運作）。');
        return;
    }
    if (window.saveGame.__afkSlim) { console.log('[AFK-allyslim] hooks OK'); return; }   // 冪等：重複載入不疊包

    // 傭兵快照裡「沒有任何程式碼會讀」的欄位（判定方式見檔頭三關）。括號內是三位玩家實測合計。
    var DEAD = [
        'junkPrefs',        // 廢品標記（824 KB）——隊長自己那份照留，只清傭兵身上的副本
        'pvpAlignLock',     // 性向鎖（180 KB）
        'pandoraMarket2',   // 潘朵拉遺物市場（62 KB）
        '_offStats',        // 離線統計（32 KB）
        'autoSellRules',    // 自動販賣規則（13 KB）
        'lastMapByCat'      // 各類別最後所在地圖（13 KB）
    ];

    function slimOne(ally) {
        if (!ally || typeof ally !== 'object') return 0;
        var freed = 0;
        for (var i = 0; i < DEAD.length; i++) {
            var k = DEAD[i], v = ally[k];
            if (v == null || typeof v !== 'object') continue;
            if (Array.isArray(v)) { if (v.length) { freed += v.length; ally[k] = []; } }
            else { var n = Object.keys(v).length; if (n) { freed += n; ally[k] = {}; } }
        }
        return freed;
    }

    var _freedTotal = 0;
    var _origSave = window.saveGame;
    window.saveGame = function () {
        if (!window.AFK_TOGGLES || AFK_TOGGLES.enabled('allyslim')) {
            try {
                var list = (typeof player !== 'undefined' && player && player.allies) || [];
                for (var i = 0; i < list.length; i++) _freedTotal += slimOne(list[i]);
            } catch (e) { /* 清不動就照原樣存，絕不可因此讓存檔存不進去 */ }
        }
        return _origSave.apply(this, arguments);
    };
    window.saveGame.__afkSlim = true;

    window.AFK_ALLYSLIM = {   // 供 afk-diag／問題回報取證（唯讀）
        fields: DEAD.slice(),
        freedEntries: function () { return _freedTotal; }   // 累計清掉幾筆（0＝本來就沒有肥資料）
    };

    console.log('[AFK-allyslim] hooks OK');
})();

}catch(e){try{console.error("[pack] afk-allyslim.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-ui.js */
/*
 * afk-ui.js — 統一自製彈窗:全域接管 window.alert
 *
 * 為什麼:原生 alert 在 iOS Safari 會被「抑制連續彈窗」,且外觀與遊戲不統一。
 *   alert 是「純通知、無回傳值」,可安全地全域換成自製非阻塞彈窗,原作者所有 alert 自動套用。
 *   ※ confirm/prompt 會「同步回傳」使用者的選擇,自製彈窗本質非同步、無法 drop-in 取代,
 *     不在本檔處理(要換得逐個攔按鈕重寫流程,如登出/倉庫的做法)。
 *
 * 行為:接管後 alert(msg) → 置中深色卡片 + 「確定」鈕(沿用登出視窗樣式)。
 *   多則 alert 自動排隊依序顯示。關閉:點確定 / 點背景 / Enter / Esc。
 *   保留原生 alert 作為極早期(DOM 未就緒)的兜底。
 *
 * 優雅降級:document.body 不存在時退回原生 alert,不影響遊戲。
 * 純接管 window.alert + 自注 DOM/CSS,無「必須命中的原作者 DOM 掛點」,故不列入 smoke-hooks。
 */

// ── 全站唯一的瀏覽歷史層管理器(window.AFK_NAV;AFK_UI.openLayer/closeLayer 是它的別名) ──────
//
// 為什麼要「唯一」:popstate 是 window 級事件——任何一次 history.back() 都會通知**所有**監聽器。
//   過去彈窗(afk-ui)、返回鍵(afk-backnav)、掉落查詢、小百科各自管一套「計數器 + 抑制旗標」,
//   而抑制旗標只擋得住「自己發的 back」,擋不住別人發的 → 在掉落查詢裡跳個提示視窗再關掉,
//   掉落查詢就會把別人的 back 當成自己的、把計數器減掉卻沒退掉自己那格歷史 → 留下一格沒人認領的
//   死歷史。每跑一輪多留一格,玩家最後得按好幾下返回鍵才離得開 PWA(而且按下去畫面毫無反應)。
//
// 作法:改用「序號對齊」取代計數器+旗標。每壓一層就給一個遞增序號寫進 history.state.afkNav,
//   popstate 時**只看目前歷史停在第幾號**,把序號比它大的層全部關掉。誰發的 back 都算得對、
//   重複觸發也冪等,因此不需要任何抑制旗標。
//
// 用法:h = AFK_NAV.push(closeFn) 開層;主動關(✕/點背景/按鈕)呼叫 AFK_NAV.pop(h)。
//   跨頁交接(掉落查詢↔小百科 互相切換,共用同一格歷史):來源 AFK_NAV.handoff(h),目的地 AFK_NAV.claim()。
(function () {
  var N = (window.AFK_NAV = window.AFK_NAV || {});
  if (N._init) return;
  N._init = true;

  var stack = [];        // LIFO:每層 { seq, close };與「基準點以上的歷史格」一一對應
  var seq = 0;           // 全站共用的遞增序號(寫進 history.state.afkNav)
  var parked = null;     // handoff 暫存的層(等對方 claim)
  var pendingBack = 0, flushing = false, inFlightBack = 0, reconciling = false;

  function curSeq() { try { return (history.state && history.state.afkNav) || 0; } catch (e) { return 0; } }

  // 把「還沒發出的 back」集中到下一個 task 一次發:同一輪事件裡連關兩層時,
  //   history.back() 是非同步的,逐次比對歷史位置會誤判(第二次看到的還是舊位置)。
  function scheduleBack(n) {
    pendingBack += n;
    if (flushing || inFlightBack) return;
    flushing = true;
    setTimeout(function () {
      var k = pendingBack; pendingBack = 0; flushing = false;
      if (k > 0) {
        inFlightBack = k;
        try { history.go(-k); } catch (e) { inFlightBack = 0; flushDeferred(); }
      } else flushDeferred();
    }, 0);
  }

  // A programmatic traversal is asynchronous. New windows opened while it is
  // in flight must not be mistaken for windows the old Back event should close.
  function flushDeferred() {
    if (inFlightBack || pendingBack || reconciling) return;
    stack.forEach(function (h) {
      if (!h.deferred) return;
      delete h.deferred;
      try { history.pushState({ afkNav: h.seq }, ''); } catch (e) {}
    });
  }

  N.push = function (closeFn) {
    var h = { seq: ++seq, close: (typeof closeFn === 'function') ? closeFn : function () {} };
    stack.push(h);
    // 有還沒發出的 back → 一退一進互相抵銷,就地換掉那格的擁有者即可(跨頁切換走這條,不會多留歷史)
    if (inFlightBack || reconciling) h.deferred = true;
    else if (pendingBack > 0) { pendingBack--; try { history.replaceState({ afkNav: h.seq }, ''); } catch (e) {} }
    else { try { history.pushState({ afkNav: h.seq }, ''); } catch (e) {} }
    return h;
  };

  N.pop = function (h) {
    var i = h ? stack.indexOf(h) : -1;
    if (i < 0) return;
    var doomed = stack.splice(i);        // 自己與壓在自己上面的層一起收(歷史格是連續的)
    var entries = doomed.filter(function (x) { return !x.deferred; }).length;
    if (entries) scheduleBack(entries);
    for (var k = doomed.length - 1; k >= 0; k--) { try { doomed[k].close(); } catch (e) {} }
  };

  // 只收自己這一層、不連帶關掉壓在上面的層（手機版外殼收「已經自己關掉的視窗」的返回層用；玩家 11-11 15:29）
  //   歷史裡那一格留著：之後按返回經過它時沒有層要關，頂多多按一次。
  N.drop = function (h) {
    var i = h ? stack.indexOf(h) : -1;
    if (i < 0) return;
    if (i === stack.length - 1) return N.pop(h);
    stack.splice(i, 1);
  };
  N.top = function () { return stack.length ? stack[stack.length - 1] : null; };
  N.depth = function () { return stack.length; };
  // 跨頁交接:來源不關歷史、把層寄放著,目的地 claim 後改指向自己的關閉函式(整段切換只佔一格歷史)
  N.handoff = function (h) { if (h && stack.indexOf(h) >= 0) parked = h; };
  N.claim = function (closeFn) {
    var h = parked; parked = null;
    if (!h || stack.indexOf(h) < 0) return null;
    if (typeof closeFn === 'function') h.close = closeFn;
    return h;
  };

  window.addEventListener('popstate', function () {
    var cur = curSeq();
    // ⚠ 先把要關的層全部從 stack 摘下來再逐一 close():close() 裡可能又 push 新層
    //   (如返回鍵從創角退回角色選擇後要重新押一格),邊走邊關會把剛押的那格立刻again關掉。
    inFlightBack = 0; reconciling = true;
    var doomed = stack.filter(function (h) { return !h.deferred && h.seq > cur; }).reverse();
    stack = stack.filter(function (h) { return h.deferred || h.seq <= cur; });
    try {
      for (var i = 0; i < doomed.length; i++) { try { doomed[i].close(); } catch (e) {} }
    } finally { reconciling = false; }
    if (pendingBack) scheduleBack(0);
    else flushDeferred();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !stack.length) return;
    e.preventDefault();
    N.pop(N.top());
  });

  // 相容既有呼叫端(afk-storage / afk-diag / afk-history / afk-mobname / afk-reissueid / afk-battlehud / afk-pwa)
  var U = (window.AFK_UI = window.AFK_UI || {});
  U.openLayer = function (closeFn) { return N.push(closeFn); };
  U.closeLayer = function (layer) { return N.pop(layer); };
})();

(function () {
  // 玩家 2026-10-29 21:07：物品說明框（核心 .game-tooltip，z-index 80）跑到 NPC 浮動視窗（9700）後面 → 一律墊到最上層（橫幅除外）
  (function () {
    try {
      if (document.getElementById('afk-tip-top')) return;
      var st = document.createElement('style'); st.id = 'afk-tip-top';
      st.textContent = '.game-tooltip{z-index:100500 !important;}';
      (document.head || document.documentElement).appendChild(st);
    } catch (e) {}
  })();
  var nativeAlert = (typeof window.alert === 'function') ? window.alert.bind(window) : null;
  var queue = [];
  var modal = null, msgEl = null, okBtn = null, showing = false, layer = null;

  function injectCss() {
    if (document.getElementById('afk-ui-css')) return;
    var s = document.createElement('style');
    s.id = 'afk-ui-css';
    s.textContent = [
      '#afk-alert-modal{display:none;position:fixed;inset:0;top:var(--orig-bar-h,0px);z-index:10000;background:rgba(2,6,23,0.7);align-items:center;justify-content:center;padding:24px;}',
      '#afk-alert-modal.open{display:flex;}',
      '#afk-alert-card{width:min(360px,92vw);background:#0f172a;border:1px solid #334155;border-radius:12px;padding:20px;box-shadow:0 20px 60px rgba(0,0,0,.6);}',
      '#afk-alert-msg{color:#e2e8f0;font-size:15px;line-height:1.7;text-align:center;margin-bottom:18px;word-break:break-word;}',
      '#afk-alert-ok{display:block;width:100%;padding:11px;border-radius:8px;font-size:15px;font-weight:bold;cursor:pointer;font-family:inherit;border:1px solid #d97706;background:#b45309;color:#fff;}',
      '#afk-alert-ok:active{background:#92400e;}'
    ].join('');
    (document.head || document.documentElement).appendChild(s);
  }

  function build() {
    injectCss();
    modal = document.createElement('div');
    modal.id = 'afk-alert-modal';
    modal.innerHTML =
      '<div id="afk-alert-card">' +
        '<div id="afk-alert-msg"></div>' +
        '<button id="afk-alert-ok" type="button">確定</button>' +
      '</div>';
    document.body.appendChild(modal);
    msgEl = modal.querySelector('#afk-alert-msg');
    okBtn = modal.querySelector('#afk-alert-ok');
    okBtn.addEventListener('click', requestClose);
    modal.addEventListener('click', function (e) { if (e.target === modal) requestClose(); });   // 點背景關閉
    document.addEventListener('keydown', function (e) {                                          // Enter 關閉(Esc / 返回鍵交給 AFK_UI 共用管理器)
      if (showing && e.key === 'Enter') { e.preventDefault(); requestClose(); }
    });
  }
  // 主動關(確定鈕 / 點背景 / Enter):走 AFK_UI 退一格歷史並觸發 dismiss;沒有 AFK_UI 時直接 dismiss
  function requestClose() {
    if (!showing) return;
    if (layer && window.AFK_UI) AFK_UI.closeLayer(layer); else dismiss();
  }

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function showNext() {
    if (showing || !queue.length) return;
    if (!modal) build();
    showing = true;
    var msg = queue.shift();
    msgEl.innerHTML = esc(msg).replace(/\n/g, '<br>');   // 原生 alert 的 \n 換行 → <br>;內容先逸出避免 HTML 注入
    modal.classList.add('open');
    layer = window.AFK_UI ? AFK_UI.openLayer(dismiss) : null;   // 壓一層 → 手機返回鍵 / ESC 可關
    try { okBtn.focus(); } catch (e) {}
  }

  // 實際收起(由 AFK_UI 在返回鍵 / closeLayer 時呼叫;不自行動歷史)
  function dismiss() {
    if (!showing) return;
    showing = false;
    layer = null;
    modal.classList.remove('open');
    if (queue.length) setTimeout(showNext, 0);   // 還有排隊的下一則接著顯示
  }

  window.alert = function (msg) {
    if (!document.body) { if (nativeAlert) nativeAlert(msg); return; }   // 極早期(body 未就緒)退回原生
    queue.push(msg == null ? '' : msg);
    showNext();
  };

  console.log('[AFK-ui] hooks OK(window.alert 已接管為自製彈窗)');
})();

// ── 共用「確認彈窗」AFK_UI.confirm(opts) ─────────────────────────────
//   opts:{ title, message, okText='確定', cancelText='取消', danger=false, requireText, onOk, onCancel, onDismiss }
//   requireText='某句話' → 視窗多一個輸入框,打對那句話之前「確定」按不下去(擋手滑點過去)。
//     不傳＝完全維持原本行為(沒有輸入框、確定一開始就能按)。
//   非阻塞(confirm 無法同步回傳,故用 callback):確定→onOk();取消鈕→onCancel()。
//   點背景/ESC/返回鍵=「沒做決定」→ onDismiss();沒給 onDismiss 才退回 onCancel()(與舊行為相容)。
//   ⚠ 兩個鈕代表「二選一」(如靈魂之球選哪把魔杖)時務必給 onDismiss,否則誤觸背景會幫玩家做掉決定。
//   深色雙鈕卡片,沿用 alert 卡片樣式;透過 AFK_UI.openLayer 壓一層→手機返回鍵/ESC 可關。
//   優雅降級:document.body 未就緒退回原生 confirm。
(function () {
  var U = (window.AFK_UI = window.AFK_UI || {});
  var modal = null, titleEl, msgEl, reqEl, reqLabel, inputEl, okBtn, cancelBtn, layer = null, showing = false, cb = {}, pendingOk = false, decided = false;
  var reqText = '';   // 非空＝要先打對這句話才解鎖「確定」

  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function syncOk() { okBtn.disabled = !!reqText && inputEl.value.trim() !== reqText; }

  function injectCss() {
    if (document.getElementById('afk-confirm-css')) return;
    var s = document.createElement('style');
    s.id = 'afk-confirm-css';
    s.textContent = [
      '#afk-confirm-modal{display:none;position:fixed;inset:0;top:var(--orig-bar-h,0px);z-index:10001;background:rgba(2,6,23,0.7);align-items:center;justify-content:center;padding:24px;}',
      '#afk-confirm-modal.open{display:flex;}',
      // 直向 flex＋標題/輸入框/按鈕固定、只有訊息區捲動:訊息長一點(或畫面矮一點)時,
      //   底部按鈕永遠留在畫面上。`max-height:100%` 是相對 modal 的內容區,而 modal 已經
      //   讓開橫幅(top:--orig-bar-h)並留了 24px padding → 不必自己重算橫幅高度。
      //   (320x568 這種小螢幕實測會超出畫面、按不到「確定」;同 afk-toggles 面板的作法。)
      '#afk-confirm-card{width:min(380px,92vw);max-height:100%;display:flex;flex-direction:column;background:#0f172a;border:1px solid #334155;border-radius:12px;padding:20px;box-shadow:0 20px 60px rgba(0,0,0,.6);}',
      '#afk-confirm-title{flex:none;color:#f8fafc;font-size:16px;font-weight:bold;text-align:center;margin-bottom:10px;}',
      '#afk-confirm-msg{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;color:#cbd5e1;font-size:14px;line-height:1.7;text-align:center;margin-bottom:18px;word-break:break-word;}',
      '#afk-confirm-req{flex:none;margin:0 0 16px;color:#cbd5e1;font-size:13px;text-align:left;line-height:1.6;}',
      '#afk-confirm-req b{color:#fbbf24;}',
      // ⚠ font-size 一定要 ≥16px:iOS Safari 對小於 16px 的輸入框會在 focus 時自動放大整頁,之後縮不回去。
      '#afk-confirm-input{width:100%;margin-top:7px;box-sizing:border-box;background:#0b1222;border:1px solid #334155;color:#e2e8f0;border-radius:8px;padding:9px 11px;font-size:16px;font-family:inherit;}',
      '#afk-confirm-btns{flex:none;display:flex;gap:10px;}',
      '.afk-confirm-btn{flex:1;padding:11px;border-radius:8px;font-size:15px;font-weight:bold;cursor:pointer;font-family:inherit;border:1px solid;}',
      '.afk-confirm-btn:disabled{opacity:.4;cursor:not-allowed;}',
      '#afk-confirm-cancel{border-color:#475569;background:#334155;color:#e2e8f0;}',
      '#afk-confirm-cancel:active{background:#1e293b;}',
      '#afk-confirm-ok{border-color:#d97706;background:#b45309;color:#fff;}',
      '#afk-confirm-ok:active{background:#92400e;}',
      '#afk-confirm-ok.danger{border-color:#dc2626;background:#b91c1c;}',
      '#afk-confirm-ok.danger:active{background:#991b1b;}'
    ].join('');
    (document.head || document.documentElement).appendChild(s);
  }
  function build() {
    injectCss();
    modal = document.createElement('div');
    modal.id = 'afk-confirm-modal';
    modal.innerHTML =
      '<div id="afk-confirm-card">' +
        '<div id="afk-confirm-title"></div>' +
        '<div id="afk-confirm-msg"></div>' +
        '<div id="afk-confirm-req"><span id="afk-confirm-reqlabel"></span>' +
          '<input id="afk-confirm-input" type="text" autocomplete="off" spellcheck="false"></div>' +
        '<div id="afk-confirm-btns">' +
          '<button id="afk-confirm-cancel" class="afk-confirm-btn" type="button"></button>' +
          '<button id="afk-confirm-ok" class="afk-confirm-btn" type="button"></button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(modal);
    titleEl = modal.querySelector('#afk-confirm-title');
    msgEl = modal.querySelector('#afk-confirm-msg');
    reqEl = modal.querySelector('#afk-confirm-req');
    reqLabel = modal.querySelector('#afk-confirm-reqlabel');
    inputEl = modal.querySelector('#afk-confirm-input');
    okBtn = modal.querySelector('#afk-confirm-ok');
    cancelBtn = modal.querySelector('#afk-confirm-cancel');
    okBtn.addEventListener('click', function () { closeWith(true); });
    cancelBtn.addEventListener('click', function () { closeWith(false); });
    inputEl.addEventListener('input', syncOk);
    inputEl.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !okBtn.disabled) closeWith(true); });
    modal.addEventListener('click', function (e) { if (e.target === modal) dismiss(); });   // 點背景=沒做決定
  }
  // 按鈕:記下選擇(decided)→走 AFK_UI 退一格歷史並觸發 doClose
  function closeWith(ok) {
    if (!showing) return;
    pendingOk = ok; decided = true;
    if (layer && U.closeLayer) U.closeLayer(layer); else doClose();
  }
  // 點背景:不記選擇 → doClose 走 onDismiss
  function dismiss() {
    if (!showing) return;
    if (layer && U.closeLayer) U.closeLayer(layer); else doClose();
  }
  // 實際收起(由 AFK_UI 於返回鍵/ESC/closeLayer 呼叫;返回鍵/ESC 未經 closeWith→decided=false)
  function doClose() {
    if (!showing) return;
    showing = false;
    modal.classList.remove('open');
    var fn = decided ? (pendingOk ? cb.onOk : cb.onCancel) : (cb.onDismiss || cb.onCancel);
    layer = null; cb = {}; pendingOk = false; decided = false;
    if (typeof fn === 'function') { try { fn(); } catch (e) {} }
  }
  U.confirm = function (opts) {
    opts = opts || {};
    if (!document.body) {   // 極早期(body 未就緒)退回原生視窗
      var head = (opts.title ? opts.title + '\n' : '') + (opts.message || '');
      // requireText 是一道閘,退化路徑也要保留(用 prompt),否則這條路等於不必打字就能確定
      var pass = opts.requireText
        ? String(window.prompt(head + '\n\n請輸入「' + opts.requireText + '」以繼續') || '').trim() === opts.requireText
        : window.confirm(head);
      if (pass) { if (opts.onOk) opts.onOk(); } else { if (opts.onCancel) opts.onCancel(); }
      return;
    }
    if (!modal) build();
    // 玩家 11-11 19:27：之前那個確認視窗如果已經看不到（被別的畫面收掉、沒走 doClose），不要卡住新的確認——先把舊的狀態清掉
    if (showing) {
      var vis = modal.classList.contains('open') && modal.isConnected && getComputedStyle(modal).display !== 'none' && modal.getBoundingClientRect().height > 0;
      if (vis) return;   // 一次只顯示一個
      showing = false; modal.classList.remove('open'); try { if (layer && U.closeLayer) U.closeLayer(layer); } catch (e) {} layer = null; cb = {};
    }
    showing = true; pendingOk = false; decided = false;
    cb = { onOk: opts.onOk, onCancel: opts.onCancel, onDismiss: opts.onDismiss };
    titleEl.innerHTML = esc(opts.title || '確認');
    titleEl.style.display = (opts.title === '') ? 'none' : '';
    msgEl.innerHTML = esc(opts.message || '').replace(/\n/g, '<br>');
    msgEl.style.textAlign = opts.align === 'left' ? 'left' : '';   // 預設維持置中;條列式訊息傳 align:'left'(置中的條列折行後會歪掉)
    // 每次開啟都重設:視窗是建一次重複用的,不清會把上一次打過的字留著＝下次一開就已解鎖
    reqText = opts.requireText || '';
    reqEl.style.display = reqText ? '' : 'none';
    inputEl.value = '';
    if (reqText) { reqLabel.innerHTML = '請輸入 <b>' + esc(reqText) + '</b> 才能繼續：'; inputEl.placeholder = reqText; }
    syncOk();
    okBtn.textContent = opts.okText || '確定';
    cancelBtn.textContent = opts.cancelText || '取消';
    okBtn.classList.toggle('danger', !!opts.danger);
    modal.classList.add('open');
    layer = U.openLayer ? U.openLayer(doClose) : null;   // ESC/返回鍵/背景=取消
    try { okBtn.focus(); } catch (e) {}
  };
})();

// ── 浮動視窗（NPC／血盟攻城／傲慢之塔入口…）在狩獵中打開看不到（玩家 2026-10-30 02:07）──
//   #town-interaction-container 原本放在 #town-view 裡；狩獵時 #town-view 是隱藏的 → 視窗「打開了」但 0×0 看不到，
//   頁面捲動也被鎖住，玩家以為整頁卡死（Lv9 王族在野外按血盟分頁的「攻城」就是這樣）。
//   打開時如果它的上層是隱藏的，就搬到 body（跟黑市快捷鍵同一招），並把內容捲回最上面。
(function () {
  'use strict';
  var fix = function () {
    try {
      var tic = document.getElementById('town-interaction-container'); if (!tic || tic.classList.contains('hidden')) return;
      var r = tic.getBoundingClientRect();
      if ((r.width < 2 || r.height < 2) && tic.parentElement !== document.body) document.body.appendChild(tic);
      var c = document.getElementById('interaction-content'); if (c) c.scrollTop = 0;
      tic.scrollTop = 0;
    } catch (e) {}
  };
  ['openTownFloatWindow', 'interactNPC'].forEach(function (k) {
    if (typeof window[k] !== 'function') return;
    var o = window[k];
    window[k] = function () { var r = o.apply(this, arguments); fix(); return r; };
  });
  window.__afkFloatFix = fix;
  // 保險：之後的外掛如果不經過上面兩個函式直接打開視窗，每秒檢查一次「開著卻 0×0」也會搬出來（只量大小，不捲動）
  setInterval(function () {
    try {
      var tic = document.getElementById('town-interaction-container'); if (!tic || tic.classList.contains('hidden') || tic.parentElement === document.body) return;
      if (tic.closest('.lm-detail-page')) return;   // 11-11：手機殼的頁面被上一層（例如確認視窗）蓋住時本來就是 0×0，不能搬走，否則確認完回來是空白頁
      var r = tic.getBoundingClientRect(); if (r.width < 2 || r.height < 2) document.body.appendChild(tic);
    } catch (e) {}
  }, 1000);
})();

}catch(e){try{console.error("[pack] afk-ui.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-extradata.js */
/*
 * afk-extradata.js — 小百科(afk-wiki) 與 掉落查詢(afk-dex) 共用的「手動補充」資料。
 *
 * 純資料外掛:只定義全域 window.AFK_EXTRA,不掛 DOM、不依賴遊戲函式、最先載入。
 * 讀的人(dex/wiki)都自己判斷存在與否 → 這支沒載到時兩邊照常運作,只是少了手動補充(優雅降級)。
 *
 * 維護原則(重要):
 *   只放「無法從遊戲 DB 動態算」的手動補充。能動態算的別搬進來——
 *   製作配方讀 CRAFT_RECIPES / DEMONKING_RECIPES、掉落讀 MOB_DROPS、數值讀 DB.items、
 *   召喚分級讀 summonTierByLevel…那些維持各自動態讀取,免得這份清單變一堆會過時的死資料。
 *
 * 以後要補一件裝備的取得方式 / 一個法術的白話,改這一支就好,dex 跟 wiki 兩邊同時生效。
 */
(function () {
  window.AFK_EXTRA = {

    // ── 🗺️ 統一地圖名解析（唯一一份；afk-dex / afk-wiki / js/offline.js(核心) / afk-slotinfo 都呼叫這份）──
    //   涵蓋：風木地監、遺忘之島、時空裂痕、隱藏狩獵區域(HIDDEN_AREA_NAMES)、攀登(pride_fN / pride_a_b)、
    //   選單地圖(MAP_REGIONS 的 t 優先，其次 MAP_CATEGORIES)、攻城(SIEGE_CITY)、村莊(DB.towns)；查不到回 id。
    //   ⭐ 以後作者新增「不在 MAP_CATEGORIES 的地圖類型」只要改這一處，四支外掛同時生效（免再逐份補）。
    //   讀的是遊戲執行期全域，外掛載入順序不影響（呼叫時才求值）。
    mapName: function (id) {
      try {
        if (!id || typeof id !== 'string') return id || '?';
        if (id === 'afk_dummy') return '木人場';   // 🥊 木人場(afk-training 外掛假地圖):選角畫面/離線摘要等顯示中文,不露 afk_dummy
        if (id === 'windwood_dungeon') return '風木地監';
        if (id === 'oblivion_island') return '遺忘之島';
        if (id === 'oblivion_travel') return '遺忘之島途中';
        if (id === 'rift_battle') return '時空裂痕';
        if (id === 'arena_pvp') return '決鬥競技場';   // ⚔️ 上游 v3.7.4 存檔 PvP 用圖(不在 MAP_CATEGORIES,查不到中文名)
        if (typeof SANCTUARY_MAP_NAMES !== 'undefined' && SANCTUARY_MAP_NAMES[id]) return SANCTUARY_MAP_NAMES[id];   // 🌑 黑暗妖精聖地 3 隱藏圖（js/11 定義）
        if (typeof HIDDEN_AREA_NAMES !== 'undefined' && HIDDEN_AREA_NAMES[id]) return HIDDEN_AREA_NAMES[id];   // 🏛️ 隱藏狩獵區域
        if (typeof ANTHARAS_AREA_NAMES !== 'undefined' && ANTHARAS_AREA_NAMES[id]) return ANTHARAS_AREA_NAMES[id];   // 🐉 侵蝕的安塔瑞斯巢穴 4 區（js/05 定義，不在 MAP_CATEGORIES）
        if (typeof SiegeV2 !== 'undefined' && SiegeV2.stages) {   // 🏰 攻城戰 v2 各階段戰場（js/30 定義，不在 MAP_CATEGORIES / SIEGE_CITY）
          for (var si = 0; si < SiegeV2.stages.length; si++) if (SiegeV2.stages[si].map === id) return SiegeV2.stages[si].mapName;   // 讀上游自己的 stage 表→作者補其他城的階段時自動跟上
        }
        var pf = /^pride_f(\d+)$/.exec(id); if (pf) return '傲慢之塔 ' + pf[1] + ' 樓';
        var pr = /^pride_(\d+)_(\d+)$/.exec(id); if (pr) return '傲慢之塔 ' + pr[1] + '~' + pr[2] + ' 樓（直接挑戰）';
        // 🗺️ MAP_REGIONS 的 t 優先於 MAP_CATEGORIES：地圖改版後選單顯示的是前者(較精確,如「奇岩城鎮/奇岩周邊」都叫「奇岩」)，
        //    照後者顯示會與玩家在選單看到的對不起來，兩張不同的圖還會顯示成同一個名字。
        if (typeof MAP_REGIONS !== 'undefined') {
          for (var ri = 0; ri < MAP_REGIONS.length; ri++) {
            var rms = MAP_REGIONS[ri].maps || [];
            for (var rj = 0; rj < rms.length; rj++) if (rms[rj].v === id && rms[rj].t) return rms[rj].t;
          }
        }
        if (typeof MAP_CATEGORIES !== 'undefined') {
          for (var c in MAP_CATEGORIES) { var l = MAP_CATEGORIES[c]; for (var i = 0; i < l.length; i++) if (l[i].v === id) return l[i].t; }
        }
        if (typeof SIEGE_CITY !== 'undefined') {
          for (var k in SIEGE_CITY) { var s = SIEGE_CITY[k]; if (s.outer === id) return s.outerName; if (s.inner === id) return s.innerName; if (s.castle === id) return s.castleName; }
        }
        if (typeof DB !== 'undefined' && DB.towns && DB.towns[id]) return DB.towns[id].n;
      } catch (e) {}
      return id;
    },

    // ── 🗺️ 地圖所屬「領域」(新版地圖選單左側分組;讀 MAP_REGIONS)；查不到(隱藏區/攻城等)回 '' ──
    mapRegion: function (id) {
      try {
        if (id && typeof MAP_REGIONS !== 'undefined') {
          for (var i = 0; i < MAP_REGIONS.length; i++) {
            var r = MAP_REGIONS[i], ms = r.maps || [];
            for (var j = 0; j < ms.length; j++) if (ms[j].v === id) return r.label;
          }
        }
      } catch (e) {}
      return '';
    },
    // ── 地圖名前面帶「領域」(地圖改版後給新人找圖用):「領域·地圖名」；無領域就只回名 ──
    //   [name] 只是 mapName 查不到時的備援(村莊那邊傳 DB.towns 的名字);查得到一律以 mapName 為準,
    //   否則村莊會退回 DB.towns 的舊名(「奇岩」)、跟地圖選單的「奇岩城鎮」對不起來。
    //   有領域就一律冠上,不因「名稱裡已經有領域名」而省略(「古魯丁·古魯丁周邊」照寫)——
    //   格式一致,玩家一眼就知道前面那段是選單左邊要選的領域。
    mapNameWithRegion: function (id, name) {
      var nm = this.mapName(id); if (nm === id && name) nm = name;
      var reg = this.mapRegion(id);
      return reg ? (reg + '·' + nm) : nm;
    },

    // ── 物品取得方式(特殊、可控的取得鏈;一般抽獎/掉落不放這,交給掉落查詢動態呈現)──
    //   key   = 物品 id
    //   short = 掉落查詢物品卡用的簡短一行
    //   chain = 小百科傳說裝備頁用的完整鏈(可含 <br>;連前置道具的掉落來源都寫清楚)
    itemAcquire: {
      // 🦴 席琳遺骸 8 部位：怪物不掉、不可製作、商店沒有 → 只能靠這兩條路（同一段文字，逐件掛上）
      rem_claw:  { short: '席琳神殿「伊奧」用席琳結晶 ×1 兌換（詞綴隨機一種）。' },
      rem_eye:   { short: '席琳神殿「伊奧」用席琳結晶 ×1 兌換（詞綴隨機一種）。' },
      rem_blood: { short: '席琳神殿「伊奧」用席琳結晶 ×1 兌換（詞綴隨機一種）。' },
      rem_flesh: { short: '席琳神殿「伊奧」用席琳結晶 ×1 兌換（詞綴隨機一種）。' },
      rem_heart: { short: '席琳神殿「伊奧」用席琳結晶 ×1 兌換（詞綴隨機一種）。' },
      rem_bone:  { short: '席琳神殿「伊奧」用席琳結晶 ×1 兌換（詞綴隨機一種）。' },
      rem_fang:  { short: '席琳神殿「伊奧」用席琳結晶 ×1 兌換（詞綴隨機一種）。' },
      rem_scale: { short: '席琳神殿「伊奧」用席琳結晶 ×1 兌換（詞綴隨機一種）。' },
      rem_soul:  { short: '瘋狂席琳模式的謀叛者的低語：每隻頭目倒下時 5% 掉落；伊奧不兌換。' },
      doll_bag: {
        short: '向威頓村「魔法娃娃商人」用重複的「銀卡」兌換（1:1，需該怪卡片圖鑑已開到金階）。打開隨機獲得一隻一～二階魔法娃娃。',
      },
      doll_box_high: {
        short: '向威頓村「魔法娃娃商人」用重複的「金卡」兌換（1:1，需該怪卡片圖鑑已開到金階）。打開隨機獲得二～四階魔法娃娃（80% 二階／18% 三階／2% 四階）。',
      },
      mat_holy_relic: {
        short: '持有「死亡騎士之印記」時，在拉斯塔巴德區域擊敗任何怪 0.1% 掉落；印記由格蘭肯神殿．長老之室的八位長老（長老．琪娜、長老．安迪斯、長老．巴塔斯、長老．巴洛斯、長老．巴陸德、長老．拉曼斯、長老．泰瑪斯、長老．艾迪爾）掉落，各 3%。',
      },
      wpn_baphomet_wand: {
        short: '用「靈魂之球」喚回「失去魔力的巴風特魔杖」（繼承其席琳套裝效果）',
        chain: '帶著「失去魔力的巴風特魔杖」對「靈魂之球」使用即可喚回（會繼承原杖的席琳套裝效果）。<br>・失去魔力的巴風特魔杖：打「巴風特」約 0.1%、「炎魔的巴風特」約 0.0001%。<br>・靈魂之球：打「鬼魂／紅鬼魂」各約 0.01%。',
      },
      wpn_baless: {
        short: '用「靈魂之球」喚回「失去魔力的巴列斯魔杖」（繼承其席琳套裝效果）',
        chain: '帶著「失去魔力的巴列斯魔杖」對「靈魂之球」使用即可喚回（會繼承原杖的席琳套裝效果）。<br>・失去魔力的巴列斯魔杖：打「巴列斯」約 1%、「炎魔的巴列斯」約 0.0001%。<br>・靈魂之球：打「鬼魂／紅鬼魂」各約 0.01%。',
      },
      // 🏝️ 沙哈之箭:裝備「沙哈之弓」時自動帶有的無限專用箭(不可存倉/販售/複製),非獨立取得
      wpn_shaha_arrow: { short: '裝備「沙哈之弓」時自動附帶的無限專用箭，不需另外取得（無法存倉、販售、複製）。' },
      // 🎓 試煉成品(15/30/45 級 TRIAL_Q 與 50 級 TRIAL_50_CFG 的獎勵)不在此手動維護:
      //    dex 的 trialSourceOf 直接讀遊戲 config 自動產生來源說明(上游改規則自動跟上)。
      //    舊的手動條目(v3.0.78 接取制前「硬寫 render 函式」時代補的)已整批移除——
      //    內容停在舊制(1% 機率/二選一),與現行「接取後必掉、一次領全部」全部矛盾。
      wpn_11:           { short: '角色創建時的起始武器（黑暗妖精／王族），無法另外取得' },
      amr_jacket:       { short: '角色創建時的起始防具，無法另外取得' },
    },

    // Runtime providers keep the guide/search aligned with optional catalogues.
    // Read live rules rather than duplicating item prices or synthesis rates.
    itemAcquireOf: function (id) {
      var manual=this.itemAcquire[id]||null,d=typeof DB!=='undefined'&&DB.items[id];
      if(!d)return manual;
      if(d.gmOnly)return {short:'GM 專屬裝備，無法從遊戲中取得。'};
      var tt=window.AFK_TTMI_ITEMS,src=tt&&tt.acquisition&&tt.acquisition(id);
      if(src&&src.rift){
        var r=src.rift,nm=this.mapName(r.mapId),credit=(DB.items[r.creditId]||{}).n||'裂痕戰勳';
        return {short:r.isCredit?'進入'+nm+'時取得 '+r.entryCredits+' 枚；擊敗一般敵人再得 '+r.normalCredits+' 枚、首領 '+r.bossCredits+' 枚，用於本場補給，離場後消失。':nm+'內開啟「裂痕補給」，以 '+r.cost+' 枚'+credit+'兌換；只限本場使用，離場後消失。'};
      }
      if(/^afk_fate_/.test(id))return {short:'暗夢星迴・星迴試煉的頭目必定掉落一顆（八職業隨機）；八職業各一顆集齊後，時空裂痕-冥王域顯示第二次轉生（轉生資訊：暫無）。'};
      var A=window.AFK_CARD_ASCENSION;
      if(A){
        if(id===A.items.diamondChoice)return {short:'在至幻者用 5 枚鑽石卡碎片兌換；自選一隻尚未登錄鑽石卡的怪物，普卡至白金卡仍可選；全鑽石時保留此券。'};
        if(id===A.items.diamondShard)return {short:'天上卡合成失敗時取得 1 枚；5 枚可在燃柳村「至幻者」換 1 張尚未收藏的鑽石卡（自選）。'};
        if(id===A.items.spacetimeShard)return {short:'時空變身、聖衣合成失敗時取得 1 枚；30 枚可指定一件時空變身（封印型態），10 枚可解除一件封印。'};
        if(id===A.items.fragment)return {short:'時空卡合成失敗時取得 1 枚；使用 10 枚可換取 1 張天上卡自選。'};
        if(id===A.items.choice)return {short:'使用 10 枚天上自選碎片兌換；選擇一張天上卡永久解鎖，重複時返還 1 張隨機一般鑽石卡。'};
        if(d.cardAscensionId){
          var tier=null,row=null;Object.keys(A.catalog).some(function(t){row=A.catalog[t].find(function(x){return x.id===d.cardAscensionId;});if(row){tier=t;return true;}return false;});
          if(row){var rule=A.rules[tier],unlock=tier==='mythic'?'任一地區的怪物圖鑑全數登錄白金卡':tier==='samsara'?'時空變身全部收集（封印的也算）':'神話卡收集一半';
            return {short:unlock+'後，在燃柳村「至幻者」合成（5 張'+(rule.mat||'材料卡')+'）；'+rule.n+'卡成功率 '+Math.round(rule.rate*100)+'%，此階連敗 '+A.pityFailures+' 次後下次必定成功，成功時隨機取得本階變身並永久解鎖。'+rule.fail};
          }
        }
      }
      if(d.eff==='card'&&d.cardTier>=4){
        return {short:(d.cardTier===5?'瘋狂席琳席琳夢域鏡中的怪物卡掉落':'瘋狂席琳世界（含席琳夢域鏡）中的怪物卡掉落')+'；首次取得自動登錄，後續重複卡保留在背包。'+(d.cardTier===5?'登錄後可使用變形卷軸選擇該怪物變身。':'')};
      }
      return manual;
    },

    // ── 武器特性的白話對照(掉落查詢物品卡 + 小百科傳說武器共用)──
    //   weaponTraitEff: 武器 d.eff → 特性白話
    weaponTraitEff: { combo: '連擊', cleave: '切割', pierce: '穿透', crush: '重擊／粉碎', moonburst: '月光爆裂', mp_drain: '命中恢復 MP', dice_death: '即死', magicburst: '魔爆', magicstrike: '魔擊', haste: '自我加速' },
    //   weaponTagTrait: 武器種類(getWeaponTags) → 內建特性(有些特性看種類、不寫在 eff)
    weaponTagTrait: { '單手劍': '反擊', '武士刀': '居合', '匕首': '出血', '矛': '出血', '雙刀': '連擊', '鋼爪': '連擊', '雙手劍': '切割', '雙手鈍器': '重擊／粉碎' },
  };
  console.log('[AFK-extradata] loaded — AFK_EXTRA 共用資料就緒（itemAcquire / weaponTraitEff）。');
})();

}catch(e){try{console.error("[pack] afk-extradata.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
