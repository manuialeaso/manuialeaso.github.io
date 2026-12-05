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
