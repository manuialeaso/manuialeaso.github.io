var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* ============================================================================
 * afk-illufix.js — 幻術士修補（玩家 2026-10-29 21:07；外掛開關 illufix，預設開）
 *
 *   疼痛的歡愉（你與幻術士傭兵都算）：
 *     ‧受到的傷害 −50%（走受傷倍率掛點，跟其他百分比減傷一起算，合計最多 75%）。
 *     ‧反彈：一般／席琳／瘋狂席琳＝反彈「沒被這 50% 減掉之前」的傷害 100%（＝實際受到的 2 倍）；
 *            席琳夢域鏡＝反彈「減傷之後實際受到」的傷害 100%。
 *     ‧不論模式，被反彈的怪物都掛上「蝕刻」印記（10 秒，下一次任何屬性傷害 ×1.5）。
 *     反彈量由核心補丁 69（window.__afkPainRf）交給這支決定；關掉開關＝原本的「受到多少反多少」、沒有減傷。
 *   立方：燃燒：
 *     ‧20 秒內每 2 秒（原本 4 秒）對全場各造成 5～50 火傷（5D10，吃魔法傷害與屬性加成，照原本的立方算法）。
 *     ‧每次傷害：被打的怪掛上「灼熱」印記（10 秒，下一次水屬性傷害 ×2）。
 *     ‧施放者每一次燃燒回復「打得最重的那一隻」傷害 2 倍的 HP、回復 1 MP（2026-11-02 起不再每隻怪各算一次）。
 *   粉碎能量：命中時打破目標的「魔法免疫」（夢域地獄小怪出生 10 秒、巨大骷髏「恐怖的面貌」選到魔法），之後全隊的魔法就打得進去（玩家 2026-10-30 03:05）。
 *   立方：和諧：每次觸發全隊回復的 MP 5 → 15（20 秒內每秒一次，整段約 300 MP）。傷害不變。
 *     （原本是獨立的外掛開關「職業技能微調」afk-classtweak.js；玩家 2026-10-30 01:20：兩個都是幻術士的，併成一個開關）
 * ========================================================================== */
(function () {
  'use strict';var __pi=__P.e(4176);try{
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'illufix', name: '幻術士修補（疼痛的歡愉、立方：燃燒、立方：和諧、粉碎能量）', group: '遊戲玩法',
    desc: '疼痛的歡愉：受到傷害 −50%、反彈 100%（夢域鏡反彈減傷後的傷害），並掛蝕刻印記；立方：燃燒：每 2 秒 5～50 火傷、掛灼熱印記，每次燃燒以打得最重的一隻傷害 2 倍補血、回 1 MP；立方：和諧：每次觸發全隊回 MP 5 → 15；粉碎能量：打破目標的魔法免疫' });
  if (T && !T.enabled('illufix')) return;
  if (typeof DB === 'undefined' || !DB.skills) return;
  var P = function () {var __pi=__P.e(4162);try{ return (typeof player !== 'undefined' && player && player.cls) ? player : null; }finally{__P.x(__pi)}};
  var tk = function () {var __pi=__P.e(4163);try{ return (typeof state !== 'undefined' && state) ? Number(state.ticks) || 0 : 0; }finally{__P.x(__pi)}};
  var dream = function () {var __pi=__P.e(4164);try{ var p = P(); return !!(p && p.sherineDream && p.sherineMad); }finally{__P.x(__pi)}};
  var markOn = function (m, key) {var __pi=__P.e(4165);try{ if (m && m.curHp > 0) m[key] = Math.max(Number(m[key]) || 0, tk() + 100); }finally{__P.x(__pi)}};

  // ── 疼痛的歡愉 ──
  var pain = function (ent) {var __pi=__P.e(4166);try{ return !!(ent && ent.buffs && ent.buffs.sk_illu_pain > 0); }finally{__P.x(__pi)}};
  (W.__afkTakenMods = W.__afkTakenMods || []).push(function (ent) { return pain(ent) ? 0.5 : 1; });
  W.__afkPainRf = function (ent, taken, mob) {var __pi=__P.e(4167);try{
    markOn(mob, '_afkExpose');   // 蝕刻
    return dream() ? taken : taken * 2;
  }finally{__P.x(__pi)}};

  // ── 立方：和諧（原「職業技能微調」）──
  var harmony = DB.skills.sk_illu_cube_harmony;
  if (harmony && harmony.cube && harmony.cube.kind === 'dmgmp') harmony.cube.val = 15;
  W.__afkClassTweak = { harmonyMp: harmony && harmony.cube ? harmony.cube.val : null };   // 舊名稱留著，給還在讀它的地方

  // ── 粉碎能量：打破魔法免疫 ──
  var breakMagic = function (t, who) {var __pi=__P.e(4168);try{
    var w = t && t._reflectWall, tk2 = (typeof state !== 'undefined' && state) ? state.ticks : 0;
    if (!w || !w.block || w.kind !== 'magic' || tk2 > (w.until || 0)) return false;
    t._reflectWall = null;
    try { if (typeof logCombat === 'function') logCombat('<span class="text-fuchsia-300 font-bold">【粉碎能量】</span>' + who + '粉碎了 ' + (t.n || '目標') + ' 的魔法免疫。', 'magic'); if (typeof renderMobs === 'function') renderMobs(); } catch (e) {}
    return true;
  }finally{__P.x(__pi)}};
  var curTarget = function () {var __pi=__P.e(4169);try{ try { return typeof getTarget === 'function' ? getTarget() : null; } catch (e) { return null; } }finally{__P.x(__pi)}};
  if (typeof W.castSkill === 'function') {
    var oCastC = W.castSkill;
    W.castSkill = function (skId) {var __pi=__P.e(4170);try{
      if (skId !== 'sk_illu_crush') return oCastC.apply(this, arguments);
      var t = curTarget(), r = oCastC.apply(this, arguments);
      if (r) breakMagic(t, '你');
      return r;
    }finally{__P.x(__pi)}};
  }
  if (typeof W.allyCastCrush === 'function') {
    var oAllyC = W.allyCastCrush;
    W.allyCastCrush = function (ally, s) {var __pi=__P.e(4171);try{
      var isCrush = s && (s === DB.skills.sk_illu_crush || s.n === '粉碎能量');
      var t = isCrush ? curTarget() : null, r = oAllyC.apply(this, arguments);
      if (isCrush && r) breakMagic(t, '協力·' + ((ally && ally._allyName) || '傭兵'));
      return r;
    }finally{__P.x(__pi)}};
  }
  W.__afkCrushBreak = breakMagic;
  try { var cr = DB.skills.sk_illu_crush; if (cr && cr.d && cr.d.indexOf('魔法免疫') < 0) cr.d += '命中時打破目標的魔法免疫。'; } catch (e) {}

  // ── 立方：燃燒 ──
  var sk = DB.skills.sk_illu_cube_burn, DICE = [5, 10];
  if (sk && sk.cube) { sk.cube.iv = 20; sk.cube.dice = DICE; }
  var pending = null;
  if (typeof W.summonElementDamage === 'function') {
    var oSed = W.summonElementDamage;
    W.summonElementDamage = function (dice, ele, target) {var __pi=__P.e(4172);try{ if (dice === DICE) pending = target; return oSed.apply(this, arguments); }finally{__P.x(__pi)}};
  }
  var burnBatch = new WeakMap();
  var afterBurn = function (actor, target, v) {var __pi=__P.e(4173);try{
    markOn(target, '_afkScorch');   // 灼熱
    var p = P(); if (!actor || !(v > 0)) return;
    // 2026-11-02 16:41（玩家選甲）：同一次燃燒只算傷害最高的那一隻（回 2 倍），MP 也只回一次；不再隨怪物數量放大
    var t = (typeof state !== 'undefined' && state && state.ticks) || 0, b = burnBatch.get(actor);
    if (!b || b.t !== t) { b = { t: t, best: 0, mp: false }; burnBatch.set(actor, b); }
    var add = Math.max(0, v - b.best) * 2, mp = b.mp ? 0 : 1; b.best = Math.max(b.best, v); b.mp = true;
    if (!(add > 0) && !mp) return;
    if (actor === p) { p.hp = Math.min(p.mhp || p.hp, (p.hp || 0) + add); p.mp = Math.min(p.mmp || p.mp, (p.mp || 0) + mp); }
    else if (!actor._downed) { actor.curHp = Math.min(actor.mhp || actor.curHp, (actor.curHp || 0) + add); if (actor.mmp != null) actor.mp = Math.min(actor.mmp, (actor.mp || 0) + mp); }
  }finally{__P.x(__pi)}};
  var hooked = false;
  var hook = function () {var __pi=__P.e(4175);try{
    var C = W.AFK_CARD_COMBAT; if (hooked || !C || typeof C.damage !== 'function') return; hooked = true;
    var o = C.damage;
    C.damage = function (actor, target, amount, opt) {var __pi=__P.e(4174);try{
      var v = o.apply(this, arguments);
      try { if (pending && target === pending && opt && opt.kind === 'dot') { pending = null; afterBurn(actor, target, v); } } catch (e) {}
      return v;
    }finally{__P.x(__pi)}};
  }finally{__P.x(__pi)}};
  hook(); W.addEventListener('load', hook);

  // 小百科：立方：燃燒的說明跟著改
  W.__afkIlluFix = { pain: pain, painRf: W.__afkPainRf, burnDice: DICE, burnIv: 20, afterBurn: afterBurn, harmonyMp: W.__afkClassTweak.harmonyMp };
}finally{__P.x(__pi)}})();
