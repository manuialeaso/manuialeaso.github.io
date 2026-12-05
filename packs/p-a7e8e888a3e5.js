/* 合併檔（發版時自動產生，原始檔在各自的 .js）：afk-guardmats.js, afk-pettank.js, afk-pet3.js, afk-pet3b.js, afk-pet3-art.js, afk-pet3-stageart.js, afk-pet3c.js */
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
    var pct = (c.hi ? CFG.pctHi : CFG.pct) + (W.__afkPetTankAdd ? Math.max(0, Number(W.__afkPetTankAdd(c.pet)) || 0) : 0), share = raw * pct;   /* 寵物第三版：項圈、分支、能力可以加承受比例 */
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
 * 第二批（Ping 12-04 14:41 可以開始製作；說「上線」之前只在測試裝置生效）：
 *   相剋屬性弱點：打中後 5 秒內，目標的屬性變成「被這隻寵物的屬性剋」的那一種（火剋地、地剋風、風剋水、水剋火），
 *     全隊帶該屬性的攻擊都吃到相剋倍率；到期還原。沒有屬性的寵物用牠出生時固定的一種。世界王、多人討伐的王不受影響。
 *   嘲諷：每 8 秒讓主目標接下來 3 秒的一般攻擊都打這隻寵物。
 *   混傷型：普攻一半照物理算、一半改照魔法算（不吃傷害減免、吃魔防）。
 *   屬性型：普攻帶自己的屬性——吃相剋倍率與目標對應的屬性抗性（每 1 點 −0.5%，最多 −85%；抗性是負的就加傷，最多 +50%）。
 *   寵物保管面板顯示類型與攻擊附加。
 * 第三批（同上，只在測試裝置）：
 *   星級 0～5：每星普攻、技能傷害、最大 HP 各 +8%；升星用寵物魂晶 10／20／40／80／160。
 *   親密度 0～100：出戰且在狩獵區每分鐘 +1（每天最多 +30），倒下 −2；每 20 點多繼承主人面板 2%（最多 +10%）。離線補跑期間不算。
 *   道具：寵物魂晶、寵物材料包（打開得魂晶 2～5 顆 70%、8 顆 25%、20 顆 5%）、分支之證、轉生符石。
 *     材料包：世界王單人模式結算給（afk-worldboss）；轉生符石：世界王徽章 30 個換、每週 2 顆（afk-worldboss）；
 *     分支之證：討伐點數 80 點換（afk-wbraid）。
 *   資料存在寵物身上的 v3（跟著寵物入共用桶，v3V 版本戳較新者勝；js/22 _petPersist／_petMergeFromBucket）。
 * 還沒做：項圈、分支、轉生、能力、技能、蛋與新寵物。
 *
 * 開放範圍：全部玩家（Ping 12-04 14:41「先上線」）；經典模式不套用。
 * ========================================================================== */
(function () {
  'use strict';
  // 面板上的小按鈕：不用遊戲的按鈕外框（會被主題撐大、位置跑掉），自己畫一顆貼齊文字的
  try {
    var _st = document.createElement('style'); _st.id = 'afkp3-css';
    _st.textContent = '.afkp3-btn{display:inline-flex!important;align-items:center;justify-content:center;height:22px!important;min-height:0!important;min-width:0!important;padding:0 8px!important;margin:1px 2px!important;line-height:1!important;vertical-align:middle!important;font-size:12px!important;font-weight:700;border:1px solid;border-radius:6px;background:rgba(15,23,42,.75)!important;box-shadow:none!important;position:static!important;transform:none!important;cursor:pointer;white-space:nowrap;user-select:none}.afkp3-btn:hover{filter:brightness(1.25)}';
    (document.head || document.documentElement).appendChild(_st);
  } catch (e) {}
  var W = window;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var on = function () { var p = P(); return !!(p && !p.classicMode); };
  var tk = function () { return (typeof state !== 'undefined' && state && Number(state.ticks)) || 0; };
  var num = function (v) { return Number(v) || 0; };
  var on2 = function () { return on(); };   // 第二批以後：12-04 20:20 Ping「檢測完成 正式上線」，開放給所有玩家（經典模式除外）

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
  var HOOK = {};   // 第四批（afk-pet3b）掛進來：riders(pet, base)、dur(pet)、rowExtra(pet, otherOut)、afterBasic(pet, m, dealt)、stackTimes(pet)
  var RD = function (pet, f) { var r = f.riders; try { if (HOOK.riders && on2()) r = HOOK.riders(pet, r) || r; } catch (e) {} return r; };
  var has = function (p, k) { var f = on() && info(p); return !!(f && RD(p, f).indexOf(k) >= 0); };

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
  var addShred = function (m, code, dur) {
    var s = SHRED[code], w = m._afkP3 || (m._afkP3 = {}), e = w[s[0]];
    if (!e) {
      e = w[s[0]] = { n: 0, pct: 0, until: 0, keys: s[2], cut: {},
        base: { ac: Math.max(0, -num(m.ac)), dr: Math.max(0, num(m.dr)), mr: Math.max(0, num(m.mr)) } };
    }
    e.until = Math.max(num(e.until), tk() + (dur || DUR));
    var ch = false;
    if (e.n < capN()) { e.n++; ch = true; }
    if (s[1] > e.pct) { e.pct = s[1]; ch = true; }
    if (ch) e.keys.forEach(function (k) { setCut(m, k, e, Math.round(e.base[k] * e.pct * e.n / 100)); });
  };
  var addRes = function (m, code, dur) {
    var w = m._afkP3 || (m._afkP3 = {}), per = code === 'rAll' ? 5 : 10, e = w[code];
    if (!e) e = w[code] = { n: 0, until: 0, res: RES[code], per: per };
    e.until = Math.max(num(e.until), tk() + (dur || DUR));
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
  /* ---------- 相剋屬性弱點 ---------- */
  var ELES = ['fire', 'water', 'wind', 'earth'], BEATS = { fire: 'earth', earth: 'wind', wind: 'water', water: 'fire' };
  var RESK = { fire: 'resFire', water: 'resWater', wind: 'resWind', earth: 'resEarth' };
  var ELE_LABEL = { fire: '火', water: '水', wind: '風', earth: '地' };
  var petEle = function (pet, f) {
    if (f && f.ele) return f.ele;
    var u = String((pet && pet.uid) || ''), h = 0; for (var i = 0; i < u.length; i++) h = (h * 31 + u.charCodeAt(i)) >>> 0;
    return ELES[h % 4];
  };
  var addWeak = function (pet, f, m) {
    if (m.afkWorldBoss || m._wb || m.afkWbRaid || m._wr) return;
    var want = BEATS[petEle(pet, f)], w = m._afkP3Weak;
    if (!w) w = m._afkP3Weak = { orig: m.e, set: want, until: 0 };
    w.until = tk() + DUR; w.set = want; m.e = want;
  };
  var expireWeak = function (m, force) {
    var w = m && m._afkP3Weak; if (!w || (!force && tk() <= w.until)) return;
    if (m.e === w.set) m.e = w.orig;
    m._afkP3Weak = null;
  };
  // 屬性型又帶「相剋屬性弱點」的寵物：自己打自己開的弱點只算 +20%，隊友照常吃完整的相剋倍率（Ping 12-04 15:00）
  var OWN_WEAK = 1.2;
  var ownWeak = function (f, m) {
    var w = m && m._afkP3Weak;
    return !!(f && f.type === 'ele' && f.ele && f.riders.indexOf('weak') >= 0 && w && tk() <= w.until && m.e === w.set && w.set === BEATS[f.ele] && w.orig !== w.set);
  };
  /* ---------- 混傷、屬性型普攻：打完之後照實際打掉的量補差額 ---------- */
  var afterBasic = function (pet, m, dealt) {
    var f = info(pet); if (!f || !(dealt > 0) || !m || m._dead || !(m.curHp > 0)) return;
    var extra = 0;
    if (f.type === 'mix' && typeof W.mrMult === 'function') {
      var mr = (m.st && m.st.mrhalf > 0) ? Math.floor(num(m.mr) / 2) : num(m.mr);
      extra = Math.floor(dealt / 2 + (dealt + Math.max(0, num(m.dr))) / 2 * W.mrMult(mr)) - dealt;
    } else if (f.type === 'ele' && f.ele) {
      var k = (typeof W.elementCounterMult === 'function') ? W.elementCounterMult(f.ele, m.e) : 1;
      if (ownWeak(f, m)) k = OWN_WEAK;   // 自己開的弱點，自己只吃 +20%（Ping 12-04 15:00）
      var res = num(m[RESK[f.ele]]);
      k *= 1 - Math.max(-0.5, Math.min(0.85, res * 0.005));
      extra = Math.floor(dealt * (k - 1));
    }
    if (!extra) return;
    extra = Math.max(extra, -(dealt - 1));
    m.curHp -= extra;
    try { if (typeof _dps !== 'undefined' && _dps) _dps.pet = num(_dps.pet) + extra; } catch (e) {}
    if (m.curHp <= 0) { try { W._petAfterDamage(m); } catch (e) {} }
  };
  var applyRiders = function (pet, m, basic) {
    var f = info(pet); if (!f || !m || m._dead || !(m.curHp > 0)) return;
    var rd = RD(pet, f), dur = 0, times = 1, mpK = 1;
    try { if (on2()) { if (HOOK.dur) dur = num(HOOK.dur(pet)); if (HOOK.stackTimes) times = Math.max(1, num(HOOK.stackTimes(pet))); if (HOOK.mpMult) mpK = num(HOOK.mpMult(pet)) || 1; } } catch (e) {}
    for (var n = 0; n < times; n++) for (var i = 0; i < rd.length; i++) {
      var k = rd[i];
      if (SHRED[k]) addShred(m, k, dur); else if (RES[k]) addRes(m, k, dur);
    }
    if (on2() && rd.indexOf('weak') >= 0) addWeak(pet, f, m);
    if (basic && rd.indexOf('mp') >= 0) {
      try { var o = P(), amt = Math.min(Math.floor(500 * mpK), Math.floor(num(o && o.mmp) * 0.02 * mpK)); if (amt > 0 && typeof W.teamRecoverMp === 'function') W.teamRecoverMp(amt); } catch (e) {}
    }
  };

  /* ---------- 掛點：寵物普攻、法術打中 ---------- */
  var cur = null, spell = [];
  if (typeof W.petAttackOnce === 'function') {
    var oA = W.petAttackOnce;
    W.petAttackOnce = function (p, d, target, forceCrit, addDmg, skName) {
      var prev = cur; cur = (!skName && on()) ? { p: p, t: target } : null;
      var hp0 = (target && on2()) ? num(target.curHp) : 0;
      try { return oA.apply(this, arguments); } finally {
        cur = prev;
        try { if (hp0 > 0 && !skName) { var dl0 = hp0 - num(target.curHp); afterBasic(p, target, dl0); if (HOOK.afterBasic) HOOK.afterBasic(p, target, dl0, d); } } catch (e) {}
      }
    };
    try { (0, eval)('petAttackOnce = window.petAttackOnce'); } catch (e) {}
  }
  if (typeof W.petCastSkill === 'function') {
    var oS = W.petCastSkill;
    W.petCastSkill = function (p) {
      var pushed = on(); if (pushed) spell.push(p);
      var tg = arguments[2], f2 = on2() ? info(p) : null, own = !!(f2 && tg && ownWeak(f2, tg)), h0 = own ? num(tg.curHp) : 0, up = 1;
      try { if (own && typeof W.elementCounterMult === 'function') up = W.elementCounterMult(f2.ele, tg.e); } catch (e) {}
      try { return oS.apply(this, arguments); } finally {
        if (pushed) spell.pop();
        // 自己的屬性法術打在自己開的弱點上：把多拿的相剋倍率（×1.4）退回到 ×1.2（只處理主目標）
        try { if (own && up > OWN_WEAK && tg.curHp > 0) { var dl = h0 - num(tg.curHp); if (dl > 0) tg.curHp += Math.floor(dl * (1 - OWN_WEAK / up)); } } catch (e) {}
      }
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
      try {
        var ms = (typeof mapState !== 'undefined' && mapState.mobs) || [];
        for (var i = 0; i < ms.length; i++) { var m = ms[i]; if (!m) continue; if (m._afkP3) expire(m, !on()); if (m._afkP3Weak) expireWeak(m, !on2()); }
        if (on2()) { tauntTick(ms); bondTick(); }
      } catch (e) {}
      return r;
    };
    try { (0, eval)('tick = window.tick'); } catch (e) {}
  }

  /* ---------- 嘲諷 ---------- */
  var tauntTick = function (ms) {
    if (typeof petsOutList !== 'function') return;
    var outs = petsOutList(), now = tk(), tgt = null;
    for (var i = 0; i < outs.length; i++) {
      var p = outs[i]; if (!p || p._downed || !(p.hp > 0) || !has(p, 'taunt') || now < num(p._p3TauntAt)) continue;
      if (!tgt) { var t = ms[(typeof mapState !== 'undefined' && num(mapState.targetIdx)) || 0]; tgt = (t && !t._dead && t.curHp > 0) ? t : null; if (!tgt) for (var j = 0; j < ms.length; j++) if (ms[j] && !ms[j]._dead && ms[j].curHp > 0) { tgt = ms[j]; break; } }
      if (!tgt) return;
      tgt._afkP3Taunt = { uid: p.uid, until: now + 30 }; p._p3TauntAt = now + 80;
    }
  };
  if (typeof W.enemyAttackChooseVictim === 'function') {
    var oCV = W.enemyAttackChooseVictim;
    W.enemyAttackChooseVictim = function (mob) {
      try {
        var t = mob && mob._afkP3Taunt;
        if (t) {
          if (!on2() || tk() > t.until) mob._afkP3Taunt = null;
          else {
            var pet = null, outs = petsOutList();
            for (var i = 0; i < outs.length; i++) if (outs[i].uid === t.uid) { pet = outs[i]; break; }
            if (pet && !pet._downed && pet.hp > 0 && typeof W.enemyAttackPet === 'function') { W.enemyAttackPet(mob, pet); return; }
            mob._afkP3Taunt = null;
          }
        }
      } catch (e) {}
      return oCV.apply(this, arguments);
    };
    try { (0, eval)('enemyAttackChooseVictim = window.enemyAttackChooseVictim'); } catch (e) {}
  }

  /* ---------- 面板：快攻型、回 MP 的攻擊間隔、繼承主人血防 ---------- */
  var PHYS_K = 2.5;
  if (typeof W.petDerive === 'function') {
    var oD = W.petDerive;
    W.petDerive = function (pet) {
      var d = oD.apply(this, arguments);
      try {
        var f = d && on() && info(pet); if (!f) return d;
        // 12-04 18:53 物理強化：物理型實測每秒傷害只有屬性型、魔法型的三分之一左右，整體拉高
        if (f.type === 'phys') d.damageMult = (d.damageMult || 1) * PHYS_K;
        if (f.type === 'fast') {
          d.atkItv = Math.max(3, Math.round(d.atkItv * 0.7));
          d.dice = Math.max(1, Math.round(d.dice * 0.7)); d.flat = Math.floor(d.flat * 0.7);
        }
        var rdd = RD(pet, f);
        if (rdd.indexOf('mp') >= 0) d.atkItv = Math.max(3, Math.round(d.atkItv * 1.5));
        if (rdd.indexOf('inh') >= 0 && d._afkInherit) {
          var s = d._afkInherit, k = 20 / 30;
          d.ac += Math.floor(num(s.ac) * k); d.dr += Math.floor(num(s.dr) * k); d.mr += Math.floor(num(s.mr) * k);
        }
        if (on2()) {
          var st = starOf(pet); if (st > 0) d.damageMult = (d.damageMult || 1) * (1 + STAR_PCT * st / 100);
          var steps = Math.floor(bondOf(pet) / 20), sb = d._afkInherit;
          if (steps > 0 && sb) {
            var kb = steps * 0.02 / 0.30;
            d.hit += Math.floor(num(sb.hit) * kb); d.flat += Math.floor(num(sb.dmg) * kb); d.skillFlat += Math.floor(num(sb.mdmg) * kb);
            d.ac += Math.floor(num(sb.ac) * kb); d.dr += Math.floor(num(sb.dr) * kb); d.er += Math.floor(num(sb.er) * kb); d.mr += Math.floor(num(sb.mr) * kb);
            d.mmpBonus = num(d.mmpBonus) + Math.floor(num(sb.mp) * kb);
          }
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
      try {
        if (on2()) {
          var steps = Math.floor(bondOf(pet) / 20);
          if (steps > 0 && W.__afkPetInherit) { var s2 = W.__afkPetInherit.share(); if (s2) v += Math.floor(num(s2.hp) * steps * 0.02 / 0.30); }
          var st = starOf(pet); if (st > 0) v = Math.floor(v * (1 + STAR_PCT * st / 100));
        }
      } catch (e) {}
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
        if (pet && on2() && HOOK.taken) HOOK.taken(pet, mob, hp0);   // 第四批：減傷、護盾（把多扣的補回去）
        if (pet && mob && mob.curHp > 1 && on()) {
          var rk = has(pet, 'ref') ? 0.2 : 0;
          if (on2() && HOOK.reflect) rk = num(HOOK.reflect(pet, rk));
          var lost = hp0 - Math.max(0, num(pet.hp));
          if (rk > 0 && lost > 0) mob.curHp = Math.max(1, mob.curHp - Math.floor(lost * rk));
        }
      } catch (e) {}
      return r;
    };
    try { (0, eval)(name + ' = window.' + name); } catch (e) {}
  };
  reflectWrap('enemyAttackPet', 0, 1);
  reflectWrap('applyMobMagicToPet', 0, 2);

  /* ---------- 第三批：道具 ---------- */
  var ITEM = { soul: 'afk_pet_soul', pack: 'afk_pet_pack', branch: 'afk_pet_branch', rebirth: 'afk_pet_rebirth' };
  (function () {
    var L = W.__afkLore; if (!L || !L.addItem || typeof DB === 'undefined') return;
    var img = 'assets/icons/items/品質鑽石.png';
    L.addItem(ITEM.soul, { n: '寵物魂晶', type: 'misc', c: 'text-emerald-300', img: img, noUse: true, d: '凝著獸魂的結晶。在寵物保管處替寵物升星時使用。' });
    L.addItem(ITEM.pack, { n: '寵物材料包', type: 'misc', c: 'text-emerald-300', img: img, d: '世界王單人挑戰的戰利品，打開後得到寵物魂晶。' });
    L.addItem(ITEM.branch, { n: '分支之證', type: 'misc', c: 'text-amber-300', img: img, noUse: true, d: '多人討伐的證明。Lv60 以上的寵物可以用它選擇分支。' });
    L.addItem(ITEM.rebirth, { n: '轉生符石', type: 'misc', c: 'text-violet-300', img: img, noUse: true, d: '刻著世界王殘響的符石。Lv100 的寵物可以用它轉生。' });
    DB.items[ITEM.pack].noUse = false; DB.items[ITEM.pack].eff = 'afk_pet_pack';
  })();
  var rollPack = function () { var r = Math.random(); return r < 0.05 ? 20 : r < 0.30 ? 8 : 2 + Math.floor(Math.random() * 4); };
  var take = function (id, n) { try { return !!(W.__afkNpcKit && W.__afkNpcKit.take(id, n)); } catch (e) { return false; } };
  var haveN = function (id) { var p = P(), n = 0; if (p) (p.inv || []).forEach(function (x) { if (x && x.id === id) n += num(x.cnt) || 1; }); return n; };
  var say = function (h) { try { if (typeof logSys === 'function') logSys(h); } catch (e) {} };
  W.__afkBatchMsg = W.__afkBatchMsg || {};
  var packSum = 0;
  W.__afkBatchMsg.afk_pet_pack = function (n) { var g = packSum; packSum = 0; return '<span class="text-emerald-300 font-bold">打開寵物材料包 ×' + Number(n).toLocaleString() + '，得到寵物魂晶 ×' + g.toLocaleString() + '。</span>'; };
  if (typeof W.useItem === 'function') {
    var oUse = W.useItem;
    W.useItem = function (uid, _a, batch) {
      var p = P(), it = p && (p.inv || []).find(function (x) { return x && x.uid === uid; }), d = it && DB.items[it.id];
      if (d && d.eff === 'afk_pet_pack') {
        if (!take(it.id, 1)) return;   // 12-05：綁定版（afk_pet_pack_b）也走這裡
        var g = rollPack(); try { gainItem(ITEM.soul, g, true, true); } catch (e) {}
        if (batch) { packSum += g; return; }
        say('<span class="text-emerald-300">打開寵物材料包：寵物魂晶 ×' + g + '。</span>');
        try { saveGame(); if (typeof closeModal === 'function') closeModal(); } catch (e) {}
        return;
      }
      return oUse.apply(this, arguments);
    };
    Object.keys(oUse).forEach(function (k) { if (!(k in W.useItem)) W.useItem[k] = oUse[k]; });
    try { (0, eval)('useItem = window.useItem'); } catch (e) {}
  }

  /* ---------- 第三批：星級、親密度 ---------- */
  var STAR_COST = [10, 20, 40, 80, 160], STAR_PCT = 8, BOND_MAX = 100, BOND_DAY = 30;
  var v3 = function (pet, make) { if (!pet) return null; if (!pet.v3 && make) pet.v3 = {}; return pet.v3 || null; };
  var starOf = function (pet) { var v = on2() && v3(pet); return v ? Math.max(0, Math.min(5, Math.floor(num(v.star)))) : 0; };
  var bondMax = function (pet) { var m = BOND_MAX; try { if (HOOK.bondMax) m = num(HOOK.bondMax(pet)) || m; } catch (e) {} return m; };
  var bondOf = function (pet) { var v = on2() && v3(pet); return v ? Math.max(0, Math.min(bondMax(pet), Math.floor(num(v.bond)))) : 0; };
  var touch = function (pet) {
    try { pet.v3V = (typeof _petNowStamp === 'function') ? _petNowStamp() : Date.now(); } catch (e) { pet.v3V = Date.now(); }
    try { if (typeof petMarkDirty === 'function') petMarkDirty(); } catch (e) {}
  };
  var dayKey = function () { var t = new Date(Date.now() + 8 * 3600e3); return t.getUTCFullYear() * 10000 + (t.getUTCMonth() + 1) * 100 + t.getUTCDate(); };
  var starUp = function (uid) {
    if (!on2()) return '還沒開放';
    var pet = (typeof _petFindFresh === 'function') ? _petFindFresh(uid) : null; if (!pet) return '找不到這隻寵物';
    try { if (typeof _petRejectForeignMutation === 'function' && _petRejectForeignMutation(pet)) return '這隻寵物正由其他角色帶著'; } catch (e) {}
    var st = starOf(pet); if (st >= 5) return '已經是 5 星';
    var cost = STAR_COST[st];
    if (haveN(ITEM.soul) < cost || !take(ITEM.soul, cost)) return '寵物魂晶不夠（需要 ' + cost + ' 顆）';
    v3(pet, true).star = st + 1; touch(pet);
    try { if (HOOK.sync) HOOK.sync(pet); } catch (e) {}
    try { if (typeof petRosterSave === 'function') petRosterSave(); saveGame(); } catch (e) {}
    say('<span class="text-emerald-300 font-bold">' + pet.form + ' 升到 ' + (st + 1) + ' 星。</span>');
    return '';
  };
  var bondTick = function () {
    if (tk() % 600 !== 0 || typeof petsOutList !== 'function') return;
    try { if (W.__afk && W.__afk.busy && W.__afk.busy()) return; } catch (e) {}
    try { if (typeof _petInWild === 'function' && !_petInWild()) return; } catch (e) {}
    var outs = petsOutList(), dk = dayKey();
    for (var i = 0; i < outs.length; i++) {
      var pet = outs[i]; if (!pet || pet._downed) continue;
      var v = v3(pet, true); if (v.bd !== dk) { v.bd = dk; v.bn = 0; }
      var bday = BOND_DAY; try { if (HOOK.bondDay) bday = num(HOOK.bondDay(pet)) || bday; } catch (e) {}
      if (num(v.bn) >= bday || num(v.bond) >= bondMax(pet)) continue;
      v.bond = Math.min(bondMax(pet), num(v.bond) + 1); v.bn = num(v.bn) + 1; touch(pet);
    }
  };
  if (typeof W._petDown === 'function') {
    var oDown = W._petDown;
    W._petDown = function (pet) {
      try { if (on2() && pet && !pet._downed) { var busy = false; try { busy = !!(W.__afk && W.__afk.busy && W.__afk.busy()); } catch (e) {} var v = v3(pet); if (!busy && v && num(v.bond) > 0) { v.bond = Math.max(0, num(v.bond) - 2); touch(pet); } } } catch (e) {}
      return oDown.apply(this, arguments);
    };
    try { (0, eval)('_petDown = window._petDown'); } catch (e) {}
  }
  var starClick = function (uid) {
    var w = starUp(uid);
    if (w) say('<span class="text-red-400">' + w + '。</span>');
    try { var d = document.getElementById('interaction-content'); if (d && typeof renderPetStorageNPC === 'function') renderPetStorageNPC(d); } catch (e) {}
  };
  var rowHtml = function (pet, otherOut) {   // 寵物保管面板每一隻下面多一行
    if (!on2() || !pet) return '';
    var st = starOf(pet), bd = bondOf(pet), stars = '', i;
    for (i = 0; i < 5; i++) stars += i < st ? '★' : '☆';
    var h = '<br><span class="text-xs" style="color:#fcd34d">' + stars + '</span><span class="text-xs text-slate-400">　親密度 ' + bd + '（多繼承 ' + (Math.floor(bd / 20) * 2) + '%）</span>';
    if (st < 5 && !otherOut) h += ' <span role="button" tabindex="0" onclick="window.__afkPet3.starClick(\'' + pet.uid + '\')" class="afkp3-btn" style="border-color:#eab308;color:#fde68a">升星（魂晶 ' + STAR_COST[st] + '）</span>';
    try { if (HOOK.rowExtra) h += HOOK.rowExtra(pet, otherOut) || ''; } catch (e) {}
    return h;
  };

  var TYPE_LABEL = { phys: '物理型', mag: '魔法型', spec: '特殊型', fast: '快攻型', mix: '混傷型', ele: '屬性型', sup: '輔助型' };
  var RIDER_LABEL = { pdH: '削物防（高）', pdM: '削物防（中）', mdH: '削魔防（高）', mdM: '削魔防（中）', ddL: '削雙防（低）',
    rF: '削火抗', rW: '削水抗', rA: '削風抗', rE: '削地抗', rAll: '削全屬性', mp: '回 MP', ref: '反彈', inh: '繼承主人血防', taunt: '嘲諷', weak: '相剋屬性弱點' };
  W.__afkPet3 = { on: on, FORM: FORM, info: info, addShred: addShred, addRes: addRes, expire: expire, applyRiders: applyRiders,
    TYPE_LABEL: TYPE_LABEL, RIDER_LABEL: RIDER_LABEL, on2: on2, HOOK: HOOK, RD: RD, v3: v3, touch: touch, take: take, haveN: haveN, say: say, spell: spell, tk: tk, ITEM: ITEM, STAR_COST: STAR_COST, starOf: starOf, bondOf: bondOf, starUp: starUp, starClick: starClick, rowHtml: rowHtml, rollPack: rollPack, petEle: petEle, afterBasic: afterBasic, addWeak: addWeak, expireWeak: expireWeak,
    label: function (pet) {   // 寵物保管面板用：類型·攻擊附加
      var f = on2() && info(pet); if (!f) return null;
      var t = TYPE_LABEL[f.type] || ''; if (f.type === 'ele' && f.ele) t = ELE_LABEL[f.ele] + '屬性型';
      var r = RD(pet, f).map(function (k) { return k === 'weak' ? '相剋屬性弱點（' + ELE_LABEL[petEle(pet, f)] + '）' : (RIDER_LABEL[k] || k); });
      return t + (r.length ? '·' + r.join('、') : '');
    },
    describe: function (form) { var f = FORM[form]; return f ? { type: TYPE_LABEL[f.type] || '', riders: f.riders.map(function (k) { return RIDER_LABEL[k] || k; }) } : null; } };
})();

}catch(e){try{console.error("[pack] afk-pet3.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-pet3b.js */
/* ============================================================================
 * afk-pet3b.js — 寵物系統第三版・第四批：能力 28 種、技能 30 種、分支五種、轉生（Ping 2026-12-04 14:15～14:41 定案）
 *   設計稿：專案文件 pet-system-v3-design-1204。Ping 說「上線」之前只在測試裝置生效（__afkPet3.on2）。
 *
 *   能力欄 4 個：進化（或沒有進化型的寵物 Lv30 用果實覺醒）、3 星、分支、轉生各開 1 個；從 28 種隨機抽，同一隻不重複。
 *   技能欄 3 個：進化（覺醒）、2 星、轉生各開 1 個；從 30 種隨機抽，同一隻不重複；冷卻好了自動放，一次放一招。
 *     技能傷害＝寵物平均普攻（骰子平均＋固定值，含星級等倍率）× 百分比；物理吃傷害減免、魔法吃魔防、屬性吃相剋與抗性。
 *     第 30 招「主僕合擊」：主人的大絕打出傷害時觸發（遺物執行層的 api.damage，origin＝class、類型＝大絕），冷卻 20 秒。
 *   暈眩類對頭目改成硬直（把牠下一次出手往後推）：暈擊 0.5 秒、流星墜與能力的 5% 暈眩 0.3 秒。
 *   補助分支：天生的傷害法術改成治療——治療量＝原本法術傷害的 50%（至少目標最大 HP 的 2%），補隊伍裡血量比例最低的；沒人缺血就不放。
 *   重選分支：血龍鑽 10 萬，第三個能力保留。
 *   魔術布獻入：主人穿著召喚儀式的魔術布時，最多 4 隻補助分支（或輔助型）的寵物可以獻入——不上場、不佔出戰格，
 *     牠的治療與輔助技能、天生法術改成的治療照常施放；脫下魔術布就停。
 *   離線：寵物不列入離線結算與補跑（補跑期間當成沒有帶寵物）。
 *   分支（Lv60＋分支之證，五選一）：特殊／物理加強／魔法加強／補助／坦型，各送一種攻擊附加（跟原本的混用；
 *     已經有同一種就升一級，已經是高的改成層數上限 +1）。
 *   轉生（Lv100＋轉生符石，一生一次）：等級回到 1、HP／MP 上限減半（比照進化）、保留星級與分支，再開一個能力和一個技能。
 *   重抽：1 顆轉生符石重抽一個能力欄或技能欄。
 *   資料：寵物身上的 v3.abil（4 格）、v3.skl（3 格）、v3.br、v3.reb、v3.awake。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, A = W.__afkPet3; if (!A || !A.HOOK) return;
  var H = A.HOOK, on2 = A.on2, v3 = A.v3, touch = A.touch, tk = A.tk, say = A.say, ITEM = A.ITEM;
  var num = function (v) { return Number(v) || 0; };
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var outs = function () { try { return (typeof petsOutList === 'function') ? petsOutList() : []; } catch (e) { return []; } };
  var ELES = ['fire', 'water', 'wind', 'earth'], ELE_N = { fire: '火', water: '水', wind: '風', earth: '地' };
  var RESK = { fire: 'resFire', water: 'resWater', wind: 'resWind', earth: 'resEarth' };

  var ABIL = {
    a1: '傷害 +12%', a2: '技能傷害 +20%', a3: '最大 HP +30%', a4: '受到的傷害 −12%', a5: '攻擊附加層數上限 +2', a6: '攻擊附加每次疊 2 層',
    a7: '撕咬上限 +1 層', a8: '頑強抵抗 +5%', a9: '每次攻擊 15% 連打 2 下', a10: '重擊傷害 +30%', a11: '普攻追加 20% 屬性傷害',
    a12: '對頭目傷害 +15%', a13: '對世界王傷害 +8%', a14: '吸血 3%', a15: '回 MP 的量 +50%', a16: '反彈的量 +50%', a17: '嘲諷時自己受傷 −20%',
    a18: '倒下時全隊回 10% HP', a19: '倒下後 15 秒自己復活', a20: '多繼承主人面板 5%', a21: '寵物光環效果 +20%', a22: '打倒怪時主人回 1% HP',
    a23: '魅力需求降低', a24: '自己的經驗 +30%', a25: '普攻 5% 暈眩 0.5 秒', a26: '技能冷卻 −15%', a27: '親密度上限 120', a28: '出場前 10 秒傷害 +40%'
  };
  var SK = {   // [名字, 冷卻秒, 說明]
    s1: ['猛擊', 8, '單體 300%'], s2: ['連爪', 10, '3 下各 120%，每下都疊攻擊附加'], s3: ['橫掃', 12, '全場 150%'], s4: ['吐息', 15, '全場 200% 屬性傷害'],
    s5: ['撲殺', 12, 'HP 30% 以下的目標 500%，其他 200%'], s6: ['破甲衝撞', 12, '250%，立刻多疊 3 層攻擊附加'], s7: ['毒牙', 10, '150%＋中毒每秒 40%、6 秒'],
    s8: ['雷擊', 10, '魔法 280%＋緩速 3 秒'], s9: ['流星墜', 18, '全場魔法 180%＋暈眩 1 秒'], s10: ['暈擊', 12, '200%＋暈眩 2 秒'],
    s11: ['弱點標記', 15, '目標受到寵物的傷害 +20%、6 秒'], s12: ['屬性爆裂', 14, '目標身上每層攻擊附加造成 60% 屬性傷害'],
    s13: ['守護咆哮', 16, '嘲諷全場 4 秒，自己減傷 30%'], s14: ['鐵壁', 14, '最大 HP 20% 的護盾、6 秒'], s15: ['代傷', 18, '6 秒內主人受到的傷害 −20%，少掉的部分由這隻寵物承受'],
    s16: ['荊棘', 15, '6 秒內反彈 40%'], s17: ['不屈', 0, '致死時留 1 HP 並無敵 2 秒（每張地圖一次）'],
    s18: ['舔舐', 12, '主人回復最大 HP 8%'], s19: ['群體治癒', 15, '全隊回復最大 HP 5%'], s20: ['魔力泉', 12, '全隊回 MP 300'], s21: ['淨化', 15, '解除主人 1 個負面狀態'],
    s22: ['戰吼', 18, '全隊傷害 +8%、6 秒'], s23: ['鼓舞', 18, '全隊 6 秒內每次攻擊 10% 連打 2 下'], s24: ['護主結界', 20, '全隊減傷 8%、5 秒'], s25: ['復甦', 60, '復活 1 隻倒下的寵物，HP 30%'],
    s26: ['束縛', 14, '目標緩速 4 秒'], s27: ['恐懼嚎叫', 18, '全場敵人攻擊力 −10%、5 秒'], s28: ['追獵印記', 12, '標記 1 隻怪 8 秒，牠倒下時這招立刻冷卻完畢，下一擊 +100%'],
    s29: ['模仿', 16, '再放一次自己上一招，效果 60%'], s30: ['主僕合擊', 20, '主人放大絕時追加一擊 400%']
  };
  var SK_OFF = {};
  var BR = { spec: '特殊', phys: '物理加強', mag: '魔法加強', sup: '補助', tank: '坦型' };
  var BR_DESC = { spec: '攻擊附加上限 +2、持續 8 秒，撕咬 +2 層', phys: '普攻傷害 +35%', mag: '技能傷害 +35%、施法間隔 −20%', sup: '輸出 −30%，可以獻入魔術布', tank: '最大 HP +50%、頑強抵抗 +8%' };
  var GIFT = { spec: ['ddL'], phys: ['pdM'], mag: ['mdM'], sup: ['mp'], tank: ['taunt', 'ref'] };

  var VV = function (pet) { return (on2() && pet && pet.v3) || null; };
  var aid = function (x) { return x ? String(x).split(':')[0] : ''; };
  var hasA = function (pet, id) { var v = VV(pet); if (!v || !v.abil) return null; for (var i = 0; i < v.abil.length; i++) if (aid(v.abil[i]) === id) return v.abil[i]; return null; };
  var hasS = function (pet, id) { var v = VV(pet); return !!(v && v.skl && v.skl.indexOf(id) >= 0); };
  var brOf = function (pet) { var v = VV(pet); return (v && BR[v.br]) ? v.br : ''; };
  var def = function (pet) { return (typeof PET_BOOK !== 'undefined' && pet) ? PET_BOOK[pet.form] : null; };
  var evolved = function (pet) { var d = def(pet), v = pet && pet.v3; return !!(d && ((d.tier || 0) >= 1 || (v && v.awake))); };
  var canAwaken = function (pet) { var d = def(pet), v = pet && pet.v3; return !!(d && !(d.tier > 0) && !d.evo && !(v && v.awake)); };

  var pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
  var rollAbil = function (v, except) {
    var own = {}; (v.abil || []).forEach(function (x) { if (x) own[aid(x)] = 1; }); if (except) own[aid(except)] = 1;
    var id = pick(Object.keys(ABIL).filter(function (k) { return !own[k]; }));
    return id === 'a11' ? id + ':' + pick(ELES) : id === 'a23' ? id + ':' + pick([10, 15, 20]) : id;
  };
  var rollSkill = function (v, except) {
    var own = {}; (v.skl || []).forEach(function (x) { if (x) own[x] = 1; }); if (except) own[except] = 1;
    return pick(Object.keys(SK).filter(function (k) { return !own[k] && !SK_OFF[k]; }));
  };
  // 該開的欄位還空著就抽（已進化的舊寵物第一次看到時補發）
  var sync = function (pet) {
    if (!on2() || !pet || !def(pet)) return false;
    var st = A.starOf(pet), ev = evolved(pet), v0 = pet.v3 || {};
    var needA = [ev, st >= 3, !!BR[v0.br], !!v0.reb], needS = [ev, st >= 2, !!v0.reb], ch = false, i;
    if (!needA.some(Boolean) && !needS.some(Boolean)) return false;
    var v = v3(pet, true); if (!Array.isArray(v.abil)) v.abil = [null, null, null, null]; if (!Array.isArray(v.skl)) v.skl = [null, null, null];
    for (i = 0; i < 4; i++) if (needA[i] && !v.abil[i]) { v.abil[i] = rollAbil(v); ch = true; }
    for (i = 0; i < 3; i++) if (needS[i] && !v.skl[i]) { v.skl[i] = rollSkill(v); ch = true; }
    if (ch) { touch(pet); cacheBust(); }
    return ch;
  };
  H.sync = sync;

  /* ---------- 攻擊附加：分支送的 ---------- */
  var rdCache = new WeakMap(), outCache = { t: -1 };
  var cacheBust = function () { rdCache = new WeakMap(); outCache.t = -1; };
  var giftMerge = function (base, br) {
    var out = base.slice(), dup = 0;
    (GIFT[br] || []).forEach(function (g) {
      var hi = g === 'pdM' ? 'pdH' : g === 'mdM' ? 'mdH' : null;
      if (hi && out.indexOf(hi) >= 0) { dup++; return; }
      if (out.indexOf(g) >= 0) { if (hi) out[out.indexOf(g)] = hi; else dup++; return; }
      out.push(g);
    });
    return { r: out, dup: dup };
  };
  H.riders = function (pet, base) {
    var br = brOf(pet); if (!br) return base;
    var c = rdCache.get(pet); if (c && c.k === pet.form + '|' + br) return c.r;
    var g = giftMerge(base, br); rdCache.set(pet, { k: pet.form + '|' + br, r: g.r, dup: g.dup });
    return g.r;
  };
  H.dur = function (pet) { var d = brOf(pet) === 'spec' ? 80 : 0; if (colHas('c34')) d = (d || 50) + 10; return d; };
  H.stackTimes = function (pet) { return hasA(pet, 'a6') ? 2 : 1; };
  H.mpMult = function (pet) { return hasA(pet, 'a15') ? 1.5 : 1; };
  H.bondMax = function (pet) { return hasA(pet, 'a27') ? 120 : 100; };
  H.bondDay = function () { return colHas('c37') ? 40 : 30; };
  var outAgg = function () {   // 出戰寵物裡有沒有人帶某些全隊型的東西；每刻算一次
    var t = tk(); if (outCache.t === t) return outCache;
    var o = { t: t, cap: 0, bite: 0, aura: 0 };
    outs().forEach(function (p) {
      if (!p || p._downed) return;
      if (!VV(p)) { o.cap = Math.max(o.cap, 1); return; }
      var c = 0, br = brOf(p); if (br === 'spec') c += 2; if (hasA(p, 'a5')) c += 2;
      var rc = rdCache.get(p); if (rc && rc.dup) c += 1;
      o.cap = Math.max(o.cap, c + 1);   /* 項圈固定 +1 */
      o.bite = Math.max(o.bite, (br === 'spec' ? 2 : 0) + (hasA(p, 'a7') ? 1 : 0));
      if (hasA(p, 'a21')) o.aura = 1;
    });
    outCache = o; return o;
  };
  W.__afkPet3CapAdd = function () { return on2() ? outAgg().cap : 0; };
  W.__afkBiteCapAdd = function () { return on2() ? outAgg().bite : 0; };
  W.__afkPetTankAdd = function (pet) { return on2() ? 0.02 + (brOf(pet) === 'tank' ? 0.08 : 0) + (hasA(pet, 'a8') ? 0.05 : 0) : 0; };

  /* ---------- 面板數值 ---------- */
  if (typeof W.petDerive === 'function') {
    var oD = W.petDerive;
    W.petDerive = function (pet) {
      var d = oD.apply(this, arguments);
      try {
        var v = d && VV(pet); if (!v) return d;
        var br = brOf(pet);
        if (hasA(pet, 'a1')) d.damageMult = (d.damageMult || 1) * 1.12;
        if (hasA(pet, 'a2')) d.magicMult = (d.magicMult || 1) * 1.2;
        if (br === 'phys') { d.dice = Math.max(1, Math.round(d.dice * 1.35)); d.flat = Math.floor(d.flat * 1.35); }
        if (br === 'mag') { d.magicMult = (d.magicMult || 1) * 1.35; if (d.castItv > 0) d.castItv = Math.max(5, Math.round(d.castItv * 0.8)); }
        if (br === 'sup') d.damageMult = (d.damageMult || 1) * 0.7;
        if (hasA(pet, 'a26') && d.castItv > 0) d.castItv = Math.max(5, Math.round(d.castItv * 0.85));
        if (hasA(pet, 'a28') && tk() < num(pet._p3OutAt) + 100) d.damageMult = (d.damageMult || 1) * 1.4;
        var s = d._afkInherit;
        if (s && hasA(pet, 'a20')) {
          var k = 0.05 / 0.30;
          d.hit += Math.floor(num(s.hit) * k); d.flat += Math.floor(num(s.dmg) * k); d.skillFlat += Math.floor(num(s.mdmg) * k);
          d.ac += Math.floor(num(s.ac) * k); d.dr += Math.floor(num(s.dr) * k); d.er += Math.floor(num(s.er) * k); d.mr += Math.floor(num(s.mr) * k);
        }
      } catch (e) {}
      return d;
    };
    try { (0, eval)('petDerive = window.petDerive'); } catch (e) {}
  }
  if (typeof W.petMhpEff === 'function') {
    var oM = W.petMhpEff;
    W.petMhpEff = function (pet) {
      var v = oM.apply(this, arguments);
      try {
        if (VV(pet)) {
          if (hasA(pet, 'a20') && W.__afkPetInherit) { var s = W.__afkPetInherit.share(); if (s) v += Math.floor(num(s.hp) * 0.05 / 0.30); }
          if (hasA(pet, 'a3')) v = Math.floor(v * 1.3);
          if (brOf(pet) === 'tank') v = Math.floor(v * 1.5);
        }
        if (on2() && colHas('c32')) v = Math.floor(v * 1.1);
      } catch (e) {}
      return v;
    };
    try { (0, eval)('petMhpEff = window.petMhpEff'); } catch (e) {}
  }
  // 能力「魅力需求 −X」（X＝10／15／20，抽到時決定）：出戰寵物的 X 合計到 60，可以多帶一隻（跟巔峰、遺物給的出戰格分開算；Ping 12-04 18:40）
  var chaCut = function (pet) { var a = hasA(pet, 'a23'); if (!a) return 0; var x = Number(String(a).split(':')[1]); return x > 0 ? x : 15; };
  W.__afkPetChaCut = function (pet) { try { return on2() ? chaCut(pet) : 0; } catch (e) { return 0; } };
  var chaCutSum = function () { var s = 0; try { outs().forEach(function (p) { if (p && !p._downed) s += chaCut(p); else if (p) s += chaCut(p); }); } catch (e) {} return s; };
  var slotBusy = false;
  var hookSlots = function () {
    var RC = W.AFK_RELIC_COMPANIONS; if (!RC || typeof RC.petSlots !== 'function' || RC.petSlots.__afkPet3) return;
    var o = RC.petSlots;
    RC.petSlots = function () {
      if (slotBusy) return o.apply(this, arguments);   // 被包了兩層也只加一次
      slotBusy = true; var v; try { v = o.apply(this, arguments); } finally { slotBusy = false; }
      try { if (on2() && chaCutSum() >= 60) v = num(v) + 1; } catch (e) {}
      return v;
    };
    RC.petSlots.__afkPet3 = 1;
  };
  hookSlots(); try { W.addEventListener('load', hookSlots); } catch (e) {}
  var oExp = W.__afkTtmiPetExpMult;
  W.__afkTtmiPetExpMult = function (pet) { var k = 1; try { if (typeof oExp === 'function') k = num(oExp.apply(this, arguments)) || 1; } catch (e) {} return (on2() && hasA(pet, 'a24')) ? k * 1.3 : k; };
  if (typeof W.petChaUsed === 'function') {
    var oCha = W.petChaUsed;
    W.petChaUsed = function () {
      var v = oCha.apply(this, arguments);
      try { if (on2()) outs().forEach(function (p) { var x = chaCut(p); if (x) v -= Math.min(x, Math.max(0, num((def(p) || {}).cha || 6) - 1)); }); } catch (e) {}
      return Math.max(0, v);
    };
    try { (0, eval)('petChaUsed = window.petChaUsed'); } catch (e) {}
  }
  if (typeof W.petAuraSum === 'function') {
    var oAura = W.petAuraSum;
    W.petAuraSum = function () { var v = oAura.apply(this, arguments); try { if (v && on2() && outAgg().aura) v = Math.round(v * 1.2); } catch (e) {} return v; };
    try { (0, eval)('petAuraSum = window.petAuraSum'); } catch (e) {}
  }

  /* ---------- 傷害倍率：寵物自己的（頭目、世界王、標記、追獵）與全隊的（戰吼、鼓舞） ---------- */
  var ctx = [], buff = { war: 0, insp: 0, ward: 0, cover: 0 }, heavy = false;
  if (typeof W.petAttackOnce === 'function') {
    var oAtk = W.petAttackOnce;
    W.petAttackOnce = function (p) { ctx.push(p); try { return oAtk.apply(this, arguments); } finally { ctx.pop(); } };
    try { (0, eval)('petAttackOnce = window.petAttackOnce'); } catch (e) {}
  }
  if (typeof W.petCastSkill === 'function') {
    var oCast = W.petCastSkill;
    W.petCastSkill = function (p) { ctx.push(p); try { return oCast.apply(this, arguments); } finally { ctx.pop(); } };
    try { (0, eval)('petCastSkill = window.petCastSkill'); } catch (e) {}
  }
  var dealtMult = function (target) {
    var k = 1, t = tk(), pet = ctx.length ? ctx[ctx.length - 1] : null;
    if (pet && target) {
      if (target.boss && hasA(pet, 'a12')) k *= 1.15;
      if ((target.afkWorldBoss || target.afkWbRaid) && hasA(pet, 'a13')) k *= 1.08;
      if (num(target._p3Mark) > t) k *= 1.2;
      if (pet._p3Hunt) { k *= 2; pet._p3Hunt = 0; }
    }
    if (t < buff.war) k *= 1.08;
    if ((t < buff.insp || buff.auraInsp) && Math.random() < 0.10) k *= 2;   // 鼓舞與連打光環合計上限 10%：同時有也只算一次
    return k;
  };
  if (W.AFK_CARD_COMBAT && typeof W.AFK_CARD_COMBAT.damage === 'function') {
    var oDmg = W.AFK_CARD_COMBAT.damage;
    W.AFK_CARD_COMBAT.damage = function (actor, target, amount, opt) {
      try { if (on2() && amount > 0) { var k = dealtMult(target) * colDealt(target, Object.assign({ __actor: actor }, opt || {})); if (k !== 1) arguments[2] = Math.max(1, Math.floor(amount * k)); } } catch (e) {}
      return oDmg.apply(this, arguments);
    };
  }
  if (typeof W.logCombat === 'function') {   // 普攻有沒有出重擊：看戰鬥訊息
    var oLog = W.logCombat;
    W.logCombat = function (msg) { try { if (ctx.length && typeof msg === 'string' && msg.indexOf('（重擊）') >= 0) heavy = true; } catch (e) {} return oLog.apply(this, arguments); };
    try { (0, eval)('logCombat = window.logCombat'); } catch (e) {}
  }
  var healPct = function (pct, team) {
    var p = P(); if (!p) return;
    if (!p.dead) p.hp = Math.min(num(p.mhp), num(p.hp) + Math.ceil(num(p.mhp) * pct));
    if (!team) return;
    try { GiranPartyView.combatAllies().forEach(function (a) { if (a && !a._downed && a.curHp > 0) a.curHp = Math.min(num(a.mhp), num(a.curHp) + Math.ceil(num(a.mhp) * pct)); }); } catch (e) {}
    outs().forEach(function (q) { if (q && !q._downed && q.hp > 0) { var m = W.petMhpEff(q); q.hp = Math.min(m, num(q.hp) + Math.ceil(m * pct)); } });
  };
  var eleK = function (ele, m) {
    var k = (typeof W.elementCounterMult === 'function') ? W.elementCounterMult(ele, m.e) : 1;
    return k * (1 - Math.max(-0.5, Math.min(0.85, num(m[RESK[ele]]) * 0.005)));
  };
  var inDouble = false;
  H.afterBasic = function (pet, m, dealt, d) {
    var wasHeavy = heavy; heavy = false;
    if (!VV(pet) || !(dealt > 0) || !m) return;
    var alive = !m._dead && m.curHp > 0, extra = 0, a11 = hasA(pet, 'a11');
    if (alive) {
      if (wasHeavy && hasA(pet, 'a10')) extra += Math.floor(dealt * 0.3);
      if (a11) extra += Math.floor(dealt * 0.2 * eleK(String(a11).split(':')[1] || 'fire', m));
      if (extra > 0) { m.curHp -= extra; try { if (typeof _dps !== 'undefined' && _dps) _dps.pet = num(_dps.pet) + extra; } catch (e) {} if (m.curHp <= 0) { try { W._petAfterDamage(m); } catch (e) {} alive = false; } }
    }
    if (hasA(pet, 'a14')) pet.hp = Math.min(W.petMhpEff(pet), num(pet.hp) + Math.ceil((dealt + extra) * 0.03));
    if (!alive && hasA(pet, 'a22')) healPct(0.01, false);
    if (alive && hasA(pet, 'a25') && Math.random() < 0.05) stun(m, 5, 3);
    if (alive && !inDouble && hasA(pet, 'a9') && Math.random() < 0.15) { inDouble = true; try { W.petAttackOnce(pet, d, m); } finally { inDouble = false; } }
  };
  H.reflect = function (pet, base) {
    var k = base; if (!VV(pet)) return k;
    if (hasA(pet, 'a16')) k *= 1.5;
    if (num(pet._p3Thorn) > tk()) k = Math.max(k, 0.4);
    return k;
  };
  // 12-04 19:58：減傷與護盾改成在扣血之前算（原本是扣完再補回去，那一下如果剛好打死寵物就補不回來）
  var takenCut = function (pet, mob, dmg) {
    if (!VV(pet) || !(dmg > 0)) return dmg;
    var k = 1, t = tk();
    if (hasA(pet, 'a4')) k *= 0.88;
    if (hasA(pet, 'a17') && mob && mob._afkP3Taunt && mob._afkP3Taunt.uid === pet.uid) k *= 0.8;
    if (num(pet._p3Guard) > t) k *= 0.7;
    if (mob && num(mob._p3Fear) > t) k *= 0.9;   // 恐懼嚎叫：寵物挨打這條路原本沒算到
    var v = Math.max(1, Math.floor(dmg * k));
    if (num(pet._p3Shield) > 0 && t <= num(pet._p3ShieldUntil)) { var ab = Math.min(pet._p3Shield, v); pet._p3Shield -= ab; v -= ab; }
    return v;
  };
  (function () {
    var rc = W.AFK_RELIC_COMPANIONS; if (!rc || typeof rc.incoming !== 'function') return;
    var oIn = rc.incoming;
    rc.incoming = function (e, amount) {
      var v = oIn.apply(this, arguments);
      try { if (on2() && e && e.form && e.v3 && outs().indexOf(e) >= 0) v = takenCut(e, arguments[2], v); } catch (x) {}
      return v;
    };
  })();
  // 全隊減傷（護主結界）、主人減傷（代傷）、敵人攻擊力下降（恐懼嚎叫）
  if (typeof W.teamDmgReduceMult === 'function') {
    var oTeam = W.teamDmgReduceMult;
    W.teamDmgReduceMult = function () { var v = oTeam.apply(this, arguments); try { if (on2()) { if (buff.auraWard) v *= 0.90; else if (tk() < buff.ward) v *= 0.92; } } catch (e) {} return v; };   /* 護主結界與減傷光環合計上限 10% */
    try { (0, eval)('teamDmgReduceMult = window.teamDmgReduceMult'); } catch (e) {}
  }
  (W.__afkTakenMods = W.__afkTakenMods || []).push(function (ent, mob) {
    if (!on2()) return 1;
    var k = 1, t = tk(), p = P();
    if (mob && num(mob._p3Fear) > t) k *= 0.9;
    if (ent && ent === p) { if (buff.auraWard) k *= 0.90; else if (t < buff.ward) k *= 0.92; if (t < buff.cover) k *= 0.8; }
    return k;
  });

  /* ---------- 倒下：不屈、全隊回血、自己復活 ---------- */
  var field = function () { return (typeof mapState !== 'undefined' && mapState.current) || ''; };
  if (typeof W._petDown === 'function') {
    var oDown = W._petDown;
    W._petDown = function (pet) {
      try {
        if (VV(pet) && !pet._downed) {
          var f = field();
          if (hasS(pet, 's17') && pet._p3Unyield !== f) {
            pet._p3Unyield = f; pet.hp = 1; pet._reviveGuardUntil = tk() + 20;
            try { logCombat('寵物 [' + pet.form + '] <span class="text-pink-300 font-bold">不屈</span>：撐住了這一下！', 'player-special'); } catch (e) {}
            return;
          }
          if (hasA(pet, 'a18') && pet._p3DownHeal !== f) { pet._p3DownHeal = f; healPct(0.10, true); }
          if (hasA(pet, 'a19') && pet._p3SelfRezF !== f) { pet._p3SelfRezF = f; pet._p3SelfRez = tk() + 150; }
          if (pet.form === '星燼鳥' && pet._p3EmberF !== f) { pet._p3EmberF = f; var te = tk() + 100; pet._p3SelfRez = pet._p3SelfRez ? Math.min(pet._p3SelfRez, te) : te; }   // 星燼鳥：倒下後 10 秒自己復活（每張地圖一次）
        }
      } catch (e) {}
      var rD = oDown.apply(this, arguments);
      try { if (on2() && pet && pet._downed && colHas('c36') && num(pet._reviveCd) > 30) pet._reviveCd = 30; } catch (e) {}
      return rD;
    };
    try { (0, eval)('_petDown = window._petDown'); } catch (e) {}
  }

  /* ---------- 技能 ---------- */
  var mobsAlive = function () { return ((typeof mapState !== 'undefined' && mapState.mobs) || []).filter(function (m) { return m && !m._dead && m.curHp > 0; }); };
  var atkOf = function (d) { return (num(d.dice) / 2 + num(d.flat)) * (d.damageMult || 1); };
  // kind：phys 物理、mag 魔法、ele 屬性（e）
  var hit = function (pet, d, m, pct, kind, e) {
    if (!m || m._dead || !(m.curHp > 0)) return 0;
    var dmg;
    if (kind === 'mag') { var mr = (m.st && m.st.mrhalf > 0) ? Math.floor(num(m.mr) / 2) : num(m.mr); dmg = atkOf(d) * (d.magicMult || 1) * pct * ((typeof W.mrMult === 'function') ? W.mrMult(mr) : 1); }
    else if (kind === 'ele') dmg = atkOf(d) * pct * eleK(e, m);
    else dmg = atkOf(d) * (d.attackMult || 1) * pct - Math.max(0, num(m.dr));
    // 12-04 20:05：「技能傷害 +20%」與魔法加強分支的「技能傷害 +35%」原本只加到魔法類技能，物理、屬性類技能補上（魔法類已經算在 magicMult 裡）
    if (kind !== 'mag') dmg *= (hasA(pet, 'a2') ? 1.2 : 1) * (brOf(pet) === 'mag' ? 1.35 : 1);
    dmg = Math.max(1, Math.floor(dmg));
    ctx.push(pet); A.spell.push(pet);
    try {
      // 寵物技能不吃主人的卡片、遺物倍率（Ping 12-04 16:50）；只吃寵物自己的（頭目、世界王、標記、追獵）與全隊的（戰吼、鼓舞、項圈）
      // 傷害結算走共用入口，但出手的人填寵物自己——這樣主人的卡片、遺物倍率不會算進來，次元裂縫的魔法屏障、頭目減傷等目標那一側的規則照算
      try {
        var ck = kind === 'phys' ? 'melee' : 'magic';
        var v0 = (W.AFK_CARD_COMBAT && typeof W.AFK_CARD_COMBAT.damage === 'function') ? W.AFK_CARD_COMBAT.damage(pet, m, dmg, { nativeRefund: null, kind: ck }) : null;
        // 跟對象無關、全場都有的加成（隊伍光環、世界加成之類）也不算：用一隻場外的木人量出這個倍率再除掉；寵物自己的、全隊的寵物技能加成（戰吼、項圈…）留著
        dmg = (v0 != null && isFinite(v0) && v0 >= 0) ? Math.floor(v0 / globalK(pet, ck)) : Math.max(1, Math.floor(dmg * dealtMult(m) * colDealt(m, { kind: ck })));
      } catch (e1) {}
      if (!(dmg > 0)) { return 0; }
      m.curHp -= dmg;
      try { if (typeof _dps !== 'undefined' && _dps) _dps.pet = num(_dps.pet) + dmg; } catch (e2) {}
      try { W._petAfterDamage(m); } catch (e3) {}
    } finally { A.spell.pop(); ctx.pop(); }
    return dmg;
  };
  var gkCache = { t: -1, melee: 1, magic: 1 }, gkBusy = false, GK_DUMMY = null;
  var globalK = function (pet, ck) {
    var t = tk();
    if (gkCache.t !== t || gkCache.pet !== pet) {
      gkCache = { t: t, pet: pet, melee: 1, magic: 1 };
      if (!gkBusy) {
        gkBusy = true;
        try {
          ['melee', 'magic'].forEach(function (k) {
            GK_DUMMY = { uid: '__p3gk', n: '', lv: 1, curHp: 1e15, hp: 1e15, mhp: 1e15, ac: 10, dr: 0, mr: 0, e: 'none', st: {} };
            var sv = ctx.slice(); ctx.length = 0;   // 量的時候不帶寵物自己的加成
            var wB = buff.war, iB = buff.insp; buff.war = 0; buff.insp = 0;
            var v = 0; try { v = Number(W.AFK_CARD_COMBAT.damage(pet, GK_DUMMY, 1000000, { nativeRefund: null, kind: k, __p3gk: 1 })); } catch (e) {}
            buff.war = wB; buff.insp = iB; Array.prototype.push.apply(ctx, sv);
            if (isFinite(v) && v > 0) gkCache[k] = Math.max(0.2, Math.min(50, v / 1000000));
          });
        } catch (e) {}
        gkBusy = false;
      }
    }
    return gkCache[ck] || 1;
  };
  var st = function (m) { return m.st || (m.st = newMobStatus()); };
  var hitstun = function (m, ticks) { if (m._atkCd === undefined) m._atkCd = Math.max(1, Math.floor((num(m.atkSpd) || 2) * 10)); m._atkCd += ticks; };
  var stun = function (m, ticks, bossTicks) { if (!m || !(m.curHp > 0)) return; if (m.boss) { hitstun(m, bossTicks || 3); return; } st(m).stun = Math.max(num(m.st.stun), ticks); };
  var slow = function (m, ticks) { if (!m || !(m.curHp > 0)) return; st(m).slow = Math.max(num(m.st.slow), m.boss ? Math.floor(ticks / 2) : ticks); };
  var petEle = function (pet) { return A.petEle(pet, A.info(pet)); };
  var NEG = ['poison', 'slow', 'curse', 'blind', 'weaken', 'disease', 'silence', 'paralyze', 'stun', 'freeze', 'sleep', 'stone', 'slowAtk', 'magicseal'];
  var cast = function (pet, id, sc) {
    var d = W.petDerive(pet); if (!d) return false;
    var k = sc || 1, t = tk(), p = P(), ms = mobsAlive(), tg = null, n = 0, i;
    try { tg = (typeof _petPickTarget === 'function') ? _petPickTarget(pet) : null; } catch (e) {}
    if (!tg) tg = ms[0] || null;
    var needT = { s1: 1, s2: 1, s3: 1, s4: 1, s5: 1, s6: 1, s7: 1, s8: 1, s9: 1, s10: 1, s11: 1, s12: 1, s13: 1, s26: 1, s27: 1, s28: 1 };
    if (needT[id] && !tg) return false;
    switch (id) {
      case 's1': hit(pet, d, tg, 3 * k, 'phys'); break;
      case 's2': for (i = 0; i < 3; i++) hit(pet, d, tg, 1.2 * k, 'phys'); break;
      case 's3': ms.forEach(function (m) { hit(pet, d, m, 1.5 * k, 'phys'); }); break;
      case 's4': var e4 = petEle(pet); ms.forEach(function (m) { hit(pet, d, m, 2 * k, 'ele', e4); }); break;
      case 's5': hit(pet, d, tg, (tg.curHp <= num(tg.hp || tg.mhp) * 0.3 ? 5 : 2) * k, 'phys'); break;
      case 's6': hit(pet, d, tg, 2.5 * k, 'phys'); for (i = 0; i < 3; i++) A.applyRiders(pet, tg, false); break;
      case 's7':
        hit(pet, d, tg, 1.5 * k, 'phys');
        if (tg.curHp > 0) { var s7 = st(tg), dm = Math.max(1, Math.floor(atkOf(d) * 0.4 * k)); s7.poison = Math.max(num(s7.poison), 60); s7.poisonTick = Math.min(num(s7.poisonTick) || 999, 10); s7.poisonStacks = Math.max(1, num(s7.poisonStacks)); s7.poisonUnit = Math.max(num(s7.poisonUnit), dm); s7.poisonDmg = s7.poisonUnit * s7.poisonStacks; s7.poisonSrc = 'pet'; }
        break;
      case 's8': hit(pet, d, tg, 2.8 * k, 'mag'); slow(tg, 30); break;
      case 's9': ms.forEach(function (m) { hit(pet, d, m, 1.8 * k, 'mag'); stun(m, 10, 3); }); break;
      case 's10': hit(pet, d, tg, 2 * k, 'phys'); stun(tg, 20, 5); break;
      case 's11': tg._p3Mark = t + 60; break;
      case 's12':
        var w = tg._afkP3 || {}; Object.keys(w).forEach(function (f) { n += num(w[f] && w[f].n); });
        if (!n) return false;
        hit(pet, d, tg, 0.6 * n * k, 'ele', petEle(pet)); break;
      case 's13': ms.forEach(function (m) { m._afkP3Taunt = { uid: pet.uid, until: t + 40 }; }); pet._p3Guard = t + 40; break;
      case 's14': if (num(pet.hp) >= W.petMhpEff(pet) * 0.8) return false; pet._p3Shield = Math.floor(W.petMhpEff(pet) * 0.2 * k); pet._p3ShieldUntil = t + 60; break;
      case 's15': if (!ms.length || num(pet.hp) < W.petMhpEff(pet) * 0.3) return false; buff.cover = t + 60; buff.coverPet = pet; buff.coverHp = num(p && p.hp); break;
      case 's16': if (!ms.length) return false; pet._p3Thorn = t + 60; break;
      case 's18': if (!p || p.dead || num(p.hp) >= num(p.mhp) * 0.9) return false; healPct(0.08 * k, false); break;
      case 's19':
        var low = p && !p.dead && num(p.hp) < num(p.mhp) * 0.9;
        if (!low) outs().forEach(function (q) { if (q && !q._downed && num(q.hp) < W.petMhpEff(q) * 0.9) low = true; });
        if (!low) return false; healPct(0.05 * k, true); break;
      case 's20': if (!p || num(p.mp) >= num(p.mmp) * 0.8) return false; try { W.teamRecoverMp(Math.floor(300 * k)); } catch (e) {} break;
      case 's21':
        var ss = p && p.statuses, hitK = null; if (!ss) return false;
        for (i = 0; i < NEG.length; i++) if (num(ss[NEG[i]]) > 0) { hitK = NEG[i]; break; }
        if (!hitK) return false; ss[hitK] = 0; break;
      case 's22': if (!ms.length) return false; buff.war = t + 60; break;
      case 's23': if (!ms.length) return false; buff.insp = t + 60; break;
      case 's24': if (!ms.length) return false; buff.ward = t + 50; break;
      case 's25':
        var dn = null; outs().forEach(function (q) { if (!dn && q && q !== pet && q._downed) dn = q; });
        if (!dn || typeof W._petReviveDone !== 'function') return false;
        W._petReviveDone(dn, '復甦'); dn.hp = Math.max(1, Math.floor(W.petMhpEff(dn) * 0.3)); break;
      case 's26': slow(tg, 40); break;
      case 's27': ms.forEach(function (m) { m._p3Fear = t + 50; }); break;
      case 's28': pet._p3HuntMob = tg; pet._p3HuntUntil = t + 80; break;
      case 's29':
        var last = pet._p3Last; if (!last || last === 's29' || last === 's17' || !SK[last]) return false;
        return cast(pet, last, 0.6);
      default: return false;
    }
    if (!sc) { try { logCombat('寵物 [' + pet.form + '] 施放 <span class="text-pink-300 font-bold">' + SK[id][0] + '</span>！', 'player-special'); } catch (e) {} try { if (typeof _petAnimAct === 'function') _petAnimAct(pet, 'skill', tg && tg.uid); } catch (e) {} }
    return true;
  };
  /* ---------- 補助分支：天生法術改成治療；魔術布獻入 ---------- */
  var SUP_SK = { s15: 1, s18: 1, s19: 1, s20: 1, s21: 1, s22: 1, s23: 1, s24: 1, s25: 1 };
  var wildNow = function () { try { return (typeof _petInWild === 'function') ? _petInWild() : true; } catch (e) { return true; } };
  var lowest = function () {   // 隊伍裡血量比例最低的（玩家、傭兵、出戰寵物）
    var best = null, bp = 1, p = P();
    var see = function (o, hp, mhp, set) { if (!(mhp > 0) || !(hp > 0)) return; var r = hp / mhp; if (r < bp) { bp = r; best = { o: o, mhp: mhp, set: set }; } };
    if (p && !p.dead) see(p, num(p.hp), num(p.mhp), function (v) { p.hp = Math.min(num(p.mhp), num(p.hp) + v); });
    try { GiranPartyView.combatAllies().forEach(function (a) { if (a && !a._downed) see(a, num(a.curHp), num(a.mhp), function (v) { a.curHp = Math.min(num(a.mhp), num(a.curHp) + v); }); }); } catch (e) {}
    outs().forEach(function (q) { if (q && !q._downed) { var m = W.petMhpEff(q); see(q, num(q.hp), m, function (v) { q.hp = Math.min(m, num(q.hp) + v); }); } });
    return bp < 0.98 ? best : null;
  };
  var supHeal = function (pet, d, sk) {
    var tgt = lowest(); if (!tgt) return false;
    var avg = (num(sk.d[0]) * (1 + num(sk.d[1])) / 2) + num(d.skillFlat);
    var v = Math.max(Math.floor(avg * (d.damageMult || 1) * (d.magicMult || 1) * 0.5), Math.ceil(tgt.mhp * 0.02));
    tgt.set(v);
    try { logCombat('寵物 [' + pet.form + '] 施放 <span class="text-pink-300 font-bold">' + sk.n + '</span>，回復 ' + v + ' 點 HP。', 'heal'); } catch (e) {}
    return true;
  };
  var magicSk = function (pet) { var df = def(pet), a = (df && df.sk || []).filter(function (x) { return x && x.kind === 'magic' && x.d; }); return a.length ? a : null; };
  // 獻入的寵物不會跑寵物原本的行動，天生法術改成的治療由這裡照施法間隔放
  var supInnate = function (pet, t) {
    var sks = magicSk(pet); if (!sks || t < num(pet._p3SupAt)) return;
    var d = W.petDerive(pet); if (!d) return;
    pet._p3SupAt = t + (supHeal(pet, d, sks[0]) ? Math.max(20, num(d.castItv) || 50) : 10);
  };
  if (typeof W.petCastSkill === 'function') {
    var oCast2 = W.petCastSkill;
    W.petCastSkill = function (p, d) {
      try {
        if (VV(p) && brOf(p) === 'sup') {
          var sks = magicSk(p);
          if (sks) { var sk = sks[0]; if (num(p.mp) < num(sk.mp)) return false; if (!supHeal(p, d, sk)) return false; p.mp -= num(sk.mp); try { if (typeof _petAnimAct === 'function') _petAnimAct(p, 'skill'); } catch (e) {} return true; }
        }
      } catch (e) {}
      return oCast2.apply(this, arguments);
    };
    try { (0, eval)('petCastSkill = window.petCastSkill'); } catch (e) {}
  }
  var AURA_FORM = { '詠唱妖精': 'heal', '獨角獸': 'heal', '時砂鼠': 'insp', '夢艷鳳蝶': 'ward' }, AURA_N = { heal: '治療光環（全隊每 10 秒回 3% HP）', insp: '連打光環（全隊每次攻擊 10% 連打 2 下）', ward: '減傷光環（全隊受傷 −10%）' };
  var OFFER_MAX = 4;
  var clothOn = function () { try { return !!(W.__afkSummonCloth && W.__afkSummonCloth.stage(P()) >= 0); } catch (e) { return false; } };
  var ownerKey = function () { try { return (typeof _petCurrentOwnerKey === 'function') ? String(_petCurrentOwnerKey() || '') : ''; } catch (e) { return ''; } };
  var canOffer = function (pet) { var f = A.info(pet); return !!(brOf(pet) === 'sup' || (f && f.type === 'sup')); };
  var isOffered = function (pet) { var v = pet && pet.v3; return !!(v && v.offer && v.offer === ownerKey()); };
  var offCache = { t: -1, r: [] };
  var offeredList = function () {
    var t = tk(); if (offCache.t === t) return offCache.r;
    var r = [];
    try { if (on2() && clothOn() && typeof petRoster === 'function') { var ok = ownerKey(), outL = outs(); petRoster().forEach(function (q) { if (q && q.v3 && q.v3.offer && q.v3.offer === ok && outL.indexOf(q) < 0 && r.length < OFFER_MAX) r.push(q); }); } } catch (e) {}
    offCache = { t: t, r: r }; return r;
  };
  var offer = function (uid) {
    if (!on2()) return '還沒開放';
    var pet = find(uid); if (!pet) return '找不到這隻寵物';
    var v = v3(pet, true);
    if (v.offer) { delete v.offer; commit(pet); offCache.t = -1; say('<span class="text-amber-200">' + pet.form + ' 從召喚儀式取回了。</span>'); return ''; }
    if (!canOffer(pet)) return '只有補助分支或輔助型的寵物可以獻入';
    if (!clothOn()) return '要先穿上召喚儀式的魔術布';
    if (outs().indexOf(pet) >= 0 || pet.outOwner) return '出戰中的寵物要先收回';
    var ok = ownerKey(), n = 0; petRoster().forEach(function (q) { if (q && q.v3 && q.v3.offer === ok) n++; });
    if (n >= OFFER_MAX) return '最多獻入 ' + OFFER_MAX + ' 隻';
    v.offer = ok; commit(pet); offCache.t = -1;
    say('<span class="text-amber-300 font-bold">' + pet.form + ' 獻入了召喚儀式：不上場，治療與輔助照常生效。</span>');
    return '';
  };
  // 出戰時自動取消獻入
  if (typeof W.petDeployToggle === 'function') {
    var oDep = W.petDeployToggle;
    W.petDeployToggle = function (uid) { try { var q = (typeof _petFind === 'function') ? _petFind(uid) : null; if (q && q.v3 && q.v3.offer) { delete q.v3.offer; touch(q); offCache.t = -1; } } catch (e) {} return oDep.apply(this, arguments); };
    try { (0, eval)('petDeployToggle = window.petDeployToggle'); } catch (e) {}
  }

  /* ---------- 主僕合擊：主人的大絕打出傷害時 ---------- */
  var comboOn = false;
  var combo = function (target) {
    if (comboOn || !target || !(target.curHp > 0)) return;
    var t = tk(), list = outs();
    comboOn = true;
    try {
      for (var i = 0; i < list.length; i++) {
        var pet = list[i]; if (!pet || pet._downed || !hasS(pet, 's30')) continue;
        var cd = pet._p3cd || (pet._p3cd = {}); if (t < num(cd.s30)) continue;
        var d = W.petDerive(pet); if (!d) continue;
        cd.s30 = t + Math.round(200 * (hasA(pet, 'a26') ? 0.85 : 1));
        hit(pet, d, target, 4, 'phys');
        try { logCombat('寵物 [' + pet.form + '] <span class="text-pink-300 font-bold">主僕合擊</span>！', 'player-special'); } catch (e) {}
      }
    } finally { comboOn = false; }
  };
  // 12-04 20:15：很多大絕是「強化自己」那一類，不會直接打出傷害，原本只掛在傷害入口就永遠不觸發。改成主人成功放出大絕那一刻也觸發（合擊自己有 20 秒冷卻，不會重複）
  var hookUltCast = function () {
    try {
      var c = W.LineageClassCombat; if (!c || typeof c.cast !== 'function' || c.cast.__afkPet3) return;
      var oc = c.cast;
      var f = function (id, target, sel, p) {
        var r = oc.apply(this, arguments);
        try {
          if (on2() && r && r.ok && (!p || p === P())) {
            var sk = W.LineageClassCore && W.LineageClassCore.skills && W.LineageClassCore.skills.get(String(id || ''));
            if (sk && sk.type === '大絕') { var tg = (target && target.curHp > 0) ? target : mobsAlive()[0]; if (tg) combo(tg); }
          }
        } catch (e) {}
        return r;
      };
      Object.keys(oc).forEach(function (k) { f[k] = oc[k]; }); f.__afkPet3 = 1;
      c.cast = f;
    } catch (e) {}
  };
  var hookUlt = function () {
    try {
      var Rt = W.AFK_RELIC_RUNTIME, api = Rt && Rt.api; if (!api || typeof api.damage !== 'function' || api.damage.__afkPet3) return;
      var o = api.damage;
      var f = function (target, amount, opt) {
        try {
          if (on2() && opt && opt.actor === P() && opt.origin === 'class' && amount > 0) {
            var sk = W.LineageClassCore && W.LineageClassCore.skills && W.LineageClassCore.skills.get(String(opt.source || ''));
            if (sk && sk.type === '大絕') { combo(target); if (colHas('c50')) arguments[1] = amount * 1.03; }
          }
        } catch (e) {}
        return o.apply(this, arguments);
      };
      Object.keys(o).forEach(function (k) { f[k] = o[k]; }); f.__afkPet3 = 1;
      api.damage = f;
    } catch (e) {}
  };
  hookUlt(); try { W.addEventListener('load', function () { var late = function () { hookUlt(); hookUltCast(); try { hookCdr(); } catch (e) {} }; late(); setTimeout(late, 3000); }); } catch (e) {}

  /* ---------- 離線：補跑期間當成沒有帶寵物 ---------- */
  var catching = function () { try { return !!(W.__afk && W.__afk.busy && W.__afk.busy()); } catch (e) { return false; } };
  if (typeof W.petsOutList === 'function') {
    var oOut = W.petsOutList, NONE = [];
    W.petsOutList = function () { if (on2() && catching()) { NONE.length = 0; return NONE; } return oOut.apply(this, arguments); };
    try { (0, eval)('petsOutList = window.petsOutList'); } catch (e) {}
  }

  // 自動施放的大絕不走對外的施放入口，改看大絕的共用冷卻：剩餘時間突然變長＝主人剛放了一招大絕
  var ultWatch = { last: 0, init: false, pend: 0 };
  var ultPoll = function () {
    if (ultWatch.pend) { if (tk() > ultWatch.pend) ultWatch.pend = 0; else { var t1 = mobsAlive()[0]; if (t1) { ultWatch.pend = 0; combo(t1); } } }   // 放大絕那一刻場上剛好沒怪：3 秒內有怪出來就補上
    if (tk() % 5) return;
    var list = outs(), has = false, i;
    for (i = 0; i < list.length; i++) if (list[i] && !list[i]._downed && hasS(list[i], 's30')) { has = true; break; }
    if (!has) { ultWatch.init = false; return; }
    var p = P(), c = W.LineageClassCombat, L = W.LineageClassCore, u = p && p.classPath && p.classPath.ultimates;
    if (!u || !c || !L || typeof c.cooldown !== 'function') return;
    var id = u[1] || u[2] || u[3], sk = id && L.skills.get(id); if (!sk) return;
    var rem = num(c.cooldown(p, sk));
    if (ultWatch.init && rem > ultWatch.last + 3) { var tg = mobsAlive()[0]; if (tg) combo(tg); else ultWatch.pend = tk() + 30; }
    ultWatch.last = rem; ultWatch.init = true;
  };
  var skillTick = function () {
    try { ultPoll(); } catch (e0) {}
    var p = P(); if (!p || p.dead || catching()) return;
    try { if (W.__afkPetBite && W.__afkPetBite.CFG) W.__afkPetBite.CFG.dur = colHas('c35') ? 60 : 50; } catch (e) {}
    try { ignTick(); } catch (e) {}
    // 輔助型進化後的光環（出戰或獻入時生效）：治療每 10 秒全隊 3%、連打 10%、減傷 10%
    try {
      var au = { heal: 0, insp: 0, ward: 0 };
      outs().concat(offeredList()).forEach(function (q) { if (q && !q._downed && AURA_FORM[q.form]) au[AURA_FORM[q.form]] = 1; });
      buff.auraInsp = !!au.insp; buff.auraWard = !!au.ward;
      if (au.heal && tk() % 100 === 0 && wildNow()) healPct(0.03, true);
    } catch (e) {}
    // 代傷：主人少吃的那 20% 由放技能的寵物扣（寵物剩不到 10% 就停）
    if (buff.coverPet) {
      var cp = buff.coverPet, hpNow = num(p.hp);
      if (tk() >= buff.cover || cp._downed || !(cp.hp > 0)) { buff.coverPet = null; buff.cover = 0; }
      else {
        var lostP = num(buff.coverHp) - hpNow;
        if (lostP > 0) { var share = Math.floor(lostP * 0.25), mh = W.petMhpEff(cp); cp.hp = Math.max(1, num(cp.hp) - share); if (cp.hp < mh * 0.1) { buff.coverPet = null; buff.cover = 0; } }
      }
      buff.coverHp = hpNow;
    }
    var list = outs().concat(offeredList()), t = tk(), wild = true;
    try { if (typeof _petInWild === 'function') wild = _petInWild(); } catch (e) {}
    for (var i = 0; i < list.length; i++) {
      var pet = list[i]; if (!pet) continue;
      var offered = isOffered(pet);
      if (offered) { if (wildNow() && t % 10 === 0) supInnate(pet, t); }
      if (pet._p3OutAt == null || pet._p3OutField !== field()) { pet._p3OutAt = t; pet._p3OutField = field(); }
      if (pet._downed) { if (num(pet._p3SelfRez) > 0 && t >= pet._p3SelfRez) { pet._p3SelfRez = 0; try { W._petReviveDone(pet, '自己復活'); } catch (e) {} } continue; }
      if (t % 50 === 0) sync(pet);
      var v = VV(pet); if (!v || !v.skl || !wild) continue;
      // 追獵印記：標記的怪倒下
      if (pet._p3HuntMob) { var hm = pet._p3HuntMob; if (hm._dead || !(hm.curHp > 0)) { if (t <= num(pet._p3HuntUntil)) { pet._p3Hunt = 1; if (pet._p3cd) pet._p3cd.s28 = t; } pet._p3HuntMob = null; } else if (t > num(pet._p3HuntUntil)) pet._p3HuntMob = null; }
      var ps = pet._statuses || {};
      if (num(ps.freeze) > 0 || num(ps.stun) > 0 || num(ps.stone) > 0 || num(ps.sleep) > 0 || num(ps.paralyze) > 0 || num(ps.silence) > 0 || num(ps.magicseal) > 0) continue;
      if (t < num(pet._p3Lock)) continue;
      var cd = pet._p3cd || (pet._p3cd = {});
      for (var j = 0; j < v.skl.length; j++) {
        var id = v.skl[j]; if (!id || !SK[id] || id === 's17' || id === 's30' || SK_OFF[id]) continue;
        if (offered && !SUP_SK[id]) continue;
        if (cd[id] == null) cd[id] = t + 20 + Math.floor(Math.random() * 30);
        if (t < cd[id]) continue;
        var ok = false; try { ok = cast(pet, id); } catch (e) { ok = false; }
        if (ok) { cd[id] = t + Math.round(SK[id][1] * 10 * (hasA(pet, 'a26') ? 0.85 : 1) * (colHas('c33') ? 0.95 : 1)); pet._p3Lock = t + 10; if (id !== 's29') pet._p3Last = id; break; }
        cd[id] = t + 10;   // 現在放不出來（沒目標、沒人缺血…）：1 秒後再看
      }
    }
  };
  if (typeof W.tick === 'function') {
    var oT = W.tick;
    W.tick = function () { var r = oT.apply(this, arguments); try { if (on2()) skillTick(); } catch (e) {} return r; };
    try { (0, eval)('tick = window.tick'); } catch (e) {}
  }


  /* ---------- 項圈（寵物第三格；Ping 12-04 15:25、15:42 定案） ----------
   *   每隻寵物一開始就有。固定效果：寵物經驗 +30%、主人經驗 +15%；攻擊附加層數上限 +1；頑強抵抗 +2%。
   *   升三階（寵物魂晶 30／60／120），每階多一個隨機能力（50 種，同一個項圈不重複）；重抽一格 10 顆魂晶。
   *   能力加在主人身上，帶這隻寵物出戰或獻入魔術布時才生效；同一種多隻帶只算一次。
   *   還沒接到遊戲裡的能力先不會被抽到（COL 表裡 w:0 的）。資料：v3.col＝{ st, ab:[…] }。 */
  var COL = {
    c1: ['主人經驗 +5%', 1], c2: ['寵物經驗 +15%', 1], c3: ['金幣獲得 +5%', 1], c4: ['掉寶率 +3%', 1], c5: ['負重上限 +10%', 1],
    c6: ['HP 自然恢復 +20', 1], c7: ['MP 自然恢復 +10', 1], c8: ['藥水回復量 +10%', 1], c9: ['最大 HP +3%', 1], c10: ['最大 MP +3%', 1],
    c11: ['異常狀態抵抗 +5%', 1], c12: ['暈眩抵抗 +8%', 1], c13: ['石化、冰凍抵抗 +8%', 1], c14: ['魔防 +15', 1], c15: ['AC −5', 1],
    c16: ['傷害減免 +5', 1], c17: ['迴避 +5', 1], c18: ['受到頭目的傷害 −3%', 1], c19: ['受到的魔法傷害 −3%', 1], c20: ['火水風地抗性各 +10', 1],
    c21: ['對頭目傷害 +3%', 1], c22: ['對世界王傷害 +2%', 1], c23: ['火屬性傷害 +4%', 1], c24: ['水屬性傷害 +4%', 1], c25: ['風屬性傷害 +4%', 1],
    c26: ['地屬性傷害 +4%', 1], c27: ['近距離傷害 +3%', 1], c28: ['遠距離傷害 +3%', 1], c29: ['魔法傷害 +3%', 1], c30: ['命中 +5', 1],
    c31: ['寵物傷害 +5%', 1], c32: ['寵物最大 HP +10%', 1], c33: ['寵物技能冷卻 −5%', 1], c34: ['攻擊附加持續 +1 秒', 1], c35: ['撕咬持續 +1 秒', 1],
    c36: ['寵物倒下後復活等待 −2 秒', 1], c37: ['親密度每天上限 +10', 1], c38: ['寵物喝藥水的回復量 +30%', 1], c39: ['召喚物傷害 +5%', 1], c40: ['傭兵傷害 +3%', 1],
    c41: ['次元裂縫裡傷害 +3%', 1], c42: ['次元裂縫裡受到的傷害 −3%', 1], c43: ['夢域鏡裡傷害 +3%', 1], c44: ['夢域鏡裡受到的傷害 −3%', 1], c45: ['對王的魔法屏障傷害 +5%', 1],
    c46: ['屬性相剋倍率 +5%', 1], c47: ['無視目標魔防 5%', 1], c48: ['無視目標傷害減免 5%', 1], c49: ['技能冷卻 −2%', 1], c50: ['大絕傷害 +3%', 1]
  };
  var COL_COST = [30, 60, 120], COL_REROLL = 10;
  var colOf = function (pet) { var v = VV(pet), c = v && v.col; return (c && Array.isArray(c.ab)) ? c : null; };
  var colAgg = { t: -1, has: {}, any: false };
  var colNow = function () {
    var t = tk(); if (colAgg.t === t) return colAgg;
    var o = { t: t, has: {}, any: false };
    if (on2() && !catching()) outs().concat(offeredList()).forEach(function (q) {
      if (!q || q._downed) return; o.any = true;
      var c = colOf(q); if (c) c.ab.forEach(function (id) { if (id) o.has[id] = 1; });
    });
    colAgg = o; return o;
  };
  var colHas = function (id) { return !!colNow().has[id]; };
  var rollCol = function (c, except) {
    var own = {}; c.ab.forEach(function (x) { if (x) own[x] = 1; }); if (except) own[except] = 1;
    return pick(Object.keys(COL).filter(function (k) { return COL[k][1] && !own[k]; }));
  };
  var colUp = function (uid) {
    if (!on2()) return '還沒開放';
    var pet = find(uid); if (!pet) return '找不到這隻寵物';
    var v = v3(pet, true), c = v.col || (v.col = { st: 0, ab: [] }), st = Math.max(0, Math.min(3, Math.floor(num(c.st))));
    if (st >= 3) return '項圈已經是三階';
    var cost = COL_COST[st];
    if (A.haveN(ITEM.soul) < cost || !A.take(ITEM.soul, cost)) return '寵物魂晶不夠（需要 ' + cost + ' 顆）';
    c.ab[st] = rollCol(c); c.st = st + 1; commit(pet); colAgg.t = -1; try { calcStats(); } catch (e) {}
    say('<span class="text-emerald-300 font-bold">' + pet.form + ' 的項圈升到 ' + (st + 1) + ' 階：' + COL[c.ab[st]][0] + '。</span>');
    return '';
  };
  var colReroll = function (uid, idx) {
    if (!on2()) return '還沒開放';
    var pet = find(uid); if (!pet) return '找不到這隻寵物';
    var c = pet.v3 && pet.v3.col; idx = Math.floor(num(idx));
    if (!c || !c.ab || !c.ab[idx]) return '這一格還沒開';
    if (A.haveN(ITEM.soul) < COL_REROLL || !A.take(ITEM.soul, COL_REROLL)) return '寵物魂晶不夠（需要 ' + COL_REROLL + ' 顆）';
    var old = c.ab[idx]; c.ab[idx] = rollCol(c, old); commit(pet); colAgg.t = -1; try { calcStats(); } catch (e) {}
    say('<span class="text-emerald-300">' + pet.form + ' 的項圈重抽：' + COL[old][0] + ' → ' + COL[c.ab[idx]][0] + '。</span>');
    return '';
  };
  // 主人面板（加總階段）
  var oBoost = W.__afkAttrBoost;
  W.__afkAttrBoost = function (p, d) {
    try {
      if (p && p === P() && d && on2()) {
        var h = colNow().has;
        if (h.c15) d.ac = num(d.ac) - 5; if (h.c16) d.dr = num(d.dr) + 5; if (h.c17) d.er = num(d.er) + 5;
        if (h.c20) ['resFire', 'resWater', 'resWind', 'resEarth'].forEach(function (k) { d[k] = num(d[k]) + 10; });
        if (h.c30) ['meleeHit', 'rangedHit', 'magicHit'].forEach(function (k) { d[k] = num(d[k]) + 5; });
      }
    } catch (e) {}
    if (typeof oBoost === 'function') return oBoost.apply(this, arguments);
  };
  // 魔防、自然恢復、負重是後段才算出來的，重算完再加
  if (typeof W.recomputeStats === 'function') {
    var oRe = W.recomputeStats;
    W.recomputeStats = function () {
      var r = oRe.apply(this, arguments);
      try {
        var p = P(), d = p && p.d;
        if (d && on2()) {
          var h = colNow().has;
          if (h.c5 && d.weightCapacity) d.weightCapacity = Math.floor(d.weightCapacity * 1.1);
          if (h.c6) d.hpR = num(d.hpR) + 20; if (h.c7) d.mpR = num(d.mpR) + 10; if (h.c14) d.mr = num(d.mr) + 15;
        }
      } catch (e) {}
      return r;
    };
    try { (0, eval)('recomputeStats = window.recomputeStats'); } catch (e) {}
  }
  if (typeof W.__afkMaxAdd === 'function' && W.__afkMaxAdd.add) W.__afkMaxAdd.add(function (p) {
    try { if (p && p === P() && on2()) { var h = colNow().has; if (h.c9) p.mhp = Math.floor(num(p.mhp) * 1.03); if (h.c10) p.mmp = Math.floor(num(p.mmp) * 1.03); } } catch (e) {}
  });
  var oPExp = W.__afkTtmiExpMult;
  W.__afkTtmiExpMult = function (p) {
    var k = 1; try { if (typeof oPExp === 'function') k = num(oPExp.apply(this, arguments)) || 1; } catch (e) {}
    try { if (on2() && p && p === P()) { var c = colNow(); if (c.any) k *= 1.15; if (c.has.c1) k *= 1.05; } } catch (e) {}
    return k;
  };
  var oPetExp2 = W.__afkTtmiPetExpMult;
  W.__afkTtmiPetExpMult = function (pet) {
    var k = 1; try { if (typeof oPetExp2 === 'function') k = num(oPetExp2.apply(this, arguments)) || 1; } catch (e) {}
    try { if (on2()) { k *= 1.3; if (colHas('c2')) k *= 1.15; } } catch (e) {}
    return k;
  };
  var dimOn = function () { try { return !!(typeof W.__afkDimRiftOn === 'function' && W.__afkDimRiftOn()); } catch (e) { return false; } };
  var dreamOn = function () { var p = P(); return !!(p && p.sherineDream); };
  var colDealt = function (target, opt) {
    if (opt && opt.__p3gk) return 1;
    var h = colNow().has, k = 1, pet = ctx.length ? ctx[ctx.length - 1] : null, kind = opt && opt.kind;
    if (target) { if (h.c21 && target.boss) k *= 1.03; if (h.c22 && (target.afkWorldBoss || target.afkWbRaid)) k *= 1.02; }
    if (pet) { if (h.c31) k *= 1.05; }
    else if (sumCtx > 0) { if (h.c39) k *= 1.05; }
    else if (opt && opt.__actor && opt.__actor !== P()) { if (h.c40) k *= 1.03; }
    else { if (h.c27 && kind === 'melee') k *= 1.03; if (h.c28 && kind === 'ranged') k *= 1.03; if (h.c29 && kind === 'magic') k *= 1.03; }
    if (h.c41 && dimOn()) k *= 1.03; if (h.c43 && dreamOn()) k *= 1.03;
    if (h.c45 && target && num(target._rrShield) > 0) k *= 1.05;
    return k;
  };
  (W.__afkTakenMods = W.__afkTakenMods || []).push(function (ent, mob, kind) {
    if (!on2() || !ent || ent !== P()) return 1;
    var h = colNow().has, k = 1;
    if (h.c18 && mob && mob.boss) k *= 0.97; if (h.c19 && kind === 'magic') k *= 0.97;
    if (h.c42 && dimOn()) k *= 0.97; if (h.c44 && dreamOn()) k *= 0.97;
    return k;
  });
  // 後來接上的：召喚物、狀態抵抗、藥水、金幣、撕咬持續、技能冷卻
  var sumCtx = 0, petPot = 0;
  ['summonV2AttackOnce', 'spiritAttackOnce', 'summonAttack'].forEach(function (n) {
    if (typeof W[n] !== 'function') return; var o = W[n];
    W[n] = function () { sumCtx++; try { return o.apply(this, arguments); } finally { sumCtx--; } };
    try { (0, eval)(n + ' = window.' + n); } catch (e) {}
  });
  // 抵抗類：直接加在原本的抵抗率上（Ping 12-04 17:09）。
  //   原本的抵抗判定被好幾支外掛接手，拿不到當下的抵抗率，所以用「原本判定的成功比例」當作原本的抵抗率（每種狀態各自統計），
  //   原本沒抵抗成功時再補一次機率＝要加的 ÷（1 − 原本的），合起來就是原本的＋要加的。
  if (typeof W.playerStatusResisted === 'function') {
    var oRes = W.playerStatusResisted, resStat = {};
    W.playerStatusResisted = function (kind) {
      var r = oRes.apply(this, arguments);
      try {
        var st = resStat[kind] || (resStat[kind] = { n: 0, s: 0 }); st.n++; if (r) st.s++;
        if (st.n > 4000) { st.n /= 2; st.s /= 2; }
        if (!r && on2()) {
          var h = colNow().has, add = (h.c11 ? 5 : 0) + (h.c12 && kind === 'stun' ? 8 : 0) + (h.c13 && (kind === 'freeze' || kind === 'stone') ? 8 : 0);
          if (add > 0) { var base = (st.s + 1) / (st.n + 4); if (Math.random() < Math.min(1, (add / 100) / Math.max(0.05, 1 - base))) return true; }
        }
      } catch (e) {}
      return r;
    };
    try { (0, eval)('playerStatusResisted = window.playerStatusResisted'); } catch (e) {}
  }
  if (typeof W.petTryPotion === 'function') {
    var oPot = W.petTryPotion;
    W.petTryPotion = function () { petPot++; try { return oPot.apply(this, arguments); } finally { petPot--; } };
    try { (0, eval)('petTryPotion = window.petTryPotion'); } catch (e) {}
  }
  if (typeof W.potionHealBase === 'function') {
    var oHeal = W.potionHealBase;
    W.potionHealBase = function () {
      var v = oHeal.apply(this, arguments);
      try { if (v > 0 && on2()) { var h = colNow().has; if (petPot > 0) { if (h.c38) v = Math.floor(v * 1.3); } else if (h.c8) v = Math.floor(v * 1.1); } } catch (e) {}
      return v;
    };
    try { (0, eval)('potionHealBase = window.potionHealBase'); } catch (e) {}
  }
  if (typeof W.dollFieldVal === 'function') {   // 金幣 +5%：加在金額上（跟魔法娃娃的金幣加成同一格）
    var oDoll = W.dollFieldVal;
    W.dollFieldVal = function (field) { var v = oDoll.apply(this, arguments); try { if (field === 'goldBonus' && on2() && colHas('c3')) v = (Number(v) || 0) + 5; } catch (e) {} return v; };
    try { (0, eval)('dollFieldVal = window.dollFieldVal'); } catch (e) {}
  }
  // 離線補跑時寵物不上場，項圈效果跟著停；但掉寶率 +3% 要照算（Ping 12-04 20:21）：補跑中直接看原本出戰名單上的項圈
  var rawColHas = function (id) {
    try {
      var list = (typeof oOut === 'function') ? oOut.call(W) : [];
      for (var i = 0; i < list.length; i++) { var c = list[i] && list[i].v3 && list[i].v3.col; if (c && Array.isArray(c.ab) && c.ab.indexOf(id) >= 0) return true; }
    } catch (e) {}
    return false;
  };
  var oDropM = W.__afkDropRateMult;
  W.__afkDropRateMult = function () { var k = 1; try { if (typeof oDropM === 'function') k = Number(oDropM.apply(this, arguments)) || 1; } catch (e) {} try { if (on2() && (colHas('c4') || (catching() && rawColHas('c4')))) k *= 1.03; } catch (e) {} return k; };
  // 屬性傷害 +4%、相剋倍率 +5%：包屬性相剋倍率（怪打穿著屬性化身遺物的主人那幾處不算）
  if (typeof W.elementCounterMult === 'function') {
    var oEle = W.elementCounterMult, ELE_C = { fire: 'c23', water: 'c24', wind: 'c25', earth: 'c26' };
    W.elementCounterMult = function (atkEle, defEle) {
      var v = oEle.apply(this, arguments);
      try {
        if (on2() && ELE_C[atkEle]) {
          var p = P(), we = p && p.d && p.d.wearerEle;
          if (!(we && defEle === we)) { var h = colNow().has; if (h.c46 && v > 1) v += 0.05; if (h[ELE_C[atkEle]]) v *= 1.04; }
        }
      } catch (e) {}
      return v;
    };
    try { (0, eval)('elementCounterMult = window.elementCounterMult'); } catch (e) {}
  }
  // 無視魔防／傷害減免 5%：有帶的時候，場上的怪魔防、傷害減免各少 5%（照第一次看到牠時的數值算，沒帶了就加回去）
  var ignTick = function () {
    var h = colNow().has, ms = (typeof mapState !== 'undefined' && mapState.mobs) || [];
    for (var i = 0; i < ms.length; i++) {
      var m = ms[i]; if (!m || m._dead || !(m.curHp > 0)) continue;
      var g = m._p3Ign; if (!g && !h.c47 && !h.c48) continue;
      if (!g) g = m._p3Ign = { mr0: Math.max(0, num(m.mr)), dr0: Math.max(0, num(m.dr)), mr: 0, dr: 0 };
      var wm = h.c47 ? Math.round(g.mr0 * 0.05) : 0, wd = h.c48 ? Math.round(g.dr0 * 0.05) : 0;
      if (wm !== g.mr) { m.mr = num(m.mr) - (wm - g.mr); g.mr = wm; }
      if (wd !== g.dr) { m.dr = num(m.dr) - (wd - g.dr); g.dr = wd; }
    }
  };
  // 技能冷卻 −2%：冷卻倍率的入口會被後面載入的巔峰系統整個換掉，所以等遊戲開始跑之後再掛（大絕不算，跟巔峰的規則一致）
  var hookCdr = function () {
    var cur = W.__afkCdrMult; if (typeof cur !== 'function' || cur.__afkPet3) return;
    var f = function (p, s) {
      var m = cur.apply(this, arguments);
      try { if (on2() && p === P() && !(s && s.type === '大絕') && colHas('c49')) m = Math.max(0.001, m * 0.98); } catch (e) {}
      return m;
    };
    f.__afkPet3 = 1; W.__afkCdrMult = f;
  };
  var colRow = function (pet, otherOut) {
    var v = pet.v3 || {}, c = v.col || { st: 0, ab: [] }, st = Math.max(0, Math.min(3, Math.floor(num(c.st)))), u = "'" + pet.uid + "'", souls = A.haveN(ITEM.soul);
    var ab = (c.ab || []).map(function (x, k) { return (x && COL[x]) ? COL[x][0] + ((!otherOut && souls >= COL_REROLL) ? btn('換', "'colReroll'," + u + ',' + k, '#6ee7b7', '用 ' + COL_REROLL + ' 顆寵物魂晶重抽') : '') : ''; }).filter(Boolean);
    var h = '<br><span class="text-xs text-emerald-300" title="固定：寵物經驗 +30%、主人經驗 +15%；攻擊附加層數上限 +1；頑強抵抗 +2%">項圈 ' + st + ' 階' + (ab.length ? '：' + ab.join('、') : '') + '</span>';
    if (!otherOut && st < 3) h += btn('項圈升階（魂晶 ' + COL_COST[st] + '）', "'colUp'," + u, '#6ee7b7', '多一個隨機能力');
    return h;
  };

  /* ---------- 外型跟著成長變（Ping 12-04 16:00）：不用新圖，用大小、光暈、色調表現 ----------
   *   星級：每星放大 3%（5 星 +15%）；分支：身上一圈該分支顏色的光暈；轉生：色調偏移、更亮，光暈加大。 */
  var BR_GLOW = { spec: '#c084fc', phys: '#f87171', mag: '#60a5fa', sup: '#4ade80', tank: '#fbbf24' };
  var lookOf = function (pet) {
    var v = VV(pet); if (!v) return { k: '', tf: '', fl: '' };
    var art = (pet.formGfx && /＠/.test(pet.formGfx)) ? 1 : 0;   // 已經換成成長造型的圖：只留星級放大，不再疊光暈與色調
    var st = A.starOf(pet), br = art ? '' : brOf(pet), reb = (!art && v.reb) ? 1 : 0, k = st + '|' + br + '|' + reb + '|' + art;
    var fl = [];
    if (reb) fl.push('hue-rotate(35deg) saturate(1.35) brightness(1.12)');
    if (br) fl.push('drop-shadow(0 0 ' + (reb ? 5 : 3) + 'px ' + BR_GLOW[br] + ')'); else if (reb) fl.push('drop-shadow(0 0 4px #e9d5ff)');
    return { k: k, tf: st > 0 ? 'scale(' + (1 + 0.03 * st).toFixed(2) + ')' : '', fl: fl.join(' ') };
  };
  if (typeof W._petSpriteEl === 'function') {
    var oSpr = W._petSpriteEl;
    W._petSpriteEl = function (layer, pet) {
      var el = oSpr.apply(this, arguments);
      try {
        var L = on2() ? lookOf(pet) : { k: '', tf: '', fl: '' };
        if (el && el.__p3look !== L.k) {
          el.__p3look = L.k;
          var im = el.querySelector('.pet-body');
          if (im) { im.style.transformOrigin = '50% 100%'; im.style.transform = L.tf; im.style.filter = L.fl; }
        }
      } catch (e) {}
      return el;
    };
    try { (0, eval)('_petSpriteEl = window._petSpriteEl'); } catch (e) {}
  }

  /* ---------- 覺醒、分支、轉生、重抽 ---------- */
  var find = function (uid) {
    var pet = (typeof _petFindFresh === 'function') ? _petFindFresh(uid) : null; if (!pet) return null;
    try { if (typeof _petRejectForeignMutation === 'function' && _petRejectForeignMutation(pet)) return null; } catch (e) {}
    return pet;
  };
  var commit = function (pet) { touch(pet); cacheBust(); try { if (typeof petRosterSave === 'function') petRosterSave(); saveGame(); } catch (e) {} };
  var FRUITS = ['item_evo_fruit', 'item_victory_fruit'];
  var awaken = function (uid) {
    if (!on2()) return '還沒開放';
    var pet = find(uid); if (!pet) return '找不到這隻寵物';
    if (!canAwaken(pet)) return '這隻寵物不需要覺醒';
    if (num(pet.lv) < 30) return '寵物等級 30 以上才能覺醒';
    var f = FRUITS.filter(function (id) { return A.haveN(id) > 0; })[0];
    if (!f || !A.take(f, 1)) return '需要進化果實或勝利果實';
    v3(pet, true).awake = 1; sync(pet); commit(pet);
    say('<span class="text-amber-300 font-bold">' + pet.form + ' 覺醒了，得到一個能力和一個技能。</span>');
    return '';
  };
  var branch = function (uid, br) {
    if (!on2()) return '還沒開放';
    var pet = find(uid); if (!pet) return '找不到這隻寵物';
    if (!BR[br]) return '沒有這種分支';
    if (brOf(pet)) return '已經選過分支';
    if (!evolved(pet)) return '要先進化（沒有進化型的要先覺醒）';
    if (num(pet.lv) < 60) return '寵物等級 60 以上才能選分支';
    if (!A.take(ITEM.branch, 1)) return '需要分支之證';
    v3(pet, true).br = br; sync(pet); commit(pet);
    say('<span class="text-amber-300 font-bold">' + pet.form + ' 走上「' + BR[br] + '」分支：' + BR_DESC[br] + '。</span>');
    return '';
  };
  var REBRANCH = 100000;
  var blood = function () { try { return W.__afkBloodAcct ? num(W.__afkBloodAcct.get()) : 0; } catch (e) { return 0; } };
  var rebranch = function (uid, br) {
    if (!on2()) return '還沒開放';
    var pet = find(uid); if (!pet) return '找不到這隻寵物';
    if (!BR[br]) return '沒有這種分支';
    var cur = brOf(pet); if (!cur) return '還沒選過分支'; if (cur === br) return '已經是這個分支';
    if (blood() < REBRANCH || !W.__afkBloodAcct) return '血龍鑽不夠（需要 ' + REBRANCH.toLocaleString() + ' 顆）';
    W.__afkBloodAcct.adjust(-REBRANCH);
    var v = v3(pet, true); v.br = br; if (br !== 'sup' && v.offer && !(A.info(pet) && A.info(pet).type === 'sup')) delete v.offer;
    commit(pet);
    say('<span class="text-amber-300 font-bold">' + pet.form + ' 改走「' + BR[br] + '」分支（花費血龍鑽 ' + REBRANCH.toLocaleString() + '）。</span>');
    return '';
  };
  var rebirth = function (uid) {
    if (!on2()) return '還沒開放';
    var pet = find(uid); if (!pet) return '找不到這隻寵物';
    if (pet.v3 && pet.v3.reb) return '已經轉生過';
    if (!evolved(pet)) return '要先進化（沒有進化型的要先覺醒）';
    if (num(pet.lv) < 100) return '寵物等級 100 才能轉生';
    if (!A.take(ITEM.rebirth, 1)) return '需要轉生符石';
    pet.lv = 1; pet.exp = 0;
    pet.mhp = Math.max(1, Math.floor(num(pet.mhp) * 0.5)); pet.mmp = Math.max(0, Math.floor(num(pet.mmp) * 0.5));
    pet.hp = pet.mhp; pet.mp = pet.mmp;
    v3(pet, true).reb = 1; sync(pet); commit(pet);
    say('<span class="text-violet-300 font-bold">' + pet.form + ' 轉生了：等級回到 1，多一個能力和一個技能。</span>');
    return '';
  };
  var reroll = function (uid, kind, idx) {
    if (!on2()) return '還沒開放';
    var pet = find(uid); if (!pet) return '找不到這隻寵物';
    var v = pet.v3, arr = v && (kind === 'a' ? v.abil : v.skl); idx = Math.floor(num(idx));
    if (!arr || !arr[idx]) return '這一格還沒開';
    if (!A.take(ITEM.rebirth, 1)) return '需要轉生符石';
    var old = arr[idx]; arr[idx] = kind === 'a' ? rollAbil(v, old) : rollSkill(v, old);
    if (pet._p3cd) pet._p3cd = {};
    commit(pet);
    say('<span class="text-violet-300">' + pet.form + ' 重抽：' + nameOf(kind, old) + ' → ' + nameOf(kind, arr[idx]) + '。</span>');
    return '';
  };
  var nameOf = function (kind, x) {
    if (!x) return '';
    if (kind === 'a') { var id = aid(x), e = String(x).split(':')[1]; return id === 'a11' ? '普攻追加 20% ' + (ELE_N[e] || '') + '屬性傷害' : id === 'a23' ? '魅力需求 −' + (Number(e) > 0 ? Number(e) : 15) + '（出戰寵物合計 60 可多帶一隻）' : (ABIL[id] || id); }
    return SK[x] ? SK[x][0] : x;
  };
  var act = function (fn, a, b, c) {
    var w = ''; try { w = ({ awaken: awaken, branch: branch, rebirth: rebirth, reroll: reroll, rebranch: rebranch, offer: offer, colUp: colUp, colReroll: colReroll })[fn](a, b, c); } catch (e) { w = '沒有成功'; }
    if (w) say('<span class="text-red-400">' + w + '。</span>');
    try { var dv = document.getElementById('interaction-content'); if (dv && typeof renderPetStorageNPC === 'function') renderPetStorageNPC(dv); } catch (e) {}
  };
  var btn = function (label, call, color, title) { return ' <span role="button" tabindex="0" onclick="window.__afkPet3b.act(' + call + ')" class="afkp3-btn" style="border-color:' + color + ';color:' + color + '"' + (title ? ' title="' + title + '"' : '') + '>' + label + '</span>'; };
  H.rowExtra = function (pet, otherOut) {
    sync(pet);
    var v = pet.v3 || {}, h = '', u = "'" + pet.uid + "'", lv = num(pet.lv), stones = A.haveN(ITEM.rebirth), i;
    var br = BR[v.br] ? v.br : '';
    if (br) h += '<span class="text-xs" style="color:#fbbf24">　' + BR[br] + '分支' + (v.offer ? '・已獻入' : '') + '</span>';
    if (AURA_FORM[pet.form]) h += '<br><span class="text-xs" style="color:#86efac">' + AURA_N[AURA_FORM[pet.form]] + '</span>';
    var ab = (v.abil || []).map(function (x, k) { return x ? nameOf('a', x) + ((!otherOut && stones > 0) ? btn('換', "'reroll'," + u + ",'a'," + k, '#a78bfa', '用 1 顆轉生符石重抽') : '') : ''; }).filter(Boolean);
    var sk = (v.skl || []).map(function (x, k) { return x ? '<span title="' + (SK[x] ? SK[x][2] + (SK[x][1] ? '（冷卻 ' + SK[x][1] + ' 秒）' : '') : '') + '">' + nameOf('s', x) + '</span>' + ((!otherOut && stones > 0) ? btn('換', "'reroll'," + u + ",'s'," + k, '#a78bfa', '用 1 顆轉生符石重抽') : '') : ''; }).filter(Boolean);
    if (ab.length) h += '<br><span class="text-xs text-sky-300">能力：' + ab.join('、') + '</span>';
    if (sk.length) h += '<br><span class="text-xs text-pink-300">技能：' + sk.join('、') + '</span>';
    if (otherOut) return h + colRow(pet, true);
    var b = '';
    if (canAwaken(pet) && lv >= 30) b += btn('覺醒', "'awaken'," + u, '#fbbf24', '用 1 顆進化果實或勝利果實，得到一個能力和一個技能');
    if (!br && evolved(pet) && lv >= 60 && A.haveN(ITEM.branch) > 0) for (i in BR) b += btn(BR[i], "'branch'," + u + ",'" + i + "'", '#fbbf24', '分支：' + BR_DESC[i]);
    if (!v.reb && evolved(pet) && lv >= 100 && stones > 0) b += btn('轉生', "'rebirth'," + u, '#c4b5fd', '等級回到 1，多一個能力和一個技能');
    if (br && blood() >= REBRANCH) for (i in BR) if (i !== br) b += btn('改' + BR[i], "'rebranch'," + u + ",'" + i + "'", '#f87171', '重選分支：血龍鑽 ' + REBRANCH.toLocaleString() + ' 顆。' + BR_DESC[i]);
    if (v.offer) b += btn('取回', "'offer'," + u, '#fbbf24', '從召喚儀式取回');
    else if (canOffer(pet) && clothOn() && !pet.outOwner) b += btn('獻入魔術布', "'offer'," + u, '#fbbf24', '不上場、不佔出戰格，治療與輔助照常生效（最多 ' + OFFER_MAX + ' 隻）');
    if (b) h += '<br>' + b;
    h += colRow(pet, otherOut);
    return h;
  };

  W.__afkPet3b = { ABIL: ABIL, SK: SK, BR: BR, BR_DESC: BR_DESC, COL_COST: COL_COST, GIFT: GIFT, hasA: hasA, hasS: hasS, sync: sync, cast: cast, act: act, awaken: awaken, branch: branch, rebirth: rebirth, reroll: reroll, rebranch: rebranch, offer: offer, offeredList: offeredList, combo: combo, healPct: healPct, chaCutSum: chaCutSum, AURA_FORM: AURA_FORM, COL: COL, colUp: colUp, colReroll: colReroll, colNow: colNow, nameOf: nameOf, buff: buff, giftMerge: giftMerge, skillTick: skillTick };
})();

}catch(e){try{console.error("[pack] afk-pet3b.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-pet3-art.js */
/* afk-pet3-art.js — 寵物第三版美術登記（GPT 12-04 交付）：名字 → 腳點；逐格圖在 assets/anim/<名字>/d0～d7，第 0 格 png、其餘 webp。接圖工具產生。 */
(function(){var F={"地裂龍＠特殊":[92,88],"地裂龍＠物理":[92,88],"地裂龍＠魔法":[92,88],"地裂龍＠補助":[92,88],"地裂龍＠坦型":[92,88],"地裂龍＠轉生":[92,88],"水淵龍＠特殊":[92,88],"水淵龍＠物理":[92,88],"水淵龍＠魔法":[92,88],"水淵龍＠補助":[92,88],"水淵龍＠坦型":[92,88],"水淵龍＠轉生":[92,88],"風嘯龍＠特殊":[92,88],"風嘯龍＠物理":[92,88],"風嘯龍＠魔法":[92,88],"風嘯龍＠補助":[92,88],"風嘯龍＠坦型":[92,88],"風嘯龍＠轉生":[92,88],"炎獄龍＠特殊":[92,88],"炎獄龍＠物理":[92,88],"炎獄龍＠魔法":[92,88],"炎獄龍＠補助":[92,88],"炎獄龍＠坦型":[92,88],"炎獄龍＠轉生":[92,88],"巨蟻衛士＠特殊":[109,98],"巨蟻衛士＠物理":[109,98],"巨蟻衛士＠魔法":[109,98],"巨蟻衛士＠補助":[109,98],"巨蟻衛士＠坦型":[109,98],"巨蟻衛士＠轉生":[109,98],"冥府貓＠特殊":[92,82],"冥府貓＠物理":[92,82],"冥府貓＠魔法":[92,82],"冥府貓＠補助":[92,82],"冥府貓＠坦型":[92,82],"冥府貓＠轉生":[92,82],"玄甲海龜＠特殊":[109,98],"玄甲海龜＠物理":[109,98],"玄甲海龜＠魔法":[109,98],"玄甲海龜＠補助":[109,98],"玄甲海龜＠坦型":[109,98],"玄甲海龜＠轉生":[109,98],"詠唱妖精＠特殊":[96,108],"詠唱妖精＠物理":[96,108],"詠唱妖精＠魔法":[96,108],"詠唱妖精＠補助":[96,108],"詠唱妖精＠坦型":[96,108],"詠唱妖精＠轉生":[96,108],"時砂鼠＠特殊":[77,68],"時砂鼠＠物理":[77,68],"時砂鼠＠魔法":[77,68],"時砂鼠＠補助":[77,68],"時砂鼠＠坦型":[77,68],"時砂鼠＠轉生":[77,68],"次元狐＠特殊":[92,82],"次元狐＠物理":[92,82],"次元狐＠魔法":[92,82],"次元狐＠補助":[92,82],"次元狐＠坦型":[92,82],"次元狐＠轉生":[92,82],"巨人少年＠特殊":[96,108],"巨人少年＠物理":[96,108],"巨人少年＠魔法":[96,108],"巨人少年＠補助":[96,108],"巨人少年＠坦型":[96,108],"巨人少年＠轉生":[96,108],"蒼穹之鷹＠特殊":[95,100],"蒼穹之鷹＠物理":[95,100],"蒼穹之鷹＠魔法":[95,100],"蒼穹之鷹＠補助":[95,100],"蒼穹之鷹＠坦型":[95,100],"蒼穹之鷹＠轉生":[95,100],"王者史萊姆＠特殊":[78,77],"王者史萊姆＠物理":[78,77],"王者史萊姆＠魔法":[78,77],"王者史萊姆＠補助":[78,77],"王者史萊姆＠坦型":[78,77],"王者史萊姆＠轉生":[78,77],"毒沼蟾蜍＠特殊":[76,70],"毒沼蟾蜍＠物理":[76,70],"毒沼蟾蜍＠魔法":[76,70],"毒沼蟾蜍＠補助":[76,70],"毒沼蟾蜍＠坦型":[76,70],"毒沼蟾蜍＠轉生":[76,70],"影豹＠特殊":[92,82],"影豹＠物理":[92,82],"影豹＠魔法":[92,82],"影豹＠補助":[92,82],"影豹＠坦型":[92,82],"影豹＠轉生":[92,82],"格利芬＠特殊":[98,96],"格利芬＠物理":[98,96],"格利芬＠魔法":[98,96],"格利芬＠補助":[98,96],"格利芬＠坦型":[98,96],"格利芬＠轉生":[98,96],"風暴哈維＠特殊":[98,96],"風暴哈維＠物理":[98,96],"風暴哈維＠魔法":[98,96],"風暴哈維＠補助":[98,96],"風暴哈維＠坦型":[98,96],"風暴哈維＠轉生":[98,96],"雪原巨怪＠特殊":[96,108],"雪原巨怪＠物理":[96,108],"雪原巨怪＠魔法":[96,108],"雪原巨怪＠補助":[96,108],"雪原巨怪＠坦型":[96,108],"雪原巨怪＠轉生":[96,108],"歐吉勇士＠特殊":[96,108],"歐吉勇士＠物理":[96,108],"歐吉勇士＠魔法":[96,108],"歐吉勇士＠補助":[96,108],"歐吉勇士＠坦型":[96,108],"歐吉勇士＠轉生":[96,108],"蜥蜴人戰士＠特殊":[96,108],"蜥蜴人戰士＠物理":[96,108],"蜥蜴人戰士＠魔法":[96,108],"蜥蜴人戰士＠補助":[96,108],"蜥蜴人戰士＠坦型":[96,108],"蜥蜴人戰士＠轉生":[96,108],"劇毒蛛后＠特殊":[109,98],"劇毒蛛后＠物理":[109,98],"劇毒蛛后＠魔法":[109,98],"劇毒蛛后＠補助":[109,98],"劇毒蛛后＠坦型":[109,98],"劇毒蛛后＠轉生":[109,98],"獨角獸＠特殊":[92,82],"獨角獸＠物理":[92,82],"獨角獸＠魔法":[92,82],"獨角獸＠補助":[92,82],"獨角獸＠坦型":[92,82],"獨角獸＠轉生":[92,82],"巴風特之子＠特殊":[96,108],"巴風特之子＠物理":[96,108],"巴風特之子＠魔法":[96,108],"巴風特之子＠補助":[96,108],"巴風特之子＠坦型":[96,108],"巴風特之子＠轉生":[96,108],"死亡騎士侍從＠特殊":[96,108],"死亡騎士侍從＠物理":[96,108],"死亡騎士侍從＠魔法":[96,108],"死亡騎士侍從＠補助":[96,108],"死亡騎士侍從＠坦型":[96,108],"死亡騎士侍從＠轉生":[96,108],"星燼鳥＠特殊":[95,100],"星燼鳥＠物理":[95,100],"星燼鳥＠魔法":[95,100],"星燼鳥＠補助":[95,100],"星燼鳥＠坦型":[95,100],"星燼鳥＠轉生":[95,100],"永夜雪靈＠特殊":[96,108],"永夜雪靈＠物理":[96,108],"永夜雪靈＠魔法":[96,108],"永夜雪靈＠補助":[96,108],"永夜雪靈＠坦型":[96,108],"永夜雪靈＠轉生":[96,108],"伊弗利特＠特殊":[96,108],"伊弗利特＠物理":[96,108],"伊弗利特＠魔法":[96,108],"伊弗利特＠補助":[96,108],"伊弗利特＠坦型":[96,108],"伊弗利特＠轉生":[96,108],"卡司特巨鱷＠特殊":[109,98],"卡司特巨鱷＠物理":[109,98],"卡司特巨鱷＠魔法":[109,98],"卡司特巨鱷＠補助":[109,98],"卡司特巨鱷＠坦型":[109,98],"卡司特巨鱷＠轉生":[109,98],"夢艷鳳蝶＠特殊":[95,100],"夢艷鳳蝶＠物理":[95,100],"夢艷鳳蝶＠魔法":[95,100],"夢艷鳳蝶＠補助":[95,100],"夢艷鳳蝶＠坦型":[95,100],"夢艷鳳蝶＠轉生":[95,100],"黃道聖獸＠特殊":[92,82],"黃道聖獸＠物理":[92,82],"黃道聖獸＠魔法":[92,82],"黃道聖獸＠補助":[92,82],"黃道聖獸＠坦型":[92,82],"黃道聖獸＠轉生":[92,82],"黃金龍＠特殊":[78,100],"黃金龍＠物理":[78,100],"黃金龍＠魔法":[78,100],"黃金龍＠補助":[78,100],"黃金龍＠坦型":[78,100],"黃金龍＠轉生":[78,100],"炎金龍＠特殊":[78,97],"炎金龍＠物理":[78,97],"炎金龍＠魔法":[78,97],"炎金龍＠補助":[78,97],"炎金龍＠坦型":[78,97],"炎金龍＠轉生":[78,97],"水金龍＠特殊":[78,97],"水金龍＠物理":[78,97],"水金龍＠魔法":[78,97],"水金龍＠補助":[78,97],"水金龍＠坦型":[78,97],"水金龍＠轉生":[78,97],"風金龍＠特殊":[78,97],"風金龍＠物理":[78,97],"風金龍＠魔法":[78,97],"風金龍＠補助":[78,97],"風金龍＠坦型":[78,97],"風金龍＠轉生":[78,97],"地金龍＠特殊":[78,97],"地金龍＠物理":[78,97],"地金龍＠魔法":[78,97],"地金龍＠補助":[78,97],"地金龍＠坦型":[78,97],"地金龍＠轉生":[78,97],"厄運蜥蜴＠特殊":[132,97],"厄運蜥蜴＠物理":[132,97],"厄運蜥蜴＠魔法":[132,97],"厄運蜥蜴＠補助":[132,97],"厄運蜥蜴＠坦型":[132,97],"厄運蜥蜴＠轉生":[132,97],"災厄蜥蜴＠特殊":[132,97],"災厄蜥蜴＠物理":[132,97],"災厄蜥蜴＠魔法":[132,97],"災厄蜥蜴＠補助":[132,97],"災厄蜥蜴＠坦型":[132,97],"災厄蜥蜴＠轉生":[132,97],"破滅蜥蜴＠特殊":[132,97],"破滅蜥蜴＠物理":[132,97],"破滅蜥蜴＠魔法":[132,97],"破滅蜥蜴＠補助":[132,97],"破滅蜥蜴＠坦型":[132,97],"破滅蜥蜴＠轉生":[132,97],"詛咒蜥蜴＠特殊":[132,97],"詛咒蜥蜴＠物理":[132,97],"詛咒蜥蜴＠魔法":[132,97],"詛咒蜥蜴＠補助":[132,97],"詛咒蜥蜴＠坦型":[132,97],"詛咒蜥蜴＠轉生":[132,97],"裂縫龍王幼體＠特殊":[86,98],"裂縫龍王幼體＠物理":[86,98],"裂縫龍王幼體＠魔法":[86,98],"裂縫龍王幼體＠補助":[86,98],"裂縫龍王幼體＠坦型":[86,98],"裂縫龍王幼體＠轉生":[86,98],"高等牧羊犬＠特殊":[76,80],"高等牧羊犬＠物理":[76,80],"高等牧羊犬＠魔法":[76,80],"高等牧羊犬＠補助":[76,80],"高等牧羊犬＠坦型":[76,80],"高等牧羊犬＠轉生":[76,80],"高等貓＠特殊":[61,58],"高等貓＠物理":[61,58],"高等貓＠魔法":[61,58],"高等貓＠補助":[61,58],"高等貓＠坦型":[61,58],"高等貓＠轉生":[61,58],"高等熊＠特殊":[79,89],"高等熊＠物理":[79,89],"高等熊＠魔法":[79,89],"高等熊＠補助":[79,89],"高等熊＠坦型":[79,89],"高等熊＠轉生":[79,89],"高等杜賓狗＠特殊":[75,82],"高等杜賓狗＠物理":[75,82],"高等杜賓狗＠魔法":[75,82],"高等杜賓狗＠補助":[75,82],"高等杜賓狗＠坦型":[75,82],"高等杜賓狗＠轉生":[75,82],"高等狼＠特殊":[121,80],"高等狼＠物理":[121,80],"高等狼＠魔法":[121,80],"高等狼＠補助":[121,80],"高等狼＠坦型":[121,80],"高等狼＠轉生":[121,80],"高等浣熊＠特殊":[58,78],"高等浣熊＠物理":[58,78],"高等浣熊＠魔法":[58,78],"高等浣熊＠補助":[58,78],"高等浣熊＠坦型":[58,78],"高等浣熊＠轉生":[58,78],"高等小獵犬＠特殊":[71,78],"高等小獵犬＠物理":[71,78],"高等小獵犬＠魔法":[71,78],"高等小獵犬＠補助":[71,78],"高等小獵犬＠坦型":[71,78],"高等小獵犬＠轉生":[71,78],"高等聖伯納犬＠特殊":[75,76],"高等聖伯納犬＠物理":[75,76],"高等聖伯納犬＠魔法":[75,76],"高等聖伯納犬＠補助":[75,76],"高等聖伯納犬＠坦型":[75,76],"高等聖伯納犬＠轉生":[75,76],"高等狐狸＠特殊":[73,89],"高等狐狸＠物理":[73,89],"高等狐狸＠魔法":[73,89],"高等狐狸＠補助":[73,89],"高等狐狸＠坦型":[73,89],"高等狐狸＠轉生":[73,89],"高等暴走兔＠特殊":[71,73],"高等暴走兔＠物理":[71,73],"高等暴走兔＠魔法":[71,73],"高等暴走兔＠補助":[71,73],"高等暴走兔＠坦型":[71,73],"高等暴走兔＠轉生":[71,73],"高等哈士奇＠特殊":[124,77],"高等哈士奇＠物理":[124,77],"高等哈士奇＠魔法":[124,77],"高等哈士奇＠補助":[124,77],"高等哈士奇＠坦型":[124,77],"高等哈士奇＠轉生":[124,77],"高等柯利＠特殊":[71,68],"高等柯利＠物理":[71,68],"高等柯利＠魔法":[71,68],"高等柯利＠補助":[71,68],"高等柯利＠坦型":[71,68],"高等柯利＠轉生":[71,68],"真‧虎男＠特殊":[92,124],"真‧虎男＠物理":[92,124],"真‧虎男＠魔法":[92,124],"真‧虎男＠補助":[92,124],"真‧虎男＠坦型":[92,124],"真‧虎男＠轉生":[92,124],"高麗犬＠特殊":[72,73],"高麗犬＠物理":[72,73],"高麗犬＠魔法":[72,73],"高麗犬＠補助":[72,73],"高麗犬＠坦型":[72,73],"高麗犬＠轉生":[72,73],"高等袋鼠＠特殊":[117,82],"高等袋鼠＠物理":[117,82],"高等袋鼠＠魔法":[117,82],"高等袋鼠＠補助":[117,82],"高等袋鼠＠坦型":[117,82],"高等袋鼠＠轉生":[117,82],"高等熊貓＠特殊":[94,88],"高等熊貓＠物理":[94,88],"高等熊貓＠魔法":[94,88],"高等熊貓＠補助":[94,88],"高等熊貓＠坦型":[94,88],"高等熊貓＠轉生":[94,88],"超級猴子＠特殊":[96,71],"超級猴子＠物理":[96,71],"超級猴子＠魔法":[96,71],"超級猴子＠補助":[96,71],"超級猴子＠坦型":[96,71],"超級猴子＠轉生":[96,71],"高等頑皮龍＠特殊":[72,70],"高等頑皮龍＠物理":[72,70],"高等頑皮龍＠魔法":[72,70],"高等頑皮龍＠補助":[72,70],"高等頑皮龍＠坦型":[72,70],"高等頑皮龍＠轉生":[72,70],"高等淘氣龍＠特殊":[72,81],"高等淘氣龍＠物理":[72,81],"高等淘氣龍＠魔法":[72,81],"高等淘氣龍＠補助":[72,81],"高等淘氣龍＠坦型":[72,81],"高等淘氣龍＠轉生":[72,81],"小巴風特":[74,83],"水淵龍":[92,88],"夢艷蝶":[73,77],"沙漏鼠":[59,52],"風嘯幼龍":[71,68],"天空雛鳥":[73,77],"卡司特巨鱷":[109,98],"玄甲海龜":[109,98],"炎金龍":[78,97],"風暴哈維":[98,96],"史萊姆":[60,59],"雪怪幼體":[74,83],"寵物・獨角獸":[92,82],"雪原巨怪":[96,108],"詠唱妖精":[96,108],"次元狐":[92,82],"蟾蜍":[58,54],"蒼穹之鷹":[95,100],"夢艷鳳蝶":[95,100],"風嘯龍":[92,88],"巨人少年":[96,108],"冥府貓":[92,82],"風金龍":[78,97],"劇毒蛛后":[109,98],"時砂鼠":[77,68],"巨大蜘蛛幼體":[84,75],"巴風特之子":[96,108],"歐吉勇士":[96,108],"格利芬雛":[75,74],"炎獄幼龍":[71,68],"地裂幼龍":[71,68],"巨蟻衛士":[109,98],"見習死亡騎士":[74,83],"獨角獸幼駒":[71,63],"巨蟻兵":[84,75],"蜥蜴人戰士":[96,108],"王者史萊姆":[78,77],"不死鳥雛":[73,77],"伊弗利特火靈":[74,83],"毒沼蟾蜍":[76,70],"巨人幼體":[74,83],"小歐吉":[74,83],"黃道聖獸":[92,82],"寵物・黑豹":[71,63],"寵物・哈維":[75,74],"影豹":[92,82],"水淵幼龍":[71,68],"卡司特幼鱷":[84,75],"永夜雪靈":[96,108],"裂縫龍王幼體":[86,98],"寵物・格利芬":[98,96],"死亡騎士侍從":[96,108],"蜥蜴人幼兵":[74,83],"歌唱之島妖精":[74,83],"寵物・伊弗利特":[96,108],"地金龍":[78,97],"星燼鳥":[95,100],"黃道星獸":[71,63],"地裂龍":[92,88],"裂隙狐":[71,63],"炎獄龍":[92,88],"遺忘之島海龜":[84,75],"雪精":[74,83],"幽靈貓":[71,63],"水金龍":[78,97]};
  var G=function(n){try{return (0,eval)(n);}catch(e){return null;}};
  var FR={idle:4,attack:4,hurt:2,death:4,skill:8,walk:8};
  try{var man=G('ANIM_MANIFEST');if(man)Object.keys(F).forEach(function(name){var e={};for(var d=0;d<8;d++)for(var a in FR)e['d'+d+'/'+a+'_']=FR[a];man['assets/anim/'+name]=e;});}catch(e){}
  try{var L=window.GiranLocalArt=window.GiranLocalArt||{};Object.keys(F).forEach(function(name){var w=['0'];for(var i=1;i<FR.walk;i++)w.push(i+'w');L[name]={origin:F[name],walk:[w,[],[]]};});}catch(e){}
  window.__afkPet3Art=F;
})();

}catch(e){try{console.error("[pack] afk-pet3-art.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-pet3-stageart.js */
/* afk-pet3-stageart.js — 寵物成長造型有圖的名字（GPT 12-04 交付 354 套；接圖工具產生；afk-pet3c 讀） */
window.__afkPetStageArt = {"伊弗利特": 1, "冥府貓": 1, "劇毒蛛后": 1, "卡司特巨鱷": 1, "厄運蜥蜴": 1, "地裂龍": 1, "地金龍": 1, "夢艷鳳蝶": 1, "巨人少年": 1, "巨蟻衛士": 1, "巴風特之子": 1, "影豹": 1, "星燼鳥": 1, "時砂鼠": 1, "格利芬": 1, "次元狐": 1, "歐吉勇士": 1, "死亡騎士侍從": 1, "毒沼蟾蜍": 1, "水淵龍": 1, "水金龍": 1, "永夜雪靈": 1, "災厄蜥蜴": 1, "炎獄龍": 1, "炎金龍": 1, "獨角獸": 1, "玄甲海龜": 1, "王者史萊姆": 1, "真‧虎男": 1, "破滅蜥蜴": 1, "蒼穹之鷹": 1, "蜥蜴人戰士": 1, "裂縫龍王幼體": 1, "詛咒蜥蜴": 1, "詠唱妖精": 1, "超級猴子": 1, "雪原巨怪": 1, "風嘯龍": 1, "風暴哈維": 1, "風金龍": 1, "高等哈士奇": 1, "高等小獵犬": 1, "高等暴走兔": 1, "高等杜賓狗": 1, "高等柯利": 1, "高等浣熊": 1, "高等淘氣龍": 1, "高等熊": 1, "高等熊貓": 1, "高等牧羊犬": 1, "高等狐狸": 1, "高等狼": 1, "高等聖伯納犬": 1, "高等袋鼠": 1, "高等貓": 1, "高等頑皮龍": 1, "高麗犬": 1, "黃道聖獸": 1, "黃金龍": 1};

}catch(e){try{console.error("[pack] afk-pet3-stageart.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-pet3c.js */
/* ============================================================================
 * afk-pet3c.js — 寵物系統第三版・第五批：新寵物 65 隻與寵物蛋（Ping 2026-12-04；GPT 12-04 交付寫實版美術）
 *   設計稿：專案文件 pet-system-v3-design-1204 第四節。Ping 說「上線」之前只在測試裝置拿得到（__afkPet3.on2）。
 *
 *   新寵物 30 組（一般＋進化）、黃金龍的四種屬性龍、裂縫龍王幼體：資料加進 PET_BOOK（能力曲線借用原本的物理／魔法／特殊三條），
 *     類型與攻擊附加登記到 afk-pet3 的 FORM。圖在 assets/anim/<名字>/d0～d7、圖示在 assets/icons/pet。
 *   寵物蛋：使用後隨機孵出該種蛋的其中一隻，直接進寵物保管（保管滿了不能用）。
 *     野生寵物蛋：一般地圖的怪 0.02%　　地界寵物蛋：地界的怪 0.05%　　時空寵物蛋：扭亂時空、時光屋的怪 0.05%
 *     頭目寵物蛋：頭目 1%　　裂縫龍蛋：世界王徽章 40 個換（afk-worldboss）　　討伐寵物蛋：討伐點數 120 點換（afk-wbraid）
 *     離線補跑期間不掉蛋。野生蛋照地圖分：每張地圖固定對應 10 隻裡的一隻，蛋名會寫。
 *     夢艷蝶的蛋：遊戲廳一局淨贏超過 1,000 萬龍之鑽石送一顆（每個角色每天最多一顆；德州撲克不算）；黃道星獸的蛋：十二宮之印集齊送一顆；裂縫龍王的蛋：世界王遺物袋子 1%（afk-wbrelic）。
 *   新寵物分四階（寵物魅力 6／12／15／20）：出戰一律最多 4 隻；主人魅力到 80／120／160／200 時，該階的寵物才有額外加強——
 *     一階不加、二階傷害與 HP +10%、三階傷害 +18% HP +15%、四階傷害 +30% HP +25%（Ping 12-04 18:32、18:40）。
 *   黃金龍選完分支後，可以再選一種屬性變成炎金龍／水金龍／風金龍／地金龍（一次，不用材料）。
 *   成長造型（GPT 12-04 交付）：有分支或轉生的寵物改用 assets/anim/<名字>＠<特殊|物理|魔法|補助|坦型|轉生>，轉生優先；
 *     只對 STAGE_ART 清單裡有圖的名字生效，沒有圖的照舊用特效表現。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, A = W.__afkPet3; if (!A || typeof PET_BOOK === 'undefined') return;
  var on2 = A.on2, say = A.say;
  var num = function (v) { return Number(v) || 0; };
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };

  // [一般, 進化, 類型, 一般的攻擊附加, 進化後追加, 魅力, 蛋]
  var NEW = [
    ['地裂幼龍', '地裂龍', 'ele:earth', ['weak'], ['rE'], 20, 'rift'], ['水淵幼龍', '水淵龍', 'ele:water', ['weak'], ['rW'], 20, 'rift'],
    ['風嘯幼龍', '風嘯龍', 'ele:wind', ['weak'], ['rA'], 20, 'rift'], ['炎獄幼龍', '炎獄龍', 'ele:fire', ['weak'], ['rF'], 20, 'rift'],
    ['巨蟻兵', '巨蟻衛士', 'phys', ['taunt'], ['inh'], 12, 'under'], ['幽靈貓', '冥府貓', 'mag', ['mdH'], ['rAll'], 12, 'under'],
    ['遺忘之島海龜', '玄甲海龜', 'phys', ['ref'], ['taunt'], 12, 'under'], ['歌唱之島妖精', '詠唱妖精', 'sup', ['mp'], [], 12, 'under'],
    ['沙漏鼠', '時砂鼠', 'sup', ['mp'], [], 15, 'time'], ['裂隙狐', '次元狐', 'mix', ['ddL'], ['mdM'], 15, 'time'],
    ['巨人幼體', '巨人少年', 'phys', ['pdH'], ['taunt'], 15, 'raid'], ['天空雛鳥', '蒼穹之鷹', 'fast', ['pdM'], ['weak'], 15, 'raid'],
    ['史萊姆', '王者史萊姆', 'spec', ['inh'], ['ref'], 6, 'wild'], ['蟾蜍', '毒沼蟾蜍', 'mag', ['mdM'], ['rW'], 6, 'wild'],
    ['黑豹', '影豹', 'fast', ['pdH'], ['ddL'], 12, 'wild'], ['格利芬雛', '格利芬', 'fast', ['pdM'], ['rA'], 12, 'wild'],
    ['哈維', '風暴哈維', 'ele:wind', ['rA'], ['mp'], 6, 'wild'], ['雪怪幼體', '雪原巨怪', 'phys', ['taunt'], ['rW'], 12, 'wild'],
    ['小歐吉', '歐吉勇士', 'phys', ['pdH'], ['ref'], 12, 'wild'], ['蜥蜴人幼兵', '蜥蜴人戰士', 'mix', ['ddL'], ['pdM'], 6, 'wild'],
    ['巨大蜘蛛幼體', '劇毒蛛后', 'mix', ['mdM'], ['rAll'], 12, 'wild'], ['獨角獸幼駒', '獨角獸', 'sup', ['mp'], [], 15, 'wild'],
    ['小巴風特', '巴風特之子', 'mix', ['mdH'], ['rAll'], 15, 'boss'], ['見習死亡騎士', '死亡騎士侍從', 'phys', ['pdH'], ['inh'], 15, 'boss'],
    ['不死鳥雛', '星燼鳥', 'ele:fire', ['rF'], [], 15, 'boss'], ['雪精', '永夜雪靈', 'ele:water', ['rW'], ['mdM'], 15, 'boss'],
    ['伊弗利特火靈', '伊弗利特', 'ele:fire', ['rAll'], ['weak'], 15, 'boss'], ['卡司特幼鱷', '卡司特巨鱷', 'phys', ['ref'], ['taunt'], 15, 'boss'],
    ['夢艷蝶', '夢艷鳳蝶', 'sup', ['mp'], [], 12, null], ['黃道星獸', '黃道聖獸', 'mix', ['weak'], ['ddL'], 20, null]
  ];
  var GOLD = { fire: '炎金龍', water: '水金龍', wind: '風金龍', earth: '地金龍' }, ELE_N = { fire: '火', water: '水', wind: '風', earth: '地' };
  var RK = { fire: 'rF', water: 'rW', wind: 'rA', earth: 'rE' };
  // 能力曲線：借用原本三種（PET_BOOK 的 kind 只有 phys／mag／spec）
  var KIND = { phys: 'phys', fast: 'phys', mag: 'mag', ele: 'mag', sup: 'mag', mix: 'spec', spec: 'spec' };
  var BASE = {   // 一般型態（Lv5 起）
    phys: { hp0: 45, mp0: 5, hpUp: [8, 13], mpUp: [1, 2], hpReg: 6, mpReg: 0, apm: 50, capm: 0 },
    fast: { hp0: 28, mp0: 5, hpUp: [3, 8], mpUp: [1, 2], hpReg: 5, mpReg: 0, apm: 62, capm: 0 },
    mag: { hp0: 22, mp0: 30, hpUp: [3, 7], mpUp: [3, 5], hpReg: 2, mpReg: 5, apm: 52, capm: 50 },
    ele: { hp0: 25, mp0: 30, hpUp: [3, 8], mpUp: [2, 5], hpReg: 2, mpReg: 5, apm: 50, capm: 45 },
    sup: { hp0: 25, mp0: 35, hpUp: [4, 8], mpUp: [3, 5], hpReg: 3, mpReg: 6, apm: 45, capm: 45 },
    mix: { hp0: 32, mp0: 25, hpUp: [4, 8], mpUp: [3, 5], hpReg: 4, mpReg: 5, apm: 52, capm: 51.43 },
    spec: { hp0: 40, mp0: 10, hpUp: [8, 12], mpUp: [2, 4], hpReg: 4, mpReg: 3, apm: 60, capm: 0 }
  };
  var EVO = {   // 進化型態（Lv1 起）
    phys: { hpUp: [10, 15], mpUp: [1, 2], hpReg: 9, mpReg: 0, apm: 55.38, capm: 0 },
    fast: { hpUp: [4, 8], mpUp: [1, 2], hpReg: 8, mpReg: 0, apm: 67, capm: 0 },
    mag: { hpUp: [3, 7], mpUp: [3, 5], hpReg: 2, mpReg: 10, apm: 57.6, capm: 51.43 },
    ele: { hpUp: [4, 9], mpUp: [2, 5], hpReg: 2, mpReg: 9, apm: 55.38, capm: 50 },
    sup: { hpUp: [5, 9], mpUp: [3, 5], hpReg: 4, mpReg: 10, apm: 50, capm: 50 },
    mix: { hpUp: [4, 9], mpUp: [3, 5], hpReg: 3, mpReg: 9, apm: 60, capm: 51.43 },
    spec: { hpUp: [9, 15], mpUp: [2, 4], hpReg: 5, mpReg: 5, apm: 65, capm: 55 }
  };
  var skillOf = function (name, type, ele, evo) {
    if (type === 'phys' || type === 'fast' || (type === 'spec' && !evo)) return [];
    var e = ele || 'none', word = type === 'ele' ? '吐息' : type === 'sup' ? '祈光' : type === 'mag' ? '咒擊' : '混沌擊';
    return [{ n: name + word, mp: evo ? 10 : 7, kind: 'magic', d: evo ? [2, 15] : [1, 15], ele: e }];
  };
  var EGG_POOL = { rift: [], under: [], time: [], raid: [], wild: [], boss: [], dream: ['夢艷蝶'], zodiac: ['黃道星獸'], king: ['裂縫龍王幼體'] };
  NEW.forEach(function (r) {
    var t = String(r[2]).split(':'), type = t[0], ele = t[1] || null, kind = KIND[type];
    if (!PET_BOOK[r[0]]) PET_BOOK[r[0]] = Object.assign({ kind: kind, tier: 0, lv0: 5, stun: 0.58, cha: r[5], evo: r[1], sk: skillOf(r[0], type, ele, false) }, BASE[type]);
    if (!PET_BOOK[r[1]]) PET_BOOK[r[1]] = Object.assign({ kind: kind, tier: 1, lv0: 1, stun: 0.58, cha: r[5], evo: null, sk: skillOf(r[1], type, ele, true) }, EVO[type]);
    A.FORM[r[0]] = { type: type, ele: ele, riders: r[3].slice() };
    var ev = r[3].slice(); r[4].forEach(function (k) { if (k === 'pdH') ev = ev.filter(function (x) { return x !== 'pdM'; }); if (k === 'mdH') ev = ev.filter(function (x) { return x !== 'mdM'; }); if (ev.indexOf(k) < 0) ev.push(k); });
    A.FORM[r[1]] = { type: type, ele: ele, riders: ev };
    if (r[6] && EGG_POOL[r[6]]) EGG_POOL[r[6]].push(r[0]);
  });
  var gd = PET_BOOK['黃金龍'];
  if (gd) {
    Object.keys(GOLD).forEach(function (e) {
      var n = GOLD[e];
      if (!PET_BOOK[n]) PET_BOOK[n] = Object.assign({}, gd, { sk: [{ n: ELE_N[e] + '龍吐息', mp: 15, kind: 'magic', d: [1, 15], ele: e, aoe: true, w: 50 }, { n: ELE_N[e] + '龍彈', mp: 10, kind: 'magic', d: [2, 10], ele: e, w: 50 }] });
      A.FORM[n] = { type: 'ele', ele: e, riders: ['weak', RK[e]] };
    });
    if (!PET_BOOK['裂縫龍王幼體']) PET_BOOK['裂縫龍王幼體'] = Object.assign({}, gd, { goldenAtk: 1.6, goldenMagic: 1.6, cha: 20, sk: gd.sk.map(function (s) { return Object.assign({}, s, { n: '裂縫' + s.n }); }) });
    A.FORM['裂縫龍王幼體'] = { type: 'mix', ele: null, riders: ['rAll', 'ddL'] };
  }

  /* ---------- 道具：蛋與圖示 ---------- */
  var EGG = { wild: ['afk_egg_wild', '野生寵物蛋', '野生'], under: ['afk_egg_under', '地界寵物蛋', '地界'], time: ['afk_egg_time', '時空寵物蛋', '時空'], boss: ['afk_egg_boss', '頭目寵物蛋', '頭目'], rift: ['afk_egg_rift', '裂縫龍蛋', '裂縫龍'], raid: ['afk_egg_raid', '討伐寵物蛋', '頭目'],
    dream: ['afk_egg_dream', '夢艷蝶的蛋', '時空'], zodiac: ['afk_egg_zodiac', '黃道星獸的蛋', '裂縫龍'], king: ['afk_egg_king', '裂縫龍王的蛋', '裂縫龍'] };
  var ICON = function (n) { return 'assets/icons/items/afkpet_' + n + '.png'; };
  (function () {
    var L = W.__afkLore; if (!L || !L.addItem) return;
    Object.keys(EGG).forEach(function (k) {
      var e = EGG[k];
      L.addItem(e[0], { n: e[1], type: 'misc', c: 'text-amber-200', img: ICON(e[2] + (e[2] === '裂縫龍' ? '蛋' : '寵物蛋')), d: '使用後孵出一隻寵物，直接送到寵物保管：' + EGG_POOL[k].join('、') + '（隨機一隻）。' });
      DB.items[e[0]].noUse = false; DB.items[e[0]].eff = 'afk_pet_egg'; DB.items[e[0]].eggKind = k;
    });
    // 野生蛋照地區分：每張地圖固定對應一隻（用地圖代號算出來），蛋的名字會寫是哪一隻
    EGG_POOL.wild.forEach(function (form, i) {
      var id = 'afk_egg_wild_' + i;
      L.addItem(id, { n: '野生寵物蛋（' + form + '）', type: 'misc', c: 'text-amber-200', img: ICON('野生寵物蛋'), d: '使用後孵出' + form + '，直接送到寵物保管。' });
      DB.items[id].noUse = false; DB.items[id].eff = 'afk_pet_egg'; DB.items[id].eggForm = form;
    });
    var I = A.ITEM, set = function (id, n) { if (DB.items[id]) DB.items[id].img = ICON(n); };
    set(I.soul, '寵物魂晶'); set(I.pack, '寵物材料包'); set(I.branch, '分支之證'); set(I.rebirth, '轉生符石');
  })();
  var hatch = function (it) {
    var d = DB.items[it.id], pool = d && (d.eggForm ? [d.eggForm] : EGG_POOL[d.eggKind]); if (!pool || !pool.length) return '這顆蛋孵不出東西';
    if (!on2()) return '這顆蛋還沒到孵化的時候';
    if (typeof petRoster === 'function' && typeof PET_STORAGE_MAX !== 'undefined' && petRoster().length >= PET_STORAGE_MAX) return '寵物保管已滿（上限 ' + PET_STORAGE_MAX + ' 隻），無法孵化';
    if (!A.take(it.id, 1)) return '身上沒有這顆蛋';
    var form = pool[Math.floor(Math.random() * pool.length)], added = null;
    try { added = petStoreAdd(form, null); } catch (e) {}
    if (!added) { try { gainItem(it.id, 1, true, true); } catch (e2) {} return '孵化沒有成功'; }
    say('<span class="text-green-300 font-bold">🐾 孵化成功！' + form + ' 已送往寵物保管。</span>');
    try { saveGame(); renderTabs(); } catch (e3) {}
    return '';
  };
  if (typeof W.useItem === 'function') {
    var oUse = W.useItem;
    W.useItem = function (uid) {
      var p = P(), it = p && (p.inv || []).find(function (x) { return x && x.uid === uid; }), d = it && DB.items[it.id];
      if (d && d.eff === 'afk_pet_egg') { var w = hatch(it); if (w) say('<span class="text-red-400">' + w + '。</span>'); try { if (typeof closeModal === 'function') closeModal(); } catch (e) {} return; }
      return oUse.apply(this, arguments);
    };
    Object.keys(oUse).forEach(function (k) { if (!(k in W.useItem)) W.useItem[k] = oUse[k]; });
    try { (0, eval)('useItem = window.useItem'); } catch (e) {}
  }

  /* ---------- 掉蛋 ---------- */
  var RATE = { wild: 0.0002, under: 0.0005, time: 0.0005, boss: 0.01 };
  var catching = function () { try { return !!(W.__afk && W.__afk.busy && W.__afk.busy()); } catch (e) { return false; } };
  var eggKindFor = function (mob) {
    if (!mob || mob._train || mob.afkWorldBoss || mob.afkWbRaid) return null;
    var cur = (typeof mapState !== 'undefined' && mapState.current) || '';
    if (/^town_/.test(cur) || cur === 'training' || cur === 'afk_dummy') return null;
    if (cur === 'twisted_spacetime') return 'time';   // 12-05：扭亂時空的王也算時空寵物蛋（扭亂時空不掉頭目寵物蛋）
    if (mob.boss) return 'boss';
    if (/^giran_floor_/.test(cur)) return 'under';
    if (/twisted|spacetime|timehouse|time_house|time_room/.test(cur)) return 'time';
    return 'wild';
  };
  var wildEggId = function () {
    var cur = String((typeof mapState !== 'undefined' && mapState.current) || ''), h = 0;
    for (var i = 0; i < cur.length; i++) h = (h * 31 + cur.charCodeAt(i)) >>> 0;
    return 'afk_egg_wild_' + (h % EGG_POOL.wild.length);
  };
  // 夢艷蝶：遊戲廳一局淨贏超過 1,000 萬龍之鑽石就送一顆蛋（afk-gamehall 的結算呼叫；每個角色每天最多一顆）
  W.__afkPet3DreamWin = function (game, net) {
    var p = P(); if (!p || !on2() || !DB.items.afk_egg_dream) return;
    var t = new Date(Date.now() + 8 * 3600e3), dk = t.getUTCFullYear() * 10000 + (t.getUTCMonth() + 1) * 100 + t.getUTCDate();
    if (p.afkPet3DreamDay === dk) return;
    p.afkPet3DreamDay = dk; gainItem('afk_egg_dream', 1, true, true);
    say('<span class="text-pink-300 font-bold">這一局贏了 ' + Number(net).toLocaleString() + ' 顆龍之鑽石——夢艷蝶循著光來了，留下一顆蛋！</span>');
  };
  // 黃道星獸：十二宮的印都拿到之後送一顆蛋（每個角色一次）
  var zodiacCheck = function () {
    var p = P(), Z = W.__afkZodiac; if (!p || p.afkPet3ZodEgg || !Z || !Z.H || !DB.items.afk_egg_zodiac) return;
    var seals = Z.H.map(function (h) { return h.seal; }).filter(Boolean); if (seals.length < 12) return;
    for (var i = 0; i < seals.length; i++) if (!(A.haveN(seals[i]) > 0)) return;
    p.afkPet3ZodEgg = 1; gainItem('afk_egg_zodiac', 1, true, true);
    say('<span class="text-amber-300 font-bold">十二宮之印集齊，得到一顆黃道星獸的蛋！</span>'); try { saveGame(); } catch (e) {}
  };
  if (typeof W.tick === 'function') {
    var oT = W.tick;
    W.tick = function () { var r = oT.apply(this, arguments); try { if (on2() && A.tk() % 300 === 0 && !catching()) zodiacCheck(); } catch (e) {} return r; };
    try { (0, eval)('tick = window.tick'); } catch (e) {}
  }
  /* ---------- 新寵物的強度：照魅力分級（魅力越高越強；一般與進化同一級） ---------- */
  // 四階（Ping 12-04 18:32、18:40）：出戰一律最多 4 隻，魅力不拿來卡隻數；主人的魅力到 80／120／160／200 時，對應階級的寵物才拿到額外加強。
  //   階級照寵物本身的魅力：6＝一階、12＝二階、15＝三階、20＝四階；[主人魅力門檻, 傷害, HP]
  var TIERK = { 6: [80, 1.00, 1.00], 12: [120, 1.10, 1.10], 15: [160, 1.18, 1.15], 20: [200, 1.30, 1.25] }, TIER_N = { 6: '一', 12: '二', 15: '三', 20: '四' };
  var NEWK = {}; NEW.forEach(function (r) { NEWK[r[0]] = NEWK[r[1]] = TIERK[r[5]] || TIERK[6]; });
  var ownerCha = function () { var p = P(); return num(p && p.d && p.d.cha); };
  var tierOn = function (k) { return !!(k && on2() && ownerCha() >= k[0]); };
  if (typeof W.petDerive === 'function') {
    var oD = W.petDerive;
    W.petDerive = function (pet) { var d = oD.apply(this, arguments); try { var k = d && pet && NEWK[pet.form]; if (k && k[1] !== 1 && tierOn(k)) d.damageMult = (d.damageMult || 1) * k[1]; } catch (e) {} return d; };
    try { (0, eval)('petDerive = window.petDerive'); } catch (e) {}
  }
  if (typeof W.petMhpEff === 'function') {
    var oM = W.petMhpEff;
    W.petMhpEff = function (pet) { var v = oM.apply(this, arguments); try { var k = pet && NEWK[pet.form]; if (k && k[2] !== 1 && tierOn(k)) v = Math.floor(v * k[2]); } catch (e) {} return v; };
    try { (0, eval)('petMhpEff = window.petMhpEff'); } catch (e) {}
  }
  if (typeof W.petCaptureOnKill === 'function') {
    var oCap = W.petCaptureOnKill;
    W.petCaptureOnKill = function (mob) {
      try { if (typeof W.__afkCjMap === 'function' && W.__afkCjMap()) return; } catch (e) {}   // 12-04 Ping：蘑菇秘境只掉 CJ的幸運符
      try {
        if (on2() && !catching()) {
          var k = eggKindFor(mob);
          if (k && Math.random() < RATE[k]) { var eid = k === 'wild' ? wildEggId() : EGG[k][0]; if (gainItem(eid, 1, true, true) !== null) say('<span class="text-amber-200 font-bold">' + (mob.n || '怪物') + ' 掉了一顆' + DB.items[eid].n + '！</span>'); }
        }
      } catch (e) {}
      return oCap.apply(this, arguments);
    };
    try { (0, eval)('petCaptureOnKill = window.petCaptureOnKill'); } catch (e) {}
  }

  /* ---------- 黃金龍：選屬性 ---------- */
  var goldEle = function (uid, ele) {
    if (!on2()) return '還沒開放';
    var pet = (typeof _petFindFresh === 'function') ? _petFindFresh(uid) : null; if (!pet) return '找不到這隻寵物';
    try { if (typeof _petRejectForeignMutation === 'function' && _petRejectForeignMutation(pet)) return '這隻寵物正由其他角色帶著'; } catch (e) {}
    if (pet.form !== '黃金龍') return '只有黃金龍可以選屬性';
    if (!GOLD[ele]) return '沒有這種屬性';
    if (!(pet.v3 && pet.v3.br)) return '要先選分支';
    pet.form = GOLD[ele]; A.touch(pet);
    try { if (typeof petRosterSave === 'function') petRosterSave(); saveGame(); } catch (e) {}
    say('<span class="text-amber-300 font-bold">黃金龍化為' + GOLD[ele] + '。</span>');
    return '';
  };
  var act = function (fn, a, b) {
    var w = ''; try { w = ({ goldEle: goldEle })[fn](a, b); } catch (e) { w = '沒有成功'; }
    if (w) say('<span class="text-red-400">' + w + '。</span>');
    try { var dv = document.getElementById('interaction-content'); if (dv && typeof renderPetStorageNPC === 'function') renderPetStorageNPC(dv); } catch (e) {}
  };
  var oRow = A.HOOK.rowExtra;
  A.HOOK.rowExtra = function (pet, otherOut) {
    var h = oRow ? (oRow.apply(this, arguments) || '') : '';
    try { var kk = pet && NEWK[pet.form], df = pet && PET_BOOK[pet.form]; if (kk && df && on2()) h += '<br><span class="text-xs" style="color:' + (tierOn(kk) ? '#fde68a' : '#94a3b8') + '">' + TIER_N[df.cha] + '階寵物：主人魅力 ' + kk[0] + ' 以上時' + (kk[1] === 1 ? '沒有額外加強' : '傷害 +' + Math.round((kk[1] - 1) * 100) + '%、HP +' + Math.round((kk[2] - 1) * 100) + '%') + (tierOn(kk) ? '（生效中）' : '（主人魅力 ' + ownerCha() + '，還沒到）') + '</span>'; } catch (e0) {}
    try {
      if (!otherOut && pet && pet.form === '黃金龍' && pet.v3 && pet.v3.br) Object.keys(GOLD).forEach(function (e) {
        h += ' <span role="button" tabindex="0" onclick="window.__afkPet3c.act(\'goldEle\',\'' + pet.uid + '\',\'' + e + '\')" class="afkp3-btn" style="border-color:#fbbf24;color:#fde68a" title="黃金龍化為' + GOLD[e] + '（屬性型，只能選一次）">化為' + GOLD[e] + '</span>';
      });
    } catch (e) {}
    return h;
  };

  /* ---------- 成長造型：有圖的改用 <名字>＠<造型> ---------- */
  var STAGE_ART = W.__afkPetStageArt || {};   // { '<名字>': 1 }；由 afk-pet3-stageart.js（接圖時產生）提供
  var BR_ART = { spec: '特殊', phys: '物理', mag: '魔法', sup: '補助', tank: '坦型' };
  // 這五隻跟既有怪物同名，怪物的圖在同名資料夾；寵物的新圖放在「寵物・<名字>」
  var BASE_ART = { '伊弗利特': '寵物・伊弗利特', '哈維': '寵物・哈維', '格利芬': '寵物・格利芬', '獨角獸': '寵物・獨角獸', '黑豹': '寵物・黑豹' };
  // 召喚物、傭兵的召喚物也走同一個畫圖入口，同名的（黑豹…）不能換成寵物圖：只認自己出戰的寵物
  var isPet = function (o) { try { return !!(o && !o.skId && typeof petsOutList === 'function' && petsOutList().indexOf(o) >= 0); } catch (e) { return false; } };
  var artForm = function (pet) {
    if (!on2() || !pet || !STAGE_ART[pet.form]) return null;
    var v = pet.v3; if (!v) return null;
    if (v.reb) return pet.form + '＠轉生';
    if (BR_ART[v.br]) return pet.form + '＠' + BR_ART[v.br];
    return null;
  };
  if (typeof W._petSpriteEl === 'function') {
    var oSpr = W._petSpriteEl;
    W._petSpriteEl = function (layer, pet) {
      try { var f = artForm(pet) || (pet && on2() && BASE_ART[pet.form] && isPet(pet) && BASE_ART[pet.form]) || null; if (f) pet.formGfx = f; else if (pet && pet.formGfx && /＠|^寵物・/.test(pet.formGfx)) delete pet.formGfx; } catch (e) {}
      return oSpr.apply(this, arguments);
    };
    try { (0, eval)('_petSpriteEl = window._petSpriteEl'); } catch (e) {}
  }

  W.__afkPet3c = { NEW: NEW, EGG: EGG, EGG_POOL: EGG_POOL, RATE: RATE, hatch: hatch, goldEle: goldEle, act: act, artForm: artForm, STAGE_ART: STAGE_ART };
})();

}catch(e){try{console.error("[pack] afk-pet3c.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
