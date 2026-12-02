var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* ============================================================================
 * afk-debuff-rules.js — 負面效果規則統一＋妖精「污濁之水」改版（玩家 2026-10-26 指定）
 *
 * 1. 所有負面效果都計算抗性：原本標了 force（跳過魔抗命中判定）的異常，也要先過「魔法命中 vs 魔防」判定，
 *    沒過就是「抵抗了」。固定機率型（pct）的照樣先擲機率，擲中後再判定抵抗。
 * 2. 頭目也會中：取消頭目對冰凍、暈眩、石化、沉睡、麻痺、束縛的免疫（BOSS_IMMUNE 清空），任何難度都一樣。
 *    鈍擊暈眩（afk-stun）也計算抗性，但頭目仍保留 50% 完全免疫（玩家 2026-10-26 二）。
 *    其他直接寫入怪物狀態的來源（武器毒、黑妖附加劇毒、月光碎裂、固定機率狀態技、寒流冰凍、寵物冰凍、召喚中毒、
 *    遺物系統的狀態與中毒）由核心補丁 48 與 afk-relic-runtime／afk-relicfx 一起改成計算抵抗。
 * 3. 污濁之水：
 *    ‧對畫面中全體敵人施放（不再限頭目），持續 15 秒；附帶的八種魔法系負面狀態（afk-rebirth-rules）也是 15 秒
 *    ‧每個目標各自判定抵抗
 *    ‧冷卻 30 秒（從施放成功起算），冷卻中不能再放；屬於攻擊技能——設成自動攻擊技能時，
 *      冷卻中會改放「三重矢」（沒學三重矢或沒拿弓就這一輪不放）
 * 4. 頭目的汙濁之水（玩家 2026-10-28）：頭目級怪物也會對玩家與傭兵施放汙濁之水（受到的治癒減半）。
 *    ‧頭目一般攻擊命中後 25% 機率施放，同一隻頭目 30 秒最多一次；必中
 *    ‧不會自己消失：要靠隊友（或自己）的魔法相消術解除；畫面上沒有存活的頭目時（打倒、離開）自動散去
 *    ‧經典模式不施放
 * ========================================================================== */
(function () {
  'use strict';var __pi=__P.e(8635);try{
  var W = window, T = W.AFK_TOGGLES;
  // 玩家 2026-10-28：兩項改成外掛開關（預設開）
  if (T && T.register) {
    T.register({ id: 'debuffresist', name: '負面效果一律計算抵抗、頭目不免疫', desc: '所有對怪物的負面效果都先過「魔法命中 vs 魔防」判定；頭目也會被冰凍、暈眩、石化、沉睡、麻痺、束縛。關掉照原版（部分效果必中、頭目免疫）', group: '遊戲玩法' });
    T.register({ id: 'bossfoul', name: '頭目施放汙濁之水', desc: '頭目一般攻擊命中後 25% 對被打的人施放汙濁之水（治癒減半），要用魔法相消術解除，沒有存活頭目時散去', group: '遊戲玩法' });
  }
  var resistOn = !T || T.enabled('debuffresist'), foulOn = !T || T.enabled('bossfoul');
  W.__afkDebuffAllOff = !resistOn;   // 核心補丁 48／63：直接寫入狀態的來源看這個旗標
  var FOUL = 'sk_elf_muddywater', TRIPLE = 'sk_elf_triple', DUR = 15, CD = 300;   // CD 單位 tick（0.1 秒）
  var S = function () {var __pi=__P.e(8604);try{ return (typeof state !== 'undefined' && state) ? state : {}; }finally{__P.x(__pi)}};
  var now = function () { return Number(S().ticks) || 0; };

  // ── 三重矢：在席琳夢域鏡（原席琳夢域鏡）中一次射出 10 箭，其他地方維持 3 箭；每箭各自判定命中與爆擊，仍只消耗 1 支箭（玩家 2026-10-27）──
  try {
    if (DB.skills[TRIPLE]) Object.defineProperty(DB.skills[TRIPLE], 'hits', { configurable: true, enumerable: true,
      get: function () {var __pi=__P.e(8605);try{ try { return (W.__afkDreamHell && W.__afkDreamHell.on()) ? 10 : 3; } catch (e) { return 3; } }finally{__P.x(__pi)}}, set: function () {} });
  } catch (e) {}

  // ── 傭兵會魔法相消術就自動施放（玩家 2026-10-28）：不必等來源角色勾「自動施放」；隊伍面板對這名傭兵明確關掉才不放 ──
  if (typeof W._mercAutoOn === 'function') {
    var oMAO = W._mercAutoOn;
    W._mercAutoOn = function (ally, sid) {var __pi=__P.e(8606);try{
      if (sid === 'sk_cancel' && ally && !(ally._autoBuff && Object.prototype.hasOwnProperty.call(ally._autoBuff, sid) && !ally._autoBuff[sid])) return true;
      return oMAO.apply(this, arguments);
    }finally{__P.x(__pi)}};
  }

  // ── 2. 頭目不再免疫 ──
  try { if (resistOn && typeof BOSS_IMMUNE !== 'undefined' && Array.isArray(BOSS_IMMUNE)) BOSS_IMMUNE.length = 0; } catch (e) {}

  // ── 1. force 也要過抵抗判定 ──
  if (resistOn && typeof W.applyMobStatus === 'function') {
    var oApply = W.applyMobStatus;
    W.applyMobStatus = function (m, st, skillName) {var __pi=__P.e(8607);try{
      if (m && st && st.force && typeof abnormalMagicHit === 'function') {
        if (st.pct != null && Math.random() * 100 >= st.pct) return;
        if (!abnormalMagicHit(m, undefined, st.hitOff)) {
          try { if (!S().ff) logCombat('<span class="' + getMobColor(m.lv) + '">' + m.n + '</span> 抵抗了' + (skillName || '異常狀態') + '。', 'miss'); } catch (e) {}
          return;
        }
        var st2 = {}; for (var k in st) st2[k] = st[k]; delete st2.pct;
        arguments[1] = st2;
      }
      return oApply.apply(this, arguments);
    }finally{__P.x(__pi)}};
  }
  // 抵抗判定（給外掛用）：actor 是傭兵時用傭兵自己的魔法命中
  W.__afkDebuffResist = function (m, actor) {var __pi=__P.e(8608);try{
    if (!resistOn) return true;
    try {
      if (actor && typeof player !== 'undefined' && actor !== player && typeof allyAbnormalMagicHit === 'function' && actor._allyName) return allyAbnormalMagicHit(actor, m);
      return typeof abnormalMagicHit !== 'function' || abnormalMagicHit(m);
    } catch (e) { return true; }
  }finally{__P.x(__pi)}};

  // ── 3. 污濁之水 ──
  var sk = DB && DB.skills && DB.skills[FOUL];
  if (sk) {
    delete sk.bossOnly; sk.target = 'all';
    sk.status = { kind: 'muddywater', dur: DUR };
    sk.desc = '對畫面中全體敵人施放（各自判定抵抗），持續 15 秒：頭目 HP 自然恢復減半，並同時染上緩速、石化、損壞、疾病、弱化、目盲、魔抗減半、魔法封印；冷卻 30 秒，冷卻中自動攻擊改放三重矢';
  }
  var cdLeft = function (a) {var __pi=__P.e(8609);try{
    var u = Number(a && a._afkFoulCdUntil) || 0, t = now();
    if (u - t > CD) { a._afkFoulCdUntil = 0; return 0; }   // 讀檔後 tick 重算，避免卡住
    return Math.max(0, u - t);
  }finally{__P.x(__pi)}};
  // 汙濁之水打破物理免疫（玩家 2026-10-30 03:05）：施放成功時，畫面上帶「物理免疫」的敵人（夢域地獄小怪出生 10 秒、巨大骷髏「恐怖的面貌」選到近／遠距離）全部解除
  var PHYS = { phys: 1, melee: 1, ranged: 1 };
  var breakPhys = function (who) {var __pi=__P.e(8611);try{
    var n = 0, t = (typeof state !== 'undefined' && state) ? state.ticks : 0;
    try {
      (mapState.mobs || []).forEach(function (m) {var __pi=__P.e(8610);try{
        var w = m && !m._dead && m.curHp > 0 && m._reflectWall;
        if (w && w.block && PHYS[w.kind] && t <= (w.until || 0)) { m._reflectWall = null; n++; }
      }finally{__P.x(__pi)}});
      if (n && typeof logCombat === 'function') logCombat('<span class="text-sky-300 font-bold">【污濁之水】</span>' + (who || '你') + '的污濁之水沖散了 ' + n + ' 隻敵人的物理免疫。', 'magic');
      if (n && typeof renderMobs === 'function') renderMobs();
    } catch (e) {}
    return n;
  }finally{__P.x(__pi)}};
  W.__afkFoulBreak = breakPhys;
  // 汙濁之水「放下去就破除物理免疫」，負面狀態照公式（抵抗）判定：全場敵人都已經帶著汙濁之水時，核心會略過不放（不扣魔）；
  //   這時畫面上若還有物理免疫的敵人，照樣施放：扣魔、進冷卻、沖散免疫（負面狀態已經在身上，不重複上）
  var physWalls = function () {var __pi=__P.e(8613);try{ var t = (typeof state !== 'undefined' && state) ? state.ticks : 0, n = 0; try { (mapState.mobs || []).forEach(function (m) {var __pi=__P.e(8612);try{ var w = m && !m._dead && m.curHp > 0 && m._reflectWall; if (w && w.block && PHYS[w.kind] && t <= (w.until || 0)) n++; }finally{__P.x(__pi)}}); } catch (e) {} return n; }finally{__P.x(__pi)}};
  var allFoul = function () {var __pi=__P.e(8616);try{ var live = (mapState.mobs || []).filter(function (m) {var __pi=__P.e(8614);try{ return m && !m._dead && m.curHp > 0; }finally{__P.x(__pi)}}); return live.length > 0 && live.every(function (m) {var __pi=__P.e(8615);try{ return m.st && (m.st.muddywater || 0) > 0; }finally{__P.x(__pi)}}); }finally{__P.x(__pi)}};
  var forceBreak = function (who, isPlayer) {var __pi=__P.e(8617);try{
    try {
      if (!physWalls() || !allFoul()) return false;
      if (who.dead || who._downed || (who.curHp != null && !isPlayer && !(who.curHp > 0))) return false;
      var stt = who.statuses || {}; if ((stt.silence || 0) > 0 || (stt.magicseal || 0) > 0 || (stt.stun || 0) > 0 || (stt.freeze || 0) > 0 || (stt.stone || 0) > 0 || (stt.sleep || 0) > 0 || (stt.paralyze || 0) > 0) return false;
      if (isPlayer && (who.skills || []).indexOf(FOUL) < 0) return false;
      var sk = DB.skills[FOUL], cost = Number(sk && sk.mp) || 0;
      if (isPlayer && who.d && typeof who.d.getMpCost === 'function') cost = who.d.getMpCost(sk.mp, sk.tier);
      if ((who.mp || 0) < cost) return false;
      who.mp -= cost;
      return true;
    } catch (e) { return false; }
  }finally{__P.x(__pi)}};
  try { if (sk && sk.desc && sk.desc.indexOf('物理免疫') < 0) sk.desc += '施放時沖散畫面上敵人的物理免疫。'; } catch (e) {}
  W.__afkFoulCd = function (a) {var __pi=__P.e(8618);try{ return cdLeft(a || (typeof player !== 'undefined' ? player : null)); }finally{__P.x(__pi)}};
  if (typeof W.castSkill === 'function') {
    var oCast = W.castSkill;
    W.castSkill = function (skId) {var __pi=__P.e(8619);try{
      if (skId !== FOUL || typeof player === 'undefined' || !player) return oCast.apply(this, arguments);
      if (cdLeft(player) > 0) {
        var tri = DB.skills[TRIPLE];
        if (tri && (player.skills || []).indexOf(TRIPLE) >= 0) return oCast.call(this, TRIPLE);
        return false;
      }
      var r = oCast.apply(this, arguments);
      if (!r && forceBreak(player, true)) r = true;   // 全場都已經有汙濁之水（核心會略過不放）但還有物理免疫 → 照樣施放沖散免疫
      if (r) { player._afkFoulCdUntil = now() + CD; breakPhys('你'); }
      return r;
    }finally{__P.x(__pi)}};
  }
  if (typeof W.allyCastMagic === 'function') {
    var oAlly = W.allyCastMagic;
    W.allyCastMagic = function (ally, s) {var __pi=__P.e(8620);try{
      var isFoul = s === FOUL || (s && DB.skills[FOUL] === s);
      if (!isFoul || !ally) return oAlly.apply(this, arguments);
      if (cdLeft(ally) > 0) return false;
      var r = oAlly.apply(this, arguments);
      if (r !== false) { ally._afkFoulCdUntil = now() + CD; breakPhys('協力·' + (ally._allyName || '傭兵')); }
      return r;
    }finally{__P.x(__pi)}};
  }
  // 傭兵的汙濁之水走 allyCastNonDamage（純狀態技），原本只有女神的免疫會被沖散；夢域小怪、巨大骷髏的物理免疫也要（玩家 2026-11-05「放下去就是破除物免」）
  if (typeof W.allyCastNonDamage === 'function') {
    var oND = W.allyCastNonDamage;
    W.allyCastNonDamage = function (ally, s) {var __pi=__P.e(8621);try{
      var isFoul = s === FOUL || (s && DB.skills[FOUL] === s);
      if (!isFoul || !ally) return oND.apply(this, arguments);
      if (cdLeft(ally) > 0) return false;
      var r = oND.apply(this, arguments);
      if (r !== true && forceBreak(ally, false)) r = true;
      if (r === true) { ally._afkFoulCdUntil = now() + CD; breakPhys('協力·' + (ally._allyName || '傭兵')); }
      return r;
    }finally{__P.x(__pi)}};
  }
  // ── 4. 頭目的汙濁之水 ──
  var BF = { cd: 300, chance: 0.25, ticks: 36000 };   // 冷卻 30 秒（tick）；狀態 3600 秒＝等同不會自己消失
  var PL = function () {var __pi=__P.e(8622);try{ return (typeof player !== 'undefined' && player && player.cls) ? player : null; }finally{__P.x(__pi)}};
  var bossAlive = function () {var __pi=__P.e(8624);try{ try { return (mapState.mobs || []).some(function (m) {var __pi=__P.e(8623);try{ return m && m.boss && !m._dead && m.curHp > 0; }finally{__P.x(__pi)}}); } catch (e) { return false; } }finally{__P.x(__pi)}};
  var stOf = function (t) {var __pi=__P.e(8625);try{ var p = PL(); return t === p ? p.statuses : (t.statuses || (t.statuses = {})); }finally{__P.x(__pi)}};
  var nameOf = function (t) {var __pi=__P.e(8626);try{ return t === PL() ? '你' : '協力·' + (t._allyName || '傭兵'); }finally{__P.x(__pi)}};
  var bossFoul = function (mob, t) {var __pi=__P.e(8627);try{
    var p = PL(); if (!p || !mob || !mob.boss || mob._dead || !(mob.curHp > 0) || !t) return false;
    if (p.classicMode) return false;
    if (t === p ? p.dead : (t._downed || !(t.curHp > 0))) return false;
    var st = stOf(t); if (!st || (st.foulWater || 0) > 0) return false;
    var at = Number(mob._afkFoulAt); if (isFinite(at) && now() - at < BF.cd) return false;
    if (Math.random() >= BF.chance) return false;
    mob._afkFoulAt = now();
    if (W.AFK_RELIC_DEFENSE_BRIDGE && W.AFK_RELIC_DEFENSE_BRIDGE.setStatus) W.AFK_RELIC_DEFENSE_BRIDGE.setStatus(t, 'foulWater', BF.ticks, mob); else st.foulWater = BF.ticks;
    if (!((st.foulWater || 0) > 0)) return false;
    t._afkBossFoul = true;
    try { if (!S().ff && typeof logCombat === 'function') logCombat('<span class="' + (typeof getMobColor === 'function' ? getMobColor(mob.lv) : '') + '">' + mob.n + '</span> 施放汙濁之水，' + nameOf(t) + '陷入了<span class="font-bold" style="color:#67e8f9;">汙濁之水</span>！（受到的治癒效果減半，需要魔法相消術解除）', 'enemy'); } catch (e) {}
    return true;
  }finally{__P.x(__pi)}};
  var clearBossFoul = function () {var __pi=__P.e(8629);try{
    var p = PL(); if (!p) return;
    [p].concat(p.allies || []).forEach(function (t) {var __pi=__P.e(8628);try{ if (!t || !t._afkBossFoul) return; var st = stOf(t); if (st) st.foulWater = 0; t._afkBossFoul = false; }finally{__P.x(__pi)}});
  }finally{__P.x(__pi)}};
  var sweep = function () {var __pi=__P.e(8631);try{
    var p = PL(); if (!p) return;
    [p].concat(p.allies || []).forEach(function (t) {var __pi=__P.e(8630);try{ if (t && t._afkBossFoul && !((stOf(t) || {}).foulWater > 0)) t._afkBossFoul = false; }finally{__P.x(__pi)}});   // 被相消掉了
    if (!bossAlive()) clearBossFoul();
  }finally{__P.x(__pi)}};
  if (foulOn && typeof W.enemyPhysicalAttack === 'function') {
    var oEPA = W.enemyPhysicalAttack;
    W.enemyPhysicalAttack = function (mob) {var __pi=__P.e(8632);try{ var r = oEPA.apply(this, arguments); try { if (mob && mob.boss) bossFoul(mob, PL()); } catch (e) {} return r; }finally{__P.x(__pi)}};
  }
  if (foulOn && typeof W.enemyAttackAlly === 'function') {
    var oEAA = W.enemyAttackAlly;
    W.enemyAttackAlly = function (mob, ally) {var __pi=__P.e(8633);try{ var r = oEAA.apply(this, arguments); try { if (mob && mob.boss) bossFoul(mob, ally); } catch (e) {} return r; }finally{__P.x(__pi)}};
  }
  if (foulOn && typeof W.killMob === 'function') {
    var oKM = W.killMob;
    W.killMob = function () {var __pi=__P.e(8634);try{ var r = oKM.apply(this, arguments); try { var p = PL(); if (p && (p._afkBossFoul || (p.allies || []).some(function (a) { return a && a._afkBossFoul; }))) sweep(); } catch (e) {} return r; }finally{__P.x(__pi)}};
  }
  try { if (foulOn) setInterval(function () { try { sweep(); } catch (e) {} }, 2000); } catch (e) {}

  W.AFK_DEBUFF_RULES = { foulDur: DUR, foulCdTicks: CD, bossFoul: bossFoul, bossFoulSweep: sweep, bossFoulCfg: BF };
  console.log('[AFK-debuff-rules] 已啟用：負面效果一律計算抵抗、頭目不再免疫；污濁之水改全體 15 秒、冷卻 30 秒（冷卻中改三重矢）；頭目會對隊伍施放汙濁之水');
}finally{__P.x(__pi)}})();
