var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* ============================================================================
 * afk-knight-shock.js — 騎士「衝擊之暈」全範圍版（玩家 2026-10-26 指定）
 *
 * 限定：騎士、已轉生（rebirth > 0）。玩家與傭兵騎士都適用。
 *   ‧主目標照原本一擊（武器骰＋近距離傷害＋近距離爆擊＋技能 +10），之後畫面中其他敵人也各吃一擊：
 *     每個目標各自擲命中、爆擊（走同一套物理公式：近距離傷害、近距離命中、近距離爆擊率、爆擊傷害都算）
 *   ‧力量：每點力量 +1 傷害（主目標與範圍目標都加）
 *   ‧敏捷：暈眩率 = 10% + 敏捷 × 0.5%（最高 60%），暈眩命中加值 = 敏捷 ÷ 10（對抗魔防判定）
 *     主目標原本已擲 10%，再補擲「敏捷那一段」，總機率與範圍目標相同
 *   ‧頭目也能被暈（各自判定抵抗）
 *   ‧場上只有一隻怪（玩家 2026-10-31 01:56；02:50 改數值、歸入隱藏規則）：那隻怪 AC +50、附加黑暗妖精「破壞盔甲」5 秒，
 *     5 秒內牠在暈眩中受到的傷害 +20%（afk-mech1031 的 AC 減益與傷害掛點；開關跟隱藏規則）
 * ========================================================================== */
(function () {
  'use strict';var __pi=__P.e(6130);try{
  var __T = window.AFK_TOGGLES;
  if (__T && __T.register) __T.register({ id: 'knightshock', name: '轉生騎士衝擊之暈打全畫面', desc: '轉生騎士的衝擊之暈打畫面上全部的怪，力量加傷害、敏捷加暈眩率，頭目也會暈', group: '遊戲玩法' });
  if (__T && !__T.enabled('knightshock')) { console.log('[AFK] 外掛開關「轉生騎士衝擊之暈打全畫面」已關閉'); return; }
  var W = window, SK = 'sk_shock_stun';
  var MS = function () {var __pi=__P.e(6109);try{ return (typeof mapState !== 'undefined' && mapState) ? mapState : null; }finally{__P.x(__pi)}};
  var ok = function (p) {var __pi=__P.e(6110);try{ return !!(p && p.cls === 'knight' && p.rebirth > 0); }finally{__P.x(__pi)}};
  var stat = function (p, k) {var __pi=__P.e(6111);try{ return Math.max(0, Math.floor(Number(p && p.d && p.d[k]) || 0)); }finally{__P.x(__pi)}};
  var stunP = function (p) {var __pi=__P.e(6112);try{ var cap = 0.6; try { if (typeof W.__afkSkillUpStunCap === 'function') cap = W.__afkSkillUpStunCap(p); } catch (e) {} return Math.min(cap, 0.1 + stat(p, 'dex') * 0.005); }finally{__P.x(__pi)}};   // 上限 60%；技能強化二 70%（afk-skillup）
  var hitOff = function (p, wpn) {var __pi=__P.e(6113);try{ return Math.floor(stat(p, 'dex') / 10) + ((wpn && wpn.stunHitBonus && !wpn.isBow) ? Math.round(wpn.stunHitBonus / 5) : 0); }finally{__P.x(__pi)}};
  var C = function () { return W.AFK_CARD_COMBAT; };
  var hurt = function (actor, m, v) {var __pi=__P.e(6114);try{
    v = Math.max(1, Math.floor(v));
    var c = C(); if (c) v = c.damage(actor, m, v, { kind: c.physicalKind ? c.physicalKind(actor) : 'phys' });
    m.curHp -= v; if (typeof mobWake === 'function') try { mobWake(m); } catch (e) {}
    return v;
  }finally{__P.x(__pi)}};
  var reap = function () {var __pi=__P.e(6118);try{
    var ms = MS(); if (!ms || typeof killMob !== 'function') return;
    ms.mobs.filter(function (m) {var __pi=__P.e(6115);try{ return m && m.curHp <= 0 && !m._dead; }finally{__P.x(__pi)}}).map(function (m) { return m.uid; }).forEach(function (uid) {var __pi=__P.e(6117);try{
      var i = ms.mobs.findIndex(function (m) {var __pi=__P.e(6116);try{ return m && m.uid === uid && m.curHp <= 0 && !m._dead; }finally{__P.x(__pi)}});
      if (i !== -1) { try { killMob(i); } catch (e) {} }
    }finally{__P.x(__pi)}});
  }finally{__P.x(__pi)}};
  var stun = function (m, p, wpn, chance) {var __pi=__P.e(6119);try{
    if (!m || m._dead || !(m.curHp > 0) || !(Math.random() < chance)) return;
    var sk = DB.skills[SK]; if (typeof applyMobStatus === 'function') applyMobStatus(m, { kind: 'stun', pbase: sk.stun, dur: 6, hitOff: hitOff(p, wpn) }, sk.n);
  }finally{__P.x(__pi)}};
  var clog = function (h) {var __pi=__P.e(6120);try{ try { if (!(state && state.ff) && typeof logCombat === 'function') logCombat(h, 'skill'); } catch (e) {} }finally{__P.x(__pi)}};
  var nm = function (m) {var __pi=__P.e(6121);try{ try { return '<span class="' + getMobColor(m.lv) + '">' + m.n + '</span>'; } catch (e) { return m.n; } }finally{__P.x(__pi)}};

  // strike(m) → {hit, dmg, crit}；actor 是誰就用誰的近距離數值
  var sweep = function (actor, main, wpn, strike) {var __pi=__P.e(6123);try{
    var ms = MS(); if (!ms) return;
    var sk = DB.skills[SK], str = stat(actor, 'str'), p = stunP(actor), extraP = Math.max(0, p - (sk.stunChance || 0.1)), parts = [];
    if (main && main.curHp > 0 && !main._dead) {   // 主目標：補力量傷害與敏捷暈眩率
      if (str > 0) hurt(actor, main, str);
      if (main.curHp > 0) stun(main, actor, wpn, extraP / Math.max(0.0001, 1 - (sk.stunChance || 0.1)));
    }
    ms.mobs.slice().forEach(function (m) {var __pi=__P.e(6122);try{
      if (!m || m === main || m._dead || !(m.curHp > 0)) return;
      var r = strike(m); if (!r || !r.hit) return;
      var v = hurt(actor, m, (r.dmg || 0) + (sk.skillAddDmg || 0) + str);
      parts.push(nm(m) + ' ' + v + (r.crit ? '(爆)' : ''));
      stun(m, actor, wpn, p);
    }finally{__P.x(__pi)}});
    if (parts.length) clog('<span style="font-weight:700;color:#7dd3fc">衝擊之暈</span>的震波擴散到全畫面：' + parts.join('、') + '。');
  }finally{__P.x(__pi)}};

  // ── 單體加成：場上只有一隻怪 ──
  var single = function (main) {var __pi=__P.e(6125);try{
    var ms = MS(); if (!ms || !main) return false;
    var alive = ms.mobs.filter(function (m) {var __pi=__P.e(6124);try{ return m && !m._dead && m.curHp > 0; }finally{__P.x(__pi)}});
    return alive.length === 1 && alive[0] === main && !(W.__afkMech1031 && !W.__afkMech1031.on());
  }finally{__P.x(__pi)}};
  var soloBonus = function (actor, main, hp0) {var __pi=__P.e(6126);try{
    if (!main || main._dead || !(main.curHp > 0)) return;
    if (!(hp0 - main.curHp > 0)) return;   // 這一下沒打中
    if (!main.st && typeof newMobStatus === 'function') main.st = newMobStatus();
    if (main.st) main.st.armorbreak = Math.max(main.st.armorbreak || 0, 50);
    if (typeof W.__afkAcDebuff === 'function') W.__afkAcDebuff(main, 'kshock', 50, 50);
    main._afkKsVuln = ((typeof state !== 'undefined' && state && state.ticks) || 0) + 50;
    clog('<span style="font-weight:700;color:#7dd3fc">衝擊之暈</span>集中在 ' + nm(main) + ' 身上，撕裂了牠的護甲。');
  }finally{__P.x(__pi)}};

  if (typeof W.castSkill === 'function') {
    var oCast = W.castSkill;
    W.castSkill = function (skId) {var __pi=__P.e(6128);try{
      if (skId !== SK || typeof player === 'undefined' || !ok(player)) return oCast.apply(this, arguments);
      var main = typeof getTarget === 'function' ? getTarget() : null, solo = single(main), hp0 = main ? main.curHp : 0;
      var r = oCast.apply(this, arguments);
      try {
        if (r && !player.dead) {
          var wi = player.eq && player.eq.wpn, wpn = wi ? DB.items[wi.id] : null;
          sweep(player, main, wpn, function (m) {var __pi=__P.e(6127);try{ var dice = wpn ? (m.s === 'L' ? wpn.dmgL : wpn.dmgS) : 2; return getPhysicalDmg(dice, m, wpn, null); }finally{__P.x(__pi)}});
          if (solo) soloBonus(player, main, hp0);
          reap();
        }
      } catch (e) { console.warn('[AFK-knight-shock]', e); }
      return r;
    }finally{__P.x(__pi)}};
  }
  if (typeof W.allyCastPhysicalSkill === 'function') {
    var oAlly = W.allyCastPhysicalSkill;
    W.allyCastPhysicalSkill = function (ally, sk) {var __pi=__P.e(6129);try{
      if (!sk || sk !== DB.skills[SK] || !ok(ally)) return oAlly.apply(this, arguments);
      var main = typeof getTarget === 'function' ? getTarget() : null, solo = single(main), hp0 = main ? main.curHp : 0;
      var r = oAlly.apply(this, arguments);
      if (r) {
        var sv = player; player = ally;   // 異常命中以傭兵自己判定（與核心傭兵技能一致）
        try {
          var wi = ally.eq && ally.eq.wpn, wpn = wi ? DB.items[wi.id] : null;
          sweep(ally, main, wpn, function (m) { return allyStrikeRoll(ally, m, {}); });
          if (solo) soloBonus(ally, main, hp0);
        } catch (e) { console.warn('[AFK-knight-shock]', e); }
        finally { player = sv; }
        reap();   // 換回主玩家後才結算擊殺（經驗、掉落歸隊伍）
      }
      return r;
    }finally{__P.x(__pi)}};
  }
  W.AFK_KNIGHT_SHOCK = { stunChance: stunP, single: single, soloBonus: soloBonus };
  console.log('[AFK-knight-shock] 已啟用：轉生騎士的衝擊之暈打全畫面（力量加傷害、敏捷加暈眩率，頭目也會暈）');
}finally{__P.x(__pi)}})();
