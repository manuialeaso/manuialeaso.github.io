var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* ==========================================================================
 * afk-rebirth-rules.js — 轉生後的規則補充與聖衣、魔法武器（玩家 2026-10-24 指定）
 *
 * 轉生後（各角色自己）
 *   ‧傷害型法術的消耗：(技能基礎 MP ＋ SP 超過 50 時再 +50) × 3（玩家 2026-10-24 從 ×5 改 ×3）。例：80 MP → (80+50)×3＝390；
 *     補助、增益、給敵人上狀態的魔法照原價
 *   ‧INT 提供的 SP 不再封頂 33：至少 (INT＋35)÷3（INT 200 → 78）
 *   ‧HP 自然恢復改為每 3 秒一次
 *   ‧治療溢出 → 護盾（上限＝最大 HP 40%；2026-10-31 前 20%），先擋傷害，能防暴斃
 * 敗者榮光（隊長轉生後，全隊光環）
 *   ‧所有武器都有擦傷：本來沒命中的一般攻擊改成擦傷，傷害 50%
 *   ‧屬性抗性滿（免疫）時，原本轉成物理的那份傷害減半，而且這一半改成回復 HP（＝不受傷，反而回血）
 * 聖衣變身：造成的傷害 50% 轉成全隊回復（每 3 秒一次）
 * 魔法武器：發動時 20% 機率傷害加倍
 * 騎士・百般武藝
 *   ‧對每個敵人的第一擊，武器骰改用最大值 ×10 計算（跟神話變身的首擊加成各算各的）
 *   ‧穿雙子座聖衣：改成對每個敵人的前五擊傷害 ×30
 *   ‧穿金牛座聖衣：AC −100、魔防 +100、五屬性抗性 +100、傷害減免 +10
 * 須排在 afk-arts、afk-card-combat、afk-resist、afk-rebirth 之後。
 * ========================================================================== */
(function () {
  'use strict';var __pi=__P.e(8603);try{
  var P = function () {var __pi=__P.e(8547);try{ return (typeof player !== 'undefined' && player && player.cls) ? player : null; }finally{__P.x(__pi)}};
  var tk = function () {var __pi=__P.e(8548);try{ return (typeof state !== 'undefined' && state) ? (state.ticks || 0) : 0; }finally{__P.x(__pi)}};
  var reborn = function (p) { return !!(p && p.rebirth > 0); };
  var isLeader = function (e) {var __pi=__P.e(8549);try{ return e === P() && !(typeof _recomputingAlly !== 'undefined' && _recomputingAlly); }finally{__P.x(__pi)}};
  var hpOf = function (e) {var __pi=__P.e(8550);try{ return isLeader(e) ? e.hp : (e.curHp != null ? e.curHp : e.hp); }finally{__P.x(__pi)}};
  var setHp = function (e, v) {var __pi=__P.e(8551);try{ if (isLeader(e)) e.hp = v; else if (e.curHp != null) e.curHp = v; else e.hp = v; }finally{__P.x(__pi)}};
  var alive = function (e) {var __pi=__P.e(8552);try{ return !!e && !e._downed && !(isLeader(e) && e.dead) && (hpOf(e) || 0) > 0; }finally{__P.x(__pi)}};
  var party = function () {var __pi=__P.e(8554);try{ var p = P(); if (!p) return []; return [p].concat(GiranPartyView.combatAllies(p).filter(function (a) {var __pi=__P.e(8553);try{ return a && !a._downed && (a.curHp || 0) > 0; }finally{__P.x(__pi)}})); }finally{__P.x(__pi)}};
  var zodiacOf = function (e) {var __pi=__P.e(8555);try{ var f = e && e.poly; if (!f || f.cardAscensionTier !== 'samsara' || !(e.buffs && e.buffs.poly > 0)) return null; var m = /^(..座)/.exec(f.n || ''); return m ? m[1] : null; }finally{__P.x(__pi)}};
  var gloryOn = function () { return reborn(P()); };
  var RES5 = ['resFire', 'resWater', 'resWind', 'resEarth', 'resNone'];
  var ELE_KEY = { fire: 'resFire', water: 'resWater', wind: 'resWind', earth: 'resEarth' };

  // ── 護盾 ──
  var shieldCap = function (e) {var __pi=__P.e(8556);try{ return Math.floor((Number(e.mhp) || 0) * 0.4); }finally{__P.x(__pi)}};   // 溢補護盾上限：最大 HP 40%（玩家 2026-10-31 00:47；原本 20%）
  var addShield = function (e, over) {var __pi=__P.e(8557);try{
    if (!e || !(over > 0)) return;   // 11-18（Ping）：所有角色的治療都可以溢補（原本限轉生）
    try { if (typeof window.__afkShieldMult === 'function') over = over * (Number(window.__afkShieldMult(e)) || 1); } catch (x) {}   // 標籤卡「溢補護盾量 +%」
    e._afkShield = Math.min(shieldCap(e), (Number(e._afkShield) || 0) + Math.floor(over));
  }finally{__P.x(__pi)}};
  var healWithShield = function (e, v) {var __pi=__P.e(8558);try{   // 回血；溢出的部分變護盾
    if (!e || !(v > 0) || !alive(e)) return;
    var h = hpOf(e) || 0, mx = Number(e.mhp) || h, nv = h + Math.floor(v);
    if (nv > mx) { addShield(e, nv - mx); nv = mx; }
    setHp(e, nv);
  }finally{__P.x(__pi)}};
  var anyShield = function () {var __pi=__P.e(8559);try{ return party().some(function (e) { return (e._afkShield || 0) > 0; }); }finally{__P.x(__pi)}};
  // 治療魔法：先記下目標溢出量
  if (typeof window.rollHealingSpell === 'function') {
    var oRHS = window.rollHealingSpell;
    window.rollHealingSpell = function (sk, dStats, caster, target) {var __pi=__P.e(8560);try{
      var v = oRHS.apply(this, arguments);
      try { if (target && v > 0) { var h = hpOf(target) || 0, mx = Number(target.mhp) || h; if (h + v > mx) addShield(target, h + v - mx); } } catch (e) {}
      return v;
    }finally{__P.x(__pi)}};
  }
  // 藥水
  if (typeof window.potionHealBase === 'function') {
    var oPHB = window.potionHealBase;
    window.potionHealBase = function (d, owner) {var __pi=__P.e(8561);try{
      var v = oPHB.apply(this, arguments);
      try { if (owner && v > 0) { var h = hpOf(owner) || 0, mx = Number(owner.mhp) || h; if (h + v > mx) addShield(owner, h + v - mx); } } catch (e) {}
      return v;
    }finally{__P.x(__pi)}};
  }

  // 11-18（Ping）：其他治療（全體治癒的持續回復、隊伍補血等走 _supHeal 的）也溢補
  if (typeof window._supHeal === 'function' && !window._supHeal.__afkOH) {
    var oSup = window._supHeal;
    var fSup = function (m, amt) {var __pi=__P.e(8562);try{
      try { if (m && amt > 0) { var h = hpOf(m) || 0, mx = Number(m.mhp) || h; if (h + amt > mx) addShield(m, h + amt - mx); } } catch (e) {}
      return oSup.apply(this, arguments);
    }finally{__P.x(__pi)}};
    fSup.__afkOH = true; window._supHeal = fSup; try { (0, eval)('_supHeal = window._supHeal'); } catch (e) {}
  }
  // 11-18（Ping）：溢補護盾顯示在血條上（跟怪物護盾一樣：藍條＋剩餘量）
  var shCss = function () {var __pi=__P.e(8563);try{
    if (document.getElementById('afk-psh-css')) return;
    var st = document.createElement('style'); st.id = 'afk-psh-css';
    st.textContent = '.afk-psh{position:absolute;left:0;bottom:0;height:3px;background:#60a5fa;box-shadow:0 0 4px #60a5fa;pointer-events:none;z-index:3}';
    document.head.appendChild(st);
  }finally{__P.x(__pi)}};
  var fmtK = function (n) {var __pi=__P.e(8564);try{ n = Math.ceil(n); return n >= 1e8 ? (Math.round(n / 1e7) / 10) + '億' : n >= 1e4 ? (Math.round(n / 1e3) / 10) + '萬' : n.toLocaleString(); }finally{__P.x(__pi)}};
  // 藍線畫在 HP 條底部；數字接在 HP 文字後面（「13529/13529 🛡5,411」），不蓋住原本的字
  var paintOne = function (barId, e) {var __pi=__P.e(8565);try{
    var fill = document.getElementById(barId); if (!fill || !fill.parentNode) return;
    var box = fill.parentNode, sh = Math.max(0, Number(e && e._afkShield) || 0);
    var bar = box._afkPsh && box._afkPsh.parentNode === box ? box._afkPsh : null;   // 11-19 效能：不再每次 querySelector／getComputedStyle（原本佔戰鬥 tick 約 10%）
    if (!(sh > 0)) { if (bar) { bar.remove(); box._afkPsh = null; box._afkPshW = null; } return; }
    if (!box._afkPshPos) { box._afkPshPos = 1; if (getComputedStyle(box).position === 'static') box.style.position = 'relative'; }
    if (!bar) { bar = document.createElement('div'); bar.className = 'afk-psh'; box.appendChild(bar); box._afkPsh = bar; box._afkPshW = null; }
    var w = Math.round(Math.min(100, sh / Math.max(1, Number(e.mhp) || 1) * 100) * 10) / 10;
    if (box._afkPshW !== w) { box._afkPshW = w; bar.style.width = w + '%'; }
    var tt = Math.ceil(sh); if (box._afkPshT !== tt) { box._afkPshT = tt; box.title = '溢補護盾 ' + tt.toLocaleString() + '（受傷時先扣護盾，最多最大 HP 的 40%）'; }
  }finally{__P.x(__pi)}};
  var tagTxt = function (id, e) {var __pi=__P.e(8566);try{
    var t = document.getElementById(id); if (!t) return;
    var sh = Math.max(0, Number(e && e._afkShield) || 0), base = String(t.textContent || '').replace(/\s*🛡.*$/, '');
    var want = sh > 0 ? base + ' 🛡' + fmtK(sh) : base;
    if (t.textContent !== want) t.textContent = want;
  }finally{__P.x(__pi)}};
  var lastPaint = 0;
  var paintAll = function () {var __pi=__P.e(8568);try{
    var p = P(); if (!p) return; shCss();
    var nowMs = Date.now(); if (nowMs - lastPaint < 250) return; lastPaint = nowMs;   // 11-19 效能：護盾條最多每 0.25 秒畫一次（隊伍面板每刻重建時原本每次都重算樣式）
    paintOne('bar-hp', p); paintOne('mv-hp-fill', p); tagTxt('txt-hp', p); tagTxt('mv-hp-txt', p);
    if (window.GiranPanels?.nativeSquadHidden()) return;
    (p.allies || []).forEach(function (a) {var __pi=__P.e(8567);try{ if (a && a._slot != null) { paintOne('squad-hp-' + a._slot, a); tagTxt('squad-hp-txt-' + a._slot, a); } }finally{__P.x(__pi)}});
  }finally{__P.x(__pi)}};
  ['_updateUIImpl', 'renderSquadPanel'].forEach(function (nm) {var __pi=__P.e(8570);try{
    var o = window[nm]; if (typeof o !== 'function' || o.__afkOH) return;
    var f = function () {var __pi=__P.e(8569);try{ var r = o.apply(this, arguments); try { paintAll(); } catch (e) {} return r; }finally{__P.x(__pi)}};
    f.__afkOH = true; window[nm] = f; try { (0, eval)(nm + ' = window.' + nm); } catch (e) {}
  }finally{__P.x(__pi)}});
  setInterval(function () { try { paintAll(); } catch (e) {} }, 500);

  // 11-18（Ping 11:07）：直接扣 HP 的效果要先扣護盾時用這個（一般怪死亡的爆炸、死亡的代價）；王的死亡效果是真實傷害，不經過這裡、護盾無效
  window.__afkShieldEat = function (e, dmg) {var __pi=__P.e(8571);try{
    try { var sh = e ? Number(e._afkShield) || 0 : 0; if (sh > 0 && dmg > 0) { var a = Math.min(Math.floor(sh), Math.floor(dmg)); e._afkShield = sh - a; return dmg - a; } } catch (x) {}
    return dmg;
  }finally{__P.x(__pi)}};
  // 11-18（Ping）：有護盾要先扣護盾——包在所有受傷外掛的最外層（頁面載入完才包），你和傭兵都一樣
  var absorbLast = function () {var __pi=__P.e(8573);try{
    var o = window.__afkTaken; if (typeof o !== 'function' || o.__afkShieldLast) return;
    var f = function (ent, dmg, mob, kind) {var __pi=__P.e(8572);try{
      var v = o.apply(this, arguments);
      try {
        var sh = ent ? Number(ent._afkShield) || 0 : 0;
        if (sh > 0 && v > 0) { var a = Math.min(Math.floor(sh), Math.floor(v)); ent._afkShield = sh - a; v = v - a; }
      } catch (e) {}
      return v;
    }finally{__P.x(__pi)}};
    f.__afkShieldLast = true; window.__afkTaken = f;
  }finally{__P.x(__pi)}};
  try { window.addEventListener('load', function () {var __pi=__P.e(8574);try{ setTimeout(absorbLast, 0); setTimeout(absorbLast, 3000); }finally{__P.x(__pi)}}); } catch (e) {}
  setInterval(function () {var __pi=__P.e(8575);try{ var o = window.__afkTaken; if (typeof o === 'function' && !o.__afkShieldLast) absorbLast(); }finally{__P.x(__pi)}}, 5000);   // 之後有外掛再包一層時，重新包到最外面

  // ── 受到傷害：護盾吸收、敗者榮光的免疫轉回血 ──
  var depth = 0, pend = false;
  var snapParty = function () {var __pi=__P.e(8576);try{ return party().map(function (e) { return [e, hpOf(e) || 0]; }); }finally{__P.x(__pi)}};
  // 敗者榮光×滿抗：原本「物理 P 減半再改回血」＝補回損失的 1.5 倍（淨 +0.5P）。
  //   2026-11-04 滿抗改成「受 50%、回 10%」（afk-resist CONV）：損失＝P×(0.5−0.1)，受到的 0.5P 改回血＋原本的 0.1P → 補回損失的 1＋0.6/0.4＝2.5 倍（淨 +0.6P）
  var gloryX = function () {var __pi=__P.e(8577);try{ var F = window.__afkResFull, c = F && F.CONV; if (!c || !(F.on && F.on()) || !(c.take > c.heal)) return 1.5; return 1 + (c.take + c.heal) / (c.take - c.heal); }finally{__P.x(__pi)}};
  var resOf = function (e, ele) {var __pi=__P.e(8578);try{ var k = ELE_KEY[ele]; return k && e.d ? Number(e.d[k]) || 0 : 0; }finally{__P.x(__pi)}};
  var settle = function (snap, mob) {var __pi=__P.e(8580);try{
    var glory = gloryOn(), ele = mob && mob.e && mob.e !== 'none' ? mob.e : null;
    snap.forEach(function (row) {var __pi=__P.e(8579);try{
      var e = row[0], lost = row[1] - (hpOf(e) || 0); if (!(lost > 0)) return;
      var back = 0;
      if (glory && ele && resOf(e, ele) >= 1000) back = Math.floor(lost * gloryX());     // 轉成物理後受到的那份改成回血
      else { var sh = Number(e._afkShield) || 0; if (sh > 0) { var use = Math.min(sh, lost); e._afkShield = sh - use; back = use; } }
      if (!(back > 0)) return;
      var nv = Math.min(Number(e.mhp) || Infinity, (hpOf(e) || 0) + back);
      setHp(e, nv);
      if (!isLeader(e) && nv > 0 && e._downed) { e._downed = false; e._reviveCd = 0; }
    }finally{__P.x(__pi)}});
    var p = P();
    if (pend) { pend = false; if (p && p.hp <= 0 && !p.dead) window.killPlayer(); }
  }finally{__P.x(__pi)}};
  var needed = function () { return gloryOn() || anyShield(); };
  var wrapTaken = function (name) {var __pi=__P.e(8582);try{
    var o = window[name]; if (typeof o !== 'function') return;
    window[name] = function (mob) {var __pi=__P.e(8581);try{
      if (depth > 0 || !P() || !needed()) return o.apply(this, arguments);
      var snap = snapParty(), r; depth++; pend = false;
      try { r = o.apply(this, arguments); }
      finally { depth--; try { settle(snap, mob); } catch (e) { if (pend) { pend = false; window.killPlayer(); } } }
      return r;
    }finally{__P.x(__pi)}};
  }finally{__P.x(__pi)}};
  ['enemyPhysicalAttack', 'enemyAttackAlly', 'applyMobMagic', 'applyMobMagicToAlly', 'reflectWallOnDamage'].forEach(wrapTaken);
  if (typeof window.killPlayer === 'function') {
    var oKill = window.killPlayer;
    window.killPlayer = function () {var __pi=__P.e(8583);try{
      try { var p = P(); if (p && !p.dead && depth > 0 && needed()) { pend = true; return; } } catch (e) {}
      return oKill.apply(this, arguments);
    }finally{__P.x(__pi)}};
  }

  // ── 血壁空間反彈：傷害減半，一次最多最大 HP 30% ──
  var REFLECT_CAP = 0.3;
  if (typeof window.reflectWallOnDamage === 'function') {
    var oRW = window.reflectWallOnDamage;
    window.reflectWallOnDamage = function (mob, dmg) {var __pi=__P.e(8584);try{
      var a = Array.prototype.slice.call(arguments);
      try { var w = mob && mob._reflectWall; if (w && !w.block && tk() <= (w.until || 0) && dmg > 0) a[1] = Math.max(1, Math.floor(dmg * 0.5)); } catch (e) {}
      // 11-02 02:56（玩家：死亡騎士的血壁空間會讓裝備好的角色暴斃）：一次反彈最多受害者最大 HP 的 30%（經典模式不變）
      try {
        var who = a[3] || (typeof player !== 'undefined' ? player : null), mh = who && Number(who.mhp);
        var w2 = mob && mob._reflectWall;
        if (w2 && !w2.block && mh > 0 && a[1] > 0 && !(typeof player !== 'undefined' && player && player.classicMode)) a[1] = Math.max(1, Math.min(a[1], Math.floor(mh * REFLECT_CAP)));
      } catch (e) {}
      return oRW.apply(this, a);
    }finally{__P.x(__pi)}};
  }

  // ── 敗者榮光：沒命中改擦傷 ──
  if (typeof window.getPhysicalDmg === 'function') {
    var oPD = window.getPhysicalDmg;
    window.getPhysicalDmg = function () {var __pi=__P.e(8585);try{
      var res = oPD.apply(this, arguments);
      try {
        if (res && !res.hit && gloryOn() && !arguments[10]) {
          var a = Array.prototype.slice.call(arguments); a[9] = true; res = oPD.apply(this, a);
        }
      } catch (e) {}
      return res;
    }finally{__P.x(__pi)}};
  }
  if (typeof window.allyStrikeRoll === 'function') {
    var oASR = window.allyStrikeRoll;
    window.allyStrikeRoll = function (ally, t, opts) {var __pi=__P.e(8586);try{
      var res = oASR.apply(this, arguments);
      try {
        if (res && !res.hit && gloryOn()) {
          var r2 = oASR.call(this, ally, t, Object.assign({}, opts || {}, { forceHit: true, noHeavy: true }));
          if (r2 && r2.hit) { r2.dmg = Math.max(1, Math.floor(r2.dmg * 0.5)); r2.crit = false; r2.graze = true; res = r2; }
        }
      } catch (e) {}
      return res;
    }finally{__P.x(__pi)}};
  }

  // 傷害型法術：把技能表的 MP 換成帶標記的數字（算術照常），讓 getMpCost 認得出來；補助、減益魔法不帶標記
  var isDmgSpell = function (sk) {var __pi=__P.e(8587);try{ return !!(sk && sk.type === 'atk' && sk.dmgType === 'magic' && (sk.dmgDice || sk.multiDmg || sk.dmg || sk.valDice || sk.fixedDmg || sk.dmgPct)); }finally{__P.x(__pi)}};
  try { Object.keys(DB.skills).forEach(function (k) {var __pi=__P.e(8588);try{ var sk = DB.skills[k]; if (isDmgSpell(sk) && Number(sk.mp) > 0 && !(sk.mp && sk.mp._afkDmg)) { var o = Object(Number(sk.mp)); o._afkDmg = true; sk.mp = o; } }finally{__P.x(__pi)}}); } catch (e) {}
  // ── 轉生面板：魔法消耗、SP、回血間隔；金牛座聖衣的騎士 ──
  if (typeof window.recomputeStats === 'function') {
    var oRe = window.recomputeStats;
    window.recomputeStats = function () {var __pi=__P.e(8590);try{
      var r = oRe.apply(this, arguments);
      try {
        var p = P(); if (!p || !p.d || !reborn(p)) return r;
        var d = p.d;
        var floorSp = Math.floor(((Number(d.int) || 0) + 35) / 3);
        if ((Number(d.intSp) || 0) < floorSp) d.intSp = floorSp;
        var og = d.getMpCost;
        if (typeof og === 'function' && !og._afkReborn) {
          var w = function (mp, tier) {var __pi=__P.e(8589);try{
            var b = Number(mp) || 0; if (!(b > 0) || !(mp && mp._afkDmg)) return og.apply(this, arguments);   // 只有傷害型法術才算
            var sp = (Number(d.intSp) || 0) + (Number(d.itemSp) || 0);
            return Math.round(og.call(this, b + (sp > 50 ? 50 : 0), tier) * 3);
          }finally{__P.x(__pi)}};
          w._afkReborn = true; d.getMpCost = w;
        }
        d.hpRegenFaster = Math.max(Number(d.hpRegenFaster) || 0, 13);   // 16 秒 − 13 秒＝每 3 秒
        if (p.cls === 'knight' && p.rebirthArt === 'w_arms' && zodiacOf(p) === '金牛座') {
          d.ac = (Number(d.ac) || 0) - 100; d.mr = (Number(d.mr) || 0) + 100; d.dr = (Number(d.dr) || 0) + 10;
          RES5.forEach(function (k) { d[k] = (Number(d[k]) || 0) + 100; });
        }
      } catch (e) {}
      return r;
    }finally{__P.x(__pi)}};
  }

  // ── 造成傷害（變身卡結算口）：百般武藝首擊、魔法武器加倍、聖衣補血、敵對血盟的爆發量 ──
  var wpnDouble = false;
  if (typeof window.weaponSpellProc === 'function') {
    var oWSP = window.weaponSpellProc;
    window.weaponSpellProc = function () {var __pi=__P.e(8591);try{
      var prev = wpnDouble; wpnDouble = Math.random() < 0.2;
      try { return oWSP.apply(this, arguments); } finally { wpnDouble = prev; }
    }finally{__P.x(__pi)}};
  }
  var firsts = typeof WeakMap === 'function' ? new WeakMap() : null;
  var hitCount = function (actor, target) {var __pi=__P.e(8592);try{
    if (!firsts || !actor || !target || typeof target !== 'object') return 99;
    var m = firsts.get(actor); if (!m) { m = new WeakMap(); firsts.set(actor, m); }
    var c = m.get(target) || 0; m.set(target, c + 1); return c;
  }finally{__P.x(__pi)}};
  var diceMax = function (e) {var __pi=__P.e(8593);try{ var it = e && e.eq && e.eq.wpn, d = it && DB.items[it.id]; return d ? Math.max(Number(d.dmgS) || 0, Number(d.dmgL) || 0) : 0; }finally{__P.x(__pi)}};
  var cardExtra = 0;   // 這一擊裡「變身卡系統」多加的傷害（敵對血盟換算強度時扣掉）
  var C = window.AFK_CARD_COMBAT;
  if (C && typeof C.damage === 'function') {
    var oD = C.damage;
    C.damage = function (actor, target, amount, opt) {var __pi=__P.e(8594);try{
      opt = opt || {};
      try {
        if (amount > 0 && actor && target && !opt.dotCapped && !opt.inherited) {
          if (actor.cls === 'knight' && reborn(actor) && actor.rebirthArt === 'w_arms') {
            var c = hitCount(actor, target);
            if (zodiacOf(actor) === '雙子座') { if (c < 5) amount = amount * 30; }
            else if (c === 0) { var mx = diceMax(actor); if (mx > 0) amount = amount + mx * 10 - Math.ceil(mx / 2); }
          }
          if (wpnDouble && actor === P()) amount = amount * 2;
        }
      } catch (e) {}
      var r = oD.call(this, actor, target, amount, opt);
      try {
        if (actor === P() && r > amount) cardExtra += r - amount;
        if (r > 0 && actor && zodiacOf(actor) && tk() >= (actor._afkClothHealAt || 0)) {
          actor._afkClothHealAt = tk() + 30;
          var v = Math.floor(r * 0.5);
          party().forEach(function (e) { healWithShield(e, v); });
        }
      } catch (e) {}
      return r;
    }finally{__P.x(__pi)}};
  }
  window.__afkCardExtra = { take: function () {var __pi=__P.e(8595);try{ var v = cardExtra; cardExtra = 0; return v; }finally{__P.x(__pi)}}, reset: function () { cardExtra = 0; } };

  // ── 妖精・污濁之水（玩家 2026-10-24）：中了污濁之水的頭目，同時染上全部魔法系負面狀態 ──
  //   緩速術、木乃伊的詛咒（石化）、壞物術、疾病術、弱化術、闇盲咒術、魔法消除、魔法封印；持續時間照各自的法術
  var FOUL = [['slow', 'sk_slow'], ['stone', 'sk_mummy_curse'], ['broken', 'sk_break'], ['disease', 'sk_disease'], ['weaken', 'sk_weaken'], ['blind', 'sk_dark_blind'], ['mrhalf', 'sk_elf_magicerase'], ['vacuum', 'sk_seal']];
  var foulSnap = function () {var __pi=__P.e(8597);try{ var ms = (typeof mapState !== 'undefined' && mapState.mobs) || []; return ms.map(function (m) {var __pi=__P.e(8596);try{ return m && m.st ? (m.st.muddywater || 0) : 0; }finally{__P.x(__pi)}}); }finally{__P.x(__pi)}};
  var foulApply = function (before) {var __pi=__P.e(8600);try{
    var ms = (typeof mapState !== 'undefined' && mapState.mobs) || [], base = (DB.skills.sk_elf_muddywater && DB.skills.sk_elf_muddywater.status && DB.skills.sk_elf_muddywater.status.dur) || 32;
    ms.forEach(function (m, i) {var __pi=__P.e(8599);try{
      if (!m || !m.st || m._dead || !((m.st.muddywater || 0) > (before[i] || 0))) return;
      // 玩家 2026-10-26：附帶的八種負面狀態與污濁之水同樣持續（15 秒）
      FOUL.forEach(function (x) {var __pi=__P.e(8598);try{
        var sk = DB.skills[x[1]], st = sk && sk.status; if (!st) return;
        var v = m.st.muddywater; if ((m.st[x[0]] || 0) < v) m.st[x[0]] = v;
        if (x[0] === 'blind' && st.hit) m.st.blindVal = Math.max(m.st.blindVal || 0, st.hit);
      }finally{__P.x(__pi)}});
      try { if (typeof logCombat === 'function' && !(typeof state !== 'undefined' && state.ff)) logCombat('<span class="font-bold" style="color:#7dd3fc;">【污濁之水】</span>濁流滲進 ' + m.n + ' 的每一道傷口——緩速、石化、損壞、疾病、弱化、目盲、魔抗減半、魔法封印一併纏上。', 'magic'); } catch (e) {}
    }finally{__P.x(__pi)}});
  }finally{__P.x(__pi)}};
  ['castSkill', 'allyCastMagic'].forEach(function (fn) {var __pi=__P.e(8602);try{
    var o = window[fn]; if (typeof o !== 'function') return;
    window[fn] = function () {var __pi=__P.e(8601);try{
      var skId = fn === 'castSkill' ? arguments[0] : (arguments[1] && (arguments[1].id || arguments[1]));
      var isFoul = skId === 'sk_elf_muddywater' || (arguments[1] && arguments[1] === DB.skills.sk_elf_muddywater);
      if (!isFoul) return o.apply(this, arguments);
      var b = foulSnap(), r = o.apply(this, arguments);
      try { foulApply(b); } catch (e) {}
      return r;
    }finally{__P.x(__pi)}};
  }finally{__P.x(__pi)}});

  window.__afkRebirthRules = { addShield: addShield, healWithShield: healWithShield, gloryOn: gloryOn, zodiacOf: zodiacOf, shieldCap: shieldCap, foulApply: foulApply, FOUL: FOUL };
  console.log('[AFK-rebirth-rules] 已啟用：轉生魔法消耗與 SP、溢補護盾、敗者榮光、聖衣補血、魔法武器加倍、萬兵之道首擊');
}finally{__P.x(__pi)}})();
