/* 合併檔（發版時自動產生，原始檔在各自的 .js）：afk-guardmats.js, afk-pettank.js, afk-pet3.js */
;try{/*@ afk-guardmats.js */
/* ============================================================================
 * afk-guardmats.js — 守護者之戒的材料先開始掉（玩家 2026-11-05 15:23：製作需求的材料改為正常掉落在正確的副本與怪物上；
 *   守護者之戒本身之後才開放；開關 guardmats，預設開；經典模式沒有）
 *
 *   四龍眼淚（地／火／水／風龍之渴望的眼淚）：
 *     ‧原本由各地怪物零星掉落 → 改成不掉。
 *     ‧改在席琳夢域鏡的四龍副本，小怪每隻 55% 掉 1 個（安塔瑞斯＝地、法利昂＝水、巴拉卡斯＝火、林德拜爾＝風）；
 *       實測一場約 50～90 個（11-05 用 6 號存檔各打一場）。
 *     ‧古物學者的常駐委託不再抽四龍眼淚（劇情委託的排序清單不動）。
 *   其他材料要等對應的內容開放才掉：誓約紋章與專屬信物＝五騎士副本；次元結晶、斷誓的環片、龍誓結晶＝次元裂縫。
 *   守護者之戒上線時（afk-guardring）看到 window.__afkGuardMats 就不再自己處理四龍眼淚，避免重複。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'guardmats', name: '四龍眼淚改在四龍副本掉', group: '遊戲內容', seal: true,
    desc: '地／火／水／風龍之渴望的眼淚只在席琳夢域鏡的四龍副本，由小怪掉落' });
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var on = function () { var p = P(); return (!T || T.enabled('guardmats')) && !(p && p.classicMode); };
  var TEAR = { earth: 'ttmi_9636', fire: 'ttmi_9637', water: 'ttmi_9638', wind: 'ttmi_9639' }, RATE = 0.55;
  var ALL = {}; Object.keys(TEAR).forEach(function (k) { ALL[TEAR[k]] = 1; });
  var eleOf = function (mp) { mp = String(mp || ''); if (/^antharas_/.test(mp)) return 'earth'; if (/^cr_fafurion_/.test(mp)) return 'water'; if (/^cr_valakas_/.test(mp)) return 'fire'; if (/^cr_lindvior_/.test(mp)) return 'wind'; return null; };
  var dreamOn = function (p) { return !!(p && !p.classicMode && p.sherineDream && p.sherineMad); };
  // 1) 原本的掉落拿掉
  var prevDF = W.__afkDropListFilter;
  W.__afkDropListFilter = function (mob, list) {
    if (typeof prevDF === 'function') list = prevDF(mob, list) || list;
    try { if (!on() || !list || !list.length || !list.some(function (x) { return x && ALL[x[0]]; })) return list; return list.filter(function (x) { return !(x && ALL[x[0]]); }); } catch (e) { return list; }
  };
  // 2) 古物學者常駐委託不抽
  var prevSkip = W.__afkBountySkip;
  W.__afkBountySkip = function (id) { try { if (typeof prevSkip === 'function' && prevSkip(id)) return true; } catch (e) {} return on() && !!ALL[id]; };
  // 3) 四龍副本（夢域鏡）小怪掉
  if (typeof W.killMob === 'function') {
    var oKill = W.killMob;
    W.killMob = function (idx) {
      var m = (typeof mapState !== 'undefined' && mapState.mobs) ? mapState.mobs[idx] : null;
      var r = oKill.apply(this, arguments);
      try {
        var p = P();
        if (m && m._dead && !m._gmTear && on() && p && !m.boss && !m._train && !m.siegeEnemy && !m.trollPlayer && dreamOn(p)) {
          m._gmTear = true;
          var ele = eleOf(mapState.current);
          if (ele && Math.random() < RATE) gainItem(TEAR[ele], 1, true, true);
        }
      } catch (e) {}
      return r;
    };
    try { (0, eval)('killMob = window.killMob'); } catch (e) {}
  }
  // 物品說明補一句來源
  var note = function () { try { Object.keys(TEAR).forEach(function (k) { var d = DB.items[TEAR[k]]; if (d && String(d.d || '').indexOf('四龍副本') < 0) d.d = String(d.d || '') + '（席琳夢域鏡的四龍副本，小怪掉落）'; }); } catch (e) {} };
  if (on()) { note(); W.addEventListener('load', note); }
  W.__afkGuardMats = { TEAR: TEAR, RATE: RATE, on: on, eleOf: eleOf };
})();

}catch(e){try{console.error("[pack] afk-guardmats.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-pettank.js */
/* ============================================================================
 * afk-pettank.js — 寵物被動「頑強抵抗」（玩家 2026-11-05 14:31～15:14 定案；開關 pettank，預設開；經典模式不套用）
 *
 * 規則：
 *   ‧出戰寵物替隊伍其他人（玩家、傭兵、其他寵物、召喚物）承受怪物這一下的 10%：
 *     從「被保護者減傷前的原始傷害」切（玩家 15:14 選 B）——10% 交給承受者寵物，用寵物自己的防禦／減傷算；
 *     被保護者吃剩下的 90%，再照自己的防禦／減傷算。
 *   ‧承受者 AC ≤ −800 且魔防 ≥ 800（petDerive 的 ac／mr，即隊伍面板顯示的數字）：改切 20%，交給寵物的那一份先減 200（不低於 0）；
 *     被保護者吃 80%。
 *   ‧寵物那一份照 js/22 寵物受傷的寫法算（就像這隻怪對寵物打了這麼多）：
 *       物理：− 傷害減免 − AC 隨機減傷 − 堅硬，至少 1，× 化身減傷 × 夥伴精通 × 寵物專用盔甲，鐵衛嘲諷 ×0.9，× 時空裂痕倍率
 *       魔法：× 魔防倍率 − 傷害減免 − 堅硬（固定傷害的魔法略過這步），× 席琳倍率，至少 1，× 同上三項，× 時空裂痕倍率
 *       復活後的「珍愛夥伴的執念」無敵期間：0
 *   ‧外掛頭目的百分比技能（原本就無視防禦）：直接切，寵物那一份不吃防禦。
 *   ‧承受者：出戰中、沒倒地、HP ≥ 最大 HP 30% 的寵物裡挑一隻——先比能不能拿 20%，再比目前 HP、再比最大 HP。每刻重新挑；
 *     同一刻內承受者掉到 30% 以下就停止承受（下一刻重挑）。承受者自己被打不轉移。
 *   ‧掛點：
 *       核心（scripts/apply-core-patches.mjs「頑強抵抗」補丁）：怪物普攻／連擊打你、傭兵、寵物、召喚物，物理在席琳倍率之後、
 *         屬性與防禦之前；怪物魔法在傷害公式之前（骰值與加值一起乘）→ window.__afkPetTankRaw 回傳被保護者要吃的比例
 *       外掛頭目：afk-lore-kit 的 boss.hurt（哈爾巴斯、哈汀、地區頭目、世界事件、幽靈船…共用）、
 *         afk-finalboss、afk-dreamstar、afk-kurt-hunt、afk-siege2（濺射）的 hurt 呼叫 __afkPetTank.split
 *   ‧不轉移：持續傷害（毒、燒、燙、流血）、血壁空間、疼痛的歡愉等反彈（反彈的是自己打出去的傷害；afk-dreamboss 用 noTank 包）、
 *     夢域／副本侵蝕、王的殘響、屍爆、時空暴走與裂痕崩塌、二轉女神的吸取、迷魅僕人的波及、施法的 HP 代價、死亡藥水。
 *   ‧寵物那一份在怪物命中、算傷害時就扣：之後被保護者若靠閃避以外的方式免掉這一下（例如魅魔女皇的誘惑反射、火熱愛意），
 *     寵物那一份仍然算。不呼叫遺物受傷事件（寵物那一份不觸發受擊類效果、不硬直），經驗、掉落等其他結果不變。
 * 戰鬥日誌：不逐次印；有承受時最多每 10 秒一行摘要（補跑期間 logCombat 本來就不印）。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'pettank', name: '寵物頑強抵抗', group: '遊戲玩法', seal: true,
    desc: '出戰寵物替隊伍其他人承受怪物傷害的 10%（AC −800、魔防 800 以上：20%，承受的那份先減 200）；寵物 HP 低於 30% 就停止' });
  if (typeof W.petsOutList !== 'function' || typeof W.petDerive !== 'function') { console.warn('[AFK-pettank] 找不到寵物系統，略過'); return; }
  var CFG = { pct: 0.10, pctHi: 0.20, cut: 200, ac: -800, mr: 800, stop: 0.30, logEvery: 100 };
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var tk = function () { return (typeof state !== 'undefined' && state && Number(state.ticks)) || 0; };
  var on = function () { var p = P(); return !!(p && !p.classicMode && (!T || T.enabled('pettank'))); };
  var num = function (v) { v = Number(v); return isFinite(v) ? v : 0; };
  var mhpOf = function (pt) { return Math.max(1, typeof W.petMhpEff === 'function' ? num(W.petMhpEff(pt)) : num(pt.mhp)); };
  var stats = { moved: 0, taken: 0, hits: 0, downs: 0 };
  var win = { taken: 0, saved: 0, at: 0 };

  // ── 承受者：每刻挑一次 ──
  var pickCache = { t: -1, n: -1, v: null };
  var eligible = function (pt) { return !!(pt && !pt._downed && num(pt.hp) > 0 && num(pt.hp) >= mhpOf(pt) * CFG.stop); };
  var pick = function () {
    var t = tk(), outs = W.petsOutList() || [];
    if (pickCache.t === t && pickCache.n === outs.length) {
      var c = pickCache.v;
      return (c && eligible(c.pet) && outs.indexOf(c.pet) >= 0) ? c : null;   // 同一刻內掉到 30% 以下 → 這一刻停止承受
    }
    var best = null;
    for (var i = 0; i < outs.length; i++) {
      var pt = outs[i]; if (!eligible(pt)) continue;
      var d = null; try { d = W.petDerive(pt); } catch (e) {}
      if (!d) continue;
      var hi = num(d.ac) <= CFG.ac && num(d.mr) >= CFG.mr, hp = num(pt.hp), mh = mhpOf(pt);
      if (!best || (hi && !best.hi) || (hi === best.hi && (hp > best.hp || (hp === best.hp && mh > best.mh)))) best = { pet: pt, d: d, hi: hi, hp: hp, mh: mh };
    }
    pickCache = { t: t, n: outs.length, v: best };
    return best;
  };

  // ── 寵物那一份：照 js/22 寵物受傷的寫法算 ──
  var petTake = function (c, load, kind, mob) {
    var pt = c.pet, d = c.d, v;
    var mult = (typeof W.teamDmgReduceMult === 'function' ? W.teamDmgReduceMult(true) : 1)
      * (typeof W.petMasteryTakenMult === 'function' ? W.petMasteryTakenMult() : 1)
      * (typeof W.petArmorDmgReduceMult === 'function' ? W.petArmorDmgReduceMult(pt) : 1);
    var harden = typeof W.petHardenDr === 'function' ? num(W.petHardenDr(pt)) : 0;
    var rift = typeof W.riftDamageMult === 'function' ? num(W.riftDamageMult()) || 1 : 1;
    if (kind === 'phys') {   // 原始傷害已含席琳倍率（核心掛點在席琳倍率之後）
      v = load - num(d.dr) - (typeof W.petRandomPhysicalDr === 'function' ? num(W.petRandomPhysicalDr(pt, d)) : 0) - harden;
      v = Math.floor(Math.max(1, v) * mult);
      if (mob && typeof W.ironGuardTauntWeakensAttack === 'function' && W.ironGuardTauntWeakensAttack(mob)) v = Math.floor(v * 0.9);
      v = Math.max(1, Math.floor(v * rift));
    } else if (kind === 'magic' || kind === 'fixed') {   // 原始傷害＝技能骰值＋加值（席琳倍率在這裡乘，同寵物原本的魔法受傷）
      var sh = mob ? (mob._sherine ? (mob._sherineMad ? 3 : 2) : 1) * (mob._grace ? 2 : 1) : 1;
      v = kind === 'fixed' ? load : Math.floor(load * (typeof W.mrMult === 'function' ? W.mrMult(num(d.mr)) : 1)) - num(d.dr) - harden;
      v = Math.max(1, Math.floor(Math.max(1, v * sh) * mult));
      v = Math.max(1, Math.floor(v * rift));
    } else v = Math.floor(load);   // 外掛頭目的百分比技能：原本就無視防禦
    if (typeof W.petDevotionGuardOn === 'function' && W.petDevotionGuardOn(pt)) v = 0;
    return Math.max(0, Math.floor(v));
  };
  var hitPet = function (c, got) {
    var pt = c.pet;
    pt.hp = num(pt.hp) - got;
    if (pt.hp <= 0) { stats.downs++; if (typeof W._petDown === 'function') W._petDown(pt, '頑強抵抗'); else { pt.hp = 0; pt._downed = true; pt._reviveCd = 50; } }
    if (typeof W.petMarkDirty === 'function') W.petMarkDirty();
  };

  // 核心：t 這一下的原始傷害 raw → 寵物那一份直接打在承受者身上；回傳被保護者要吃的比例
  var busy = 0;
  var take = function (t, raw, kind, mob) {
    if (busy || !(raw > 0) || !t || !on()) return 1;
    var c = pick(); if (!c || c.pet === t) return 1;
    var pct = c.hi ? CFG.pctHi : CFG.pct, share = raw * pct;
    var load = c.hi ? Math.max(0, share - CFG.cut) : share, got = 0;
    busy++;
    try { if (load > 0) { got = petTake(c, load, kind, mob); if (got > 0) hitPet(c, got); } }
    catch (e) { console.warn('[AFK-pettank] take', e); }
    finally { busy--; }
    stats.moved += share; stats.taken += got; stats.hits++;
    win.saved += share; win.taken += got;
    return 1 - pct;
  };

  // 戰鬥日誌摘要：最多每 10 秒一行
  var flush = function () {
    var t = tk();
    if (t - win.at < CFG.logEvery) return;
    win.at = t;
    if (!(win.saved > 0)) return;
    if (!(typeof state !== 'undefined' && state && state.ff) && typeof W.logCombat === 'function') {
      var c = pickCache.v, nm = c && c.pet ? c.pet.form : '寵物';
      try { W.logCombat('<span class="font-bold" style="color:#fbbf24">【頑強抵抗】</span>寵物 ' + nm + ' 這 10 秒替隊伍分擔了 ' + Math.round(win.saved) + ' 點傷害，自己受到 ' + win.taken + ' 點。', 'player-special'); } catch (e) {}
    }
    win.saved = 0; win.taken = 0;
  };
  if (typeof W.tick === 'function') {
    var oTick = W.tick;
    W.tick = function () { var r = oTick.apply(this, arguments); try { if (win.saved > 0 || tk() - win.at >= CFG.logEvery) flush(); } catch (e) {} return r; };
    try { (0, eval)('tick = window.tick'); } catch (e) {}
  }

  var isParty = function (a) { var p = P(); return !!(p && a && (a === p || (p.allies || []).indexOf(a) >= 0)); };
  var isMob = function (m) { return !!(m && typeof m === 'object' && m.curHp != null && !isParty(m)); };

  // ── 核心掛點（補丁「頑強抵抗」）：怪物打你、傭兵、寵物、召喚物，減傷前 ──
  W.__afkPetTankRaw = function (t, raw, mob, kind) {
    try { return isMob(mob) ? take(t, num(raw), kind === 'phys' || kind === 'magic' || kind === 'fixed' ? kind : 'phys', mob) : 1; } catch (e) { return 1; }
  };
  // ── 外掛頭目的百分比技能（原本就無視防禦）：回傳 t 要吃的量 ──
  var split = function (t, dmg) {
    if (!(dmg > 0)) return dmg;
    var m = take(t, dmg, 'true', null);
    return m === 1 ? dmg : Math.max(0, Math.floor(dmg * m));
  };
  // 外掛頭目共用的 boss.hurt（afk-lore-kit）
  var hookLore = function () {
    var L = W.__afkLore, B = L && L.boss; if (!B || typeof B.hurt !== 'function' || B.hurt.__afkPetTank) return;
    var o = B.hurt;
    B.hurt = function (t, dmg) {
      if (!(dmg > 0) || !isParty(t)) return o.apply(this, arguments);
      var a = Array.prototype.slice.call(arguments);
      a[1] = split(t, dmg);
      if (!(a[1] > 0)) return 0;
      return o.apply(this, a);
    };
    B.hurt.__afkPetTank = true;
  };
  if (document.readyState === 'complete') hookLore(); else W.addEventListener('load', hookLore);
  hookLore();

  W.__afkPetTank = {
    CFG: CFG, stats: stats, pick: pick, on: on,
    split: function (t, dmg) { try { return isParty(t) ? split(t, dmg) : dmg; } catch (e) { return dmg; } },
    // 反彈類（自己打出去的傷害被彈回來）走共用扣血點時，包在這裡面就不轉移
    noTank: function (fn) { busy++; try { return fn(); } finally { busy--; } },
    _petTake: petTake,
    _reset: function () { pickCache = { t: -1, n: -1, v: null }; stats.moved = stats.taken = stats.hits = stats.downs = 0; win.saved = win.taken = 0; }
  };
  console.log('[AFK-pettank] 已啟用：寵物頑強抵抗');
})();

}catch(e){try{console.error("[pack] afk-pettank.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-pet3.js */
/* ============================================================================
 * afk-pet3.js — 寵物系統第三版・第一批（Ping 2026-12-04 14:00～14:33 定案；設計稿：專案文件 pet-system-v3-design-1204）
 *
 * 這一批做的：
 *   一、攻擊附加（跟傷口撕咬分開算，各疊各的；同一隻怪身上同一種由多隻寵物共用 10 層；持續 5 秒，打中重新計時）
 *       削物防 高 −5%／中 −3%（AC 與傷害減免）    削魔防 高 −5%／中 −3%（魔防）    削雙防 低 −2%（AC、傷害減免、魔防）
 *       削單屬性 −10／削全屬性 −5（火水風地抗性，固定數字）
 *       百分比以第一層疊上去那一刻怪物的數值為準；到期照實際扣掉的量加回。
 *       回 MP：這隻寵物每次普攻打中，全隊回主人最大 MP 的 2%（一下最多 500）；牠的攻擊間隔 ×1.5
 *       反彈：這隻寵物受到的傷害 20% 彈回攻擊者（不會把怪打到 0）
 *       繼承主人血防：最大 HP、AC、傷害減免、魔防另外多繼承 20%（加在原本的 30% 之上）
 *   二、快攻型：攻擊間隔 ×0.7、單下普攻傷害 ×0.7
 *   三、原有 43 隻的新類型與攻擊附加（下表）
 * 還沒做（下一批）：相剋屬性弱點、嘲諷、混傷、屬性型普攻、星級／親密／項圈、分支、轉生、能力、技能、蛋與新寵物、介面。
 *
 * 開放範圍：全部玩家（Ping 12-04 14:41「先上線」）；經典模式不套用。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var on = function () { var p = P(); return !!(p && !p.classicMode); };
  var tk = function () { return (typeof state !== 'undefined' && state && Number(state.ticks)) || 0; };
  var num = function (v) { return Number(v) || 0; };

  // 類型：fast 快攻、mix 混傷、ele 屬性、sup 輔助；沒列的照原本（物理／魔法／特殊）
  // 攻擊附加代號：pdH pdM 削物防高／中、mdH mdM 削魔防高／中、ddL 削雙防低、rF rW rA rE 削單屬性（火水風地）、rAll 削全屬性、
  //               mp 回 MP、ref 反彈、inh 繼承主人血防、taunt 嘲諷、weak 相剋屬性弱點（後兩種這一批只記資料）
  var BASE = {
    '牧羊犬': ['phys', ['taunt'], ['inh']], '貓': ['mag', ['mdM'], ['mp']], '熊': ['phys', ['inh'], ['ref']],
    '杜賓狗': ['fast', ['pdM'], ['pdH']], '狼': ['fast', ['pdH'], ['weak']], '浣熊': ['mag', ['ddL'], ['rAll']],
    '小獵犬': ['ele:earth', ['rE'], ['weak']], '聖伯納犬': ['ele:wind', ['rA'], ['weak']], '狐狸': ['ele:fire', ['rF'], ['weak']],
    '暴走兔': ['ele:water', ['rW'], ['weak']], '哈士奇': ['phys', ['ref'], ['taunt']], '柯利': ['phys', ['mp'], ['pdM']],
    '虎男': ['fast', ['pdH'], ['ddL']], '高麗幼犬': ['mix', ['ddL'], ['rAll']], '袋鼠': ['fast', ['pdM'], ['weak']],
    '熊貓': ['spec', ['inh'], ['ref']], '猴子': ['mix', ['mdM'], ['ddL']], '頑皮龍': ['ele:fire', ['rAll'], ['mdM']],
    '淘氣龍': ['phys', ['taunt'], ['inh']]
  };
  var SOLO = {
    '黃金龍': ['mix', ['rAll']], '厄運蜥蜴': ['mix', ['ddL', 'rAll']], '災厄蜥蜴': ['phys', ['taunt', 'ref']],
    '破滅蜥蜴': ['fast', ['pdH']], '詛咒蜥蜴': ['mag', ['mdH']]
  };
  var FORM = {};   // form → { type, ele, riders:[] }
  var mk = function (t, riders) { var a = String(t).split(':'); return { type: a[0], ele: a[1] || null, riders: riders }; };
  var merge = function (a, b) {   // 進化後追加；同一家族留高的
    var out = a.slice();
    b.forEach(function (k) {
      if (k === 'pdH') out = out.filter(function (x) { return x !== 'pdM'; });
      if (k === 'mdH') out = out.filter(function (x) { return x !== 'mdM'; });
      if (out.indexOf(k) < 0) out.push(k);
    });
    return out;
  };
  (function () {
    var book = (typeof PET_BOOK !== 'undefined') ? PET_BOOK : null;
    Object.keys(BASE).forEach(function (f) {
      var b = BASE[f]; FORM[f] = mk(b[0], b[1]);
      var evo = book && book[f] && book[f].evo; if (evo) FORM[evo] = mk(b[0], merge(b[1], b[2]));
    });
    Object.keys(SOLO).forEach(function (f) { FORM[f] = mk(SOLO[f][0], SOLO[f][1]); });
  })();
  var info = function (p) { return (p && FORM[p.form]) || null; };
  var has = function (p, k) { var f = on() && info(p); return !!(f && f.riders.indexOf(k) >= 0); };

  /* ---------- 削防、削屬性 ---------- */
  var DUR = 50, CAP = 10;
  var RES = { rF: ['resFire'], rW: ['resWater'], rA: ['resWind'], rE: ['resEarth'], rAll: ['resFire', 'resWater', 'resWind', 'resEarth'] };
  var SHRED = {   // 代號 → [家族, 每層 %, 影響欄位]
    pdH: ['pd', 5, ['ac', 'dr']], pdM: ['pd', 3, ['ac', 'dr']],
    mdH: ['md', 5, ['mr']], mdM: ['md', 3, ['mr']],
    ddL: ['dd', 2, ['ac', 'dr', 'mr']]
  };
  var capN = function () { var k = 0; try { k = W.__afkPet3CapAdd ? num(W.__afkPet3CapAdd()) : 0; } catch (e) {} return CAP + Math.max(0, k); };
  var setCut = function (m, key, e, want) {   // 把這個家族對這個欄位的扣減量調成 want
    var d = want - num(e.cut[key]); if (!d) return;
    if (key === 'ac') m.ac = num(m.ac) + d; else m[key] = num(m[key]) - d;
    e.cut[key] = want;
  };
  var addShred = function (m, code) {
    var s = SHRED[code], w = m._afkP3 || (m._afkP3 = {}), e = w[s[0]];
    if (!e) {
      e = w[s[0]] = { n: 0, pct: 0, until: 0, keys: s[2], cut: {},
        base: { ac: Math.max(0, -num(m.ac)), dr: Math.max(0, num(m.dr)), mr: Math.max(0, num(m.mr)) } };
    }
    e.until = tk() + DUR;
    var ch = false;
    if (e.n < capN()) { e.n++; ch = true; }
    if (s[1] > e.pct) { e.pct = s[1]; ch = true; }
    if (ch) e.keys.forEach(function (k) { setCut(m, k, e, Math.round(e.base[k] * e.pct * e.n / 100)); });
  };
  var addRes = function (m, code) {
    var w = m._afkP3 || (m._afkP3 = {}), per = code === 'rAll' ? 5 : 10, e = w[code];
    if (!e) e = w[code] = { n: 0, until: 0, res: RES[code], per: per };
    e.until = tk() + DUR;
    if (e.n >= capN()) return;
    e.n++;
    e.res.forEach(function (k) { m[k] = num(m[k]) - per; });
  };
  var expire = function (m, force) {
    var w = m && m._afkP3; if (!w) return;
    var left = 0, now = tk();
    Object.keys(w).forEach(function (f) {
      var e = w[f]; if (!e) return;
      if (!force && now <= e.until) { left++; return; }
      if (e.res) e.res.forEach(function (k) { m[k] = num(m[k]) + e.per * e.n; });
      else e.keys.forEach(function (k) { setCut(m, k, e, 0); });
      delete w[f];
    });
    if (!left) m._afkP3 = null;
  };
  var applyRiders = function (pet, m, basic) {
    var f = info(pet); if (!f || !m || m._dead || !(m.curHp > 0)) return;
    for (var i = 0; i < f.riders.length; i++) {
      var k = f.riders[i];
      if (SHRED[k]) addShred(m, k); else if (RES[k]) addRes(m, k);
    }
    if (basic && f.riders.indexOf('mp') >= 0) {
      try { var o = P(), amt = Math.min(500, Math.floor(num(o && o.mmp) * 0.02)); if (amt > 0 && typeof W.teamRecoverMp === 'function') W.teamRecoverMp(amt); } catch (e) {}
    }
  };

  /* ---------- 掛點：寵物普攻、法術打中 ---------- */
  var cur = null, spell = [];
  if (typeof W.petAttackOnce === 'function') {
    var oA = W.petAttackOnce;
    W.petAttackOnce = function (p, d, target, forceCrit, addDmg, skName) {
      var prev = cur; cur = (!skName && on()) ? { p: p, t: target } : null;
      try { return oA.apply(this, arguments); } finally { cur = prev; }
    };
    try { (0, eval)('petAttackOnce = window.petAttackOnce'); } catch (e) {}
  }
  if (typeof W.petCastSkill === 'function') {
    var oS = W.petCastSkill;
    W.petCastSkill = function (p) {
      var pushed = on(); if (pushed) spell.push(p);
      try { return oS.apply(this, arguments); } finally { if (pushed) spell.pop(); }
    };
    try { (0, eval)('petCastSkill = window.petCastSkill'); } catch (e) {}
  }
  if (typeof W._petAfterDamage === 'function') {
    var oAf = W._petAfterDamage;
    W._petAfterDamage = function (m) {
      try {
        if (cur && m && m === cur.t) { var c = cur; cur = null; applyRiders(c.p, m, true); }
        else if (spell.length && m) applyRiders(spell[spell.length - 1], m, false);
      } catch (e) {}
      return oAf.apply(this, arguments);
    };
    try { (0, eval)('_petAfterDamage = window._petAfterDamage'); } catch (e) {}
  }
  if (typeof W.tick === 'function') {
    var oT = W.tick;
    W.tick = function () {
      var r = oT.apply(this, arguments);
      try { var ms = (typeof mapState !== 'undefined' && mapState.mobs) || []; for (var i = 0; i < ms.length; i++) if (ms[i] && ms[i]._afkP3) expire(ms[i], !on()); } catch (e) {}
      return r;
    };
    try { (0, eval)('tick = window.tick'); } catch (e) {}
  }

  /* ---------- 面板：快攻型、回 MP 的攻擊間隔、繼承主人血防 ---------- */
  if (typeof W.petDerive === 'function') {
    var oD = W.petDerive;
    W.petDerive = function (pet) {
      var d = oD.apply(this, arguments);
      try {
        var f = d && on() && info(pet); if (!f) return d;
        if (f.type === 'fast') {
          d.atkItv = Math.max(3, Math.round(d.atkItv * 0.7));
          d.dice = Math.max(1, Math.round(d.dice * 0.7)); d.flat = Math.floor(d.flat * 0.7);
        }
        if (f.riders.indexOf('mp') >= 0) d.atkItv = Math.max(3, Math.round(d.atkItv * 1.5));
        if (f.riders.indexOf('inh') >= 0 && d._afkInherit) {
          var s = d._afkInherit, k = 20 / 30;
          d.ac += Math.floor(num(s.ac) * k); d.dr += Math.floor(num(s.dr) * k); d.mr += Math.floor(num(s.mr) * k);
        }
        d._afkPet3 = f;
      } catch (e) {}
      return d;
    };
    try { (0, eval)('petDerive = window.petDerive'); } catch (e) {}
  }
  if (typeof W.petMhpEff === 'function') {
    var oM = W.petMhpEff;
    W.petMhpEff = function (pet) {
      var v = oM.apply(this, arguments);
      try { if (has(pet, 'inh') && W.__afkPetInherit) { var s = W.__afkPetInherit.share(); if (s) v += Math.floor(num(s.hp) * 20 / 30); } } catch (e) {}
      return v;
    };
    try { (0, eval)('petMhpEff = window.petMhpEff'); } catch (e) {}
  }

  /* ---------- 反彈 ---------- */
  var reflectWrap = function (name, mobArg, petArg) {
    if (typeof W[name] !== 'function') return;
    var o = W[name];
    W[name] = function () {
      var mob = arguments[mobArg], pet = arguments[petArg], hp0 = pet ? num(pet.hp) : 0;
      var r = o.apply(this, arguments);
      try {
        if (pet && mob && mob.curHp > 1 && has(pet, 'ref')) {
          var lost = hp0 - Math.max(0, num(pet.hp));
          if (lost > 0) mob.curHp = Math.max(1, mob.curHp - Math.floor(lost * 0.2));
        }
      } catch (e) {}
      return r;
    };
    try { (0, eval)(name + ' = window.' + name); } catch (e) {}
  };
  reflectWrap('enemyAttackPet', 0, 1);
  reflectWrap('applyMobMagicToPet', 0, 2);

  var TYPE_LABEL = { phys: '物理型', mag: '魔法型', spec: '特殊型', fast: '快攻型', mix: '混傷型', ele: '屬性型', sup: '輔助型' };
  var RIDER_LABEL = { pdH: '削物防（高）', pdM: '削物防（中）', mdH: '削魔防（高）', mdM: '削魔防（中）', ddL: '削雙防（低）',
    rF: '削火抗', rW: '削水抗', rA: '削風抗', rE: '削地抗', rAll: '削全屬性', mp: '回 MP', ref: '反彈', inh: '繼承主人血防', taunt: '嘲諷', weak: '相剋屬性弱點' };
  W.__afkPet3 = { on: on, FORM: FORM, info: info, addShred: addShred, addRes: addRes, expire: expire, applyRiders: applyRiders,
    TYPE_LABEL: TYPE_LABEL, RIDER_LABEL: RIDER_LABEL,
    describe: function (form) { var f = FORM[form]; return f ? { type: TYPE_LABEL[f.type] || '', riders: f.riders.map(function (k) { return RIDER_LABEL[k] || k; }) } : null; } };
})();

}catch(e){try{console.error("[pack] afk-pet3.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
