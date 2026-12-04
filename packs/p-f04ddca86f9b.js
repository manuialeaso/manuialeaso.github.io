/* 合併檔（發版時自動產生，原始檔在各自的 .js）：afk-paragon2.js, afk-paragon10k.js, afk-clancrest.js, afk-limitbreak.js, afk-talent2.js, afk-enemyx.js, afk-talent3.js, afk-talent4.js, afk-bloodline.js, afk-nemesis.js, afk-abnforce.js, afk-allygear.js, afk-raid.js */
;try{/*@ afk-paragon2.js */
/* ============================================================================
 * afk-paragon2.js — 巔峰 1000／2000 等的新能力（Ping 2026-11-13 03:42；設計稿 docs/limit-break-design.md 第二節）
 *
 *   點數表在 merged/growth-core（paragon.spread…leech，need＝開放等級）；這裡只做效果，只有你自己（巔峰本來就只有玩家）。
 *   造成的傷害（AFK_CARD_COMBAT.damage，攻擊者是你）：
 *     對負面狀態／對流血中毒／對屬性弱點／對頭目：條件成立的相加 → ×(1＋合計)；再 ×(1＋最終傷害)
 *     傷害轉換 HP：結算後回復那一下的 x%
 *     傷害擴散：主目標那一下的 x% 打到其他每一隻（LineageGrowth.secondaryHit：吃目標的防禦，不觸發特效，不再擴散；持續傷害不擴散）
 *   受到的傷害：頭目減傷走 __afkTakenMods（跟其他百分比減傷一起算 75% 上限）；最終減傷在 __afkTaken 全部算完後另外 ×(1－x)
 *   六項能力：__afkAttrBoost（在能力換算之前加）；爆擊傷害：__afkMaxAdd 加到近／遠／法術爆擊傷害
 *   施法冷卻（Ⅰ＋Ⅱ，最多 10%）：getAutoCastInterval（一般技能）、流派技能（class-combat 讀 __afkCdrMult）；大絕不算
 *   追擊：playerAttack 結束後 x% 機率再打一次（追擊那一下不會再追擊）
 *   限界解放提升：W.__afkLimitBreakBoost（afk-limitbreak 讀）
 *   巔峰 3000（Ping 11-15）：異常狀態持續時間、異常狀態抵抗機率、造成的傷害、最終傷害 Ⅱ；寵物・召喚物・守衛的受到的傷害、造成的傷害、追擊、施放第二次法術、最終減傷
 *   巔峰 4000：受到的傷害、抗暴（敵人爆擊率 −百分點）、受到的重擊傷害、受到的爆擊傷害、最終減傷 Ⅱ、施法冷卻 Ⅲ（三項冷卻合計最多 15%）；
 *     寵物・召喚物・守衛的重擊、爆擊、抗暴三項：afk-enemyx 讀（11-15 起敵人也會對牠們爆擊、重擊）
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'paragon2', name: '巔峰新能力', group: '遊戲玩法', desc: '巔峰 1000 等、2000 等開放的新能力（擴散、對頭目、冷卻、追擊、最終傷害…）' });
  if (T && !T.enabled('paragon2')) return;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var N = function (x) { return Number(x) || 0; };
  var G = function () { return W.LineageGrowth; };
  var pct = function (p, k) { try { return p && p === P() && !p.classicMode && G() ? N(G().pct(p, k)) : 0; } catch (e) { return 0; } };
  var ticks = function () { return (typeof state !== 'undefined' && state) ? N(state.ticks) : 0; };

  var cc = function (t) { var L = W.LineageClassCombat; return L && typeof L.mobState === 'function' ? L.mobState(t) : null; };
  var hasDebuff = function (t) {
    var s = t && t.st; if (s) for (var k in s) { if (k === 'poisonTick' || k === 'poisonDmg' || k === 'poisonStacks' || k === 'poisonUnit' || k === 'blindVal') continue; if (N(s[k]) > 0) return true; }
    if (t && t.bleeds && t.bleeds.length) return true;
    try { var M = cc(t); if (M && M.debuffs) for (var k2 in M.debuffs) { var d2 = M.debuffs[k2]; if (d2 && N(d2.until) > Date.now()) return true; } } catch (e) {}
    return false;
  };
  var hasDot = function (t) { return !!(t && ((t.st && N(t.st.poison) > 0) || (t.bleeds && t.bleeds.length))); };
  var hasWeak = function (p, t) {
    if (!t) return false;
    if (N(t._fireVulnUntil) > ticks() || t._afkMagicRift) return true;
    try { var M = cc(t); if (M && M.debuffs) for (var k2 in M.debuffs) { var d2 = M.debuffs[k2]; if (d2 && N(d2.until) > Date.now() && /^(eleRes|eleVuln)/.test(String(d2.key))) return true; } } catch (e) {}
    try { var w = p.eq && p.eq.wpn, d = w && DB.items[w.id], e = typeof getWpnEle === 'function' ? getWpnEle(w, d, p) : null; if (e && typeof elementCounterMult === 'function' && elementCounterMult(e, t.e) > 1) return true; } catch (e) {}
    return false;
  };

  // ── 造成的傷害 ──
  var spreading = false;
  var hookDamage = function () {
    var C = W.AFK_CARD_COMBAT; if (!C || typeof C.damage !== 'function' || C.__afkP2) return;
    var o = C.damage;
    C.damage = function (actor, target, amount, opt) {
      var r = o.apply(this, arguments);
      try {
        var p = P(); if (!(r > 0) || !p || actor !== p || p.classicMode || !target) return r;
        var add = 0, x;
        if ((x = pct(p, 'debuff')) && hasDebuff(target)) add += x;
        if ((x = pct(p, 'dot')) && hasDot(target)) add += x;
        if ((x = pct(p, 'weak')) && hasWeak(p, target)) add += x;
        if ((x = pct(p, 'boss')) && target.boss) add += x;
        add += pct(p, 'dmgAll');   // 巔峰 3000：造成的傷害
        var m = (1 + add / 100) * (1 + pct(p, 'finalDmg') / 100) * (1 + pct(p, 'finalDmg2') / 100);
        if (m !== 1) r = Math.max(1, Math.floor(r * m));
        if ((x = pct(p, 'leech')) && !p.dead && N(p.mhp) > 0) p.hp = Math.min(N(p.mhp), N(p.hp) + Math.floor(r * x / 100));
        var kind = (opt && opt.kind) || '';
        if (!spreading && kind !== 'dot' && (x = pct(p, 'spread')) && G() && typeof G().secondaryHit === 'function' && typeof mapState !== 'undefined') {
          var amt = Math.floor(r * x / 100);
          if (amt > 0) {
            spreading = true;
            try { (mapState.mobs || []).slice().forEach(function (m2) { if (m2 && m2 !== target && m2.curHp > 0 && !m2._dead) G().secondaryHit(p, m2, amt, kind === 'magic' ? 'magic' : 'phys'); }); }
            finally { spreading = false; }
          }
        }
      } catch (e) {}
      return r;
    };
    C.__afkP2 = true;
  };
  hookDamage(); W.addEventListener('load', hookDamage);

  // ── 受到的傷害 ──
  (W.__afkTakenMods = W.__afkTakenMods || []).push(function (ent, mob) { var p = P(); return (ent && ent === p && mob && mob.boss) ? 1 - pct(p, 'bossDef') / 100 : 1; });
  (W.__afkTakenMods = W.__afkTakenMods || []).push(function (ent) { var p = P(); return (ent && ent === p) ? 1 - pct(p, 'dmgTaken') / 100 : 1; });   // 巔峰 4000：受到的傷害
  var hookTaken = function () {
    var o = W.__afkTaken; if (typeof o !== 'function' || W.__afkP2Taken) return; W.__afkP2Taken = true;
    W.__afkTaken = function (ent) { var v = o.apply(this, arguments); try { var p = P(), x; if (v > 0 && ent === p && (x = pct(p, 'finalDef') + pct(p, 'finalDef2'))) v = Math.max(0, Math.floor(v * (1 - pct(p, 'finalDef') / 100) * (1 - pct(p, 'finalDef2') / 100))); } catch (e) {} return v; };
  };
  hookTaken(); W.addEventListener('load', hookTaken);

  // ── 六項能力、爆擊傷害 ──
  var oAttr = W.__afkAttrBoost;
  W.__afkAttrBoost = function (actor, d) {
    var r = oAttr ? oAttr.apply(this, arguments) : undefined;
    try { var x = pct(actor, 'stats'); if (x && d) ['str', 'dex', 'int', 'wis', 'con', 'cha'].forEach(function (k) { d[k] = N(d[k]) + x; }); } catch (e) {}
    return r;
  };
  if (W.__afkMaxAdd && W.__afkMaxAdd.add) W.__afkMaxAdd.add(function (p) { var x = pct(p, 'critDmg'); if (!x || !p.d) return; ['melee', 'ranged', 'magic'].forEach(function (k) { p.d[k + 'CritDmg'] = N(p.d[k + 'CritDmg']) + x; }); });
  // 巔峰 4000：抗暴、受到的重擊傷害、受到的爆擊傷害（afk-enemyx 讀）
  W.__afkMinionCritRateDef = function () { var p = P(); return p ? pct(p, 'minAntiCrit') : 0; };
  W.__afkMinionCritDef = function () { var p = P(); return p ? pct(p, 'minCritDef') : 0; };
  W.__afkMinionHeavyDef = function () { var p = P(); return p ? pct(p, 'minHeavyDef') : 0; };
  var oCR = W.__afkEnemyCritRateDef; W.__afkEnemyCritRateDef = function (ent) { var v = typeof oCR === 'function' ? N(oCR(ent)) : 0; return ent && ent === P() ? v + pct(ent, 'antiCrit') : v; };
  var oHV = W.__afkEnemyHeavyDef; W.__afkEnemyHeavyDef = function (ent) { var v = typeof oHV === 'function' ? N(oHV(ent)) : 0; return ent && ent === P() ? v + pct(ent, 'heavyDef') : v; };
  var oCD = W.__afkEnemyCritDef; W.__afkEnemyCritDef = function (ent) { var v = typeof oCD === 'function' ? N(oCD(ent)) : 0; return ent && ent === P() ? v + pct(ent, 'critDef') : v; };

  // ── 施法冷卻 ──
  var cdrMult = function (p) { var x = Math.min(15, pct(p, 'cdr1') + pct(p, 'cdr2') + pct(p, 'cdr3')); return 1 - x / 100; };   // 11-15：加施法冷卻 Ⅲ，合計上限 10% → 15%
  W.__afkCdrMult = function (p, sk) { if (sk && sk.type === '大絕') return 1; return cdrMult(p); };
  if (typeof W.getAutoCastInterval === 'function' && !W.getAutoCastInterval.__afkP2) {
    var oCast = W.getAutoCastInterval;
    var fCast = function (actor) { var v = oCast.apply(this, arguments); try { if (actor === P() && v > 0) { var m = cdrMult(actor); if (m < 1) v = v * m; } } catch (e) {} return v; };
    fCast.__afkP2 = true; W.getAutoCastInterval = fCast;
  }

  // ── 追擊 ──
  var chasing = false;
  if (typeof W.playerAttack === 'function' && !W.playerAttack.__afkP2) {
    var oAtk = W.playerAttack;
    var fAtk = function () {
      var r = oAtk.apply(this, arguments);
      try { var p = P(), x; if (!W.__afkChasing && p && !p.dead && (x = pct(p, 'chase')) && Math.random() * 100 < x) { W.__afkChasing = true; try { oAtk.apply(this, arguments); } finally { W.__afkChasing = false; } } } catch (e) { W.__afkChasing = false; }
      return r;
    };
    fAtk.__afkP2 = true; W.playerAttack = fAtk;
  }

  // ── 巔峰 3000：異常狀態持續時間（你打在怪物身上的）、異常狀態抵抗機率 ──
  if (typeof W.applyMobStatus === 'function' && !W.applyMobStatus.__afkP2) {
    var oAms = W.applyMobStatus;
    var fAms = function (m, st2) { try { var p = P(), x = p && pct(p, 'abnDur'); if (x && st2 && typeof st2 === 'object' && N(st2.dur) > 0) arguments[1] = Object.assign({}, st2, { dur: st2.dur * (1 + x / 100) }); } catch (e) {} return oAms.apply(this, arguments); };
    fAms.__afkP2 = true; W.applyMobStatus = fAms;
  }
  if (typeof W.playerStatusResisted === 'function' && !W.playerStatusResisted.__afkP2) {
    var oRes = W.playerStatusResisted;
    var fRes = function () { var r = oRes.apply(this, arguments); try { var p = P(), x; if (!r && p && (x = pct(p, 'abnRes')) && Math.random() * 100 < x) return true; } catch (e) {} return r; };
    fRes.__afkP2 = true; W.playerStatusResisted = fRes;
  }
  // ── 巔峰 3000：寵物、召喚物、守衛 ──
  //   受到的傷害、最終減傷：teamDmgReduceMult(true)（寵物、召喚物、守衛受傷都會乘這個）
  if (typeof W.teamDmgReduceMult === 'function' && !W.teamDmgReduceMult.__afkP2) {
    var oTdr = W.teamDmgReduceMult;
    var fTdr = function (forMinion) { var m = oTdr.apply(this, arguments); try { var p = P(); if (forMinion && p) m = m * (1 - pct(p, 'minDef') / 100) * (1 - pct(p, 'minFinalDef') / 100); } catch (e) {} return m; };
    fTdr.__afkP2 = true; W.teamDmgReduceMult = fTdr;
  }
  //   造成的傷害、追擊（再打一下同樣的傷害）、施放第二次法術（技能那一下再來一次）：寵物、召喚物走 AFK_RELIC_RUNTIME.companionDamage
  var minExtra = false;
  var hookComp = function () {
    var R = W.AFK_RELIC_RUNTIME; if (!R || typeof R.companionDamage !== 'function' || R.companionDamage.__afkP2) return;
    var o = R.companionDamage;
    var f = function (owner, ent, target, dmg, opt) {
      var v = o.apply(this, arguments);
      try {
        var p = P(); if (!(v > 0) || !p || owner !== p || minExtra) return v;
        var x = pct(p, 'minDmg'); if (x) v = Math.floor(v * (1 + x / 100));
        var again = 0, c = pct(p, 'minChase'), rc = pct(p, 'minRecast');
        if (c && Math.random() * 100 < c) again++;
        if (rc && opt && opt.skillId && Math.random() * 100 < rc) again++;
        if (again && G() && typeof G().secondaryHit === 'function' && target && target.curHp > v) {
          minExtra = true; try { for (var i = 0; i < again; i++) G().secondaryHit(p, target, v, opt && opt.skillId ? 'magic' : 'phys'); } finally { minExtra = false; }
        }
      } catch (e) { minExtra = false; }
      return v;
    };
    f.__afkP2 = true; R.companionDamage = f;
  };
  hookComp(); W.addEventListener('load', hookComp);
  //   守衛：傷害照比例放大（guardDerive 的每擊傷害）；追擊＝這一下之後有機率再攻擊一次
  if (typeof W.guardDerive === 'function' && !W.guardDerive.__afkP2) {
    var oGd = W.guardDerive;
    var fGd = function () { var d = oGd.apply(this, arguments); try { var p = P(), x = p && pct(p, 'minDmg'); if (x && d) { d = Object.assign({}, d); d.flat = Math.round(N(d.flat) * (1 + x / 100)); d.dice = Math.max(1, Math.round(N(d.dice) * (1 + x / 100))); } } catch (e) {} return d; };
    fGd.__afkP2 = true; W.guardDerive = fGd;
  }
  if (typeof W.guardAttackOnce === 'function' && !W.guardAttackOnce.__afkP2) {
    var oGa = W.guardAttackOnce, gChasing = false;
    var fGa = function (s2, d2, t2) { var r = oGa.apply(this, arguments); try { var p = P(), c = p && pct(p, 'minChase'); if (!gChasing && c && t2 && t2.curHp > 0 && Math.random() * 100 < c) { gChasing = true; try { oGa.apply(this, arguments); } finally { gChasing = false; } } } catch (e) { gChasing = false; } return r; };
    fGa.__afkP2 = true; W.guardAttackOnce = fGa;
  }

  // ── 限界解放提升 ──
  W.__afkLimitBreakBoost = function (a) { return a && a === P() ? pct(a, 'lbUp') : 0; };
})();

}catch(e){try{console.error("[pack] afk-paragon2.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-paragon10k.js */
/* ============================================================================
 * afk-paragon10k.js — 巔峰開放到 10000 等、命脈・星脈（Ping 2026-12-02；設計稿 claude/paragon10000-design-1202.md、bloodline-alt-1202.md）
 *   只開給測試裝置（W.__giranTester===true）。點數表在 merged/growth-core（vein、star、cBase…shareAll）；這裡只做效果。
 *   流派核心的數值經由 W.__afkCoreHooks 交給 merged/class-cores、class-borrow。
 *   共享解放：帳號裡有角色開了共享解放（巔峰 3000 等以上），C 組（同伴）、E 組（頂點）取全帳號點最多的那個角色的數值。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window;
  var N = function (x) { return Number(x) || 0; };
  var on = function () { return typeof player !== 'undefined' && player && player.cls && !player.classicMode; };
  var G = function () { return W.LineageGrowth; }, C = function () { return W.LineageGrowthCore; };
  var CC = function () { return W.LineageClassCombat; }, K = function () { var c = CC(); return c && c.__cores; };
  var API = function () { return W.AFK_RELIC_RUNTIME && W.AFK_RELIC_RUNTIME.api; };
  var T = function () { return N(typeof state !== 'undefined' && state && state.ticks) / 10; };
  var hp = function (x) { return N(x === player ? x.hp : x.curHp == null ? x.hp : x.curHp); }, mhp = function (x) { return N(x.mhp || x.maxHp) || 1; };
  var live = function (x) { return !!(x && !x.dead && !x._dead && !x._downed && hp(x) > 0); };
  var isBoss = function (m) { return !!(m && (m.boss || m.isBoss || m.rank === 'boss')); };
  var log = function (m) { TRC('p10k-log:' + String(m).split(/[：:]/)[0]); try { if (W.__afkClassLogOn && !W.__afkClassLogOn()) return; if (!(typeof state !== 'undefined' && state.ff) && typeof logSys === 'function') logSys('<span class="text-amber-300">' + m + '</span>'); } catch (e) {} };
  var ELS = ['fire', 'water', 'wind', 'earth'];
  var TRC = function (k, v) { var t = W.__afkCoreTrace; if (!t) return; var e = t[k] || (t[k] = { n: 0, max: -Infinity, min: Infinity }); e.n++; if (v != null) { if (v > e.max) e.max = v; if (v < e.min) e.min = v; } };

  // ── 點數 ──
  var SH = {}, shAt = -1e9, shSlot = null;
  function scanShare() {
    var out = {}, Cg = C(); if (!Cg) return out;
    for (var i = 1; i <= 24; i++) {
      if (String(i) === String(typeof currentSlot !== 'undefined' ? currentSlot : '')) continue;
      var s = null; try { s = localStorage.getItem('lineage_idle_save_' + i); } catch (e) {}
      if (!s) continue;
      try {
        var t = s.slice(0, 4) === 'LZ1:' ? W.LineageLegacyCodec.decompress(s.slice(4)) : s;
        if (t.slice(0, 5) === 'SIG1:') t = t.slice(t.indexOf(':', 5) + 1);
        var p = JSON.parse(t).p, g = p && p.growth, pg = g && g.paragon;
        if (!pg || N(pg.level) < 3000 || N(pg.points && pg.points.shareAll) < 100) continue;
        var tA = N(pg.points.shareA) >= 300, tB = tA && N(pg.points.shareB) >= 500, tier = { A: tA, B: tB, D: tB && N(pg.points.shareD) >= 800 };
        Object.keys(Cg.paragon).forEach(function (k) {
          var d = Cg.paragon[k]; if (!d.share && !(d.sg && tier[d.sg])) return;
          var v = Math.min(d.cap, Math.round(N(pg.points[k]) * d.step * 1000) / 1000); if (d.floor) v = Math.floor(v);
          if (v > N(out[k])) out[k] = v;
        });
      } catch (e) {}
    }
    return out;
  }
  function own(k) { try { return N(G().pct(player, k)); } catch (e) { return 0; } }
  // 12-02 效能：同一個 0.25 秒內重複查同一項直接用上次的結果（每一擊都會查好幾項）
  var VC = {}, vcAt = 0, vcSlot = null;
  function val(k) {
    if (!on()) return 0;
    var tn = Date.now(); if (tn - vcAt > 250 || vcSlot !== currentSlot) { VC = {}; vcAt = tn; vcSlot = currentSlot; }
    if (k in VC) return VC[k];
    return (VC[k] = val0(k));
  }
  function val0(k) {
    var d = C() && C().paragon[k], v = own(k);
    if (d && (d.share || d.sg)) { var now = Date.now(); if (now - shAt > 180000 || shSlot !== currentSlot) { shAt = now; shSlot = currentSlot; SH = scanShare(); } v = Math.max(v, N(SH[k])); }
    return v;
  }
  var opened = function (k) { return val(k) >= 1; };
  function mode() {
    if (!on() || !opened('vein')) return null;
    if (!opened('star')) return 'team';
    var g = G() && G().read(player); return g && g.veinMode === 'team' ? 'team' : 'solo';
  }
  var VM = function () { return 1 + val('cVein') / 100; };
  // 傭兵照自己的定位：坦、補、輔助走命脈，輸出型走星脈（你只開命脈時全部走命脈）；傭兵的星脈只在打頭目時生效
  var TEAM_SCH = { 1: 1, 2: 1, 4: 1, 5: 1, 6: 1, 9: 1, 13: 1, 17: 1, 18: 1, 21: 1, 22: 1, 25: 1, 26: 1, 29: 1, 30: 1 };
  var TEAM_PARTNER = { knight: 1, royal: 1, illusion: 1, elf: 1 };
  function mercRole(x) {
    var r = x && x.classPath && x.classPath.route || '', m = /^v3_[a-z]+_(\d+)$/.exec(r);
    if (m) return TEAM_SCH[+m[1]] ? 'team' : 'solo';
    var f = /^v3_[a-z]+_fusion_([a-z]+)$/.exec(r); if (f) return TEAM_PARTNER[f[1]] ? 'team' : 'solo';
    return x && (x.cls === 'knight' || x.cls === 'royal') ? 'team' : 'solo';
  }
  var isMerc = function (x) { return !!x && x !== player && (player.allies || []).indexOf(x) >= 0; };
  function mercMode(x) { if (!isMerc(x) || !on() || !opened('vein')) return null; if (!opened('star')) return 'team'; return mercRole(x); }
  var mercsOf = function (md, c) { return mercs().filter(function (x) { return mercMode(x) === md && (!c || x.cls === c); }); };
  var cls = function () { var k = K(); return k ? k.cls() : ''; };
  var team = function () { var k = K(); try { return k ? k.team() : [player]; } catch (e) { return [player]; } };
  var mobs = function () { var k = K(); return k ? k.mobs() : []; };
  var free = function () { var k = K(); return !!(k && k.freeMode()); };
  var near = function (a, b, r) { var k = K(); if (!k || !k.freeMode()) return true; var d = k.cells(a, b); return !d || d.d <= r; };
  var mercs = function () { return (player.allies || []).filter(live); };
  // 「單人」：自由走動＝身邊 5 格內沒有傭兵；次元模式＝沒有帶傭兵出戰（寵物、召喚物、護衛不算）
  var solo = function () { var a = mercs(); return free() ? !a.some(function (x) { return near(player, x, 5); }) : !a.length; };
  var heal = function (x, n) { TRC('p10k-heal'); var a = API(); if (a && live(x) && n > 0) try { a.heal(x, n, { owner: player, source: 'paragon10k' }); } catch (e) {} };
  var shield = function (x, n) { var a = API(); if (a && live(x) && n > 0) try { a.shield(x, n, { owner: player, source: 'paragon10k' }); } catch (e) {} };
  var lowest = function () { return team().filter(live).sort(function (a, b) { return hp(a) / mhp(a) - hp(b) / mhp(b); })[0]; };
  var S = { once: {}, bless: new Map(), blessAt: -99, giveAt: -99, cast: 0, paid: 0, paidSince: 0, dnext: 0, stopAt: -1e9, bossShieldAt: -99, bossShieldArmed: false,
    flagAt: 'init', harvestAt: 'init', burstAt: 'init', rageAt: 'init', stepAt: 'init', spiritAt: 'init', cloneGoneAt: 'init', invUntil: 0, invAt: -99, poisonNext: false, stealthUntil: 0, mpAt: -99, shieldHalf: false };

  // ── 流派核心的數值（class-cores、class-borrow 讀）──
  var st = function (c) { var m = mode(); return m === 'solo' && cls() === c; }, tm = function (c) { var m = mode(); return m === 'team' && cls() === c; };
  W.__afkCoreHooks = {
    base: function () { return val('cBase') / 100; },
    core: function () { return val('cCore') / 100; },
    chainAdd: function () { return val('cChain') / 100; },
    comboCdr: function () { return val('cCombo'); },
    vulnCap: function () { return val('bVuln') / 100; },
    mixAdd: function () { return val('bMix') / 100; },
    oathKeep: function () { return st('knight') ? 1 : 0; },
    oathBoss: function () { return st('knight') ? .36 * VM() : 0; },
    orderMult: function () { return st('royal') && solo() ? 2.2 * VM() : 1; },
    orderAll: function () { return st('royal') && solo(); },
    distAdd: function () { return st('elf') && solo() ? .24 * VM() : 0; },
    spiritCrit: function (t) { return st('elf') && isBoss(t); },
    burstMult: function () { return st('mage') && mobs().length === 1 ? 1.8 * VM() : 1; },
    burstKeep: function () { var P = K() && K().state; return st('mage') && P && (N(P.burstN) + 1) % 3 === 0; },
    stepCd: function () { var k = K(), t = k && k.curTarget(); return st('dark') && isBoss(t) ? 4 : 8; },
    backAdd: function (t) { var P = K() && K().state, v = 0; if (st('dark') && isBoss(t)) v += .36 * VM(); if (tm('dark') && P && T() - N(P.stepAt) <= 3) v += .2 * VM(); return v; },
    rageAdd: function () { return st('warrior') ? 5 : 0; },
    cloneCap: function () { return tm('illusion') ? 3 : st('illusion') ? 1 : 2; },
    cloneMult: function () { return st('illusion') ? 2.4 * VM() : 1; },
    cloneFinal: function () { return st('illusion') ? 6 : 3; },
    spiritPer: function (t) { return st('elf') && isBoss(t) ? 8 : 10; }
  };
  // 遺物（afk-relicmech 讀）、融會（極意、神聖衣、匣之讀）
  W.__afkRelicPg = { proc: function () { return val('rProc'); }, asc: function () { return val('rAsc') / 100; }, affix: function () { return val('rAffix') / 100; }, save: function () { return val('rSave') / 100; } };
  W.__afkFusionMult = function () { return val('xAll') ? 1.1 : 1; };
  var rmSig = '';
  setInterval(function () { try { var sg = [val('rAsc'), val('rAffix')].join(','); if (sg !== rmSig) { rmSig = sg; if (W.__afkRelicMech && W.__afkRelicMech.bump) W.__afkRelicMech.bump(); } } catch (e) {} }, 5000);

  // ── 打出去 ──
  function outgoing(c) {
    var a = c.actor, t = c.target, k = K(); if (!k || !t || !(c.damage > 0) || !k.isTeam(a)) return;
    var m = 1, now = T(), md = mode(), cl = cls(), P = k.state;
    if (val('xAura')) m *= 1.05;
    if (md === 'team' && cl === 'royal') m *= 1 + .05 * VM();
    if (md === 'team' && cl === 'dragon' && S.dnext > 0) { m *= 1 + S.dnext; S.dnext = 0; }
    var bl = S.bless.get(a); if (bl && now < bl.until) { if (bl.e === 'fire') m *= 1 + .05 * VM(); if (bl.e === 'wind' && !k.chaining && Math.random() < .05 * VM()) k.chain(a, t, c.damage * m); }
    if (a !== player) {
      var mm = mercMode(a);
      if (mm === 'team' && a.cls !== 'royal' && mercsOf('team', 'royal').length && !(md === 'team' && cl === 'royal')) m *= 1 + .05 * VM();
      if (mm === 'solo' && isBoss(t)) { var bm = { knight: .12, royal: .12, elf: .12, mage: .12, dark: .2, dragon: .15, illusion: .12 }[a.cls] || 0; if (a.cls === 'warrior') bm = Math.min(.45, Math.floor((1 - hp(a) / mhp(a)) * 10) * .05); m *= 1 + bm * VM(); }
      if (mm === 'team' && a.cls === 'dragon') { var aa = a; setTimeout(function () { heal(aa, c.damage * .05 * VM()); }, 0); }
      TRC('p10k-mercOut', m); c.damage *= m; return;
    }
    if (mercsOf('team', 'royal').length && !(md === 'team' && cl === 'royal')) m *= 1 + .05 * VM();
    var ele = c.element && ELS.indexOf(c.element) >= 0 ? c.element : '';
    if (c.skillId && String(c.skillId).indexOf(k.route() + '_') === 0) m *= 1 + val('cSkill') / 100;
    if (ele) { m *= 1 + val('bEle') / 100 + val('bPen') / 400; try { var api = API(); if (api && api.weakTo && api.weakTo(t, ele)) m *= 1 + val('bWeak') / 200; } catch (e) {} if (!c.skillId) m *= 1 + val('bWpnEle') * 5 / 100; }
    if (c.main === false && c.source !== 'class-core') m *= 1 + val('rWpn') / 100;
    if (/blood/.test(String(c.source || '') + String(c.origin || ''))) m *= 1 + val('cBlood') / 100;
    if (md === 'solo') {
      if (cl === 'knight' && solo()) m *= 1 + .12 * VM();
      if (cl === 'warrior') m *= 1 + Math.min(.45, Math.floor((1 - hp(player) / mhp(player)) * 10) * .05) * VM();
      if (cl === 'dragon' && isBoss(t)) m *= 1 + N(k.ms(t).weak) * .05 * VM();
      if (cl === 'dark' && isBoss(t) && hp(t) < mhp(t) * .3) m *= k.critBoost(c, 60 * VM());
      if (cl === 'mage' && isBoss(t) && (c.kind === 'magic' || c.skillId)) m *= 1 + .12 * VM();
      if (cl === 'illusion' && P.cl.length && P.lastT === t) m *= 1 + .12 * VM();
    }
    TRC('p10k-out', m); c.damage *= m;
  }
  function afterHit(c) {
    var k = K(); if (!k || c.actor !== player || !c.target || !(c.actualDamage > 0)) return;
    var t = c.target, md = mode(), cl = cls();
    if (S.poisonNext) { S.poisonNext = false; try { API().dot(t, 'poison', { owner: player, layers: 3, source: 'paragon10k' }); } catch (e) {} }
    if (md === 'solo' && cl === 'royal' && !(hp(t) > 0)) k.state.flagCut = Math.min(12, N(k.state.flagCut) + 1.2);
    if (md === 'team' && cl === 'dragon') heal(player, c.actualDamage * .05 * VM());
    if (md === 'solo' && cl === 'warrior' && T() < N(k.state.rageUntil)) heal(player, c.actualDamage * .06 * VM());
  }
  // ── 同伴出手 ──
  function petHit(c) {
    if (c.actualDamage != null || !c.target) return; var m = 1;
    if (val('xAura')) m *= 1.05;
    if (mode() === 'team' && cls() === 'royal') m *= 1 + .05 * VM();
    if (Math.random() < val('mChain') / 100) m *= 2;
    c.damage *= m;
  }
  // ── 被打 ──
  function incoming(c) {
    var v = c.actor, k = K(); if (!k || !v || !(c.damage > 0)) return;
    var comp = k.comps().indexOf(v) >= 0; if (!k.isTeam(v) && !comp) return;
    var now = T(), md = mode(), cl = cls(), m = 1;
    var mm = mercMode(v);
    if (mm === 'team') {
      if (v.cls === 'warrior') { m *= 1 - .1 * VM(); if (hp(v) < mhp(v) * .3) m *= 1 - .15 * VM(); }
      if (v.cls === 'dark' && Math.random() < .1) { c.damage = 0; return; }
      if (v.cls === 'illusion' && live(c.attacker) && Math.random() < .1) { if (isBoss(c.attacker)) k.stun(c.attacker, .3); else k.ms(c.attacker).conf = now + 1; }
    }
    if (mm === 'solo' && v.cls === 'knight' && isBoss(c.attacker)) m *= 1 - .18 * VM();
    if (!(md === 'team' && cl === 'royal') && mercsOf('team', 'royal').length) m *= 1 - .05 * VM();
    if (!(md === 'team' && cl === 'knight')) { var kn = mercsOf('team', 'knight').filter(function (x) { return hp(x) > mhp(x) * .7; }); if (kn.length) m *= 1 - .08 * VM(); }
    if (now < S.invUntil) { c.damage = 0; return; }
    if (v === player && now < S.stealthUntil) { c.damage = 0; return; }
    if (val('xAura')) m *= .95;
    var bl = S.bless.get(v); if (bl && now < bl.until && bl.e === 'earth') m *= 1 - .05 * VM();
    if (md === 'team') {
      if (cl === 'royal') m *= 1 - .05 * VM();
      if (cl === 'knight' && hp(player) > mhp(player) * .7) m *= 1 - .08 * VM();
      if (v === player && cl === 'warrior') { m *= 1 - .1 * VM(); if (hp(player) < mhp(player) * .3) m *= 1 - .15 * VM(); if (now < N(k.state.rageUntil)) heal(player, mhp(player) * .005); }
      if (v === player && cl === 'dark' && Math.random() < .1) { c.damage = 0; S.stealthUntil = now + 2; return; }   // 迴避 +15：約一成整擊閃開，之後 2 秒隱身
    }
    if (md === 'solo' && v === player) {
      if (cl === 'knight' && solo()) m *= 1 - .18 * VM();
      if (cl === 'knight' && isBoss(c.attacker)) { if (!S.bossShieldArmed && now - S.bossShieldAt >= 12) { S.bossShieldArmed = true; } if (S.bossShieldArmed && c.damage > mhp(player) * .05) { S.bossShieldArmed = false; S.bossShieldAt = now; m *= .4; log('孤劍：舉盾擋下頭目大招 60%'); } }
    }
    TRC(v === player ? 'p10k-in' : 'p10k-inOther', m); c.damage *= m;
    if (mm === 'team' && v.cls === 'knight' && c.damage >= hp(v) && !S.once['share' + (v.n || '')]) { S.once['share' + (v.n || '')] = 1; team().filter(live).filter(function (x) { return x !== v; }).forEach(function (x, i, L) { shield(x, mhp(v) * .5 / Math.max(1, L.length)); }); log('守誓之血（' + (v.n || '傭兵') + '）：倒下前把生命分給全隊'); }
    if (v === player && c.damage >= hp(player) && md === 'team' && cl === 'knight' && !S.once.share) { S.once.share = 1; var L = team().filter(live).filter(function (x) { return x !== player; }); L.forEach(function (x) { shield(x, mhp(player) * .5 / Math.max(1, L.length)); }); log('守誓之血：倒下前把生命分給全隊'); }
  }
  function heals(name, c) {
    if (name !== 'beforeHeal') return; var md = mode(), cl = cls(), mine = c.healer === player || c.owner === player || c.actor === player, k = K();
    if (md === 'team' && cl === 'royal' && k && T() < N(k.state.orderUntil) && k.inFlag(c.recipient || c.actor)) c.amount *= 1 + .2 * VM();
    if (md === 'team' && cl === 'mage' && mine) c.amount *= 1 + .2 * VM();
    var hr = c.healer || c.owner || c.actor; if (hr !== player && mercMode(hr) === 'team' && hr.cls === 'mage') c.amount *= 1 + .2 * VM();
  }
  function beforeCast(c) {
    if (c.actor !== player || mode() !== 'team' || cls() !== 'mage') return;
    S.cast++; if (S.cast % 6 === 0) { c.mpCost = 0; }
  }
  function compStats(c) { if (c.companion) c.maxHpMult = N(c.maxHpMult || 1) * (1 + val('mHp') / 100); }

  // ── 每 0.5 秒 ──
  function tick() {
    if (!on() || player.dead) return; var k = K(); if (!k) return;
    var P = k.state, now = T(), md = mode(), cl = cls(), ML = mobs(), api = API();
    if (!ML.length) S.once = {};
    // 自己扣血（龍騎）
    // 王族
    if (P.orderAt !== S.flagAt) { var first = S.flagAt === 'init'; S.flagAt = P.orderAt; if (!first && md === 'team' && cl === 'royal' && api) { team().filter(live).forEach(function (x) { var st0 = x.statuses || x.st || {}; var bad = Object.keys(st0).find(function (q) { return st0[q] > 0 && /poison|burn|scald|bleed|stun|freeze|silence|slow|weaken|disease|blind|curse|magicseal/.test(q); }); if (bad && api.removeStatus) try { api.removeStatus(x, bad); } catch (e) {} }); log('仁君之血：插旗，全隊解除 1 個減益'); } }
    if (md === 'team' && cl === 'royal' && now - S.giveAt >= 5) { S.giveAt = now; var lo = team().filter(live).filter(function (x) { return x !== player; }).sort(function (a, b) { return hp(a) / mhp(a) - hp(b) / mhp(b); })[0]; if (lo && hp(lo) < mhp(lo) && api) { var got = N(api.payHp(player, mhp(player) * .03)); heal(lo, got * VM()); } }
    // 傭兵的命脈：王族每 5 秒分 HP、妖精每 3 秒屬性祝福
    if (now - N(S.mGiveAt) >= 5) { S.mGiveAt = now; mercsOf('team', 'royal').forEach(function (r) { var lo2 = team().filter(live).filter(function (x) { return x !== r; }).sort(function (a, b) { return hp(a) / mhp(a) - hp(b) / mhp(b); })[0]; if (lo2 && hp(lo2) < mhp(lo2) && hp(r) > mhp(r) * .3) { var g2 = Math.floor(mhp(r) * .03); r.curHp = N(r.curHp) - g2; heal(lo2, g2 * VM()); } }); }
    if (now - N(S.mBlessAt) >= 3) { S.mBlessAt = now; mercsOf('team', 'elf').forEach(function (e, i) { var L2 = team().filter(live), y = L2[Math.floor(Math.random() * L2.length)], e2 = ELS[(Math.floor(now / 3) + i + 1) % 4]; if (y) { S.bless.set(y, { e: e2, until: now + 5 }); if (e2 === 'water') heal(y, mhp(y) * .02 * VM()); } }); }
    S.bless.forEach(function (b, x) { if (now >= b.until || !live(x)) S.bless.delete(x); });
    // 妖精：屬性祝福
    if (md === 'team' && cl === 'elf' && now - S.blessAt >= 3) { S.blessAt = now; var L = team().filter(live), x = L[Math.floor(Math.random() * L.length)], e = ELS[Math.floor(now / 3) % 4]; if (x) { S.bless.set(x, { e: e, until: now + 5 }); if (e === 'water') heal(x, mhp(x) * .02 * VM()); } }
    if (P.spiritAt !== S.spiritAt) { var f0 = S.spiritAt === 'init'; S.spiritAt = P.spiritAt; if (!f0) { if (md === 'team' && cl === 'elf') S.bless.forEach(function (b) { b.until += 2; }); if (md === 'solo' && cl === 'elf' && isBoss(P.spiritT) && api) { var we = (player.eq && player.eq.wpn && W.DB && DB.items[player.eq.wpn.id] && DB.items[player.eq.wpn.id].ele) || 'wind'; try { api.status(P.spiritT, we + 'Vulnerability', 4, .2); } catch (e) {} } } }
    // 法師
    if (md === 'team' && cl === 'mage' && now - S.mpAt >= 2) { S.mpAt = now; try { player.mp = Math.min(N(player.mmp), N(player.mp) + N(player.mmp) * .01); } catch (e) {} }
    if (P.burstAt !== S.burstAt) { var f1 = S.burstAt === 'init'; S.burstAt = P.burstAt; if (!f1 && md === 'team' && cl === 'mage') { var amt = k.B() * 2.5 * .1; team().filter(live).forEach(function (y) { heal(y, Math.min(mhp(y) * .1, amt) * VM()); }); log('聖輝之血：元素爆發同時治療全隊'); } }
    // 黑暗妖精：影步後下一擊附 3 層毒
    if (P.stepAt !== S.stepAt) { var f2 = S.stepAt === 'init'; S.stepAt = P.stepAt; if (!f2 && md === 'team' && cl === 'dark') S.poisonNext = true; }
    // 戰士：狂怒時周圍的怪 3 秒只打你
    if (P.rageAt !== S.rageAt) { var f3 = S.rageAt === 'init'; S.rageAt = P.rageAt; if (!f3 && md === 'team' && cl === 'warrior') { ML.forEach(function (m) { if (!near(player, m, 3) || typeof ironGuardTaunt !== 'function') return; try { ironGuardTaunt(m, player); if (m._ironGuardTaunt) m._ironGuardTaunt.until = state.ticks + 30; } catch (e) {} }); log('鋼鐵之血：狂怒，怪物只打你'); } }
    // 龍騎士：收割
    if (P.harvestAt !== S.harvestAt) { var f4 = S.harvestAt === 'init'; S.harvestAt = P.harvestAt; if (!f4) {
      if (md === 'team' && cl === 'dragon' && S.paidSince > 0) { var back = S.paidSince * .3; heal(player, back / 2); var lw = lowest(); if (lw) heal(lw, back / 2); S.paidSince = 0; }
      if (md === 'solo' && cl === 'dragon') { var tg = k.curTarget(); if (tg && isBoss(tg)) k.addVuln(tg, 'slayer', .18 * VM(), 3); if (tg) { var sm = k.ms(tg); sm.weak = Math.min(5, N(sm.weak) + 2); } } } }
    // 幻術士：分身消失
    if (P.cloneGoneAt !== S.cloneGoneAt) { var f5 = S.cloneGoneAt === 'init'; S.cloneGoneAt = P.cloneGoneAt; if (!f5 && md === 'team' && cl === 'illusion') {
      var by = P.cloneGoneBy; if (live(by)) { if (isBoss(by)) k.stun(by, .3); else k.ms(by).conf = now + 1; }
      if (now - S.invAt >= 20) { S.invAt = now; S.invUntil = now + 2; log('夢之血：分身消失，全隊隱形 2 秒'); } } }
    // 頂點・時停
    if (val('xStop') && ML.length && now - S.stopAt >= 120) { S.stopAt = now; ML.forEach(function (m) { if (isBoss(m)) k.stun(m, .5); else try { api.status(m, 'stun', 2); } catch (e) {} }); log('頂點・時停：全場的怪停 2 秒'); }
    // 同伴復活時間
    var rv = val('mRevive') / 100 + (md === 'team' && cl === 'royal' ? .3 * VM() : 0);
    if (rv > 0) [].concat(player.allies || [], player.pets || [], player.guardsV2 || []).forEach(function (x) { if (x && x._downed && N(x._reviveCd) > 0 && !x._p10kRv) { x._p10kRv = 1; x._reviveCd = Math.max(1, Math.floor(N(x._reviveCd) * (1 - Math.min(.6, rv)))); } else if (x && !x._downed && x._p10kRv) delete x._p10kRv; });
    // 召喚上限
    capSummons(Math.floor(val('mCap')));
  }
  // 12-04（Ping）：多出來的召喚物跟主召喚同一種（選了黑豹就是真的黑豹），不再一律叫無戒指預設的魔熊
  function mainSumForm() {
    try {
      var L = player.summonsV2 || [];
      for (var i = 0; i < L.length; i++) { var x = L[i]; if (x && x.skId === 'sk_summon' && !x._p10kExtra && !x._armyExtra && x.form && N(x.hp) > 0) return x.form; }
      if (typeof summonV2ActiveForm === 'function') { var f = summonV2ActiveForm(player); if (f) return f; }
    } catch (e) {}
    return typeof _sumDefaultForm === 'function' ? _sumDefaultForm(player) : null;
  }
  W.__afkMainSumForm = mainSumForm;
  function capSummons(n) {
    try {
      var list = player.summonsV2 || []; var mine = list.filter(function (x) { return x && x._p10kExtra; });
      for (var i = list.length - 1; i >= 0; i--) { var x = list[i]; if (x && x._p10kExtra && (!(N(x.hp) > 0) || mine.length > n)) { list.splice(i, 1); mine = list.filter(function (y) { return y && y._p10kExtra; }); } }
      if (!n || mine.length >= n || !list.some(function (x) { return x && !x._p10kExtra && !x._armyExtra; })) return;
      var form = mainSumForm(), e = form && typeof _sumTierOf === 'function' ? _sumTierOf(form) : null; if (!e) return;
      list.push({ uid: typeof uid === 'function' ? uid() : 'p10k' + Math.random(), skId: 'sk_summon', form: form, lv: e.mob.lv, hp: e.mob.hp, mhp: e.mob.hp, _atkCd: 5, _p10kExtra: true, _classSpirit: true, _classExpires: (API() ? API().now() : 0) + 600 });
    } catch (e) {}
  }
  setInterval(function () { try { tick(); } catch (e) { err(e); } }, 500);
  // 換角色、測試裝置以外：多召的收回
  setInterval(function () { try { if (typeof player === 'undefined' || !player || !player.summonsV2) return; if (!on() || !Math.floor(val('mCap'))) player.summonsV2 = player.summonsV2.filter(function (x) { return !(x && x._p10kExtra); }); } catch (e) {} }, 2000);
  function err(e) { try { var l = W.__afkCoreErr || (W.__afkCoreErr = []); if (l.length < 50) l.push('paragon10k: ' + String(e && e.stack || e).slice(0, 300)); } catch (x) {} }

  // ── 龍騎命脈：自己扣血 → 全隊下一擊加成 ──
  function hookPay() { var a = API(); if (!a || !a.payHp || a.payHp.__p10k) return; var o = a.payHp; a.payHp = function (who, n) { var r = o.apply(this, arguments); try { if (who === player && on() && cls() === 'dragon' && mode() === 'team' && r > 0) { var pct = r / mhp(player) * 100; S.dnext = Math.min(.2, S.dnext + pct * .02 * VM()); S.paidSince += r; } } catch (e) {} return r; }; a.payHp.__p10k = 1; }
  // ── 傭兵得到你的能力 ──
  function hookAttr() { var o = W.__afkAttrBoost; if (o && o.__p10k) return; var f = function (actor, d) { var r = typeof o === 'function' ? o.apply(this, arguments) : undefined; try { var v = val('mStat') / 100; if (v > 0 && actor && actor !== player && d && (player.allies || []).indexOf(actor) >= 0 && player.d) ['str', 'dex', 'con', 'int', 'wis', 'cha'].forEach(function (k) { d[k] = N(d[k]) + Math.floor(N(player.d[k]) * v); }); } catch (e) {} return r; }; f.__p10k = true; W.__afkAttrBoost = f; }
  // ── 中毒＋出血每秒上限 ──
  var DOTX = new WeakMap();
  function hookDot() { var o = W.__afkDotGate; if (typeof o !== 'function' || o.__p10k) return; var f = function (m, dmg) { var allow = o.apply(this, arguments); try { var v = val('bDot') / 100; if (v > 0 && allow < dmg && m) { var sec = Math.floor(T()), b = DOTX.get(m); if (!b || b.sec !== sec) { b = { sec: sec, used: 0 }; DOTX.set(m, b); } var cap = mhp(m) * .005 * v, ext = Math.max(0, Math.min(dmg - allow, cap - b.used)); b.used += ext; allow += ext; } } catch (e) {} return allow; }; f.__p10k = true; W.__afkDotGate = f; }
  // ── 頂點・不朽：每場第一次倒下時原地站起來（排在所有免死效果最後）──
  function hookDeath() { var o = W.killPlayer; if (typeof o !== 'function' || o.__p10k) return; var f = function () { try { if (on() && val('xImmortal') && !S.once.immortal && mobs().length) { S.once.immortal = 1; player.hp = Math.max(1, Math.floor(mhp(player) * .3)); player.dead = false; log('頂點・不朽：倒下後原地站起來'); return; } } catch (e) {} return o.apply(this, arguments); }; f.__p10k = true; W.killPlayer = f; try { (0, eval)('killPlayer = window.killPlayer'); } catch (e) {} }

  function wrap() {
    var c = CC(); if (!c || !c.__cores || c.__p10k) return !!(c && c.__p10k);
    // 傭兵大絕冷卻
    var oc = c.cast; c.cast = function (id, target, sel, p) { var cds = p && p !== player && p.classPath && p.classPath.cooldowns, before = cds ? cds.ult : null; var r = oc.apply(this, arguments); try { var v = val('mUlt') / 100; if (v > 0 && cds && (player.allies || []).indexOf(p) >= 0) { var now = Date.now(); if (N(cds.ult) > now && cds.ult !== before) cds.ult = now + (cds.ult - now) * (1 - v); } } catch (e) {} return r; };
    var orig = c.event;
    c.event = function (name, x) {
      if (!on() || !x) return orig.apply(this, arguments);
      if (name === 'beforeHurt') { var r0 = orig.apply(this, arguments); try { if (!x.__p10k) { x.__p10k = 1; incoming(x); } } catch (e) { err(e); } return r0; }
      if (name === 'beforeCast') { try { beforeCast(x); } catch (e) { err(e); } return orig.apply(this, arguments); }
      if (name === 'onCompanionStats') { var r1 = orig.apply(this, arguments); try { compStats(x); } catch (e) { err(e); } return r1; }
      var r = orig.apply(this, arguments);
      try {
        if ((name === 'beforeHit' || name === 'beforeSkill') && !x.__p10k) { x.__p10k = 1; outgoing(x); }
        else if (name === 'directHit' && !x.__p10kA) { x.__p10kA = 1; afterHit(x); }
        else if (name === 'petHit' && !x.__p10kP) { x.__p10kP = 1; petHit(x); }
        else if (name === 'beforeHeal') heals(name, x);
      } catch (e) { err(e); }
      return r;
    };
    c.__p10k = true; return true;
  }
  (function boot(n) { var ok = wrap(); try { hookPay(); hookAttr(); hookDot(); hookDeath(); } catch (e) {} if (!ok && n < 120) setTimeout(function () { boot(n + 1); }, 500); })(0);
  setInterval(function () { try { hookPay(); hookAttr(); hookDot(); hookDeath(); } catch (e) {} }, 5000);

  // ── 巔峰頁：說明文字、血脈改名、命脈／星脈切換 ──
  var VEIN = {
    knight: [['守誓之血', '你 HP 高於 70% 時全隊受到的傷害 −8%；倒下前把你一半的最大 HP 分給全隊當護盾（每場一次）。'], ['孤劍之血', '單人時受到的傷害 −18%、造成的傷害 +12%；被頭目打時每 12 秒舉盾一次，擋下它下一招重擊的 60%。誓約斬對頭目 +36%，斬完劍誓留 1 層。']],
    royal: [['仁君之血', '每 5 秒把你最大 HP 3% 分給 HP 最低的隊友（不會讓你倒下）；全隊（含寵物、護衛、召喚物）造成的傷害 +5%、受到的傷害 −5%；同伴復活時間 −30%。王旗範圍內治療 +20%，插旗時全隊解除 1 個減益。'], ['獨王之血', '王旗範圍內只有你一人時，號令效果 ×2.2，而且集火、固守、疾行三種同時生效；每打倒一隻怪，下一面王旗提早 1.2 秒。']],
    elf: [['森語者', '每 3 秒替一名隊友施放屬性祝福 5 秒（火：攻擊 +5%、水：回 HP 2%、風：每次攻擊 5% 連打 2 下、地：受到的傷害 −5%）。精靈箭打中時，全隊身上的祝福延長 2 秒。'], ['孤狼之血', '單人時距離加成上限再 +24%；精靈箭打頭目必定爆擊，並讓它陷入你武器屬性的弱點 4 秒。']],
    mage: [['聖輝之血', '你的治療、護盾效果 +20%；MP 每 2 秒多回 1%；每施放 5 個法術，下一個不耗 MP。元素爆發同時治療全隊（爆發傷害的 10%，每人最多回最大 HP 10%）。'], ['禁咒之血', '場上只剩 1 隻怪時，元素爆發 ×1.8；對頭目法術傷害 +12%；每第 3 次元素爆發不清空層數。']],
    dark: [['夜影之血', '被打時約一成整擊閃開，閃開後 2 秒隱身不會被打；影步後 3 秒背刺傷害 +20%，下一擊附 3 層毒。'], ['獵首之血', '對頭目背刺傷害再 +36%；頭目 HP 低於 30% 時爆擊傷害再 +60%；打頭目時影步冷卻 −4 秒。']],
    warrior: [['鋼鐵之血', '受到的傷害 −10%，HP 低於 30% 時再 −15%；狂怒時周圍的怪 3 秒只打你〔次元：全場〕；狂怒期間每被打一下回 HP 0.5%。'], ['狂血之血', 'HP 每少 10%，造成的傷害 +5%（最多 +45%）；狂怒中吸血 6%；狂怒持續時間 +5 秒。']],
    dragon: [['暗龍之血', '技能每自己扣 1% HP，全隊下一擊 +2%（最多 +20%）；你吸血 5%。收割時回復這段時間自己扣掉的 HP 的 30%，一半分給 HP 最低的隊友。'], ['屠龍之血', '對頭目每層剝落再 +5% 傷害；收割頭目時它 3 秒內受到的傷害 +18%（算易傷）；收割後立刻回 2 層剝落。']],
    illusion: [['夢之血', '分身上限 +1；分身被打倒時讓攻擊者混亂 1 秒（頭目 0.3 秒硬直）；分身消失時全隊隱形 2 秒（每 20 秒一次）。'], ['鏡我之血', '分身只剩 1 個，但傷害 ×2.4；分身和你打同一目標時你的傷害 +12%；分身消失前的最後一擊 ×6。']]
  };
  var vein = function (i) { var v = VEIN[cls()] || VEIN[player && player.cls]; return v ? '【' + v[i][0] + '】' + v[i][1] : '覺醒職業的命脈、星脈之後另外設計。'; };
  W.__afkPgDesc = {
    vein: function () { return '團隊路線，再花 65 點開（要先開血脈）。' + vein(0); },
    star: function () { return '單人路線，再花 100 點開（要先開血脈、命脈）。「單人」＝自由走動時身邊 5 格內沒有傭兵；次元模式＝沒有帶傭兵出戰。' + vein(1) + ' 命脈、星脈同時只生效一條，切換一次 50,000 血龍鑽。傭兵照自己的定位：坦、補、輔助型走命脈，輸出型走星脈（你只開命脈時全部走命脈）；傭兵的星脈只在打頭目時生效。'; },
    cBase: '劍誓、王旗、精靈箭、元素輪盤、背刺、怒氣、剝落、分身這些職業底帶來的加成再提高這個百分比。', cCore: '流派核心打出的額外傷害、治療提高這個百分比。',
    cSkill: '流派技能的傷害提高這個百分比。', cChain: '狂怒、疾行、戰吼等所有「連打 2 下」的機率再加這個百分點。', cCombo: '雙核共振合擊的冷卻（20 秒）縮短這個秒數。',
    cBlood: '血脈造成的傷害提高這個百分比。', cVein: '命脈、星脈的效果提高這個百分比。',
    bMix: '混傷共鳴的加成再提高這個百分比。', bVuln: '易傷合計上限從 50% 往上加這個百分點。', bEle: '帶屬性的攻擊傷害提高這個百分比。',
    bPen: '帶屬性的攻擊無視目標這個點數的屬性抗性（每 4 點約 +1% 傷害）。', bWeak: '打到屬性弱點時，剋制多出來的傷害再提高這個百分比。',
    bWpnEle: '武器屬性每一階的加成（現在 3%）再加這個百分點。', bDot: '中毒＋出血每秒的傷害上限提高這個百分比。',
    mStat: '隊伍裡的傭兵得到你六項能力的這個百分比。', mUlt: '傭兵大絕的冷卻縮短這個百分比。', mChain: '寵物、召喚物、城堡護衛每次攻擊有這個機率連打 2 下。',
    mHp: '寵物、召喚物、城堡護衛的最大 HP 提高這個百分比。', mCap: '每 100 點多 1 隻召喚物（最多 +2）。', mRevive: '傭兵、寵物、護衛倒下後的復活時間縮短這個百分比。',
    rProc: '遺物特效的觸發機率再加這個百分點。', rAsc: '昇華支配遺物的效果提高這個百分比。', rAffix: '遺物第二、第三詞綴的效果提高這個百分比。',
    rWpn: '遺物觸發、共鳴、魔擊、攻擊施法打出的傷害提高這個百分比。', rSave: '遺物的無敵、保住 1 HP、站起來這類保命效果的冷卻縮短這個百分比。',
    xImmortal: '每場第一次倒下時原地站起來，HP 30%。排在所有免死效果最後，前面的擋下來就不會用掉。', xStop: '每 120 秒全場的怪停 2 秒（頭目 0.5 秒硬直）。',
    xAll: '天賦、極意、神聖衣、匣之的融會效果全部 +10%。', xAura: '全隊（含同伴）造成的傷害 +5%、受到的傷害 −5%。',
    shareAll: '這個角色在同伴、頂點兩組點的效果，套用到帳號裡全部角色（好幾個角色都開時，同一項取點最多的那個）。',
    shareA: '要先開共享解放。這個角色在流派核心（A 組）點的效果，也套用到帳號裡全部角色。',
    shareB: '要先解放流派核心。這個角色在混傷與屬性（B 組）點的效果，也套用到帳號裡全部角色。',
    shareD: '要先解放混傷與屬性。這個角色在遺物（D 組）點的效果，也套用到帳號裡全部角色。'
  };
  function decorate() {
    if (!on()) return;
    var ov = document.getElementById('growth-overlay'); if (!ov || ov.hidden || ov.classList.contains('hidden')) return;   // 12-02 效能：巔峰頁沒開就不做 var Cg = C(); if (Cg && Cg.paragon.bloodline) Cg.paragon.bloodline.name = '血脈';
    var art = document.querySelector('article[data-paragon="star"]'); if (!art || art.querySelector('.p10k-vein')) return;
    if (!opened('star')) return;
    var cur = mode(), box = document.createElement('div'); box.className = 'p10k-vein'; box.style.cssText = 'margin-top:6px;display:flex;gap:6px;align-items:center;flex-wrap:wrap';
    box.innerHTML = '<span>目前生效：<b>' + (cur === 'team' ? '命脈' : '星脈') + '</b></span><button type="button" data-p10k="' + (cur === 'team' ? 'solo' : 'team') + '">切換成' + (cur === 'team' ? '星脈' : '命脈') + '（50,000 血龍鑽）</button>';
    box.querySelector('button').addEventListener('click', function (ev) {
      var to = ev.currentTarget.getAttribute('data-p10k'); if (!confirm('花 50,000 血龍鑽，把生效的路線切換成「' + (to === 'team' ? '命脈' : '星脈') + '」？')) return;
      try { G().transaction('命脈切換', function () { G().spendBlood(50000); G().read(player).veinMode = to; }); log('已切換成' + (to === 'team' ? '命脈' : '星脈')); box.remove(); }
      catch (e) { alert(e && e.message || String(e)); }
    });
    art.appendChild(box);
  }
  (function nm(n) { var Cg = C(); if (Cg && Cg.paragon.bloodline) { Cg.paragon.bloodline.name = '血脈'; return; } if (n < 60) setTimeout(function () { nm(n + 1); }, 500); })(0);
  setInterval(function () { try { decorate(); } catch (e) {} }, 1000);
  W.__afkParagon10k = { val: val, mode: mode, solo: solo, scanShare: scanShare, S: S };
})();

}catch(e){try{console.error("[pack] afk-paragon10k.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-clancrest.js */
/* ============================================================================
 * afk-clancrest.js — NPC 血盟盟徽（12-02 Ping：敵人盟徽設計成圖案而非字體，每個盟都要，宣戰那邊也顯示；測試裝置）
 *   每個 NPC 血盟依名字算出固定的盾徽：盾形 × 分割 × 兩種顏色 × 一個圖騰。同一個世界裡的血盟不會撞成一樣。
 *   W.__afkCrest.of(clan) → { key, url }（url 是 data:image/svg+xml，可以直接放進 <img>）
 *   W.__afkCrest.img(clan, px) → '<img …>'
 * ========================================================================== */
(function () {
  'use strict';
  var W = window;
  var tester = function () { return true; };   // 12-02 Ping：正式推出給所有玩家
  function hash(s) { var h = 2166136261; s = String(s || ''); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

  var SHIELD = [
    'M2 2H38V22C38 36 28 43 20 46C12 43 2 36 2 22Z',
    'M3 2H37V26C37 37 29 45 20 46C11 45 3 37 3 26Z',
    'M20 1L38 8V24C38 36 28 44 20 47C12 44 2 36 2 24V8Z',
    'M3 2H37V40L20 46L3 40Z',
    'M2 6Q11 1 20 5Q29 1 38 6V26C38 38 28 44 20 47C12 44 2 38 2 26Z'
  ];
  // 分割：第二色蓋住的區域
  var DIV = [
    '',
    '<rect x="20" y="0" width="20" height="48"/>',
    '<rect x="0" y="24" width="40" height="24"/>',
    '<polygon points="0,0 40,48 40,0"/>',
    '<rect x="20" y="0" width="20" height="24"/><rect x="0" y="24" width="20" height="24"/>',
    '<polygon points="0,44 20,22 40,44 40,48 0,48"/>',
    '<polygon points="0,0 7,0 40,40 40,48 33,48 0,8"/><polygon points="40,0 33,0 0,40 0,48 7,48 40,8"/>',
    '<rect x="16" y="0" width="8" height="48"/><rect x="0" y="17" width="40" height="8"/>',
    '<rect x="0" y="0" width="40" height="11"/>',
    '<polygon points="0,0 20,26 40,0"/>'
  ];
  // 圖騰（中心約在 20,23，大小約 18）
  var CHARGE = [
    '<polygon points="20,12 22.6,19.6 30.5,19.6 24.1,24.3 26.6,32 20,27.3 13.4,32 15.9,24.3 9.5,19.6 17.4,19.6"/>',
    '<path d="M24 12A11 11 0 1 0 24 34A8.5 8.5 0 1 1 24 12Z"/>',
    '<path d="M19 9H21V27H25V29H21V32H23V34H17V32H19V29H15V27H19Z"/>',
    '<path d="M11 30V17L15 22L20 14L25 22L29 17V30Z"/><rect x="11" y="31" width="18" height="3"/>',
    '<path d="M20 10C23 15 29 18 27 26C26 31 23 34 20 34C16 34 13 31 13 27C13 22 17 20 17 15C19 18 20 20 20 22C22 19 21 14 20 10Z"/>',
    '<path d="M10 28C10 18 17 12 30 11C26 14 27 16 24 18C28 18 27 21 23 22C26 23 24 26 20 26C21 28 18 30 10 28Z"/>',
    '<path d="M13 34V19H15V15H18V19H22V15H25V19H27V34H22V28A2 2 0 0 0 18 28V34Z"/>',
    '<path d="M9 23Q20 12 31 23Q20 34 9 23Z"/><circle cx="20" cy="23" r="4" fill="var(--bg)"/>',
    '<polygon points="23,9 13,25 19,25 16,37 27,20 21,20"/>',
    '<path d="M19 35V28H12L17 22H14L20 13L26 22H23L28 28H21V35Z"/>',
    '<polygon points="20,10 29,23 20,36 11,23"/>',
    '<path d="M13 21A7 7 0 0 1 27 21C27 25 25 26 25 29H15C15 26 13 25 13 21Z"/><rect x="16" y="30" width="8" height="4"/><circle cx="17.3" cy="21" r="1.8" fill="var(--bg)"/><circle cx="22.7" cy="21" r="1.8" fill="var(--bg)"/>',
    '<path d="M21 10H23V36H21Z"/><path d="M23 12C30 12 32 18 30 24C27 22 25 22 23 22Z"/>',
    '<circle cx="20" cy="23" r="6"/><path d="M20 11V14M20 32V35M8 23H11M29 23H32M11.5 14.5L13.6 16.6M26.4 29.4L28.5 31.5M11.5 31.5L13.6 29.4M26.4 16.6L28.5 14.5" stroke="var(--fg)" stroke-width="2.4" fill="none"/>',
    '<path d="M11 15L15 19L14 13L20 18L26 13L25 19L29 15L27 26C25 31 23 34 20 35C17 34 15 31 13 26Z"/><circle cx="17" cy="23" r="1.3" fill="var(--bg)"/><circle cx="23" cy="23" r="1.3" fill="var(--bg)"/>',
    '<circle cx="15" cy="15" r="4"/><path d="M17.5 17.5L29 29L27 31L25 29L23 31L21 29L24.5 25.5L15.5 16.5Z"/>',
    '<path d="M20 34C12 29 9 24 11 19C12.5 15 17 14 20 18C23 14 27.5 15 29 19C31 24 28 29 20 34Z"/>',
    '<path d="M12 12L28 34M28 12L12 34" stroke="var(--fg)" stroke-width="3.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="28" cy="12" r="2.2"/>'
  ];
  var COLORS = ['#b91c1c', '#1d4ed8', '#15803d', '#6d28d9', '#1f2937', '#c2410c', '#0f766e', '#9d174d'];
  var METALS = ['#e8c547', '#e5e7eb'];

  function design(seed, salt) {
    var h = hash(seed + '#' + (salt || 0)), r = function (n) { var v = h % n; h = ((Math.floor(h / n) ^ Math.imul(h, 2654435761)) >>> 0); return v; };
    var sh = r(SHIELD.length), dv = r(DIV.length), ch = r(CHARGE.length), c1 = r(COLORS.length), c2 = r(COLORS.length - 1), mt = r(2), inv = r(3) === 0;
    if (c2 >= c1) c2++;
    return { sh: sh, dv: dv, ch: ch, c1: c1, c2: c2, mt: mt, inv: inv, key: [sh, dv, ch, c1, dv ? c2 : 0, mt, inv ? 1 : 0].join('.') };
  }
  function svg(d) {
    var field = d.inv ? METALS[d.mt] : COLORS[d.c1], second = d.inv ? COLORS[d.c1] : COLORS[d.c2], fg = d.inv ? COLORS[d.c2] : METALS[d.mt];
    var id = 'c' + d.key.replace(/\./g, '_');
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 48" style="--fg:' + fg + ';--bg:' + field + '">'
      + '<defs><clipPath id="' + id + '"><path d="' + SHIELD[d.sh] + '"/></clipPath>'
      + '<linearGradient id="g' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient></defs>'
      + '<g clip-path="url(#' + id + ')"><rect width="40" height="48" fill="' + field + '"/><g fill="' + second + '">' + DIV[d.dv] + '</g>'
      + '<g fill="' + fg + '" stroke="#111" stroke-width=".7" stroke-linejoin="round">' + CHARGE[d.ch] + '</g>'
      + '<rect width="40" height="48" fill="url(#g' + id + ')"/></g>'
      + '<path d="' + SHIELD[d.sh] + '" fill="none" stroke="#111" stroke-width="2.2"/><path d="' + SHIELD[d.sh] + '" fill="none" stroke="' + METALS[d.mt] + '" stroke-width=".9" stroke-opacity=".85"/></svg>';
  }
  // 同一個世界裡的血盟依清單順序分配，撞到一樣的就換下一個
  var CACHE = {}, USED = {};
  function world() { try { var w = typeof npcClanGetWorld === 'function' ? npcClanGetWorld(player) : null; return w && Array.isArray(w.clans) ? w.clans.filter(Boolean) : []; } catch (e) { return []; } }
  var lastWorld = '';
  function assignWorld() {
    var L = world(), sig = L.map(function (c) { return c.id; }).join(',');
    if (sig === lastWorld) return; lastWorld = sig;
    L.forEach(function (c) { of(c); });
  }
  function of(clan) {
    var seed = clan && typeof clan === 'object' ? (clan.id || '') + '|' + (clan.name || '') : String(clan || '');
    var c = CACHE[seed]; if (c) return c;
    var d, s = 0; do { d = design(seed, s++); } while (USED[d.key] && s < 50);
    USED[d.key] = seed;
    c = CACHE[seed] = { key: d.key, url: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg(d)) };
    return c;
  }
  function img(clan, px, extra) { var c = of(clan); return '<img class="afk-crest" src="' + c.url + '" alt="" width="' + (px || 20) + '" height="' + Math.round((px || 20) * 1.2) + '" style="display:inline-block;vertical-align:middle;flex:none;filter:drop-shadow(0 1px 1px rgba(0,0,0,.7))' + (extra || '') + '">'; }
  // 攻城、守城現場用：從世界上的 NPC 血盟挑 n 個（宣戰中的優先）
  function pick(n) {
    assignWorld();
    var L = world(); if (!L.length) { var o = []; for (var i = 0; i < n; i++) o.push({ name: '血盟' + (i + 1), id: 'x' + i + '-' + Math.random() }); return o; }
    var war = L.filter(function (c) { return c.war || c.hostile; }), rest = L.filter(function (c) { return !(c.war || c.hostile); });
    var sh = function (a) { return a.slice().sort(function () { return Math.random() - .5; }); };
    return sh(war).concat(sh(rest)).slice(0, n);
  }
  W.__afkCrest = { of: of, img: img, pick: pick, design: design, svg: svg };

  // ── 宣戰列表：每個血盟名字前面放盟徽 ──
  function hookList() {
    var o = W._npcClanHostilePanelHtml; if (typeof o !== 'function' || o.__crest) return;
    var f = function () {
      var html = o.apply(this, arguments);
      try {
        if (!tester()) return html;
        assignWorld();
        var esc = typeof clanEsc === 'function' ? clanEsc : function (x) { return String(x); };
        world().forEach(function (c) {
          var a = '<div class="font-bold text-slate-100 truncate">' + esc(c.name) + '</div>';
          var i = html.indexOf(a); if (i < 0) return;
          html = html.slice(0, i) + '<div class="font-bold text-slate-100 truncate" style="display:flex;align-items:center;gap:8px">' + img(c, 34) + '<span class="truncate">' + esc(c.name) + '</span></div>' + html.slice(i + a.length);
        });
      } catch (e) {}
      return html;
    };
    f.__crest = true; W._npcClanHostilePanelHtml = f; try { (0, eval)('_npcClanHostilePanelHtml = window._npcClanHostilePanelHtml'); } catch (e) {}
  }
  hookList(); W.addEventListener('load', hookList); setTimeout(hookList, 3000);
})();

}catch(e){try{console.error("[pack] afk-clancrest.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-limitbreak.js */
/* ============================================================================
 * afk-limitbreak.js — 限界解放（Ping 2026-11-13 03:42 設計；03:54／04:26 定案；設計稿 docs/limit-break-design.md）
 *
 *   二轉後生效（你與同職業的傭兵；經典模式沒有）。數字都會再乘「限界解放效果提升」（巔峰第二組，之後上線；先 ×1）。
 *     法師   造成的傷害 ×(1＋0.5×目前MP／MP上限)
 *     騎士   受到的傷害 ×(1－0.5×目前HP／HP上限)（不吃減傷上限 75%，在全部減傷算完後另外相乘）
 *     戰士   造成的傷害 ×(1＋0.3×已損失HP／HP上限)
 *     龍騎士 弱點曝光層數上限 ＋min(10, floor((每秒攻擊次數－1)×5))（只有你自己；傭兵沒有弱點曝光）
 *     幻術士 幻覺系攻擊法術 ×(1＋min(30%, 差距÷200 %))；差距＝(大傷＋強化)×(智力＋150)－(小傷＋強化)×(精神＋50)
 *     王族   受到的傷害 ×(1－0.15×min(8,隊伍人數)÷8)（隊伍人數＝你＋還活著的傭兵；跟其他百分比減傷一起算 75% 上限）
 *     妖精   遠距離攻擊 ＋min(15%, 敏捷÷30 %)；寵物、召喚物 ＋min(15%, 精神÷30 %)
 *     黑妖   持續傷害（中毒、流血…）＋min(50%, 力量÷10 %)
 *   能力值用面板總值（超過 200 的部分也算）。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'limitbreak', name: '限界解放', group: '遊戲玩法',
    desc: '二轉後每個職業各有一個依狀態變強的被動（法師看 MP、騎士看 HP、戰士看損失的 HP、龍騎士看攻速、幻術士看武器、王族看隊伍人數、妖精看敏捷與精神、黑暗妖精看力量）' });
  if (T && !T.enabled('limitbreak')) return;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var N = function (x) { return Number(x) || 0; };
  var boost = function (a) { try { return 1 + Math.max(0, N(W.__afkLimitBreakBoost && W.__afkLimitBreakBoost(a))) / 100; } catch (e) { return 1; } };
  var on = function (a) { return !!(a && a.cls && !a.classicMode && N(a.rebirth) >= 2 && !(P() && P().classicMode)); };
  var isPlayer = function (a) { return a === P(); };
  var hpOf = function (a) { var m = N(a.mhp); if (m <= 0) return 1; return Math.max(0, Math.min(1, (isPlayer(a) ? N(a.hp) : N(a.curHp != null ? a.curHp : a.hp)) / m)); };
  var mpOf = function (a) { var m = N(a.mmp); if (m <= 0) return 0; return Math.max(0, Math.min(1, N(a.mp) / m)); };
  var stat = function (a, k) {
    try { if (isPlayer(a) && typeof W.__afkStatTotal === 'function') { var v = N(W.__afkStatTotal(k)); if (v > 0) return v; } } catch (e) {}
    var d = a.d || {}; return Math.max(N(d._raw && d._raw[k]), N(d[k]));
  };
  var party = function () { try { return typeof partyActiveMemberCount === 'function' ? N(partyActiveMemberCount()) : 1; } catch (e) { return 1; } };
  var illusionGap = function (a) {
    var w = a.eq && a.eq.wpn, d = w && typeof DB !== 'undefined' && DB.items[w.id]; if (!d) return 0;
    var en = N(w.en), big = N(d.dmgL) + en, small = N(d.dmgS) + en;
    return big * (stat(a, 'int') + 150) - small * (stat(a, 'wis') + 50);
  };
  var dragonLayers = function () {
    try { var t = typeof playerAttackIntervalTicks === 'function' ? N(playerAttackIntervalTicks(false)) : 0; if (t <= 0) return 0; var aps = 10 / t; return Math.max(0, Math.min(10, Math.floor((aps - 1) * 5))); } catch (e) { return 0; }
  };
  var illuSet = null;
  var illuSk = function (sk) { if (!illuSet) { illuSet = new Set(); Object.keys(DB.skills).forEach(function (k) { var x = DB.skills[k]; if (/^sk_illu_/.test(k) && x && x.type === 'atk' && (x.dmgDice || x.multiDmg)) illuSet.add(x); }); } return illuSet.has(sk); };

  // 數值（百分比；已含效果提升）
  var LB = {
    mage: function (a) { return 50 * mpOf(a) * boost(a); },
    knight: function (a) { return 50 * hpOf(a) * boost(a); },
    warrior: function (a) { return 30 * (1 - hpOf(a)) * boost(a); },
    dragon: function (a) { return isPlayer(a) ? Math.floor(dragonLayers() * boost(a)) : 0; },
    illusion: function (a) { return Math.min(30, Math.max(0, illusionGap(a)) / 200) * boost(a); },
    royal: function (a) { return 15 * Math.min(8, party()) / 8 * boost(a); },
    elfBow: function (a) { return Math.min(15, stat(a, 'dex') / 30) * boost(a); },
    elfPet: function (a) { return Math.min(15, stat(a, 'wis') / 30) * boost(a); },
    dark: function (a) { return Math.min(50, stat(a, 'str') / 10) * boost(a); }
  };

  // ── 造成的傷害：法師、戰士、妖精（弓）、黑妖（持續傷害）──
  var hookDamage = function () {
    var C = W.AFK_CARD_COMBAT; if (!C || typeof C.damage !== 'function' || C.__afkLB) return;
    var o = C.damage;
    C.damage = function (actor, target, amount, opt) {
      var r = o.apply(this, arguments);
      try {
        if (r > 0 && on(actor)) {
          var k = (opt && opt.kind) || '', m = 1;
          if (actor.cls === 'mage' && k !== 'true') m = 1 + LB.mage(actor) / 100;
          else if (actor.cls === 'warrior' && k !== 'true') m = 1 + LB.warrior(actor) / 100;
          else if (actor.cls === 'elf' && k === 'ranged') m = 1 + LB.elfBow(actor) / 100;
          else if (actor.cls === 'dark' && k === 'dot') m = 1 + LB.dark(actor) / 100;
          if (m !== 1) r = Math.max(1, Math.floor(r * m));
        }
      } catch (e) {}
      return r;
    };
    C.__afkLB = true;   // 標在 C 上：之後別的外掛再包一層也不會重複掛
  };
  hookDamage(); W.addEventListener('load', hookDamage);

  // ── 幻術士：幻覺系攻擊法術 ──
  var hookSpell = function () {
    var o = W.__afkSpellRoll; if (typeof o !== 'function' || W.__afkLBSpell) return; W.__afkLBSpell = true;
    var f = function (a, t, sk) {
      var r = o.apply(this, arguments);
      try { if (a && a.cls === 'illusion' && on(a) && sk && illuSk(sk)) { var b = LB.illusion(a); if (b > 0) { r = r || { mult: 1 }; r.mult = (r.mult == null ? 1 : r.mult) * (1 + b / 100); } } } catch (e) {}
      return r;
    };
    f.__afkLB = true; W.__afkSpellRoll = f;
  };
  hookSpell(); W.addEventListener('load', hookSpell);

  // ── 妖精：寵物、召喚物 ──
  var hookComp = function () {
    var R = W.AFK_RELIC_RUNTIME; if (!R || typeof R.companionDamage !== 'function' || R.__afkLB) return;
    var o = R.companionDamage;
    R.companionDamage = function (owner) {
      var v = o.apply(this, arguments);
      try { if (v > 0 && owner && owner.cls === 'elf' && on(owner)) v = Math.max(1, Math.floor(v * (1 + LB.elfPet(owner) / 100))); } catch (e) {}
      return v;
    };
    R.__afkLB = true;
  };
  hookComp(); W.addEventListener('load', hookComp);

  // ── 受到的傷害：王族（一般減傷，吃 75% 上限）、騎士（另外相乘）──
  (W.__afkTakenMods = W.__afkTakenMods || []).push(function (ent) { return (ent && ent.cls === 'royal' && on(ent)) ? 1 - LB.royal(ent) / 100 : 1; });
  var hookTaken = function () {
    var o = W.__afkTaken; if (typeof o !== 'function' || W.__afkLBTaken) return; W.__afkLBTaken = true;
    var f = function (ent, dmg) {
      var v = o.apply(this, arguments);
      try { if (v > 0 && ent && ent.cls === 'knight' && on(ent)) v = Math.max(0, Math.floor(v * (1 - LB.knight(ent) / 100))); } catch (e) {}
      return v;
    };
    f.__afkLB = true; W.__afkTaken = f;
  };
  hookTaken(); W.addEventListener('load', hookTaken);

  // ── 龍騎士：弱點曝光層數上限 ──
  if (typeof W.weakExposeMaxLayers === 'function' && !W.weakExposeMaxLayers.__afkLB) {
    var oW = W.weakExposeMaxLayers;
    var fW = function () { var v = oW.apply(this, arguments); try { var p = P(); if (p && p.cls === 'dragon' && on(p)) v += LB.dragon(p); } catch (e) {} return v; };
    fW.__afkLB = true; W.weakExposeMaxLayers = fW; try { (0, eval)('weakExposeMaxLayers = window.weakExposeMaxLayers'); } catch (e) {}
  }

  // ── 給畫面用：目前的效果文字 ──
  var fmt = function (x) { return (Math.round(x * 10) / 10).toString(); };
  var describe = function (a) {
    a = a || P(); if (!a) return null;
    var base = { mage: '法師', knight: '騎士', warrior: '戰士', dragon: '龍騎士', illusion: '幻術士', royal: '王族', elf: '妖精', dark: '黑暗妖精' };
    var rule = {
      mage: 'MP 越多，造成的傷害越高（MP 滿 +50%）',
      knight: 'HP 越高，受到的傷害越少（HP 滿 −50%，另外計算、不受減傷上限限制）',
      warrior: 'HP 越少，造成的傷害越高（最多 +30%）',
      dragon: '攻擊速度越快，弱點曝光層數上限越高（最多 +10 層）',
      illusion: '武器大傷×(智力＋150) 與 小傷×(精神＋50) 差距越大，幻覺系法術傷害越高（最多 +30%）',
      royal: '隊伍人數越多，受到的傷害越少（8 人 −15%）',
      elf: '敏捷越高，遠距離攻擊傷害越高（最多 +15%）；精神越高，寵物與召喚物傷害越高（最多 +15%）',
      dark: '力量越高，中毒、流血等持續傷害越高（最多 +50%）'
    }[a.cls];
    if (!rule) return null;
    var now = '';
    if (on(a)) {
      if (a.cls === 'mage') now = '造成的傷害 +' + fmt(LB.mage(a)) + '%';
      else if (a.cls === 'knight') now = '受到的傷害 −' + fmt(LB.knight(a)) + '%';
      else if (a.cls === 'warrior') now = '造成的傷害 +' + fmt(LB.warrior(a)) + '%';
      else if (a.cls === 'dragon') now = '弱點曝光上限 +' + LB.dragon(a) + ' 層';
      else if (a.cls === 'illusion') now = '幻覺系法術 +' + fmt(LB.illusion(a)) + '%';
      else if (a.cls === 'royal') now = '受到的傷害 −' + fmt(LB.royal(a)) + '%';
      else if (a.cls === 'elf') now = '遠距離 +' + fmt(LB.elfBow(a)) + '%、寵物與召喚物 +' + fmt(LB.elfPet(a)) + '%';
      else if (a.cls === 'dark') now = '持續傷害 +' + fmt(LB.dark(a)) + '%';
    }
    return { cls: base[a.cls], rule: rule, active: on(a), now: now };
  };
  W.__afkLimitBreak = { on: on, value: LB, describe: describe, boost: boost };
})();

}catch(e){try{console.error("[pack] afk-limitbreak.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-talent2.js */
/* ============================================================================
 * afk-talent2.js — 第二套天賦「極意」（Ping 2026-11-13 03:54／04:26 定案；設計稿 docs/talent2-design.md）
 *
 *   開放：巔峰 500 等以後，每 3 等 1 點（巔峰點數另外算，不共用）。極意本體 135 點＋融會升星 35 點＝170 點（巔峰 1010 等拿滿）。
 *   點法照第一套天賦：六系選三系依序點；A／B 5 顆×1 點、N1／N2 5 顆×2 點、N3 3 顆×3 點、K 1 顆×5 點；三系 K 都點了才能點融會（3 點），
 *   融會可升星 ★1／★2／★3（10／10／15 點），效果 ×1.2／×1.8／×2，★3 另外最終傷害 +2%。點了就鎖定，洗點 50,000 血龍鑽。
 *   紀錄：player.afkTal2 = { o: [系…], n: ['crit.A.1', …], j: -1（沒點融會）／0（☆）／1～3（★） }。只有你自己（天賦本來就只有玩家）。
 *   效果的掛點與近似做法見 docs/formulas.md「極意」。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'talent2', name: '第二套天賦「極意」', group: '遊戲玩法', desc: '巔峰 500 等開放的第二套天賦（六系選三、融會 20 種組合、可升星）' });
  if (T && !T.enabled('talent2')) return;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var N = function (x) { return Number(x) || 0; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var G = function () { return W.LineageGrowth; };
  var now = function () { return Date.now(); };

  // ── 樹的資料 ──
  var SEC = [['A', 5, 1], ['B', 5, 1], ['N1', 5, 2], ['N2', 5, 2], ['N3', 3, 3], ['K', 1, 5]];
  var SECNAME = { A: 'A', B: 'B', N1: 'N1', N2: 'N2', N3: 'N3', K: '核心' };
  var STAR_COST = [3, 10, 10, 15], STAR_MULT = [1, 1.2, 1.8, 2];
  var five = function (a, b) { return [a, a, a, a, b]; };
  var DIRS = {
    crit: { name: '斷罪', sub: '爆擊', color: '#e05252', A: five({ critRate: .3 }, { critRate: 1, critDmg: 5 }), B: five({ critDmg: 2 }, { critDmg: 2 }), N1: { critIgnore: 1 }, N2: { critDmg: 3 },
      N3: [{ critRate: 1 }, { critDmg: 6 }, { critHeal: .5 }], K: { critK: 1 }, kName: '斷罪', kText: '連續 3 次爆擊後，下一次一般攻擊必定是強力一擊（傷害 ×1.5，再加爆擊傷害 +50%）；冷卻 6 秒' },
    chase: { name: '連環', sub: '追擊', color: '#f08a3c', A: five({ aspd: .5 }, { aspd: 2 }), B: five({ chase: .3 }, { chase: 1 }), N1: { chaseDmg: 3 }, N2: { aspd: 1 },
      N3: [{ chase: 1 }, { chaseDmg: 5 }, { chaseMp: 1 }], K: { chaseK: 1 }, kName: '連環', kText: '每第 10 次一般攻擊，必定追擊 2 次' },
    dot: { name: '蝕骨', sub: '持續傷害', color: '#62b85a', A: five({ dot: 1 }, { dot: 3 }), B: five({ debuffDur: 2 }, { debuffDur: 2 }), N1: { vsDebuff: 1 }, N2: { dot: 2 },
      N3: [{ debuffHit: 2 }, { dot: 5 }, { dotSpread: 1 }], K: { dotK: 1 }, kName: '蝕骨', kText: '目標身上每有 1 種負面狀態，你對它的傷害 +3%，最多 +15%' },
    boss: { name: '征王', sub: '頭目', color: '#d9a441', A: five({ boss: .5 }, { boss: 2 }), B: five({ bossDef: .3 }, { bossDef: 1 }), N1: { bossCrit: .5 }, N2: { boss: 1 },
      N3: [{ bossLow: 5 }, { bossSkillDef: 3 }, { bossIgnore: 2 }], K: { bossK: 1 }, kName: '征王', kText: '10 秒內對同一隻頭目命中 20 次，接下來 10 秒你對它的傷害 +10%；冷卻 20 秒' },
    guard: { name: '壁壘', sub: '防守', color: '#7d8fa8', A: five({ finalDef: .2 }, { finalDef: 1 }), B: five({ hp: 1 }, { hp: 3 }), N1: { shield: 2 }, N2: { aoeDef: 1 },
      N3: [{ critDef: 5 }, { dotDef: 5 }, { lowDef: 5 }], K: { guardK: 1 }, kName: '壁壘', kText: '單次受到超過最大 HP 30% 的傷害時，那一下減半；冷卻 20 秒' },
    time: { name: '時律', sub: '冷卻', color: '#6cc6d9', A: five({ cdr: .2 }, { cdr: 1 }), B: five({ mpCut: .5 }, { mpCut: 2 }), N1: { buffDur: 2 }, N2: { castSpd: 1 },
      N3: [{ classCd: 3 }, { dragonCd: 3 }, { cdReset: 2 }], K: { timeK: 1 }, kName: '時律', kText: '每施放 5 次流派技能，下一次不進冷卻（大絕除外）' }
  };
  var ORDER = ['crit', 'chase', 'dot', 'boss', 'guard', 'time'];
  var LABEL = {
    critRate: ['爆擊率', ' 百分點'], critDmg: ['爆擊傷害', '%'], critIgnore: ['爆擊時無視目標傷害減免', '%'], critHeal: ['爆擊時回復最大 HP', '%（每秒最多 1 次）'],
    aspd: ['攻擊速度', '%'], chase: ['追擊機率', '%'], chaseDmg: ['追擊、連擊造成的傷害', '%'], chaseMp: ['追擊命中回 MP', ''],
    dot: ['中毒、流血、燃燒傷害', '%'], debuffDur: ['你施加的負面狀態持續時間', '%'], vsDebuff: ['對有負面狀態的目標傷害', '%'], debuffHit: ['負面狀態命中', '%'], dotSpread: ['目標死亡時，身上的中毒、流血傳給最近一隻怪', ''],
    boss: ['對頭目傷害', '%'], bossDef: ['受到頭目傷害', '%', true], bossCrit: ['對頭目爆擊傷害', '%'], bossLow: ['頭目 HP < 30% 時傷害', '%'], bossSkillDef: ['受到頭目的魔法傷害', '%', true], bossIgnore: ['對頭目無視傷害減免', '%'],
    finalDef: ['最終減傷', '%'], hp: ['HP 上限', '%'], shield: ['自己產生的護盾量', '%'], aoeDef: ['受到的魔法（範圍）傷害', '%', true], critDef: ['受到的爆擊傷害', '%', true], dotDef: ['受到的持續傷害', '%', true], lowDef: ['HP < 30% 時減傷', '%'],
    cdr: ['施法冷卻', '%', true], mpCut: ['MP 消耗', '%', true], buffDur: ['自己施放的增益持續時間', '%'], castSpd: ['施法速度', '%'], classCd: ['流派技能冷卻', '%', true], dragonCd: ['龍語絕技冷卻', '%', true], cdReset: ['施放流派技能後重置該技能冷卻的機率', '%']
  };
  var COMBO = {
    'crit+chase+dot': ['腥風', '爆擊或追擊命中時，10% 機率讓目標的中毒、流血立刻多跳一次', { gore: 10 }],
    'crit+chase+boss': ['弒王', '對頭目的追擊，傷害 +20%', { kingChase: 20 }],
    'crit+chase+guard': ['刃舞', '每次爆擊或追擊，受到的傷害 −1%（5 秒，最多 10 層）', { bladeDance: 1 }],
    'crit+chase+time': ['疾刃', '每次爆擊，所有流派技能冷卻 −0.2 秒（每秒最多 1 次，大絕除外）', { swift: .2 }],
    'crit+dot+boss': ['剮刑', '對中毒或流血的頭目，爆擊傷害 +20%', { flay: 20 }],
    'crit+dot+guard': ['毒甲', '受到攻擊時 10% 機率讓攻擊者中毒（每秒你攻擊力 30%，5 秒）', { venomArmor: 30 }],
    'crit+dot+time': ['瘟咒', '施放技能後 5 秒內，爆擊讓目標的負面狀態延長 1 秒（同一目標最多 +5 秒）', { plague: 1 }],
    'crit+boss+guard': ['王威', '對頭目爆擊時，得到最大 HP 2% 護盾（每 3 秒最多 1 次）', { majesty: 2 }],
    'crit+boss+time': ['處決', '頭目 HP < 30% 時，爆擊傷害 +20%、技能冷卻 −5%', { execute: 20 }],
    'crit+guard+time': ['逆刃', '受到傷害後 3 秒內，爆擊傷害 +10%', { riposte: 10 }],
    'chase+dot+boss': ['群蝕', '追擊命中頭目時疊 1 層：受到你的傷害 +1%（10 秒，最多 10 層）', { swarm: 1 }],
    'chase+dot+guard': ['纏絲', '追擊命中時，回復那一下傷害 2% 的 HP', { silk: 2 }],
    'chase+dot+time': ['連咒', '追擊命中有負面狀態的目標時，5% 機率重置一個流派技能的冷卻（大絕除外）', { chainCurse: 5 }],
    'chase+boss+guard': ['不退', '對頭目每次追擊，受到頭目的傷害 −1%（5 秒，最多 10 層）', { stand: 1 }],
    'chase+boss+time': ['急襲', '對頭目的追擊機率 +5%', { raid: 5 }],
    'chase+guard+time': ['迴旋', '追擊命中時，得到最大 HP 1% 護盾（每秒最多 1 次）', { whirl: 1 }],
    'dot+boss+guard': ['毒王', '頭目身上每有 1 種負面狀態，你受到它的傷害 −2%（最多 −10%）', { venomKing: 2 }],
    'dot+boss+time': ['衰亡', '你對頭目施加的負面狀態持續時間 +20%', { decay: 20 }],
    'dot+guard+time': ['毒霧', '每 10 秒，全部敵人中毒（每秒你攻擊力 20%，5 秒）', { miasma: 20 }],
    'boss+guard+time': ['君臨', '頭目戰開始後 30 秒內，造成的傷害 +15%、受到的傷害 −10%', { reign: 15 }]
  };
  var comboKey = function (o) { return o.slice().sort(function (a, b) { return ORDER.indexOf(a) - ORDER.indexOf(b); }).join('+'); };

  // ── 規則 ──
  var parse = function (id) { var m = /^(\w+)\.(A|B|N1|N2|N3|K)\.(\d)$/.exec(id || ''); if (!m || !DIRS[m[1]]) return null; var s = SEC.filter(function (x) { return x[0] === m[2]; })[0]; if (+m[3] < 1 || +m[3] > s[1]) return null; return { d: m[1], s: m[2], i: +m[3], cost: s[2] }; };
  var fresh = function () { return { o: [], n: [], j: -1 }; };
  var data = function (p) { p = p || P(); if (!p) return null; var t = p.afkTal2; if (!t || typeof t !== 'object' || !Array.isArray(t.o) || !Array.isArray(t.n)) t = p.afkTal2 = fresh(); if (t.j == null) t.j = -1; return t; };
  var complete = function (t, d, s) { var n = SEC.filter(function (x) { return x[0] === s; })[0][1]; for (var i = 1; i <= n; i++) if (t.n.indexOf(d + '.' + s + '.' + i) < 0) return false; return true; };
  var spent = function (t) { var s = 0; t.n.forEach(function (id) { var x = parse(id); s += x ? x.cost : 0; }); for (var k = 0; k <= t.j; k++) s += STAR_COST[k]; return s; };
  var paragonLv = function (p) { try { var g = G() && G().read(p); return g ? N(g.paragon.level) : 0; } catch (e) { return 0; } };
  var pool = function (p) { return Math.max(0, Math.floor((paragonLv(p) - 500) / 3)); };
  var MAXPTS = 170;
  var earned = function (p) { return Math.min(MAXPTS, pool(p)); };
  var canAdd = function (t, id) {
    var x = parse(id); if (!x || t.n.indexOf(id) >= 0) return false;
    var pos = t.o.indexOf(x.d);
    if (pos < 0) { if (t.o.length >= 3 || (t.o.length && !complete(t, t.o[t.o.length - 1], 'K'))) return false; }
    else if (t.o.slice(0, pos).some(function (d) { return !complete(t, d, 'K'); })) return false;
    if (x.i > 1 && t.n.indexOf(x.d + '.' + x.s + '.' + (x.i - 1)) < 0) return false;
    var pre = { N1: ['A'], N2: ['B'], N3: ['A', 'B', 'N1', 'N2'], K: ['N3'] }[x.s] || [];
    return pre.every(function (s) { return complete(t, x.d, s); });
  };
  var allK = function (t) { return t.o.length === 3 && t.o.every(function (d) { return complete(t, d, 'K'); }); };
  var nodeEff = function (id) { var x = parse(id); if (!x) return {}; var def = DIRS[x.d][x.s]; if (Array.isArray(def)) return def[x.i - 1] || {}; return def; };
  var sig = '', cache = {};
  var eff = function (p) {
    p = p || P(); if (!p || p !== P() || p.classicMode) return {};
    var t = data(p); if (!t || !t.n.length) return {};
    var s = t.n.join(',') + '|' + t.j + '|' + t.o.join(','); if (s === sig) return cache;
    var e = {}; t.n.forEach(function (id) { var v = nodeEff(id); for (var k in v) e[k] = (e[k] || 0) + v[k]; });
    if (t.j >= 0 && allK(t)) { var c = COMBO[comboKey(t.o)]; if (c) { var m = STAR_MULT[t.j] * (typeof window.__afkFusionMult === 'function' ? (Number(window.__afkFusionMult()) || 1) : 1);   /* 12-02 巔峰頂點・萬象 */ for (var k2 in c[2]) e[k2] = (e[k2] || 0) + c[2][k2] * m; } if (t.j >= 3) e.finalDmg = (e.finalDmg || 0) + 2; }
    sig = s; cache = e; return e;
  };
  var E = function (k, p) { return N(eff(p)[k]); };

  // ── 操作（點了就鎖定）──
  var save = function () { try { if (typeof saveGame === 'function') saveGame(); } catch (e) {} try { if (typeof recomputeStats === 'function') recomputeStats(); } catch (e) {} };
  var addNode = function (id) {
    var p = P(), t = data(p); if (!p || !t) throw Error('沒有角色');
    if (paragonLv(p) < 500) throw Error('巔峰 500 等開放');
    var x = parse(id); if (!x || !canAdd(t, id)) throw Error('還沒滿足前置節點');
    if (spent(t) + x.cost > earned(p)) throw Error('極意點數不夠');
    if (t.o.indexOf(x.d) < 0) t.o.push(x.d); t.n.push(id); sig = ''; save();
  };
  var starUp = function () {
    var p = P(), t = data(p); if (!allK(t)) throw Error('三系的核心都點了才能點融會'); if (t.j >= 3) throw Error('融會已經 ★3');
    var c = STAR_COST[t.j + 1]; if (spent(t) + c > earned(p)) throw Error('極意點數不夠（需要 ' + c + ' 點）');
    t.j++; sig = ''; save();
  };
  var wash = function () {
    var p = P(), t = data(p); if (!t.n.length && t.j < 0) throw Error('極意還沒有配點');
    var g = G(); if (!g) throw Error('目前不能洗點');
    return g.transaction('極意洗點', function () { g.spendBlood(g.WASH || 50000); p.afkTal2 = fresh(); sig = ''; });
  };

  // ── 文字 ──
  var fmtEff = function (e) { return Object.keys(e).map(function (k) { var L = LABEL[k]; if (!L) return ''; if (!L[1] && k !== 'chaseMp') return L[0]; return L[0] + ' ' + (L[2] ? '−' : '+') + e[k] + L[1]; }).filter(Boolean).join('、'); };
  var nodeText = function (id) { var x = parse(id); if (!x) return ''; if (x.s === 'K') return DIRS[x.d].kName + '：' + DIRS[x.d].kText; return fmtEff(nodeEff(id)); };

  // ── 畫面（「天賦・巔峰」多一個分頁）──
  var view = { dir: 'crit' };
  // 星圖（跟天賦一樣一圈；共用 LineageGrowthViews.constellation）
  var xState = function (t, pts, used, op, id) { var x = parse(id); if (!x) return 'locked'; if (t.n.indexOf(id) >= 0) return 'lit'; return op && canAdd(t, id) && used + x.cost <= pts ? 'available' : 'locked'; };
  var xReason = function (st) { return st === 'lit' ? '已點亮' : st === 'available' ? '可點亮 · 點擊圓點配置' : '需先完成前置節點，或點數不夠；每系完成核心後才能選下一系（最多三系）。'; };
  var xInspect = function (id) {
    var p = P(), t = data(p); if (!p || !t) return ''; var x = parse(id); if (!x) return ''; var D = DIRS[x.d], st = xState(t, earned(p), spent(t), paragonLv(P()) >= 500, id);
    return '<span class="growth-eyebrow">' + D.name + ' · ' + (x.s === 'K' ? '核心' : x.s + ' · ' + x.i) + '</span><div class="growth-insignia" style="--branch:' + D.color + '"><span class="growth-emblem" style="background-image:url(assets/ui/growth-v5/tal2/tal2_icon_' + x.d + '.webp)"></span></div><h3>' + D.name + ' · ' + (x.s === 'K' ? '核心 K' : x.s + ' 節點 ' + x.i) + '</h3><p class="growth-effect">' + esc(nodeText(id)) + '</p><div class="growth-detail-cost"><span>點亮消耗</span><b>' + x.cost + ' 點</b></div><p class="growth-state ' + st + '">' + xReason(st) + '</p><div class="growth-inspect-rule">A／B 每顆 1 點、N1／N2 每顆 2 點<br>N3 每顆 3 點、核心 5 點<br>A → N1 · B → N2<br>四組全滿 → N3 → 核心<br>每系 44 點 · 三系核心後點融會</div>';
  };
  var xTree = function (t, pts, used, op) {
    var V = W.LineageGrowthViews; if (!V || !V.constellation) return '';
    return V.constellation({ cmd: 'ext:t2|', dirs: ORDER.map(function (d) { return { k: d, name: DIRS[d].name, sub: DIRS[d].sub, color: DIRS[d].color, icon: 'assets/ui/growth-v5/tal2/tal2_icon_' + d + '.webp', bg: 'assets/ui/growth-v5/tal2/tal2_bg_' + d + '.webp' }; }), dir: view.dir, order: t.o,
      costs: { A: SEC[0][2], B: SEC[1][2], N1: SEC[2][2], N2: SEC[3][2], N3: SEC[4][2], K: SEC[5][2] }, state: function (id) { return xState(t, pts, used, op, id); }, desc: nodeText, inspect: xInspect, selected: view.sel,
      coreLabel: function (d) { return DIRS[d].kName + ' · 核心 ' + SEC[5][2] + ' 點'; } });
  };
  var render = function () {
    var p = P(), t = data(p); if (!p || !t) return '';
    var lv = paragonLv(p), pts = earned(p), used = spent(t), open = lv >= 500;
    var h = '<div class="growth-heading"><div><span class="growth-eyebrow">MASTERY</span><h3>極意</h3></div><div class="growth-balance"><b>' + Math.max(0, pts - used) + '</b><span>可用極意點<small>已配置 ' + used + ' / ' + pts + '（最多 ' + MAXPTS + '）</small></span></div></div>';
    h += '<p class="t2-note">' + (open ? '巔峰 500 等以後每 3 等得到 1 點（目前 P' + lv + '）。六系選三系依序點滿；三系核心都點了可以點「融會」，再升星。點了就鎖定，洗點 50,000 血龍鑽。' : '巔峰 500 等開放（目前 P' + lv + '）。') + '</p>';
    h += xTree(t, pts, used, paragonLv(P()) >= 500);
    var ck = t.o.length === 3 ? COMBO[comboKey(t.o)] : null;
    h += '<div class="t2-fuse"><span class="growth-eyebrow">FUSION</span><b>融會' + (ck ? '・' + esc(ck[0]) : '') + (t.j >= 0 ? ' ' + (t.j ? '★'.repeat(t.j) : '☆') : '') + '</b>';
    if (!ck) h += '<small>選滿三系後才知道是哪一種融會（六系選三共 20 種）。</small>';
    else {
      h += '<small>' + esc(ck[1]) + '</small><small>倍率：☆ ×1、★1 ×1.2、★2 ×1.8、★3 ×2（★3 另外最終傷害 +2%）；目前 ' + (t.j >= 0 ? '×' + STAR_MULT[t.j] : '未點') + '</small>';
      var next = t.j + 1, can2 = allK(t) && next <= 3 && used + STAR_COST[next] <= pts;
      if (next <= 3) h += '<button type="button" class="growth-primary" data-growth="ext:t2|star|1" ' + (can2 ? '' : 'disabled') + '>' + (next === 0 ? '點亮融會（3 點）' : '升到 ★' + next + '（' + STAR_COST[next] + ' 點）') + '</button>';
    }
    h += '</div>';
    h += '<div class="growth-bottom"><p class="growth-note">極意點數跟巔峰點數分開算。之後的第三套天賦「匣之」在融會 ★3 後開啟。</p><div class="growth-actions"><button type="button" class="growth-primary" data-growth="ext:t2|wash|1">洗點（50,000 血龍鑽）</button></div></div>';
    return h;
  };
  var click = function (cmd, arg) {
    if (cmd === 'dir') { view.dir = arg; view.sel = arg + '.A.1'; return; }
    if (cmd === 'node') { view.sel = arg; var p0 = P(), t0 = data(p0); if (xState(t0, earned(p0), spent(t0), paragonLv(P()) >= 500, arg) === 'available') addNode(arg); return; }
    if (cmd === 'star') { starUp(); return; }
    if (cmd === 'wash') { if (!confirm('花 50,000 血龍鑽洗掉極意目前的全部點數？\n點數會全部退還，讓你重新配一次。')) return; return wash(); }
  };
  (W.LineageGrowthExtraTabs = W.LineageGrowthExtraTabs || {}).t2 = { name: '極意', order: 1, visible: function () { var p = P(); return !!(p && !p.classicMode && N(p.rebirth) >= 1); }, view: render, click: click, inspect: xInspect };

  // ════════ 效果 ════════
  var ticks = function () { return (typeof state !== 'undefined' && state) ? N(state.ticks) : 0; };
  var st = function (p) { return p._afkT2s || (p._afkT2s = { crits: 0, critK: 0, critKcd: 0, heal: 0, hits: 0, bossHits: [], bossBuff: null, bossKcd: 0, guardKcd: 0, casts: 0, dance: [], stand: [], swarm: {}, hurtAt: 0, shieldAt: 0, whirlAt: 0, swiftAt: 0, castAt: 0, fight: null, miasma: 0 }); };
  var hasDebuffN = function (t) {
    var n = 0, s = t && t.st; if (s) for (var k in s) { if (/^(poisonTick|poisonDmg|poisonStacks|poisonUnit|blindVal)$/.test(k)) continue; if (N(s[k]) > 0) n++; }
    if (t && t.bleeds && t.bleeds.length) n++;
    return n;
  };
  var hasDot = function (t) { return !!(t && ((t.st && N(t.st.poison) > 0) || (t.bleeds && t.bleeds.length))); };
  var mhp = function (p) { return Math.max(1, N(p.mhp)); };
  var shieldOf = function (p, ratio, src) { try { var R = W.AFK_RELIC_RUNTIME; if (R && R.api && R.api.shield) R.api.shield(p, mhp(p) * ratio, { source: src, owner: p, duration: 6 }); } catch (e) {} };
  var stack = function (arr, ms, max) { var t = now(); while (arr.length && arr[0] < t) arr.shift(); arr.push(t + ms); while (arr.length > max) arr.shift(); };
  var live = function (arr) { var t = now(); while (arr.length && arr[0] < t) arr.shift(); return arr.length; };
  var cdShift = function (p, sec, skipUlt) { try { var cp = p.classPath, cds = cp && cp.cooldowns; if (!cds) return; for (var k in cds) { if (skipUlt && k === 'ult') continue; cds[k] = N(cds[k]) - sec * 1000; } } catch (e) {} };

  // 能力（重算時）
  if (W.__afkMaxAdd && W.__afkMaxAdd.add) W.__afkMaxAdd.add(function (p) {
    var e = eff(p); if (!e || !p.d) return; var d = p.d;
    var cr = N(e.critRate); if (cr) { d.meleeCrit = N(d.meleeCrit) + cr; d.rangedCrit = N(d.rangedCrit) + cr; d.magicCrit = N(d.magicCrit) + cr; }
    var cd = N(e.critDmg) + N(e.critIgnore); if (cd) ['melee', 'ranged', 'magic'].forEach(function (k) { d[k + 'CritDmg'] = N(d[k + 'CritDmg']) + cd; });
    if (e.hp) p.mhp = Math.floor(N(p.mhp) * (1 + e.hp / 100));
  });

  // 攻速、施法速度、冷卻
  if (typeof W.playerAttackIntervalTicks === 'function') {
    var oItv = W.playerAttackIntervalTicks;
    W.playerAttackIntervalTicks = function () { var v = oItv.apply(this, arguments); try { var a = E('aspd'); if (a && v > 0) v = v / (1 + a / 100); } catch (e) {} return v; };
  }
  if (typeof W.getAutoCastInterval === 'function') {
    var oCast = W.getAutoCastInterval;
    W.getAutoCastInterval = function (actor) { var v = oCast.apply(this, arguments); try { if (actor === P() && v > 0) { var m = (1 - E('castSpd') / 100) * (1 - E('cdr') / 100); if (m < 1) v = v * m; } } catch (e) {} return v; };
  }
  var oCdr = W.__afkCdrMult;
  W.__afkCdrMult = function (p, s) {
    var m = typeof oCdr === 'function' ? oCdr.apply(this, arguments) : 1;
    try {
      if (p !== P() || !s || s.type === '大絕') return m;
      var e = eff(p), S = st(p); m *= 1 - N(e.cdr) / 100;
      m *= 1 - (s.type === '龍魔法' ? N(e.dragonCd) : N(e.classCd)) / 100;
      if (e.execute) { var tg = null; try { tg = (mapState.mobs || []).filter(function (x) { return x && x.boss && x.curHp > 0; })[0]; } catch (er) {} if (tg && tg.curHp / Math.max(1, N(tg.hp || tg.mhp)) < .3) m *= 1 - 5 * (e.execute / 20) / 100; }
      S.castAt = now();
      if (e.timeK) { S.casts++; if (S.casts > 5) { S.casts = 0; return 0.001; } }
      if (e.cdReset && Math.random() * 100 < e.cdReset) return 0.001;
    } catch (er) {}
    return m;
  };

  // MP 消耗、增益持續時間（成長事件）
  var hookEvent = function () {
    var g = G(); if (!g || g.__afkT2) return; var o = g.event;
    g.event = function (name, c) {
      var r = o.apply(this, arguments);
      try {
        var p = c && c.actor; if (!p || p !== P()) return r; var e = eff(p);
        if (name === 'beforeCast' && e.mpCut && c.mpCost > 0) c.mpCost *= Math.max(0, 1 - e.mpCut / 100);
        if (name === 'onCast' && c.success && c.skill && c.skill.type === 'buff' && e.buffDur && p.buffs && p.buffs[c.skillId] > 0) p.buffs[c.skillId] = Math.floor(p.buffs[c.skillId] * (1 + e.buffDur / 100));
        if (name === 'beforeHit' && c.target) {
          var t = c.target, add = 0, S = st(p);
          if (c.critical) {
            if (t.boss && e.bossCrit) add += e.bossCrit;
            if (t.boss && e.flay && hasDot(t)) add += e.flay;
            if (t.boss && e.execute && t.curHp / Math.max(1, N(t.hp || t.mhp)) < .3) add += e.execute;
            if (e.riposte && now() - S.hurtAt < 3000) add += e.riposte;
          }
          if (S.critK > 0 && e.critK) { S.critK = 0; add += 50; c.damage *= 1.5; }
          if (add) c.damage *= 1 + add / 100;
        }
        if (name === 'afterHit' && c.target) afterHit(p, c, e);
      } catch (er) {}
      return r;
    };
    g.__afkT2 = true;
  };
  hookEvent(); W.addEventListener('load', hookEvent);

  var chasing = function () { return !!W.__afkChasing; };
  var afterHit = function (p, c, e) {
    var S = st(p), t = c.target, crit = !!c.critical, ch = chasing();
    if (crit) {
      if (e.critHeal && now() - S.heal >= 1000) { S.heal = now(); p.hp = Math.min(mhp(p), N(p.hp) + Math.floor(mhp(p) * e.critHeal / 100)); }
      if (e.critK && now() >= S.critKcd) { S.crits++; if (S.crits >= 3) { S.crits = 0; S.critK = 1; S.critKcd = now() + 6000; } }
      if (e.swift && now() - S.swiftAt >= 1000) { S.swiftAt = now(); cdShift(p, e.swift, true); }
      if (e.majesty && t.boss && now() - S.shieldAt >= 3000) { S.shieldAt = now(); shieldOf(p, e.majesty / 100, 'talent2-majesty'); }
      if (e.plague && now() - S.castAt < 5000 && t.st) { var ext = Math.min(50, N(t._afkT2Plague) + 10 * e.plague) - N(t._afkT2Plague); if (ext > 0) { t._afkT2Plague = N(t._afkT2Plague) + ext; for (var k in t.st) if (!/^(poisonTick|poisonDmg|poisonStacks|poisonUnit|blindVal)$/.test(k) && N(t.st[k]) > 0) t.st[k] += ext; } }
    } else S.crits = 0;
    if (crit || ch) {
      if (e.bladeDance) stack(S.dance, 5000, 10);
      if (e.gore && Math.random() * 100 < e.gore && hasDot(t)) { var dmg = N(t.st && t.st.poison > 0 ? t.st.poisonDmg : 0); (t.bleeds || []).forEach(function (b) { dmg += N(b.dmg); }); if (dmg > 0 && G()) G().secondaryHit(p, t, dmg, 'magic'); }
    }
    if (ch) {
      if (e.chaseMp) p.mp = Math.min(N(p.mmp), N(p.mp) + e.chaseMp);
      if (e.silk) p.hp = Math.min(mhp(p), N(p.hp) + Math.floor(N(c.actualDamage || c.damage) * e.silk / 100));
      if (e.whirl && now() - S.whirlAt >= 1000) { S.whirlAt = now(); shieldOf(p, e.whirl / 100, 'talent2-whirl'); }
      if (t.boss && e.stand) stack(S.stand, 5000, 10);
      if (t.boss && e.swarm) { var sw = t._afkT2Swarm || (t._afkT2Swarm = []); stack(sw, 10000, 10); }
      if (e.chainCurse && hasDebuffN(t) && Math.random() * 100 < e.chainCurse) cdShift(p, 9999, true);
    }
    if (t.boss && e.bossK && now() >= S.bossKcd) { S.bossHits = S.bossHits.filter(function (x) { return x.t === t && now() - x.at < 10000; }); S.bossHits.push({ t: t, at: now() }); if (S.bossHits.length >= 20) { S.bossHits = []; S.bossBuff = { t: t, until: now() + 10000 }; S.bossKcd = now() + 20000; } }
    if (e.chaseK) { S.hits++; }
  };

  // 造成的傷害
  var hookDamage = function () {
    var C = W.AFK_CARD_COMBAT; if (!C || typeof C.damage !== 'function' || C.__afkT2) return;
    var o = C.damage;
    C.damage = function (actor, target, amount, opt) {
      var r = o.apply(this, arguments);
      try {
        var p = P(); if (!(r > 0) || !p || actor !== p || !target) return r;
        var e = eff(p); if (!e || !Object.keys(e).length) return r;
        var S = st(p), kind = (opt && opt.kind) || '', add = 0;
        if (kind === 'dot' && e.dot) add += e.dot;
        var nd = 0; if ((e.vsDebuff || e.dotK) && (nd = hasDebuffN(target))) { add += N(e.vsDebuff); if (e.dotK) add += Math.min(15, 3 * nd); }
        if (target.boss) {
          add += N(e.boss) + N(e.bossIgnore);
          if (e.bossLow && target.curHp / Math.max(1, N(target.hp || target.mhp)) < .3) add += e.bossLow;
          if (S.bossBuff && S.bossBuff.t === target && S.bossBuff.until > now()) add += 10;
          if (chasing() && e.kingChase) add += e.kingChase;
          if (target._afkT2Swarm) add += live(target._afkT2Swarm) * N(e.swarm || 1);
          if (e.reign) { var f = S.fight; if (!f || f.t !== target) f = S.fight = { t: target, at: now() }; if (now() - f.at < 30000) add += e.reign; }
        }
        if (chasing()) add += N(e.chaseDmg);
        var m = (1 + add / 100) * (1 + N(e.finalDmg) / 100);
        if (m !== 1) r = Math.max(1, Math.floor(r * m));
      } catch (er) {}
      return r;
    };
    C.__afkT2 = true;
  };
  hookDamage(); W.addEventListener('load', hookDamage);

  // 受到的傷害
  (W.__afkTakenMods = W.__afkTakenMods || []).push(function (ent, mob, kind) {
    var p = P(); if (!p || ent !== p) return 1; var e = eff(p); if (!e || !Object.keys(e).length) return 1;
    var S = st(p), cut = 0;
    if (mob && mob.boss) { cut += N(e.bossDef); if (kind === 'magic') cut += N(e.bossSkillDef); cut += live(S.stand) * N(e.stand); if (e.venomKing) cut += Math.min(5, hasDebuffN(mob)) * e.venomKing; if (e.reign && S.fight && S.fight.t === mob && now() - S.fight.at < 30000) cut += e.reign * 10 / 15; }
    if (kind === 'magic') cut += N(e.aoeDef); else if (kind === 'dot') cut += N(e.dotDef);
    if (N(p.hp) / mhp(p) < .3) cut += N(e.lowDef);
    cut += live(S.dance) * N(e.bladeDance);
    return Math.max(0, 1 - cut / 100);
  });
  var hookTaken = function () {
    var o = W.__afkTaken; if (typeof o !== 'function' || W.__afkT2Taken) return; W.__afkT2Taken = true;
    W.__afkTaken = function (ent, dmg, mob) {
      var v = o.apply(this, arguments);
      try {
        var p = P(); if (!(v > 0) || ent !== p) return v; var e = eff(p), S = st(p);
        S.hurtAt = now();
        if (e.finalDef) v = Math.floor(v * (1 - e.finalDef / 100));
        if (e.guardK && v > mhp(p) * .3 && now() >= S.guardKcd) { S.guardKcd = now() + 20000; v = Math.floor(v / 2); }
        if (e.venomArmor && mob && mob.curHp > 0 && Math.random() < .1 && typeof applyMobStatus === 'function') { var atk = Math.max(1, N(p.d && (p.d.meleeDmg || p.d.magicDmg))) * e.venomArmor / 100; applyMobStatus(mob, { kind: 'poison', dur: 50, dmg: Math.floor(atk), tick: 10, force: true }, '毒甲'); }
      } catch (er) {}
      return v;
    };
  };
  hookTaken(); W.addEventListener('load', hookTaken);

  // 護盾量
  var hookShield = function () {
    var R = W.AFK_RELIC_RUNTIME; if (!R || !R.api || typeof R.api.shield !== 'function' || R.api.__afkT2) return;
    var o = R.api.shield; R.api.shield = function (actor, amount, opt) { try { var p = P(), x; if (actor === p && (x = E('shield'))) amount = amount * (1 + x / 100); } catch (e) {} return o.call(this, actor, amount, opt); }; R.api.__afkT2 = true;
  };
  hookShield(); W.addEventListener('load', hookShield);

  // 負面狀態：持續時間、命中、衰亡
  if (typeof W.applyMobStatus === 'function') {
    var oSt = W.applyMobStatus;
    W.applyMobStatus = function (m, s) {
      try {
        var p = P(), e = p && eff(p);
        if (e && s && typeof s === 'object' && (e.debuffDur || e.debuffHit || (e.decay && m && m.boss))) {
          var mul = 1 + (N(e.debuffDur) + (m && m.boss ? N(e.decay) : 0)) / 100, s2 = Object.assign({}, s);
          if (s2.dur) s2.dur = Math.round(s2.dur * mul);
          if (e.debuffHit) s2.hitOff = N(s2.hitOff) + e.debuffHit * .2;
          arguments[1] = s2;
        }
      } catch (er) {}
      return oSt.apply(this, arguments);
    };
  }

  // 目標死亡：毒、流血傳給最近一隻
  // 保險：任何來源把出血疊超過上限（最多 200 層）就砍回上限，避免陣列無限長大拖垮網頁
  setInterval(function () { try { (mapState.mobs || []).forEach(function (m) { if (m && m.bleeds && m.bleeds.length > 200) { var c = Math.min(200, Math.max(5, N(m._bleedCap) || 50)); m.bleeds = m.bleeds.slice(m.bleeds.length - c); } }); } catch (e) {} }, 1000);
  if (typeof W.killMob === 'function') {
    var oKill = W.killMob;
    W.killMob = function (i) {
      try {
        var p = P(), e = p && eff(p), t = mapState.mobs[i];
        if (e && e.dotSpread && t && hasDot(t)) {
          var o2 = (mapState.mobs || []).filter(function (x) { return x && x !== t && x.curHp > 0 && !x._dead; })[0];
          if (o2) { o2.st = o2.st || newMobStatus(); if (t.st && t.st.poison > 0) { o2.st.poison = Math.max(N(o2.st.poison), t.st.poison); o2.st.poisonDmg = Math.max(N(o2.st.poisonDmg), N(t.st.poisonDmg)); } if (t.bleeds && t.bleeds.length) { var cap2 = Math.max(N(o2._bleedCap), N(t._bleedCap), 5); o2.bleeds = (o2.bleeds || []).concat(t.bleeds.map(function (b) { return Object.assign({}, b); })); if (o2.bleeds.length > cap2) o2.bleeds = o2.bleeds.slice(o2.bleeds.length - cap2); o2._bleedCap = cap2; } }   // 11-15 修正：轉移出血要照層數上限，不然長時間打王會一直疊（Ping 回報 250 萬層、網頁崩潰）
        }
      } catch (er) {}
      return oKill.apply(this, arguments);
    };
  }

  // 追擊（跟巔峰的追擊共用「正在追擊」旗標，追擊出來的那一下不會再追擊）
  if (typeof W.playerAttack === 'function') {
    var oAtk = W.playerAttack;
    W.playerAttack = function () {
      var r = oAtk.apply(this, arguments);
      try {
        var p = P(); if (!p || p.dead || W.__afkChasing) return r; var e = eff(p), S = st(p);
        var times = 0, chance = N(e.chase);
        try { var tg = (mapState.mobs || []).filter(function (x) { return x && x.boss && x.curHp > 0; })[0]; if (tg && e.raid) chance += e.raid; } catch (er) {}
        if (chance && Math.random() * 100 < chance) times = 1;
        if (e.chaseK && S.hits >= 10) { S.hits = 0; times = 2; }
        for (var i = 0; i < times; i++) { W.__afkChasing = true; try { oAtk.apply(this, arguments); } finally { W.__afkChasing = false; } }
      } catch (er) { W.__afkChasing = false; }
      return r;
    };
  }

  // 毒霧：每 10 秒全部敵人中毒
  setInterval(function () {
    try { var p = P(); if (!p || p.dead || typeof state === 'undefined' || !state.running) return; var e = eff(p); if (!e.miasma) return;
      var atk = Math.max(1, N(p.d && (p.d.meleeDmg || p.d.magicDmg))) * e.miasma / 100;
      (mapState.mobs || []).forEach(function (m) { if (m && m.curHp > 0 && !m._dead && typeof applyMobStatus === 'function') applyMobStatus(m, { kind: 'poison', dur: 50, dmg: Math.floor(atk), tick: 10, force: true }, '毒霧'); });
    } catch (er) {}
  }, 10000);

  // 受到的爆擊傷害（afk-enemyx 讀；敵人會爆擊了，Ping 11-13 13:39）
  var oCritT2 = W.__afkEnemyCritDef;   // 接在巔峰（afk-paragon2）之後
  W.__afkEnemyCritDef = function (ent) { var v = typeof oCritT2 === 'function' ? N(oCritT2(ent)) : 0; return ent && ent === P() ? v + E('critDef', ent) : v; };
  W.LineageTalent2 = { DIRS: DIRS, COMBO: COMBO, data: data, eff: eff, spent: spent, earned: earned, pool: pool, canAdd: canAdd, addNode: addNode, starUp: starUp, wash: wash, comboKey: comboKey, nodeText: nodeText, MAXPTS: MAXPTS };
})();

}catch(e){try{console.error("[pack] afk-talent2.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-enemyx.js */
/* ============================================================================
 * afk-enemyx.js — 敵人變強（Ping 2026-11-13 13:34 提出、13:39 定案；設計稿 docs/enemy-crit-design.md）
 *
 *                     一般世界            次元裂縫
 *   爆擊             50%，×2.5            70%，×3
 *   重擊（物理）     30%，×1.5            50%，×2
 *   追加攻擊         每次 30%，最多 3 次   每次 50%，最多 5 次（中了才判下一次；一般攻擊）
 *   共鳴（施法）     30% 再放一次          50%
 *   魔擊             共鳴放出來的那一下傷害 +100%
 *   穿透武器         —                    無視你 50% 的傷害減免（把被 DR 擋掉的一半加回來）
 *   王               一般攻擊 0.1% 即死（打成致命傷害，「不屈命運」這類免死照樣能擋）；所有攻擊 ×1.5；法術改成無屬性
 *   小怪自我回血     每 5 秒回最大 HP 0.5%，5 秒內被物理打過只回 0.1%
 *   GD之子的期待：機率跟次元裂縫一樣，敵人的傷害再 +100%（×2）。
 *   對象：所有敵人打你和你的傭兵；經典模式不套用。
 *   你的「受到的爆擊傷害 −x%」：W.__afkEnemyCritDef(ent) 回傳百分比（極意壁壘 N3 第一顆）。
 *   抗暴：W.__afkEnemyCritRateDef(ent) 回傳百分點，從敵人爆擊率扣掉；受到的重擊傷害 −x%：W.__afkEnemyHeavyDef(ent)，只減重擊多出來的部分（巔峰 4000、神聖衣星守）。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'enemyx', name: '敵人爆擊、重擊、追加攻擊', group: '遊戲玩法', desc: '（席琳夢域鏡以上）敵人會爆擊、重擊、追加攻擊、共鳴魔擊；王的一般攻擊有機率即死；小怪會自我回血。次元裂縫裡更強' });
  if (T && !T.enabled('enemyx')) return;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var N = function (x) { return Number(x) || 0; };
  // 11-16（Ping）：敵人爆擊、重擊、追加攻擊、共鳴、王即死、小怪回血只在夢域鏡以上（次元裂縫開著時夢域鏡也開著）
  var dreamUp = function () { try { return !!((W.__afkDreamHell && W.__afkDreamHell.on && W.__afkDreamHell.on()) || (W.__afkDimRiftOn && W.__afkDimRiftOn())); } catch (e) { return false; } };
  var on = function () { var p = P(); return !!(p && !p.classicMode && dreamUp()); };
  var rift = function () { try { return typeof W.__afkDimRiftOn === 'function' && !!W.__afkDimRiftOn(); } catch (e) { return false; } };
  var R = {
    normal: { crit: .5, critX: 2.5, heavy: .3, heavyX: 1.5, chase: .3, chaseMax: 3, reso: .3, pierce: 0 },
    rift: { crit: .7, critX: 3, heavy: .5, heavyX: 2, chase: .5, chaseMax: 5, reso: .5, pierce: .5 }
  };
  var BOSS_X = 1.5, BOSS_KILL = .001, MAGIC_X = 2;
  // GD之子的期待（Ping 11-13 13:41／13:42）：機率跟次元裂縫一樣，敵人的傷害再 +100%（×2）
  var gd = function () { try { return typeof W.__afkGdRiftOn === 'function' && !!W.__afkGdRiftOn(); } catch (e) { return false; } };
  R.gd = Object.assign({}, R.rift, { dmgX: 2 });
  var cfg = function () { return gd() ? R.gd : rift() ? R.rift : R.normal; };
  var enemy = function (m) { return !!(m && m.curHp != null && !m._isAlly && !m._allyName && m.race !== '建築'); };
  var basic = 0, magicX = 0, chasing = false;
  var tag = function (h) { try { if (typeof logCombat === 'function' && !(typeof state !== 'undefined' && state.ff)) logCombat(h, 'enemy'); } catch (e) {} };

  // ── 受到的傷害（在其他所有受傷修正之後）──
  var hookTaken = function () {
    var o = W.__afkTaken; if (typeof o !== 'function' || W.__afkEnemyX) return; W.__afkEnemyX = true;
    W.__afkTaken = function (ent, dmg, mob, kind) {
      var v = o.apply(this, arguments);
      try {
        if (!(v > 0) || !on() || !ent || !enemy(mob) || kind === 'dot' || kind === 'true') return v;
        var c = cfg(), m = 1, txt = [];
        if (c.dmgX) m *= c.dmgX;
        if (mob.boss) m *= BOSS_X;
        if (magicX && kind === 'magic') { m *= MAGIC_X; txt.push('魔擊'); }
        var crR = c.crit; try { var ad = N(W.__afkEnemyCritRateDef && W.__afkEnemyCritRateDef(ent)); if (ad) crR = Math.max(0, crR - ad / 100); } catch (e) {}
        if (Math.random() < crR) { var cx = c.critX; try { var cd = N(W.__afkEnemyCritDef && W.__afkEnemyCritDef(ent)); if (cd) cx = cx * (1 - cd / 100); } catch (e) {} m *= cx; txt.push('爆擊'); }
        if (kind !== 'magic' && Math.random() < c.heavy) { var hx = c.heavyX; try { var hd = N(W.__afkEnemyHeavyDef && W.__afkEnemyHeavyDef(ent)); if (hd) hx = 1 + (hx - 1) * (1 - Math.min(100, hd) / 100); } catch (e) {} m *= hx; txt.push('重擊'); }
        if (c.pierce && kind !== 'magic' && ent.d) { var dr = N(ent.d.dr) + N(ent.d.dmgReduc); if (dr > 0) v += Math.floor(dr * c.pierce); }
        v = Math.max(1, Math.floor(v * m));
        if (mob.boss && basic && kind !== 'magic' && Math.random() < BOSS_KILL) {
          var hp = ent === P() ? N(ent.hp) : N(ent.curHp != null ? ent.curHp : ent.hp);
          v = Math.max(v, hp + N(ent.mhp));
          tag('<span class="font-bold" style="color:#f87171">【斷命】</span>' + (mob.n || '') + ' 的一擊直取性命！');
        } else if (txt.length && ent === P()) tag('<span style="color:#fca5a5">' + (mob.n || '') + ' ' + txt.join('＋') + '！</span>');
      } catch (e) {}
      return v;
    };
  };
  hookTaken(); W.addEventListener('load', hookTaken);

  // ── 寵物、召喚物、守衛也會被爆擊、重擊（Ping 11-15：要讓牠們容易死）──
  //   這三種受傷都會乘 teamDmgReduceMult(true)；在敵人打牠們的那幾個函式裡記下「誰打誰」，乘的時候順便判定爆擊、重擊。
  //   減免：W.__afkMinionCritRateDef／__afkMinionCritDef／__afkMinionHeavyDef（巔峰 4000）
  var mctx = null;
  ['enemyAttackPet', 'applyMobMagicToPet', 'enemyAttackSummon', 'applyMobMagicToSummon', 'enemyAttackGuard', 'applyMobMagicToGuard'].forEach(function (fn) {
    var o = W[fn]; if (typeof o !== 'function' || o.__afkEx) return;
    var w = function (mob) { var prev = mctx; mctx = { mob: mob, kind: /Magic/.test(fn) ? 'magic' : 'phys', used: false }; try { return o.apply(this, arguments); } finally { mctx = prev; } };
    w.__afkEx = true; W[fn] = w;
  });
  if (typeof W.teamDmgReduceMult === 'function') {
    var oTdrX = W.teamDmgReduceMult;
    W.teamDmgReduceMult = function (forMinion) {
      var m = oTdrX.apply(this, arguments);
      try {
        if (!forMinion || !mctx || mctx.used || !on() || !enemy(mctx.mob)) return m;
        mctx.used = true;
        var c = cfg(), x = 1;
        var crR = c.crit - N(W.__afkMinionCritRateDef && W.__afkMinionCritRateDef()) / 100;
        if (Math.random() < Math.max(0, crR)) x *= c.critX * (1 - Math.min(100, N(W.__afkMinionCritDef && W.__afkMinionCritDef())) / 100);
        if (mctx.kind !== 'magic' && Math.random() < c.heavy) x *= 1 + (c.heavyX - 1) * (1 - Math.min(100, N(W.__afkMinionHeavyDef && W.__afkMinionHeavyDef())) / 100);
        m *= x;
      } catch (e) {}
      return m;
    };
  }

  // ── 追加攻擊（一般攻擊）──
  if (typeof W.enemyAttackChooseVictim === 'function') {
    var oAtk = W.enemyAttackChooseVictim;
    W.enemyAttackChooseVictim = function (mob) {
      basic++;
      try {
        var r = oAtk.apply(this, arguments);
        if (on() && !chasing && enemy(mob)) {
          var c = cfg(); chasing = true;
          try { for (var i = 0; i < c.chaseMax && mob.curHp > 0 && Math.random() < c.chase; i++) { var p = P(); if (!p || p.dead) break; oAtk.apply(this, arguments); } }
          finally { chasing = false; }
        }
        return r;
      } finally { basic--; }
    };
  }

  // ── 共鳴、魔擊（施法）；王的法術改成無屬性 ──
  if (typeof W.castMobMagic === 'function') {
    var oMag = W.castMobMagic;
    W.castMobMagic = function (mob, sk) {
      if (!on() || !enemy(mob) || !sk) return oMag.apply(this, arguments);
      var args = Array.prototype.slice.call(arguments);
      if (mob.boss && sk.ele && sk.ele !== 'none') args[1] = Object.assign({}, sk, { ele: 'none' });
      var r = oMag.apply(this, args);
      try {
        if (!magicX && mob.curHp > 0 && Math.random() < cfg().reso) {
          magicX++; tag('<span style="color:#c4b5fd">' + (mob.n || '') + ' 共鳴魔擊！</span>');
          try { oMag.apply(this, args); } finally { magicX--; }
        }
      } catch (e) { magicX = 0; }
      return r;
    };
  }

  // ── 小怪自我回血（王原本就會回：每 5 秒 2.5%，被物理打過 0.5%）──
  var lastTick = 0;
  setInterval(function () {
    try {
      if (!on() || typeof state === 'undefined' || !state.running || typeof mapState === 'undefined') return;
      var t = N(state.ticks); if (t - lastTick < 50) return; lastTick = t;
      (mapState.mobs || []).forEach(function (m) {
        if (!enemy(m) || m.boss || m._dead || !(m.curHp > 0) || !(m.curHp < m.hp) || m.siegeEnemy) return;
        var hit = m._lastPhysicalHitTick != null && t - m._lastPhysicalHitTick <= 50;
        var pct = hit ? .001 : .005; if (m.st && N(m.st.muddywater) > 0) pct *= .5;
        m.curHp = Math.min(m.hp, m.curHp + Math.max(1, Math.floor(m.hp * pct)));
      });
    } catch (e) {}
  }, 1000);

  W.__afkEnemyXInfo = { R: R, BOSS_X: BOSS_X, BOSS_KILL: BOSS_KILL, MAGIC_X: MAGIC_X, cfg: cfg };
})();

}catch(e){try{console.error("[pack] afk-enemyx.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-talent3.js */
/* ============================================================================
 * afk-talent3.js — 第三套天賦「匣之」＋匣之聖衣、血魔聖衣、鐵聖衣的數值（Ping 2026-11-13 04:26～12:41 定案；設計稿 docs/talent3-design.md）
 *
 *   開放：極意的融會 ★3＋巔峰 1500 等（11-14 改）。點數：巔峰 1500 等以後每 4 等 1 點，最多 500 點（3500 等拿滿）；不到 1500 的人原本的配點全部退回。
 *   點法照極意：六系選三系；A／B 5 顆×3 點、N1／N2 5 顆×7 點、N3 3 顆×10 點、K 24 點（一系 154 點）；融會 3 點＋升星 10／10／15 點。
 *   效果只在「穿著聖衣」（聖衣變身中、不是碎裂）時有效。紀錄：player.afkTal3 = { o, n, j }。只有你自己。
 *
 *   聖衣數值（穿著那件；跟原本的神聖衣比）：
 *     神聖衣（原本）六項能力 +100、五屬性抗性 +300、爆擊傷害 +120%
 *     血魔聖衣 +110／+300／+130%，真實傷害 +5%；鐵聖衣 +110／+350／+120%，真實減傷 +5%（換法在 merged/cloth-progression）
 *     匣之聖衣（開啟匣之後，神聖衣、血魔、鐵聖衣都升上去）+150／+400／+200%，真實傷害 +10%、真實減傷 +10%
 *     真實傷害、真實減傷跟巔峰那兩項相加，各自最多 30%（11-14：25% → 30%）。
 *   近似做法見 docs/formulas.md「匣之」。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'talent3', name: '第三套天賦「匣之」與匣之聖衣', group: '遊戲玩法', desc: '極意融會 ★3 後開放的第三套天賦（全部強化聖衣），以及匣之聖衣、血魔聖衣、鐵聖衣的數值' });
  if (T && !T.enabled('talent3')) return;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var N = function (x) { return Number(x) || 0; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var G = function () { return W.LineageGrowth; };
  var now = function () { return Date.now(); };
  var T2 = function () { return W.LineageTalent2; };

  // ── 聖衣 ──
  var CA = function () { return W.AFK_CARD_ASCENSION; };
  var clothOn = function (p) { var s = p && p.cardAscension; return s && s.clothOn ? s.clothOn : null; };
  var clothRec = function (p, id) { var s = p && p.cardAscension; return s && s.cloth && s.cloth[id] || null; };
  var wearing = function (p) {   // 聖衣變身中（不是碎裂、沒有封印）
    try { var A = CA(); if (!A || !p || p.classicMode) return false; var r = A.active(p); if (!r || r.tier !== 'samsara') return false; if (A.sealed && A.sealed(r.id, p)) return false; var c = clothRec(p, r.id); return !(c && (c.broken || c.recoveryPending)); } catch (e) { return false; }
  };
  // 11-14：匣之改成「極意融會 ★3」而且「巔峰 1500 等」才開放
  var pLv = function (p) { try { var g = G() && G().read(p); return g && g.paragon ? N(g.paragon.level) : -1; } catch (e) { return -1; } };   // 讀不到回 -1（不能當成 0 去退點）
  var opened = function (p) { try { var t = T2() && T2().data(p); return !!(t && t.j >= 3) && pLv(p) >= OPEN_LV; } catch (e) { return false; } };
  W.__afkT3Opened = opened;   // 11-16：選擇變身的聖衣標籤用（匣之開啟後神聖衣／血魔／鐵聖衣都算匣之聖衣）
  // 穿著那件聖衣的等級：casket（匣之）／blood／iron／divine／null
  var clothTier = function (p) {
    var id = clothOn(p); if (!id) return null; var c = clothRec(p, id); if (!c || !c.ex) return null;
    if (opened(p)) return 'casket'; return c.special === 'blood' ? 'blood' : c.special === 'iron' ? 'iron' : 'divine';
  };
  var TIER = { divine: { st: 100, res: 300, cd: 120, td: 0, tf: 0 }, blood: { st: 110, res: 300, cd: 130, td: 5, tf: 0 }, iron: { st: 110, res: 350, cd: 120, td: 0, tf: 5 }, casket: { st: 150, res: 400, cd: 200, td: 10, tf: 10 } };

  // ── 樹的資料 ──
  var SEC = [['A', 5, 3], ['B', 5, 3], ['N1', 5, 7], ['N2', 5, 7], ['N3', 3, 10], ['K', 1, 24]];
  var SECNAME = { A: 'A', B: 'B', N1: 'N1', N2: 'N2', N3: 'N3', K: '核心' };
  var STAR_COST = [3, 10, 10, 15], STAR_MULT = [1, 1.2, 1.8, 2], MAXPTS = 500, OPEN_LV = 1500, PER = 4;   // 11-15：巔峰 1500 等以後每 4 等 1 點，3500 等拿滿 500 點
  var five = function (a, b) { return [a, a, a, a, b]; };
  var DIRS = {
    glory: { name: '星輝', sub: '基本加成', color: '#f5e6b8', A: five({ st: 2 }, { st: 5 }), B: five({ res: 10 }, { res: 25 }), N1: { ccd: 4 }, N2: { hp: 1 },
      N3: [{ st: 10 }, { clothPct: 10 }, { morphHeal: 10 }], K: { clothPct: 30 }, kName: '群星', kText: '聖衣的六項能力、五屬性抗性、爆擊傷害 ×1.3' },
    zodiac: { name: '星座', sub: '星座能力', color: '#7fa7ff', A: five({ zodV: 1 }, { zodV: 3 }), B: { zodV: 5 }, N1: { zodV: 3 }, N2: { zodV: 2 },
      N3: [{ zodV: 10 }, { zodAlly: 1 }, { zodMp: 2 }], K: { zodV: 50 }, kName: '星宿', kText: '星座能力造成的額外效果 ×1.5' },
    soul: { name: '星魂', sub: '續航', color: '#7fe0c4', A: five({ hpR: 2 }, { hpR: 6 }), B: five({ mpR: 2 }, { mpR: 6 }), N1: { leech: .3 }, N2: { healRecv: 2 },
      N3: [{ lowHeal: 20 }, { castMp: 1 }, { killHeal: 2 }], K: { soulK: 1 }, kName: '不滅星魂', kText: '受到致命傷害時保住 1 HP，並無敵 3 秒；120 秒一次' },
    burst: { name: '星爆', sub: '輸出', color: '#ffb35c', A: five({ dmg: .5 }, { dmg: 2 }), B: five({ crit: .3 }, { crit: 1 }), N1: { skillDmg: 2 }, N2: { atkDmg: 2 },
      N3: [{ morphDmg: 15 }, { starburst: 5 }, { ignore: 3 }], K: { burstK: 1 }, kName: '星爆', kText: '每 20 秒，下一次一般攻擊對全部敵人造成 300% 傷害' },
    sanct: { name: '聖域', sub: '防守', color: '#cfe3ff', A: five({ dr: .3 }, { dr: 1 }), B: five({ hp: 1 }, { hp: 3 }), N1: { shield: 3 }, N2: { critDef: 2 },
      N3: [{ lowDr: 10 }, { statusRes: 5 }, { shieldTick: 5 }], K: { sanctK: 8 }, kName: '聖域', kText: '全隊受到的傷害 −8%' },
    end: { name: '終焉', sub: '頭目、升星', color: '#ff7a6b', A: five({ boss: .5 }, { boss: 2 }), B: five({ bossDef: .3 }, { bossDef: 1 }), N1: { starAll: 20 }, N2: { starPct: 1 },
      N3: [{ starMat: 1 }, { bossHalf: 8 }, { finalDr: 5 }], K: { starPlus: 1 }, kName: '終焉', kText: '升星的效果多算 1 星' }
  };
  var ORDER = ['glory', 'zodiac', 'soul', 'burst', 'sanct', 'end'];
  var LABEL = {
    st: ['聖衣的六項能力', ''], res: ['聖衣的五屬性抗性', ''], ccd: ['聖衣的爆擊傷害', '%'], hp: ['HP 上限', '%'], clothPct: ['聖衣的三項基本效果', '%'], morphHeal: ['變身時全隊回 HP', '%'],
    zodV: ['星座能力造成的額外效果', '%'], zodAlly: ['星座能力觸發時，傭兵也各回 1% HP', ''], zodMp: ['星座能力觸發時回 MP', '%'],
    hpR: ['HP 自然恢復', '%'], mpR: ['MP 自然恢復', '%'], leech: ['傷害轉換 HP', '%'], healRecv: ['受到的治療', '%'], lowHeal: ['HP 首次 < 30% 時回 HP（60 秒一次）', '%'], castMp: ['施放技能回 MP', '%'], killHeal: ['擊殺回 HP', '%'],
    dmg: ['造成的傷害', '%'], crit: ['爆擊率', ' 百分點'], skillDmg: ['技能傷害', '%'], atkDmg: ['一般攻擊傷害', '%'], morphDmg: ['變身後 10 秒內傷害', '%'], starburst: ['爆擊時星爆（全部敵人 100% 傷害）的機率', '%'], ignore: ['無視目標傷害減免', '%'],
    dr: ['受到的傷害', '%', true], shield: ['自己產生的護盾量', '%'], critDef: ['受到的爆擊傷害', '%', true], lowDr: ['HP < 30% 時受到的傷害', '%', true], statusRes: ['受到的持續傷害', '%', true], shieldTick: ['每 30 秒得到最大 HP 護盾', '%'],
    boss: ['對頭目傷害', '%'], bossDef: ['受到頭目傷害', '%', true], starAll: ['升星效果套用到所有頭目', '%'], starPct: ['每星的效果', '%'], starMat: ['每星的效果 +1%', ''], bossHalf: ['頭目 HP < 50% 時傷害', '%'], finalDr: ['最終頭目戰受到的傷害', '%', true]
  };
  var COMBO = {
    'glory+zodiac+soul': ['星海', '星座能力觸發時，回復 3% 最大 HP', { cHealZ: 3 }],
    'glory+zodiac+burst': ['群星', '星座能力觸發後，下一擊傷害 +30%', { cNextZ: 30 }],
    'glory+zodiac+sanct': ['星盾', '星座能力觸發時，得到最大 HP 5% 護盾', { cShieldZ: 5 }],
    'glory+zodiac+end': ['宿命', '對頭目時，星座能力造成的額外效果 +20%', { cZodBoss: 20 }],
    'glory+soul+burst': ['燃魂', 'HP 高於 80% 時，造成的傷害 +10%', { cHighHp: 10 }],
    'glory+soul+sanct': ['不朽', 'HP 低於 50% 時，HP 自然恢復 +100%', { cLowRegen: 100 }],
    'glory+soul+end': ['長征', '頭目戰每經過 10 秒，傷害 +2%（最多 +20%）', { cMarch: 2 }],
    'glory+burst+sanct': ['光甲', '爆擊時 5% 機率得到最大 HP 3% 護盾', { cLightArmor: 3 }],
    'glory+burst+end': ['王殺', '對頭目的爆擊傷害 +20%', { cKingCrit: 20 }],
    'glory+sanct+end': ['金身', '受到頭目的傷害 −8%', { cGold: 8 }],
    'zodiac+soul+burst': ['星血', '星座能力觸發後 10 秒，造成傷害的 3% 轉為 HP', { cStarBlood: 3 }],
    'zodiac+soul+sanct': ['庇護', '星座能力觸發時，全隊回 5% HP', { cShelter: 5 }],
    'zodiac+soul+end': ['星辰不滅', '「不滅星魂」觸發後 5 秒內，傷害 +30%', { cUndying: 30 }],
    'zodiac+burst+sanct': ['星環', '星座能力觸發時，全部敵人受到 100% 傷害', { cRing: 100 }],
    'zodiac+burst+end': ['審判之星', '對頭目時，星座能力造成的額外效果 +50%', { cZodBoss: 50 }],
    'zodiac+sanct+end': ['守宮', '頭目戰中，星座能力造成的額外效果 +30%', { cZodBoss: 30 }],
    'soul+burst+sanct': ['戰魂', '每次擊殺，5 秒內傷害 +5%（最多 +20%）', { cWarSoul: 5 }],
    'soul+burst+end': ['嗜王', '對頭目造成傷害的 2% 轉為 HP', { cBossLeech: 2 }],
    'soul+sanct+end': ['長城', '頭目戰中，每 15 秒回 5% HP', { cWall: 5 }],
    'burst+sanct+end': ['天譴', '每 20 秒，對頭目打出一次 500% 傷害', { cWrath: 500 }]
  };
  var comboKey = function (o) { return o.slice().sort(function (a, b) { return ORDER.indexOf(a) - ORDER.indexOf(b); }).join('+'); };

  // ── 規則（同極意）──
  var parse = function (id) { var m = /^(\w+)\.(A|B|N1|N2|N3|K)\.(\d)$/.exec(id || ''); if (!m || !DIRS[m[1]]) return null; var s = SEC.filter(function (x) { return x[0] === m[2]; })[0]; if (+m[3] < 1 || +m[3] > s[1]) return null; return { d: m[1], s: m[2], i: +m[3], cost: s[2] }; };
  var fresh = function () { return { o: [], n: [], j: -1 }; };
  var data = function (p) {
    p = p || P(); if (!p) return null; var t = p.afkTal3; if (!t || typeof t !== 'object' || !Array.isArray(t.o) || !Array.isArray(t.n)) t = p.afkTal3 = fresh(); if (t.j == null) t.j = -1;
    // 11-14 Ping 選 B：已經開了匣之、但巔峰不到 1500 的角色，匣之點數全部退回（清掉配點），到 1500 等再點
    var lv0 = pLv(p); if ((t.n.length || t.j >= 0) && lv0 >= 0 && lv0 < OPEN_LV) { t = p.afkTal3 = fresh(); try { if (typeof logSys === 'function') logSys('<span style="color:#f5e6b8">匣之改成巔峰 1500 等開放，你的匣之點數已經全部退回，到 1500 等再重新配點。</span>'); } catch (e) {} }
    return t;
  };
  var complete = function (t, d, s) { var n = SEC.filter(function (x) { return x[0] === s; })[0][1]; for (var i = 1; i <= n; i++) if (t.n.indexOf(d + '.' + s + '.' + i) < 0) return false; return true; };
  var spent = function (t) { var s = 0; t.n.forEach(function (id) { var x = parse(id); s += x ? x.cost : 0; }); for (var k = 0; k <= t.j; k++) s += STAR_COST[k]; return s; };
  var earned = function (p) { try { return opened(p) ? Math.max(0, Math.min(MAXPTS, Math.floor((pLv(p) - OPEN_LV) / PER))) : 0; } catch (e) { return 0; } };
  var canAdd = function (t, id) {
    var x = parse(id); if (!x || t.n.indexOf(id) >= 0) return false;
    var pos = t.o.indexOf(x.d);
    if (pos < 0) { if (t.o.length >= 3 || (t.o.length && !complete(t, t.o[t.o.length - 1], 'K'))) return false; }
    else if (t.o.slice(0, pos).some(function (d) { return !complete(t, d, 'K'); })) return false;
    if (x.i > 1 && t.n.indexOf(x.d + '.' + x.s + '.' + (x.i - 1)) < 0) return false;
    var pre = { N1: ['A'], N2: ['B'], N3: ['A', 'B', 'N1', 'N2'], K: ['N3'] }[x.s] || [];
    return pre.every(function (s) { return complete(t, x.d, s); });
  };
  var allK = function (t) { return t.o.length === 3 && t.o.every(function (d) { return complete(t, d, 'K'); }); };
  var nodeEff = function (id) { var x = parse(id); if (!x) return {}; var def = DIRS[x.d][x.s]; if (Array.isArray(def)) return def[x.i - 1] || {}; return def; };
  var sig = '', cache = {};
  var effAll = function (p) {
    var t = data(p); if (!t || !t.n.length) return {};
    var s = t.n.join(',') + '|' + t.j + '|' + t.o.join(','); if (s === sig) return cache;
    var e = {}; t.n.forEach(function (id) { var v = nodeEff(id); for (var k in v) e[k] = (e[k] || 0) + v[k]; });
    if (e.starMat) { e.starPct = (e.starPct || 0) + e.starMat; delete e.starMat; }
    if (t.j >= 0 && allK(t)) { var c = COMBO[comboKey(t.o)]; if (c) { var m = STAR_MULT[t.j] * (typeof window.__afkFusionMult === 'function' ? (Number(window.__afkFusionMult()) || 1) : 1);   /* 12-02 巔峰頂點・萬象 */ for (var k2 in c[2]) e[k2] = (e[k2] || 0) + c[2][k2] * m; } if (t.j >= 3) e.finalDmg = (e.finalDmg || 0) + 2; }
    sig = s; cache = e; return e;
  };
  // 實際生效：要開放、你自己、穿著聖衣
  var eff = function (p) { p = p || P(); if (!p || p !== P() || p.classicMode || !opened(p) || !wearing(p)) return {}; return effAll(p); };
  var E = function (k, p) { return N(eff(p)[k]); };

  // ── 操作 ──
  var save = function () { try { if (typeof saveGame === 'function') saveGame(); } catch (e) {} try { if (typeof recomputeStats === 'function') recomputeStats(); } catch (e) {} };
  var addNode = function (id) {
    var p = P(), t = data(p); if (!p || !t) throw Error('沒有角色'); if (!opened(p)) throw Error('極意的融會 ★3、巔峰 1500 等開放');
    var x = parse(id); if (!x || !canAdd(t, id)) throw Error('還沒滿足前置節點'); if (spent(t) + x.cost > earned(p)) throw Error('匣之點數不夠');
    if (t.o.indexOf(x.d) < 0) t.o.push(x.d); t.n.push(id); sig = ''; save();
  };
  var starUp = function () { var p = P(), t = data(p); if (!allK(t)) throw Error('三系的核心都點了才能點融會'); if (t.j >= 3) throw Error('融會已經 ★3'); var c = STAR_COST[t.j + 1]; if (spent(t) + c > earned(p)) throw Error('匣之點數不夠（需要 ' + c + ' 點）'); t.j++; sig = ''; save(); };
  var wash = function () { var p = P(), t = data(p); if (!t.n.length && t.j < 0) throw Error('匣之還沒有配點'); var g = G(); if (!g) throw Error('目前不能洗點'); return g.transaction('匣之洗點', function () { g.spendBlood(g.WASH || 50000); p.afkTal3 = fresh(); sig = ''; }); };

  // ── 畫面 ──
  var fmtEff = function (e) { return Object.keys(e).map(function (k) { var L = LABEL[k]; if (!L) return ''; if (k === 'zodAlly') return L[0]; if (k === 'starMat') return '每星的效果 +1%'; return L[0] + ' ' + (L[2] ? '−' : '+') + e[k] + L[1]; }).filter(Boolean).join('、'); };
  var nodeText = function (id) { var x = parse(id); if (!x) return ''; if (x.s === 'K') return DIRS[x.d].kName + '：' + DIRS[x.d].kText; return fmtEff(nodeEff(id)); };
  var view = { dir: 'glory' };
  var TIERNAME = { divine: '神聖衣', blood: '血魔聖衣', iron: '鐵聖衣', casket: '匣之聖衣' };
  // 星圖（跟天賦一樣一圈；共用 LineageGrowthViews.constellation）
  var xState = function (t, pts, used, op, id) { var x = parse(id); if (!x) return 'locked'; if (t.n.indexOf(id) >= 0) return 'lit'; return op && canAdd(t, id) && used + x.cost <= pts ? 'available' : 'locked'; };
  var xReason = function (st) { return st === 'lit' ? '已點亮' : st === 'available' ? '可點亮 · 點擊圓點配置' : '需先完成前置節點，或點數不夠；每系完成核心後才能選下一系（最多三系）。'; };
  var xInspect = function (id) {
    var p = P(), t = data(p); if (!p || !t) return ''; var x = parse(id); if (!x) return ''; var D = DIRS[x.d], st = xState(t, earned(p), spent(t), opened(P()), id);
    return '<span class="growth-eyebrow">' + D.name + ' · ' + (x.s === 'K' ? '核心' : x.s + ' · ' + x.i) + '</span><div class="growth-insignia" style="--branch:' + D.color + '"><span class="growth-emblem" style="background-image:url(assets/ui/growth-v5/tal3/tal3_icon_' + x.d + '.webp)"></span></div><h3>' + D.name + ' · ' + (x.s === 'K' ? '核心 K' : x.s + ' 節點 ' + x.i) + '</h3><p class="growth-effect">' + esc(nodeText(id)) + '</p><div class="growth-detail-cost"><span>點亮消耗</span><b>' + x.cost + ' 點</b></div><p class="growth-state ' + st + '">' + xReason(st) + '</p><div class="growth-inspect-rule">A／B 每顆 3 點、N1／N2 每顆 7 點<br>N3 每顆 10 點、核心 24 點<br>A → N1 · B → N2<br>四組全滿 → N3 → 核心<br>每系 154 點 · 三系核心後點融會<br>效果只在聖衣變身中有效</div>';
  };
  var xTree = function (t, pts, used, op) {
    var V = W.LineageGrowthViews; if (!V || !V.constellation) return '';
    return V.constellation({ cmd: 'ext:t3|', dirs: ORDER.map(function (d) { return { k: d, name: DIRS[d].name, sub: DIRS[d].sub, color: DIRS[d].color, icon: 'assets/ui/growth-v5/tal3/tal3_icon_' + d + '.webp', bg: 'assets/ui/growth-v5/tal3/tal3_bg_' + d + '.webp' }; }), dir: view.dir, order: t.o,
      costs: { A: SEC[0][2], B: SEC[1][2], N1: SEC[2][2], N2: SEC[3][2], N3: SEC[4][2], K: SEC[5][2] }, state: function (id) { return xState(t, pts, used, op, id); }, desc: nodeText, inspect: xInspect, selected: view.sel,
      coreLabel: function (d) { return DIRS[d].kName + ' · 核心 ' + SEC[5][2] + ' 點'; } });
  };
  var render = function () {
    var p = P(), t = data(p); if (!p || !t) return '';
    var op = opened(p), pts = earned(p), used = spent(t), tier = clothTier(p), w = wearing(p);
    var h = '<div class="growth-heading"><div><span class="growth-eyebrow">CASKET</span><h3>匣之</h3></div><div class="growth-balance"><b>' + Math.max(0, pts - used) + '</b><span>可用匣之點<small>已配置 ' + used + ' / ' + pts + '（最多 ' + MAXPTS + '）</small></span></div></div>';
    h += '<p class="t2-note">' + (op ? '巔峰 1500 等以後每 4 等得到 1 點，3500 等拿滿 500 點。全部效果只在穿著聖衣（聖衣變身中）時有效。' : '極意的融會升到 ★3、而且巔峰 1500 等後開放。') + '</p>';
    var TV = TIER[tier || 'divine'];
    h += '<div class="t2-fuse"><span class="growth-eyebrow">SAINT CLOTH</span><b>' + (tier ? TIERNAME[tier] : '目前穿的不是神聖衣') + (w ? '' : '（現在沒有聖衣變身，效果不生效）') + '</b><small>' + (tier ? '六項能力 +' + TV.st + '、五屬性抗性 +' + TV.res + '、爆擊傷害 +' + TV.cd + '%' + (TV.td ? '、真實傷害 +' + TV.td + '%' : '') + (TV.tf ? '、真實減傷 +' + TV.tf + '%' : '') : '神聖衣、血魔聖衣、鐵聖衣在開啟匣之後會升成匣之聖衣：六項能力 +150、五屬性抗性 +400、爆擊傷害 +200%、真實傷害 +10%、真實減傷 +10%。') + '</small></div>';
    h += xTree(t, pts, used, opened(P()));
    var ck = t.o.length === 3 ? COMBO[comboKey(t.o)] : null;
    h += '<div class="t2-fuse"><span class="growth-eyebrow">FUSION</span><b>融會' + (ck ? '・' + esc(ck[0]) : '') + (t.j >= 0 ? ' ' + (t.j ? '★'.repeat(t.j) : '☆') : '') + '</b>';
    if (!ck) h += '<small>選滿三系後才知道是哪一種融會（六系選三共 20 種）。</small>';
    else { h += '<small>' + esc(ck[1]) + '</small><small>倍率：☆ ×1、★1 ×1.2、★2 ×1.8、★3 ×2（★3 另外最終傷害 +2%）；目前 ' + (t.j >= 0 ? '×' + STAR_MULT[t.j] : '未點') + '</small>'; var nx = t.j + 1, c2 = allK(t) && nx <= 3 && used + STAR_COST[nx] <= pts; if (nx <= 3) h += '<button type="button" class="growth-primary" data-growth="ext:t3|star|1" ' + (c2 ? '' : 'disabled') + '>' + (nx === 0 ? '點亮融會（3 點）' : '升到 ★' + nx + '（' + STAR_COST[nx] + ' 點）') + '</button>'; }
    h += '</div><div class="growth-bottom"><p class="growth-note">匣之的點數來自巔峰 1500 等以後的等級，跟極意分開配點、分開洗點。</p><div class="growth-actions"><button type="button" class="growth-primary" data-growth="ext:t3|wash|1">洗點（50,000 血龍鑽）</button></div></div>';
    return h;
  };
  var click = function (cmd, arg) { if (cmd === 'dir') { view.dir = arg; view.sel = arg + '.A.1'; return; } if (cmd === 'node') { view.sel = arg; var p0 = P(), t0 = data(p0); if (xState(t0, earned(p0), spent(t0), opened(P()), arg) === 'available') addNode(arg); return; } if (cmd === 'star') { starUp(); return; } if (cmd === 'wash') { if (!confirm('花 50,000 血龍鑽洗掉匣之目前的全部點數？\n點數會全部退還，讓你重新配一次。')) return; return wash(); } };
  (W.LineageGrowthExtraTabs = W.LineageGrowthExtraTabs || {}).t3 = { name: '匣之', order: 4, visible: function () { var p = P(); return !!(p && !p.classicMode && opened(p)); }, view: render, click: click, inspect: xInspect };

  // ════════ 聖衣數值 ════════
  if (typeof W.recomputeStats === 'function') {
    var oRe = W.recomputeStats;
    W.recomputeStats = function () {
      var r = oRe.apply(this, arguments);
      try {
        var p = P(), tier = p && !p.classicMode && clothTier(p); if (!tier || !p.d) return r;
        var base = TIER.divine, tg = TIER[tier], e = eff(p), pct = 1 + N(e.clothPct) / 100;
        var dSt = tg.st * pct - base.st + N(e.st), dRes = tg.res * pct - base.res + N(e.res), dCd = tg.cd * pct - base.cd + N(e.ccd);
        if (dSt) ['str', 'dex', 'con', 'int', 'wis', 'cha'].forEach(function (k) { if (typeof p.d[k] === 'number') p.d[k] += Math.round(dSt); });
        if (dRes) ['resNone', 'resFire', 'resWater', 'resWind', 'resEarth'].forEach(function (k) { p.d[k] = (p.d[k] || 0) + Math.round(dRes); });
        if (dCd) ['meleeCritDmg', 'rangedCritDmg', 'magicCritDmg'].forEach(function (k) { p.d[k] = (p.d[k] || 0) + dCd; });
        if (e.crit) { p.d.meleeCrit = N(p.d.meleeCrit) + e.crit; p.d.rangedCrit = N(p.d.rangedCrit) + e.crit; p.d.magicCrit = N(p.d.magicCrit) + e.crit; }
        var hp = N(e.hp); if (hp) p.mhp = Math.floor(N(p.mhp) * (1 + hp / 100));
        if (e.hpR) p.d.hpR = N(p.d.hpR) * (1 + e.hpR / 100);
        if (e.mpR) p.d.mpR = N(p.d.mpR) * (1 + e.mpR / 100);
      } catch (er) {}
      return r;
    };
  }
  // 真實傷害、真實減傷（跟巔峰相加，各自最多 25%）
  var hookPct = function () {
    var g = G(); if (!g || g.__afkT3Pct) return; var o = g.pct;
    g.pct = function (p, k) { var v = o.apply(this, arguments); try { if ((k === 'trueDamage' || k === 'trueDefense') && p && p === P() && wearing(p)) { var tier = clothTier(p); if (tier) { var add = k === 'trueDamage' ? TIER[tier].td : TIER[tier].tf; if (add) v = Math.min(30, N(v) + add); } } } catch (e) {} return v; };
    g.__afkT3Pct = true;
  };
  hookPct(); W.addEventListener('load', hookPct);

  // ════════ 天賦效果 ════════
  var st = function (p) { return p._afkT3s || (p._afkT3s = { lowHealAt: 0, soulAt: 0, invulnUntil: 0, undyingUntil: 0, nextZ: 0, starBloodUntil: 0, burstAt: 0, burstArm: false, morphAt: 0, lastCloth: null, shieldAt: 0, war: [], fight: null, wallAt: 0, wrathAt: 0, kills: 0 }); };
  var mhp = function (p) { return Math.max(1, N(p.mhp)); };
  var shieldOf = function (p, ratio, src) { try { var R = W.AFK_RELIC_RUNTIME; if (R && R.api && R.api.shield) R.api.shield(p, mhp(p) * ratio, { source: src, owner: p, duration: 8 }); } catch (e) {} };
  var heal = function (a, ratio) { try { if (a === P()) a.hp = Math.min(mhp(a), N(a.hp) + Math.floor(mhp(a) * ratio)); else if (a && !a._downed && a.mhp) a.curHp = Math.min(N(a.mhp), N(a.curHp) + Math.floor(N(a.mhp) * ratio)); } catch (e) {} };
  var allies = function (p) { return GiranPartyView.combatAllies(p).filter(function (a) { return a && !a._downed; }); };
  var bossNow = function () { try { return (mapState.mobs || []).filter(function (x) { return x && x.boss && x.curHp > 0 && !x._dead; })[0] || null; } catch (e) { return null; } };
  var stars = function (p) { var id = clothOn(p), s = p.cardAscension; return id && s && s.clothStars ? N(s.clothStars[id]) : 0; };
  var finalMob = function (m) { return !!(m && (m._afkFinal || m._afkApostle)); };
  var casting = 0, attacking = 0;

  // 星座能力觸發（造成的傷害比原本多出來的部分）
  var zodiacTrig = function (p, target, extra, e) {
    var S = st(p);
    if (e.zodMp) p.mp = Math.min(N(p.mmp), N(p.mp) + Math.floor(N(p.mmp) * e.zodMp / 100));
    if (e.zodAlly) allies(p).forEach(function (a) { heal(a, .01); });
    if (e.cHealZ) heal(p, e.cHealZ / 100);
    if (e.cNextZ) S.nextZ = e.cNextZ;
    if (e.cShieldZ) shieldOf(p, e.cShieldZ / 100, 'talent3-starshield');
    if (e.cStarBlood) S.starBloodUntil = now() + 10000;
    if (e.cShelter) { heal(p, e.cShelter / 100); allies(p).forEach(function (a) { heal(a, e.cShelter / 100); }); }
    if (e.cRing && G()) { var amt = Math.floor(extra * e.cRing / 100); if (amt > 0) (mapState.mobs || []).slice().forEach(function (m) { if (m && m !== target && m.curHp > 0 && !m._dead) G().secondaryHit(p, m, amt, 'magic'); }); }
  };

  // 星座能力（afk-card-combat 的獅子、天蠍、水瓶、雙子這類改變這一下傷害的）觸發時呼叫：多出來的部分 ×(1＋zodV%)
  W.__afkZodiacProc = function (actor, target, base, v, z) {
    try { var p = P(); if (!p || actor !== p) return v; var e = eff(p); if (!Object.keys(e).length) return v;
      var zv = N(e.zodV) + (target && target.boss ? N(e.cZodBoss) : 0); if (zv && v > base) v = base + (v - base) * (1 + zv / 100);
      zodiacTrig(p, target, Math.max(0, v - base), e); } catch (er) {}
    return v;
  };
  var hookDamage = function () {
    var C = W.AFK_CARD_COMBAT; if (!C || typeof C.damage !== 'function' || C.__afkT3) return;
    var o = C.damage;
    C.damage = function (actor, target, amount, opt) {
      var p = P(), e = (p && actor === p) ? eff(p) : null, active = e && Object.keys(e).length;
      var r = o.apply(this, arguments);
      try {
        if (!active || !(r > 0) || !target) return r;
        var S = st(p), add = 0;
        add += N(e.dmg) + N(e.ignore);
        if (casting || ((opt && opt.kind) === 'magic')) add += N(e.skillDmg); else if (attacking) add += N(e.atkDmg);
        if (e.morphDmg && now() - S.morphAt < 10000) add += e.morphDmg;
        if (S.nextZ) { add += S.nextZ; S.nextZ = 0; }
        if (e.cHighHp && N(p.hp) / mhp(p) > .8) add += e.cHighHp;
        if (e.cUndying && now() < S.undyingUntil) add += e.cUndying;
        add += Math.min(20, S.war.filter(function (t) { return t > now(); }).length * N(e.cWarSoul));
        if (target.boss) {
          add += N(e.boss);
          if (e.bossHalf && target.curHp / Math.max(1, N(target.hp)) < .5) add += e.bossHalf;
          var sc = stars(p) + N(e.starPlus), per = 10 + N(e.starPct);
          if (sc && !finalMob(target) && e.starAll) add += sc * per * Math.min(100, e.starAll) / 100;
          if (sc && finalMob(target) && (e.starPct || e.starPlus)) add += N(e.starPlus) * per + stars(p) * N(e.starPct);
          if (e.cMarch) { var f = S.fight; if (!f || f.t !== target) f = S.fight = { t: target, at: now() }; add += Math.min(20, Math.floor((now() - f.at) / 10000) * e.cMarch); }
        }
        if (add) r = Math.max(1, Math.floor(r * (1 + add / 100)));
        if (e.finalDmg) r = Math.floor(r * (1 + e.finalDmg / 100));
        var lee = N(e.leech) + (now() < S.starBloodUntil ? N(e.cStarBlood) : 0) + (target.boss ? N(e.cBossLeech) : 0);
        if (lee && !p.dead) p.hp = Math.min(mhp(p), N(p.hp) + Math.floor(r * lee / 100));
      } catch (er) {}
      return r;
    };
    C.__afkT3 = true;
  };
  hookDamage(); W.addEventListener('load', hookDamage);

  // 一般攻擊、施法旗標；星爆 K；施法回 MP
  if (typeof W.playerAttack === 'function') { var oAtk = W.playerAttack; W.playerAttack = function () { attacking++; try { var p = P(), e = p && eff(p); if (e && e.burstK && now() >= st(p).burstAt) { st(p).burstAt = now() + 20000; st(p).burstArm = true; } return oAtk.apply(this, arguments); } finally { attacking--; } }; }
  if (typeof W.castSkill === 'function') { var oCast = W.castSkill; W.castSkill = function () { casting++; try { return oCast.apply(this, arguments); } finally { casting--; } }; }
  var hookEvent = function () {
    var g = G(); if (!g || g.__afkT3Ev) return; var o = g.event;
    g.event = function (name, c) {
      var r = o.apply(this, arguments);
      try {
        var p = P(); if (!p || !c) return r;
        if (name === 'beforeHeal' && (c.recipient || c.actor) === p) { var hr = E('healRecv', p); if (hr && c.amount > 0) c.amount *= 1 + hr / 100; return r; }
        if (c.actor !== p) return r; var e = eff(p); if (!Object.keys(e).length) return r; var S = st(p), t = c.target;
        if (name === 'onCast' && c.success && e.castMp) p.mp = Math.min(N(p.mmp), N(p.mp) + Math.floor(N(p.mmp) * e.castMp / 100));
        if (name === 'beforeHit' && t && c.critical && t.boss && e.cKingCrit) c.damage *= 1 + e.cKingCrit / 100;
        if (name === 'afterHit' && t) {
          var dmg = N(c.actualDamage || c.damage);
          if (c.critical && e.starburst && Math.random() * 100 < e.starburst && G()) (mapState.mobs || []).slice().forEach(function (m) { if (m && m !== t && m.curHp > 0 && !m._dead) G().secondaryHit(p, m, dmg, 'magic'); });
          if (c.critical && e.cLightArmor && Math.random() < .05) shieldOf(p, e.cLightArmor / 100, 'talent3-lightarmor');
          if (S.burstArm && G()) { S.burstArm = false; (mapState.mobs || []).slice().forEach(function (m) { if (m && m.curHp > 0 && !m._dead) G().secondaryHit(p, m, dmg * 3, 'magic'); }); }
        }
      } catch (er) {}
      return r;
    };
    g.__afkT3Ev = true;
  };
  hookEvent(); W.addEventListener('load', hookEvent);

  // 受到的傷害
  (W.__afkTakenMods = W.__afkTakenMods || []).push(function (ent, mob, kind) {
    var p = P(); if (!p || !ent) return 1; var e = eff(p); if (!Object.keys(e).length) return 1;
    var cut = 0; if (e.sanctK) cut += e.sanctK;   // 聖域 K：全隊
    if (ent === p) {
      cut += N(e.dr); if (!mob) cut += N(e.statusRes);
      if (N(p.hp) / mhp(p) < .3) cut += N(e.lowDr);
      if (mob && mob.boss) { cut += N(e.bossDef) + N(e.cGold); if (finalMob(mob)) cut += N(e.finalDr); }
    }
    return Math.max(0, 1 - cut / 100);
  });
  var oCrit = W.__afkEnemyCritDef;
  W.__afkEnemyCritDef = function (ent) { var v = typeof oCrit === 'function' ? N(oCrit(ent)) : 0; try { if (ent === P()) v += E('critDef', ent); } catch (e) {} return v; };
  var hookTaken = function () {
    var o = W.__afkTaken; if (typeof o !== 'function' || W.__afkT3Taken) return; W.__afkT3Taken = true;
    W.__afkTaken = function (ent) {
      var v = o.apply(this, arguments);
      try {
        var p = P(); if (!(v > 0) || ent !== p) return v; var e = eff(p); if (!Object.keys(e).length) return v; var S = st(p);
        if (now() < S.invulnUntil) return 0;
        var hp = N(p.hp);
        if (e.soulK && v >= hp && now() >= S.soulAt) { S.soulAt = now() + 120000; S.invulnUntil = now() + 3000; if (e.cUndying) S.undyingUntil = now() + 5000; v = Math.max(0, hp - 1); try { logCombat('<span class="font-bold" style="color:#7fe0c4">【不滅星魂】</span>你撐住了致命的一擊。', 'heal'); } catch (er) {} }
        if (e.lowHeal && (hp - v) / mhp(p) < .3 && now() >= S.lowHealAt) { S.lowHealAt = now() + 60000; setTimeout(function () { heal(p, e.lowHeal / 100); }, 0); }
      } catch (er) {}
      return v;
    };
  };
  hookTaken(); W.addEventListener('load', hookTaken);

  // 護盾量
  var hookShield = function () { var R = W.AFK_RELIC_RUNTIME; if (!R || !R.api || typeof R.api.shield !== 'function' || R.api.__afkT3) return; var o = R.api.shield; R.api.shield = function (actor, amount, opt) { try { var x; if (actor === P() && (x = E('shield'))) amount = amount * (1 + x / 100); } catch (e) {} return o.call(this, actor, amount, opt); }; R.api.__afkT3 = true; };
  hookShield(); W.addEventListener('load', hookShield);

  // 擊殺：回 HP、戰魂
  if (typeof W.killMob === 'function') { var oKill = W.killMob; W.killMob = function (i) { try { var p = P(), e = p && eff(p); if (e && Object.keys(e).length) { if (e.killHeal) heal(p, e.killHeal / 100); if (e.cWarSoul) { var S = st(p); S.war = S.war.filter(function (t) { return t > now(); }); S.war.push(now() + 5000); } } } catch (er) {} return oKill.apply(this, arguments); }; }

  // 每秒：變身偵測（變身瞬間全隊回 HP、變身後 10 秒）、每 30 秒護盾、不朽、長城、天譴
  setInterval(function () {
    try {
      var p = P(); if (!p || p.dead || typeof state === 'undefined' || !state.running) return; var S = st(p), w = wearing(p), cur = w ? clothOn(p) : null;
      if (cur && cur !== S.lastCloth) { S.morphAt = now(); var e0 = eff(p); if (e0.morphHeal) { heal(p, e0.morphHeal / 100); allies(p).forEach(function (a) { heal(a, e0.morphHeal / 100); }); } }
      S.lastCloth = cur; if (!w) return; var e = eff(p); if (!Object.keys(e).length) return;
      if (e.shieldTick && now() - S.shieldAt >= 30000) { S.shieldAt = now(); shieldOf(p, e.shieldTick / 100, 'talent3-sanct'); }
      if (e.cLowRegen && N(p.hp) / mhp(p) < .5) p.hp = Math.min(mhp(p), N(p.hp) + Math.floor(N(p.d && p.d.hpR) * e.cLowRegen / 100));
      var b = bossNow();
      if (b && e.cWall && now() - S.wallAt >= 15000) { S.wallAt = now(); heal(p, e.cWall / 100); }
      if (b && e.cWrath && now() - S.wrathAt >= 20000 && G()) { S.wrathAt = now(); var atk = Math.max(1, N(p.d && (p.d.meleeDmg || p.d.magicDmg || p.d.rangedDmg))) * 10; G().secondaryHit(p, b, Math.floor(atk * e.cWrath / 100), 'magic'); }
    } catch (er) {}
  }, 1000);

  W.LineageTalent3 = { DIRS: DIRS, COMBO: COMBO, data: data, eff: eff, effAll: effAll, spent: spent, earned: earned, opened: opened, wearing: wearing, clothTier: clothTier, TIER: TIER, canAdd: canAdd, addNode: addNode, starUp: starUp, wash: wash, comboKey: comboKey, nodeText: nodeText, MAXPTS: MAXPTS };
})();

}catch(e){try{console.error("[pack] afk-talent3.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-talent4.js */
/* ============================================================================
 * afk-talent4.js — 天賦「神聖衣」（Ping 2026-11-14 14:39／14:44 定案；設計稿 Projects claude/paragon5000-design.md v3）
 *
 *   開放：巔峰 1000 等。點數：巔峰 1000 等以後每 3 等 1 點，最多 334 點（2002 等拿滿）。
 *   點法跟極意、匣之一樣：六系選三系；A／B 5 顆×2 點、N1／N2 5 顆×5 點、N3 3 顆×6 點、K 15 點（一系 103 點）；
 *     三系 K 都點了才能點融會（3 點），升星 ★1／★2／★3 各 5／7／10 點；融會效果 ×1／1.2／1.5／2。
 *   效果只在「變身中」生效（任何變身卡都算，不用穿聖衣）。紀錄：player.afkTal4 = { o, n, j }。只有你自己。
 *   設計稿的數值是每一段的合計，這裡平均分到每一顆（A 六項能力 +20＝每顆 +4）。
 *   「變身卡○○效果 +x%」＝目前那張變身卡（afk-card-combat 的 ruleFor）給的那一項再多 x%。
 *   真實傷害、真實減傷跟巔峰、聖衣相加，總上限 30%。洗點 50,000 血龍鑽。
 *   20 種融會的內容設計稿沒有寫，這裡先訂（要 Ping 確認）。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'talent4', name: '天賦「神聖衣」', group: '遊戲玩法', desc: '巔峰 1000 等開放的天賦：六系選三系，效果在變身中生效（任何變身卡都算）' });
  if (T && !T.enabled('talent4')) return;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var N = function (x) { return Number(x) || 0; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var G = function () { return W.LineageGrowth; };
  var C = function () { return W.AFK_CARD_COMBAT; };
  var now = function () { return Date.now(); };
  var OPEN_LV = 1000, PER = 3, MAXPTS = 334;   // Ping 11-15 02:15：2000 → 1000 等開放
  var pLv = function (p) { try { var g = G() && G().read(p); return g && g.paragon ? N(g.paragon.level) : 0; } catch (e) { return 0; } };
  var opened = function (p) { return !!(p && !p.classicMode && N(p.rebirth) >= 1 && pLv(p) >= OPEN_LV); };
  var morphed = function (p) { return !!(p && p.buffs && N(p.buffs.poly) > 0 && p.poly); };
  var rule = function (p) { try { var c = C(), row = c && c.active && c.active(p); return row && c.ruleFor ? c.ruleFor(row, p) : null; } catch (e) { return null; } };

  // ── 樹的資料 ──
  var SEC = [['A', 5, 2], ['B', 5, 2], ['N1', 5, 5], ['N2', 5, 5], ['N3', 3, 6], ['K', 1, 15]];
  var STAR_COST = [3, 5, 7, 10], STAR_MULT = [1, 1.2, 1.5, 2];
  var five = function (o) { return o; };
  var DIRS = {
    holyarmor: { name: '聖鎧', sub: '能力、抗性', color: '#f5e6b8', icon: 'glory', A: { st: 4 }, B: { res: 12 }, N1: { st: 6 }, N2: { res: 18 }, N3: [{ cardBase: 5 }, { cardBase: 5 }, { cardBase: 5 }], K: { morphHp: 10 }, kName: '聖鎧', kText: '變身中 HP 上限 +10%' },
    holystrike: { name: '聖擊', sub: '爆擊、傷害', color: '#ffb35c', icon: 'burst', A: { critDmg: 4 }, B: { dmg: .6 }, N1: { critDmg: 6 }, N2: { crit: .6 }, N3: [{ dmg: 2 }, { dmg: 2 }, { dmg: 1 }], K: { strikeK: 1 }, kName: '聖擊', kText: '爆擊時 20% 機率追加一次 100% 傷害' },
    starguard: { name: '星守', sub: '防守', color: '#cfe3ff', icon: 'sanct', A: { finalDR: 20 }, B: { critDef: 1 }, N1: { trueDef: .4 }, N2: { heavyDef: 1 }, N3: [{ trueDef: 1 }, { trueDef: 1 }, { trueDef: 1 }], K: { guardK: 1 }, kName: '星守', kText: 'HP 低於 30% 時，5 秒內受到的傷害 −50%（60 秒一次）' },
    divine: { name: '神威', sub: '頭目、最終頭目', color: '#ff7a6b', icon: 'end', A: { boss: 1 }, B: { trueDmg: .4 }, N1: { finalBoss: 2 }, N2: { finalBossDef: 2 }, N3: [{ trueDmg: 1 }, { trueDmg: 1 }, { trueDmg: 1 }], K: { finalCrit: 50 }, kName: '神威', kText: '對最終頭目的爆擊傷害 +50%' },
    avatar: { name: '化身', sub: '變身卡攻擊效果', color: '#7fa7ff', icon: 'zodiac', A: { cMult: 2 }, B: { cCrit: 2 }, N1: { cCd: 4 }, N2: { cSt: 4 }, N3: [{ cAtk: 4 }, { cAtk: 3 }, { cAtk: 3 }], K: { morphBurst: 20 }, kName: '化身', kText: '變身後 10 秒內造成的傷害 +20%（60 秒一次）' },
    phantom: { name: '幻體', sub: '變身卡防禦效果', color: '#7fe0c4', icon: 'soul', A: { cRes: 4 }, B: { cFdr: 4 }, N1: { morphHp: 1 }, N2: { atkSpd: 1 }, N3: [{ cDef: 4 }, { cDef: 3 }, { cDef: 3 }], K: { phantomK: 1 }, kName: '幻體', kText: '變身結束（被打斷）時無敵 3 秒（90 秒一次）' }
  };
  var ORDER = ['holyarmor', 'holystrike', 'starguard', 'divine', 'avatar', 'phantom'];
  var LABEL = {
    st: ['六項能力', ''], res: ['五屬性抗性', ''], cardBase: ['變身卡給的六項能力、抗性', '%'], morphHp: ['變身中 HP 上限', '%'],
    critDmg: ['爆擊傷害', '%'], dmg: ['造成的傷害（傷害倍率）', '%'], crit: ['爆擊率', ' 百分點'],
    finalDR: ['最終減傷', ''], critDef: ['受到的爆擊傷害', '%', true], trueDef: ['真實減傷', '%'], heavyDef: ['受到的重擊傷害', '%', true],
    boss: ['對頭目傷害', '%'], trueDmg: ['真實傷害', '%'], finalBoss: ['對最終頭目傷害', '%'], finalBossDef: ['受到最終頭目的傷害', '%', true], finalCrit: ['對最終頭目的爆擊傷害', '%'],
    cMult: ['變身卡的傷害倍率效果', '%'], cCrit: ['變身卡的爆擊率效果', '%'], cCd: ['變身卡的爆擊傷害效果', '%'], cSt: ['變身卡的六項能力效果', '%'], cAtk: ['變身卡的全部攻擊效果', '%'],
    cRes: ['變身卡的五屬性抗性效果', '%'], cFdr: ['變身卡的最終減傷效果', '%'], atkSpd: ['變身中攻擊速度', '%'], cDef: ['變身卡的全部防禦效果', '%'],
    cAll: ['變身卡的全部效果', '%'], dr: ['受到的傷害', '%', true], bossDef: ['受到頭目的傷害', '%', true]
  };
  var COMBO = {
    'holyarmor+holystrike+starguard': ['聖戰士', '造成的傷害 +5%、受到的傷害 −5%', { dmg: 5, dr: 5 }],
    'holyarmor+holystrike+divine': ['神聖裁決', '對頭目傷害 +8%', { boss: 8 }],
    'holyarmor+holystrike+avatar': ['化身之鎧', '變身卡的全部效果 +10%', { cAll: 10 }],
    'holyarmor+holystrike+phantom': ['幻甲', '爆擊傷害 +20%', { critDmg: 20 }],
    'holyarmor+starguard+divine': ['不落之城', '受到頭目的傷害 −10%', { bossDef: 10 }],
    'holyarmor+starguard+avatar': ['守護化身', '變身中 HP 上限 +10%', { morphHp: 10 }],
    'holyarmor+starguard+phantom': ['幻影壁壘', '最終減傷 +200', { finalDR: 200 }],
    'holyarmor+divine+avatar': ['神之軀', '六項能力 +30', { st: 30 }],
    'holyarmor+divine+phantom': ['神影', '五屬性抗性 +150', { res: 150 }],
    'holyarmor+avatar+phantom': ['雙生之形', '變身卡的全部效果 +15%', { cAll: 15 }],
    'holystrike+starguard+divine': ['審判之盾', '真實傷害 +2%、真實減傷 +2%', { trueDmg: 2, trueDef: 2 }],
    'holystrike+starguard+avatar': ['戰形', '造成的傷害 +5%', { dmg: 5 }],
    'holystrike+starguard+phantom': ['鏡刃', '爆擊率 +3 百分點', { crit: 3 }],
    'holystrike+divine+avatar': ['神罰化身', '對最終頭目傷害 +15%', { finalBoss: 15 }],
    'holystrike+divine+phantom': ['幻神擊', '對最終頭目的爆擊傷害 +30%', { finalCrit: 30 }],
    'holystrike+avatar+phantom': ['百變', '爆擊傷害 +30%', { critDmg: 30 }],
    'starguard+divine+avatar': ['神佑', '受到最終頭目的傷害 −10%', { finalBossDef: 10 }],
    'starguard+divine+phantom': ['星界', '真實減傷 +3%', { trueDef: 3 }],
    'starguard+avatar+phantom': ['不壞之身', '受到的傷害 −8%', { dr: 8 }],
    'divine+avatar+phantom': ['神化', '造成的傷害 +8%', { dmg: 8 }]
  };
  var comboKey = function (o) { return o.slice().sort(function (a, b) { return ORDER.indexOf(a) - ORDER.indexOf(b); }).join('+'); };

  // ── 規則（同極意、匣之）──
  var parse = function (id) { var m = /^(\w+)\.(A|B|N1|N2|N3|K)\.(\d)$/.exec(id || ''); if (!m || !DIRS[m[1]]) return null; var s = SEC.filter(function (x) { return x[0] === m[2]; })[0]; if (+m[3] < 1 || +m[3] > s[1]) return null; return { d: m[1], s: m[2], i: +m[3], cost: s[2] }; };
  var fresh = function () { return { o: [], n: [], j: -1 }; };
  var data = function (p) { p = p || P(); if (!p) return null; var t = p.afkTal4; if (!t || typeof t !== 'object' || !Array.isArray(t.o) || !Array.isArray(t.n)) t = p.afkTal4 = fresh(); if (t.j == null) t.j = -1; return t; };
  var complete = function (t, d, s) { var n = SEC.filter(function (x) { return x[0] === s; })[0][1]; for (var i = 1; i <= n; i++) if (t.n.indexOf(d + '.' + s + '.' + i) < 0) return false; return true; };
  var spent = function (t) { var s = 0; t.n.forEach(function (id) { var x = parse(id); s += x ? x.cost : 0; }); for (var k = 0; k <= t.j; k++) s += STAR_COST[k]; return s; };
  var earned = function (p) { return opened(p) ? Math.max(0, Math.min(MAXPTS, Math.floor((pLv(p) - OPEN_LV) / PER))) : 0; };
  var canAdd = function (t, id) {
    var x = parse(id); if (!x || t.n.indexOf(id) >= 0) return false;
    var pos = t.o.indexOf(x.d);
    if (pos < 0) { if (t.o.length >= 3 || (t.o.length && !complete(t, t.o[t.o.length - 1], 'K'))) return false; }
    else if (t.o.slice(0, pos).some(function (d) { return !complete(t, d, 'K'); })) return false;
    if (x.i > 1 && t.n.indexOf(x.d + '.' + x.s + '.' + (x.i - 1)) < 0) return false;
    var pre = { N1: ['A'], N2: ['B'], N3: ['A', 'B', 'N1', 'N2'], K: ['N3'] }[x.s] || [];
    return pre.every(function (s) { return complete(t, x.d, s); });
  };
  var allK = function (t) { return t.o.length === 3 && t.o.every(function (d) { return complete(t, d, 'K'); }); };
  var nodeEff = function (id) { var x = parse(id); if (!x) return {}; var def = DIRS[x.d][x.s]; if (Array.isArray(def)) return def[x.i - 1] || {}; return def; };
  var sig = '', cache = {};
  var effAll = function (p) {
    var t = data(p); if (!t || !t.n.length) return {};
    var s = t.n.join(',') + '|' + t.j + '|' + t.o.join(','); if (s === sig) return cache;
    var e = {}; t.n.forEach(function (id) { var v = nodeEff(id); for (var k in v) e[k] = (e[k] || 0) + v[k]; });
    if (t.j >= 0 && allK(t)) { var c = COMBO[comboKey(t.o)]; if (c) { var m = STAR_MULT[t.j] * (typeof window.__afkFusionMult === 'function' ? (Number(window.__afkFusionMult()) || 1) : 1);   /* 12-02 巔峰頂點・萬象 */ for (var k2 in c[2]) e[k2] = (e[k2] || 0) + c[2][k2] * m; } }
    sig = s; cache = e; return e;
  };
  // 實際生效：開放、你自己、變身中
  var eff = function (p) { p = p || P(); if (!p || p !== P() || !opened(p) || !morphed(p)) return {}; return effAll(p); };
  var E = function (k, p) { return N(eff(p)[k]); };

  // ── 操作 ──
  var save = function () { try { if (typeof saveGame === 'function') saveGame(); } catch (e) {} try { if (typeof recomputeStats === 'function') recomputeStats(); } catch (e) {} };
  var addNode = function (id) {
    var p = P(), t = data(p); if (!p || !t) throw Error('沒有角色'); if (!opened(p)) throw Error('巔峰 1000 等開放');
    var x = parse(id); if (!x || !canAdd(t, id)) throw Error('還沒滿足前置節點'); if (spent(t) + x.cost > earned(p)) throw Error('神聖衣點數不夠');
    if (t.o.indexOf(x.d) < 0) t.o.push(x.d); t.n.push(id); sig = ''; save();
  };
  var starUp = function () { var p = P(), t = data(p); if (!allK(t)) throw Error('三系的核心都點了才能點融會'); if (t.j >= 3) throw Error('融會已經 ★3'); var c = STAR_COST[t.j + 1]; if (spent(t) + c > earned(p)) throw Error('神聖衣點數不夠（需要 ' + c + ' 點）'); t.j++; sig = ''; save(); };
  var wash = function () { var p = P(), t = data(p); if (!t.n.length && t.j < 0) throw Error('神聖衣還沒有配點'); var g = G(); if (!g) throw Error('目前不能洗點'); return g.transaction('神聖衣洗點', function () { g.spendBlood(g.WASH || 50000); p.afkTal4 = fresh(); sig = ''; }); };

  // ── 畫面（跟匣之一樣用星圖；圖示先借匣之的）──
  var fmtEff = function (e) { return Object.keys(e).map(function (k) { var L = LABEL[k]; if (!L) return ''; return L[0] + ' ' + (L[2] ? '−' : '+') + (Math.round(e[k] * 100) / 100) + L[1]; }).filter(Boolean).join('、'); };
  var nodeText = function (id) { var x = parse(id); if (!x) return ''; if (x.s === 'K') return DIRS[x.d].kName + '：' + DIRS[x.d].kText; return fmtEff(nodeEff(id)); };
  var view = { dir: 'holyarmor' };
  var T4IMG = { holyarmor: 'armor', holystrike: 'strike', starguard: 'guard', divine: 'might', avatar: 'avatar', phantom: 'phantom' };
  var ICON = function (d) { return 'assets/ui/growth-v5/tal4/tal4_icon_' + T4IMG[d] + '.webp'; };
  var BGI = function (d) { return 'assets/ui/growth-v5/tal4/tal4_bg_' + T4IMG[d] + '.webp'; };
  var xState = function (t, pts, used, op, id) { var x = parse(id); if (!x) return 'locked'; if (t.n.indexOf(id) >= 0) return 'lit'; return op && canAdd(t, id) && used + x.cost <= pts ? 'available' : 'locked'; };
  var xReason = function (st) { return st === 'lit' ? '已點亮' : st === 'available' ? '可點亮 · 點擊圓點配置' : '需先完成前置節點，或點數不夠；每系完成核心後才能選下一系（最多三系）。'; };
  var xInspect = function (id) {
    var p = P(), t = data(p); if (!p || !t) return ''; var x = parse(id); if (!x) return ''; var D = DIRS[x.d], st = xState(t, earned(p), spent(t), opened(p), id);
    return '<span class="growth-eyebrow">' + D.name + ' · ' + (x.s === 'K' ? '核心' : x.s + ' · ' + x.i) + '</span><div class="growth-insignia" style="--branch:' + D.color + '"><span class="growth-emblem" style="background-image:url(' + ICON(x.d) + ')"></span></div><h3>' + D.name + ' · ' + (x.s === 'K' ? '核心 K' : x.s + ' 節點 ' + x.i) + '</h3><p class="growth-effect">' + esc(nodeText(id)) + '</p><div class="growth-detail-cost"><span>點亮消耗</span><b>' + x.cost + ' 點</b></div><p class="growth-state ' + st + '">' + xReason(st) + '</p><div class="growth-inspect-rule">A／B 每顆 2 點、N1／N2 每顆 5 點<br>N3 每顆 6 點、核心 15 點<br>A → N1 · B → N2<br>四組全滿 → N3 → 核心<br>每系 103 點 · 三系核心後點融會<br>效果在變身中有效（任何變身卡）</div>';
  };
  var xTree = function (t, pts, used, op) {
    var V = W.LineageGrowthViews; if (!V || !V.constellation) return '';
    return V.constellation({ cmd: 'ext:t4|', dirs: ORDER.map(function (d) { return { k: d, name: DIRS[d].name, sub: DIRS[d].sub, color: DIRS[d].color, icon: ICON(d), bg: BGI(d) }; }), dir: view.dir, order: t.o,
      costs: { A: SEC[0][2], B: SEC[1][2], N1: SEC[2][2], N2: SEC[3][2], N3: SEC[4][2], K: SEC[5][2] }, state: function (id) { return xState(t, pts, used, op, id); }, desc: nodeText, inspect: xInspect, selected: view.sel,
      coreLabel: function (d) { return DIRS[d].kName + ' · 核心 ' + SEC[5][2] + ' 點'; } });
  };
  var render = function () {
    var p = P(), t = data(p); if (!p || !t) return '';
    var op = opened(p), pts = earned(p), used = spent(t);
    var h = '<div class="growth-heading"><div><span class="growth-eyebrow">HOLY CLOTH</span><h3>神聖衣</h3></div><div class="growth-balance"><b>' + Math.max(0, pts - used) + '</b><span>可用神聖衣點<small>已配置 ' + used + ' / ' + pts + '（最多 ' + MAXPTS + '）</small></span></div></div>';
    h += '<p class="t2-note">' + (op ? '巔峰 1000 等以後每 3 等得到 1 點，2002 等拿滿 334 點。效果在變身中有效（任何變身卡都算）。' + (morphed(p) ? '' : '<b>（現在沒有變身，效果不生效）</b>') : '巔峰 1000 等開放。') + '</p>';
    h += xTree(t, pts, used, op);
    var ck = t.o.length === 3 ? COMBO[comboKey(t.o)] : null;
    h += '<div class="t2-fuse"><span class="growth-eyebrow">FUSION</span><b>融會' + (ck ? '・' + esc(ck[0]) : '') + (t.j >= 0 ? ' ' + (t.j ? '★'.repeat(t.j) : '☆') : '') + '</b>';
    if (!ck) h += '<small>選滿三系後才知道是哪一種融會（六系選三共 20 種）。</small>';
    else { h += '<small>' + esc(ck[1]) + '</small><small>倍率：☆ ×1、★1 ×1.2、★2 ×1.5、★3 ×2；目前 ' + (t.j >= 0 ? '×' + STAR_MULT[t.j] : '未點') + '</small>'; var nx = t.j + 1, c2 = allK(t) && nx <= 3 && used + STAR_COST[nx] <= pts; if (nx <= 3) h += '<button type="button" class="growth-primary" data-growth="ext:t4|star|1" ' + (c2 ? '' : 'disabled') + '>' + (nx === 0 ? '點亮融會（3 點）' : '升到 ★' + nx + '（' + STAR_COST[nx] + ' 點）') + '</button>'; }
    h += '</div><div class="growth-bottom"><p class="growth-note">神聖衣的點數來自巔峰 1000 等以後的等級，跟極意、匣之分開配點、分開洗點。</p><div class="growth-actions"><button type="button" class="growth-primary" data-growth="ext:t4|wash|1">洗點（50,000 血龍鑽）</button></div></div>';
    return h;
  };
  var click = function (cmd, arg) { if (cmd === 'dir') { view.dir = arg; view.sel = arg + '.A.1'; return; } if (cmd === 'node') { view.sel = arg; var p0 = P(), t0 = data(p0); if (xState(t0, earned(p0), spent(t0), opened(p0), arg) === 'available') addNode(arg); return; } if (cmd === 'star') { starUp(); return; } if (cmd === 'wash') { if (!confirm('花 50,000 血龍鑽洗掉神聖衣目前的全部點數？\n點數會全部退還，讓你重新配一次。')) return; return wash(); } };
  (W.LineageGrowthExtraTabs = W.LineageGrowthExtraTabs || {}).t4 = { name: '神聖衣', order: 3, visible: function () { return opened(P()); }, view: render, click: click, inspect: xInspect };

  // ════════ 效果 ════════
  // 六項能力、抗性、爆擊、爆擊傷害、HP、攻速（重算之後加上去，做法同匣之）
  if (typeof W.recomputeStats === 'function') {
    var oRe = W.recomputeStats;
    W.recomputeStats = function () {
      var r = oRe.apply(this, arguments);
      try {
        var p = P(); if (!p || !p.d) return r; var e = eff(p); if (!Object.keys(e).length) return r;
        var R = rule(p) || {}, all = N(e.cAll);
        var st = N(e.st) + N(R.stat) * (N(e.cardBase) + N(e.cSt) + all) / 100;
        var res = N(e.res) + N(R.resist) * (N(e.cardBase) + N(e.cRes) + N(e.cDef) + all) / 100;
        var cr = N(e.crit) + N(R.crit) * (N(e.cCrit) + N(e.cAtk) + all) / 100;
        var cd = N(e.critDmg) + N(R.critDamage) * (N(e.cCd) + N(e.cAtk) + all) / 100;
        if (st) ['str', 'dex', 'con', 'int', 'wis', 'cha'].forEach(function (k) { if (typeof p.d[k] === 'number') p.d[k] += Math.round(st); });
        if (res) ['resNone', 'resFire', 'resWater', 'resWind', 'resEarth'].forEach(function (k) { p.d[k] = (p.d[k] || 0) + Math.round(res); });
        if (cr) ['meleeCrit', 'rangedCrit', 'magicCrit'].forEach(function (k) { p.d[k] = N(p.d[k]) + cr; });
        if (cd) ['meleeCritDmg', 'rangedCritDmg', 'magicCritDmg'].forEach(function (k) { p.d[k] = N(p.d[k]) + cd; });
        if (e.morphHp) p.mhp = Math.floor(N(p.mhp) * (1 + e.morphHp / 100));
        if (e.atkSpd) p.d.atkSpdPct = N(p.d.atkSpdPct) + e.atkSpd;
      } catch (er) {}
      return r;
    };
  }
  // 最終減傷（afk-arts 讀 AFK_CARD_COMBAT.finalDR）
  var hookFinalDR = function () {
    var c = C(); if (!c || typeof c.finalDR !== 'function' || c.__afkT4) return; var o = c.finalDR;
    c.finalDR = function (actor) { var v = N(o.apply(this, arguments)); try { if (actor === P()) { var e = eff(actor); if (Object.keys(e).length) { var R = rule(actor) || {}; v += N(e.finalDR) + N(R.finalDR) * (N(e.cFdr) + N(e.cDef) + N(e.cAll)) / 100; } } } catch (er) {} return v; };
    c.__afkT4 = true;
  };
  hookFinalDR(); W.addEventListener('load', hookFinalDR);
  // 真實傷害、真實減傷（總上限 30%）
  var hookPct = function () {
    var g = G(); if (!g || g.__afkT4Pct) return; var o = g.pct;
    g.pct = function (p, k) { var v = o.apply(this, arguments); try { if ((k === 'trueDamage' || k === 'trueDefense') && p && p === P()) { var add = k === 'trueDamage' ? E('trueDmg', p) : E('trueDef', p); if (add) v = Math.min(30, N(v) + add); } } catch (e) {} return v; };
    g.__afkT4Pct = true;
  };
  hookPct(); W.addEventListener('load', hookPct);

  var st = function (p) { return p._afkT4s || (p._afkT4s = { guardAt: 0, guardUntil: 0, burstAt: 0, burstUntil: 0, phantomAt: 0, invulnUntil: 0, was: false }); };
  var finalMob = function (m) { return !!(m && (m._afkFinal || m._afkApostle)); };
  // 造成的傷害
  var hookDamage = function () {
    var c = C(); if (!c || typeof c.damage !== 'function' || c.__afkT4Dmg) return;
    var o = c.damage;
    c.damage = function (actor, target, amount, opt) {
      var r = o.apply(this, arguments);
      try {
        var p = P(); if (!(r > 0) || !p || actor !== p || !target) return r; var e = eff(p); if (!Object.keys(e).length) return r;
        var add = N(e.dmg); if (target.boss) add += N(e.boss); if (finalMob(target)) add += N(e.finalBoss);
        if (now() < st(p).burstUntil) add += N(e.morphBurst);
        if (add) r = Math.max(1, Math.floor(r * (1 + add / 100)));
        // 變身卡的傷害倍率效果（第一下的倍率）再多 x%
        var cm = N(e.cMult) + N(e.cAtk) + N(e.cAll), R = cm && rule(p);
        if (R && N(R.mult) > 1 && amount > 0 && r >= amount * N(R.mult) * .95) r = Math.floor(r * (1 + cm / 100));
      } catch (er) {}
      return r;
    };
    c.__afkT4Dmg = true;
  };
  hookDamage(); W.addEventListener('load', hookDamage);
  // 爆擊：對最終頭目的爆擊傷害、聖擊 K
  var hookEvent = function () {
    var g = G(); if (!g || g.__afkT4Ev) return; var o = g.event;
    g.event = function (name, c2) {
      var r = o.apply(this, arguments);
      try {
        var p = P(); if (!p || !c2 || c2.actor !== p) return r; var e = eff(p); if (!Object.keys(e).length) return r; var t = c2.target;
        if (name === 'beforeHit' && t && c2.critical && finalMob(t) && e.finalCrit) c2.damage *= 1 + e.finalCrit / 100;
        if (name === 'afterHit' && t && c2.critical && e.strikeK && Math.random() < .2 && g.secondaryHit && t.curHp > 0 && !t._dead) g.secondaryHit(p, t, N(c2.actualDamage || c2.damage), 'phys');
      } catch (er) {}
      return r;
    };
    g.__afkT4Ev = true;
  };
  hookEvent(); W.addEventListener('load', hookEvent);
  // 受到的傷害
  (W.__afkTakenMods = W.__afkTakenMods || []).push(function (ent, mob) {
    var p = P(); if (!p || ent !== p) return 1; var e = eff(p); if (!Object.keys(e).length) return 1;
    var cut = N(e.dr); if (mob && mob.boss) cut += N(e.bossDef); if (finalMob(mob)) cut += N(e.finalBossDef);
    return Math.max(0, 1 - cut / 100);
  });
  var oCritT4 = W.__afkEnemyCritDef; W.__afkEnemyCritDef = function (ent) { var v = typeof oCritT4 === 'function' ? N(oCritT4(ent)) : 0; try { if (ent === P()) v += E('critDef', ent); } catch (e) {} return v; };
  var oHvT4 = W.__afkEnemyHeavyDef; W.__afkEnemyHeavyDef = function (ent) { var v = typeof oHvT4 === 'function' ? N(oHvT4(ent)) : 0; try { if (ent === P()) v += E('heavyDef', ent); } catch (e) {} return v; };
  var hookTaken = function () {
    var o = W.__afkTaken; if (typeof o !== 'function' || W.__afkT4Taken) return; W.__afkT4Taken = true;
    W.__afkTaken = function (ent) {
      var v = o.apply(this, arguments);
      try {
        var p = P(); if (!(v > 0) || ent !== p) return v; var S = st(p);
        if (now() < S.invulnUntil) return 0;
        var e = eff(p); if (!Object.keys(e).length) return v;
        if (e.guardK) {
          if (now() < S.guardUntil) v = Math.floor(v * .5);
          else if ((N(p.hp) - v) / Math.max(1, N(p.mhp)) < .3 && now() >= S.guardAt) { S.guardAt = now() + 60000; S.guardUntil = now() + 5000; v = Math.floor(v * .5); try { logCombat('<span class="font-bold" style="color:#cfe3ff">【星守】</span>5 秒內受到的傷害 −50%。', 'heal'); } catch (er) {} }
        }
      } catch (er) {}
      return v;
    };
  };
  hookTaken(); W.addEventListener('load', hookTaken);
  // 每 0.5 秒：變身開始（化身 K）、變身結束（幻體 K）
  setInterval(function () {
    try {
      var p = P(); if (!p || p.dead || !opened(p)) return; var S = st(p), m = morphed(p), e = effAll(p);
      if (m && !S.was && e.morphBurst && now() >= S.burstAt) { S.burstAt = now() + 60000; S.burstUntil = now() + 10000; }
      if (!m && S.was && e.phantomK && now() >= S.phantomAt) { S.phantomAt = now() + 90000; S.invulnUntil = now() + 3000; try { logCombat('<span class="font-bold" style="color:#7fe0c4">【幻體】</span>變身解除，3 秒內無敵。', 'heal'); } catch (er) {} }
      if (m !== S.was) { S.was = m; try { if (typeof recomputeStats === 'function') recomputeStats(); } catch (er) {} }
    } catch (er) {}
  }, 500);

  W.LineageTalent4 = { DIRS: DIRS, COMBO: COMBO, data: data, eff: eff, effAll: effAll, spent: spent, earned: earned, opened: opened, morphed: morphed, canAdd: canAdd, addNode: addNode, starUp: starUp, wash: wash, comboKey: comboKey, nodeText: nodeText, MAXPTS: MAXPTS };
})();

}catch(e){try{console.error("[pack] afk-talent4.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-bloodline.js */
/* ============================================================================
 * afk-bloodline.js — 巔峰「命脈」（職業血脈）與「繼承繁星」（Ping 2026-11-15 03:38／04:02；設計稿 Projects claude/bloodline-design.md）
 *
 *   命脈：巔峰點數 65 點開啟（growth-core 的 bloodline），依職業自動給血脈；傭兵照他自己的職業也有效果（你開了命脈就算）。
 *   繼承繁星：要先開命脈；投入 1～4 點＝0～3 階（growth-core 的 starInherit），只對你自己。
 *     0 階：密奧卡光環 ×1.2（afk-mio 讀 W.__afkMioAuraMult）
 *     1 階：聖物「太陽神凱布利」進化成「拉」（要先有凱布利）：一般攻擊命中 5% 施放火系法術，傷害＝（智力＋精神）×1.5＋100
 *     2 階：流派技能（含覺醒技能）傷害 +15%、冷卻 −1 秒（大絕、龍魔法除外）
 *     3 階：得到一件神聖衣（變身效果），全部變身卡點亮（0 星；已點亮、已有星的不補償）
 *   妖精、黑暗妖精的血脈還沒定（Ping 沒寫）。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'bloodline', name: '巔峰「命脈」與「繼承繁星」', group: '遊戲玩法', desc: '巔峰點數開啟職業血脈；繼承繁星四階' });
  if (T && !T.enabled('bloodline')) return;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var N = function (x) { return Number(x) || 0; };
  var G = function () { return W.LineageGrowth; };
  var C = function () { return W.AFK_CARD_COMBAT; };
  var R = function () { return W.AFK_RELIC_RUNTIME; };
  var tk = function () { return (typeof state !== 'undefined' && state) ? N(state.ticks) : 0; };
  var log = function (h) { try { if (window.__afkClassLogOn && !window.__afkClassLogOn()) return; if (typeof logCombat === 'function' && !(typeof state !== 'undefined' && state.ff)) logCombat(h, 'player-special'); } catch (e) {} };
  var tag = function (t, c) { return '<span class="font-bold" style="color:' + c + '">【' + t + '】</span>'; };

  // ── 點數 ──
  var pts = function (k) { try { var p = P(), g = p && G() && G().read(p); return g && g.paragon ? N(g.paragon.points[k]) : 0; } catch (e) { return 0; } };
  var opened = function () { return pts('bloodline') >= 65; };
  var starLv = function () { return opened() ? pts('starInherit') - 1 : -1; };   // −1＝沒點；0～3 階
  var party = function () { var p = P(); return p ? [p].concat(GiranPartyView.combatAllies(p).filter(Boolean)) : []; };
  var inParty = function (e) { var p = P(); return !!(e && p && (e === p || (p.allies || []).indexOf(e) >= 0)); };
  var has = function (e, cls) { return !!(e && e.cls === cls && opened() && inParty(e)); };

  var INFO = {
    mage: ['術法血脈', '法術傷害的 5% 改成真實傷害（不吃魔防）；召喚物自己造成的傷害 50% 改成真實傷害。'],
    knight: ['意的極致', '受到的傷害 30% 反彈給攻擊者（照對方的減傷算）；力量 50 點起就照 200 點的曲線算；負重上限 +5,000。'],
    royal: ['血脈沸騰・鮮血皇帝', '每 5 秒吸收全隊（你、傭兵、寵物、召喚物、守衛）最大 HP 15%，吸多少就對全部敵人各造成一次物理、一次魔法傷害；HP 不夠會倒下。'],
    illusion: ['抑制信仰', '對女神傷害 +15%。技藝「織命術士」：受到傷害的 50% 轉成治療全隊（含寵物、召喚物、守衛）。技藝「幻刃術士」：幻覺系法術算召喚物，傷害 +15%，並吃寵物・召喚物的加成。'],
    dragon: ['光龍祝福', '弱點曝光會擴散到全部敵人；弱點曝光對全部龍騎士技能有效（每層 +10%，最多 5 層）。'],
    warrior: ['神聖光榮', '對四龍傷害 +100%；不受次元裂縫四龍副本的房間傷害；打法利昂（水龍）時每一下 5% 直接打掉目前這一階段。'],
    berserker: ['戰術精通', '直接擁有戰士技藝「血怒狂斧」的效果（跟自己的技藝並存）：AC +300、每 10 秒失去最大 HP 30%、魔防 −500、四屬性抗性 −500；一般攻擊吸血 10%、濺射 10% 到其他敵人；受到法利昂（水龍）的傷害 +200%；面對巴拉卡斯（火龍）時 HP 每秒 −10%、造成的傷害 +100%。'],
    elf: ['棲息者', '拿弓時造成的傷害 +5%、遠距離爆擊傷害 +50%。屬性精靈強化：每 3 秒施放自己屬性最強的單體魔法（火：烈炎術、水：寒冰尖刺、風：致命落雷、地：地裂術，傷害照妖精自己的智力、精神算），打中的目標陷入「屬性弱點」5 秒（受到該屬性傷害 +20%）；精靈每一下多妖精面板傷害的 15%。'],
    dark: ['破壞神', '對人形怪物爆擊傷害 +100%；目標身上有屬性弱點時，那一下傷害 +50%；爆擊時 5% 機率追擊再打一下，追擊也會爆擊、也能再追擊，最多連打 5 下（跟其他追擊效果分開算，可以疊）。'],
    darkknight: ['復仇種子', '覺醒進化後技能傷害 +100%；吸血的治療量 +50%。'],
    paladin: ['古龍守護者', '對龍系怪物傷害 +50%、受到龍系傷害 −15%；技能命中龍系強制暈眩 1 秒；當傭兵時團隊經驗 +15%。'],
    thunder: ['追擊者', '對林德拜爾（風龍）傷害 +100%，而且全部算屬性弱點；林德拜爾對雷神的傷害 +50%。'],
    runeblade: ['沙漠的守護者', '在野外地圖造成的傷害、受到的治療 +15%；連續打同一隻怪，每一下多 100 真實傷害並累加（沒有上限，換目標歸零）。']
  };
  var desc = function (p) {
    p = p || P(); var x = p && INFO[p.cls];
    return (x ? '<img src="assets/ui/bloodline/blood_' + p.cls + '.webp" alt="" style="float:left;width:44px;height:44px;margin:0 8px 4px 0">' : '') + '花 65 點開啟你這個職業的血脈；傭兵照他自己的職業也有效果。' + (x ? '你的血脈「' + x[0] + '」：' + x[1] : '你的職業血脈還沒有開放。');
  };

  // ── 怪物分類 ──
  var DRAGON4 = /安塔瑞斯|法利昂|林德拜爾|巴拉卡斯/;
  var isFour = function (m) { return !!(m && DRAGON4.test(m.n || '')); };
  var isWater = function (m) { return !!(m && /法利昂/.test(m.n || '')); };
  var isFire = function (m) { return !!(m && /巴拉卡斯/.test(m.n || '')); };
  var isWind = function (m) { return !!(m && /林德拜爾/.test(m.n || '')); };
  var isDragon = function (m) { return !!(m && (isFour(m) || /^(龍|飛龍|龍龜)$/.test(m.race || ''))); };
  var isGoddess = function (m) { return !!(m && (m._afkFinal || /席琳|女神/.test(m.n || ''))); };
  var mobs = function () { try { return (mapState.mobs || []).filter(function (m) { return m && !m._dead && m.curHp > 0 && !m._isAlly && !m._allyName && m.race !== '建築'; }); } catch (e) { return []; } };
  var field = function () { try { var c = mapState.current || ''; if (/^(town_|afk_)/.test(c)) return false; return typeof mapCategoryOf === 'function' ? mapCategoryOf(c) === 'wild' : false; } catch (e) { return false; } };
  var killIfDead = function (t) { try { if (t && t.curHp <= 0 && !t._dead) { var i = mapState.mobs.indexOf(t); if (i >= 0 && typeof killMob === 'function') killMob(i); } } catch (e) {} };
  var trueHit = function (t, v) { v = Math.floor(v); if (!(v > 0) || !t || t._dead || !(t.curHp > 0)) return 0; t.curHp -= v; killIfDead(t); return v; };
  var mrm = function (t) { try { return typeof mrMult === 'function' ? Math.max(0.01, mrMult(N(t && t.mr))) : 1; } catch (e) { return 1; } };
  var artOf = function (e) { try { return W.__afkArts && W.__afkArts.art ? W.__afkArts.art(e) : null; } catch (er) { return null; } };
  var gp = function (k) { try { var p = P(); return p && G() ? N(G().pct(p, k)) : 0; } catch (e) { return 0; } };

  // ════════ 造成的傷害（AFK_CARD_COMBAT.damage：一般攻擊、法術、技能都會經過）════════
  var rbTarget = new WeakMap();
  var hookDmg = function () {
    var c = C(); if (!c || typeof c.damage !== 'function' || c.__afkBlood) return;
    var o = c.damage;
    c.damage = function (actor, target, amount, opt) {
      var r = o.apply(this, arguments);
      try {
        if (!(r > 0) || !actor || !target || !inParty(actor) || !opened()) return r;
        var cls = actor.cls, kind = opt && opt.kind;
        if (cls === 'warrior' && isFour(target)) r *= 2;
        if (cls === 'paladin' && isDragon(target)) r *= 1.5;
        if (cls === 'thunder' && isWind(target)) { r *= 2; if (typeof ELEM_COUNTER_UP !== 'undefined') r *= N(ELEM_COUNTER_UP) || 1; }
        if (cls === 'berserker' && fireNear()) r *= 2;
        if (cls === 'illusion' && isGoddess(target)) r *= 1.15;
        if (cls === 'runeblade' && field()) r *= 1.15;
        if (cls === 'illusion' && kind === 'magic' && artOf(actor) === 'i_sorc') {   // 幻刃術士：幻覺系法術算召喚物
          r *= 1.15 * (1 + gp('minDmg') / 100);
        }
        if (cls === 'mage' && kind === 'magic') { var part = r * .05; r = r - part + part / mrm(target); }   // 5% 改成不吃魔防的真實傷害
        r = Math.max(1, Math.floor(r));
        if (cls === 'warrior' && isWater(target) && Math.random() < .05 && target.curHp > r) { log(tag('神聖光榮', '#fde68a') + '斬斷了' + (target.n || '') + '這一階段的生命！'); r = target.curHp + 1; }
        if (cls === 'runeblade') {   // 越打越強：同一隻每一下 +100 真實傷害並累加
          var s = rbTarget.get(actor); if (!s || s.t !== target) { s = { t: target, n: 0 }; rbTarget.set(actor, s); }
          s.n++; r += 100 * s.n;
        }
      } catch (e) {}
      return r;
    };
    c.__afkBlood = true;
  };
  hookDmg(); W.addEventListener('load', hookDmg);

  // 召喚物（法師）：50% 改成真實傷害
  var hookComp = function () {
    var Rt = R(); if (!Rt || typeof Rt.companionDamage !== 'function' || Rt.companionDamage.__afkBlood) return;
    var o = Rt.companionDamage;
    var f = function (owner, ent, target, dmg, opt) {
      var v = o.apply(this, arguments);
      try { if (v > 0 && has(owner, 'mage') && opt && opt.kind === 'summon') { var half = v * .5; v = Math.floor(v - half + half / mrm(target)); } } catch (e) {}
      return v;
    };
    f.__afkBlood = true; Object.keys(o).forEach(function (k) { f[k] = o[k]; }); Rt.companionDamage = f;
  };
  hookComp(); W.addEventListener('load', hookComp);

  // ── 技能（AFK_RELIC_RUNTIME.api.damage，origin 'class'：流派技能、覺醒技能）──
  var skillType = function (src) { try { var s = W.LineageClassCore && W.LineageClassCore.skills && W.LineageClassCore.skills.get(src); return s ? s.type : ''; } catch (e) { return ''; } };
  var forceStun = function (t) { try { if (!t || t._dead) return; t.st = t.st || (typeof newMobStatus === 'function' ? newMobStatus() : {}); t.st.stun = Math.max(N(t.st.stun), 10); } catch (e) {} };
  var weakMult = function (t) { var n = Math.min(5, N(t && t.weakExpose)); return n > 0 ? 1 + .1 * n : 1; };
  var hookApi = function () {
    var Rt = R(), api = Rt && Rt.api; if (!api || typeof api.damage !== 'function' || api.damage.__afkBlood || api.__hkBlood) return;   // 只包一次（11-17 修）
    var o = api.damage;
    var f = function (target, amount, opt) {
      try {
        var a = opt && opt.actor;
        if (a && amount > 0 && opt.origin === 'class' && inParty(a) && opened()) {
          var src = String(opt.source || ''), ty = skillType(src), notUlt = ty !== '大絕' && ty !== '龍魔法' && !/ult/i.test(src);
          if (a === P() && starLv() >= 2 && notUlt) amount *= 1.15;   // 繼承繁星 2 階
          if (a.cls === 'darkknight' && a.awkEvo && N(a.awkEvo.stage) >= 1) amount *= 2;   // 復仇種子
          if (a.cls === 'dragon') amount *= weakMult(target);   // 光龍祝福
          if (a.cls === 'paladin' && isDragon(target)) forceStun(target);   // 古龍守護者
          arguments[1] = amount;
        }
      } catch (e) {}
      return o.apply(this, arguments);
    };
    f.__afkBlood = true; api.damage = f; api.__hkBlood = true;
  };
  hookApi(); W.addEventListener('load', hookApi);
  // 核心技能（一般法術）：龍騎士弱點曝光、神聖劍士暈眩
  var hookSpell = function () {
    var Rt = R(); if (!Rt || typeof Rt.spellDamage !== 'function' || Rt.spellDamage.__afkBlood) return;
    var o = Rt.spellDamage;
    var f = function (actor, target, dmg) {
      var v = o.apply(this, arguments);
      try { if (v > 0 && has(actor, 'dragon')) v = Math.floor(v * weakMult(target)); if (has(actor, 'paladin') && isDragon(target)) forceStun(target); } catch (e) {}
      return v;
    };
    f.__afkBlood = true; Rt.spellDamage = f;
  };
  hookSpell(); W.addEventListener('load', hookSpell);
  // 弱點曝光擴散
  if (typeof W.applyPlayerWeakExpose === 'function') {
    var oWE = W.applyPlayerWeakExpose;
    W.applyPlayerWeakExpose = function (t) {
      var r = oWE.apply(this, arguments);
      try { if (t && has(P(), 'dragon') && N(t.weakExpose) > 0) mobs().forEach(function (m) { if (m !== t) m.weakExpose = Math.max(N(m.weakExpose), N(t.weakExpose)); }); } catch (e) {}
      return r;
    };
  }
  // 冷卻：繼承繁星 2 階（−1 秒，大絕、龍魔法除外）
  var oCdr = W.__afkCdrMult;
  W.__afkCdrMult = function (p, s) {
    var m = typeof oCdr === 'function' ? oCdr.apply(this, arguments) : 1;
    try { if (p === P() && s && s.type !== '大絕' && s.type !== '龍魔法' && starLv() >= 2 && s.plan && N(s.plan.cd) > 0) m = Math.max(0.001, m - 1 / N(s.plan.cd)); } catch (e) {}
    return m;
  };

  // ════════ 受到的傷害 ════════
  var hookTaken = function () {
    var o = W.__afkTaken; if (typeof o !== 'function' || W.__afkBloodTaken) return; W.__afkBloodTaken = true;
    W.__afkTaken = function (ent, dmg, mob, kind) {
      var v = o.apply(this, arguments);
      try {
        if (!(v > 0) || !ent || !inParty(ent) || !opened() || !mob) return v;
        var cls = ent.cls;
        if (cls === 'paladin' && isDragon(mob)) v = Math.floor(v * .85);
        if (cls === 'berserker' && isWater(mob)) v = Math.floor(v * 3);
        if (cls === 'thunder' && isWind(mob)) v = Math.floor(v * 1.5);
        if (cls === 'knight' && mob.curHp > 0 && !mob._dead && G() && G().secondaryHit && kind !== 'dot' && kind !== 'true') G().secondaryHit(ent, mob, Math.floor(v * .3), 'phys');
        if (cls === 'illusion' && artOf(ent) === 'i_life') healAll(Math.floor(v * .5), ent);
      } catch (e) {}
      return v;
    };
  };
  hookTaken(); W.addEventListener('load', hookTaken);

  // ── 治療全隊（含寵物、召喚物、守衛）──
  var minions = function () {
    var out = [];
    try { if (typeof petsOutList === 'function') petsOutList().forEach(function (x) { if (x && !x._downed && x.hp > 0) out.push(x); }); } catch (e) {}
    try { if (typeof summonV2List === 'function') summonV2List().forEach(function (x) { if (x && !x._downed && x.hp > 0) out.push(x); }); } catch (e) {}
    try { if (typeof guardAliveList === 'function') guardAliveList().forEach(function (x) { out.push(x); }); } catch (e) {}
    return out;
  };
  var maxOf = function (x) { return N(x.mhp || x.maxHp || x.hpMax || (W.AFK_RELIC_COMPANIONS && W.AFK_RELIC_COMPANIONS.maxHp && W.AFK_RELIC_COMPANIONS.maxHp(x))); };
  var healAll = function (n, src) {
    if (!(n > 0)) return; var p = P();
    party().forEach(function (e) { if (e === src) return; if (e === p) { if (!p.dead && p.hp > 0) p.hp = Math.min(N(p.mhp), N(p.hp) + n); } else if (!e._downed && e.curHp > 0) e.curHp = Math.min(N(e.mhp), N(e.curHp) + n); });
    minions().forEach(function (x) { var mx = maxOf(x); if (mx > 0) x.hp = Math.min(mx, N(x.hp) + n); });
  };

  // ════════ 每秒、每 5 秒 ════════
  var fireNear = function () { return mobs().some(isFire); };
  var lastSec = 0, royalAt = 0;
  setInterval(function () {
    try {
      var p = P(); if (!p || p.dead || !opened() || typeof state === 'undefined' || !state.running) return;
      var t = tk(); if (t - lastSec < 10) return; lastSec = t;
      var ms = mobs(); if (!ms.length || /^town_/.test(mapState.current || '')) return;
      // 狂戰士：面對火龍時 HP 每秒 −10%（會倒下）
      if (ms.some(isFire)) party().forEach(function (e) {
        if (e.cls !== 'berserker') return; var cut = Math.floor(N(e.mhp) * .1);
        if (e === p) { p.hp -= cut; if (p.hp <= 0 && typeof killPlayer === 'function') { killPlayer(); } }
        else if (!e._downed) { e.curHp -= cut; if (e.curHp <= 0) { e.curHp = 0; e._downed = true; e._reviveCd = 150; } }
      });
      // 王族：每 5 秒吸收全隊 HP 15%
      if (party().some(function (e) { return e.cls === 'royal' && (e === p ? !p.dead : !e._downed); }) && t - royalAt >= 50) {
        royalAt = t; var total = 0, deaths = [];
        party().forEach(function (e) {
          var fd = typeof W.__afkFlagDrain === 'function' ? W.__afkFlagDrain : function () { return 1; };   // 12-02 流派核心：王旗範圍內被吸的量減半
          if (e === p) { if (p.dead) return; var a = Math.floor(N(p.mhp) * .15 * fd(p)); total += Math.min(a, N(p.hp)); p.hp -= a; if (p.hp <= 0) deaths.push(p); }
          else if (!e._downed) { var b = Math.floor(N(e.mhp) * .15 * fd(e)); total += Math.min(b, N(e.curHp)); e.curHp -= b; if (e.curHp <= 0) { e.curHp = 0; e._downed = true; e._reviveCd = 150; } }
        });
        minions().forEach(function (x) { var mx = maxOf(x); if (!(mx > 0)) return; var c = Math.floor(mx * .15); total += Math.min(c, N(x.hp)); x.hp -= c; if (x.hp <= 0) { x.hp = 0; try { if (typeof _petDown === 'function' && x.form && PET_BOOK && PET_BOOK[x.form]) _petDown(x); else if (typeof _guardDown === 'function' && typeof CASTLE_GUARD_BOOK !== 'undefined' && guardV2List().indexOf(x) >= 0) _guardDown(x); else { x._downed = true; x._diedAt = Date.now(); } } catch (er) { x._downed = true; } } });
        W.__afkRoyalLast = total;
        if (total > 0 && G() && G().secondaryHit) {
          log(tag('鮮血皇帝', '#f87171') + '吸收全隊 ' + total.toLocaleString() + ' 點生命，化為血之暴雨。');
          var actor = p.dead ? null : p;
          if (actor) ms.forEach(function (m) { G().secondaryHit(actor, m, total, 'phys'); G().secondaryHit(actor, m, total, 'magic'); });
        }
        if (deaths.indexOf(p) >= 0 && typeof killPlayer === 'function') killPlayer();
      }
    } catch (e) {}
  }, 250);

  // ════════ 能力（重算之後）：騎士力量曲線、負重 ════════
  var strFlag = false;
  ['getStrMeleeDmg', 'getStrMeleeHit', 'getStrMeleeCrit'].forEach(function (fn) {
    var o = W[fn]; if (typeof o !== 'function') return;
    W[fn] = function (str) { if (strFlag && N(str) >= 50 && N(str) < 200) arguments[0] = 200; return o.apply(this, arguments); };
  });
  if (typeof W.recomputeStats === 'function') {
    var oRe = W.recomputeStats;
    W.recomputeStats = function () { var p = P(); strFlag = has(p, 'knight'); try { var r = oRe.apply(this, arguments); try { raName(); } catch (e) {} return r; } finally { strFlag = false; } };
  }
  if (typeof W._allyLevelRecompute === 'function') {
    var oAl = W._allyLevelRecompute;
    W._allyLevelRecompute = function (ally) { strFlag = has(ally, 'knight'); try { return oAl.apply(this, arguments); } finally { strFlag = false; } };
  }
  var hookWeight = function () {
    var g = G(); if (!g || typeof g.weight !== 'function' || g.__afkBlood) return; var o = g.weight;
    g.weight = function (p, base) { var v = o.apply(this, arguments); try { if (has(p, 'knight')) v += 5000; } catch (e) {} return v; };
    g.__afkBlood = true;
  };
  hookWeight(); W.addEventListener('load', hookWeight);
  // 神聖劍士：當傭兵時團隊經驗 +15%
  if (typeof W.partyExpBonusPct === 'function') {
    var oPx = W.partyExpBonusPct;
    W.partyExpBonusPct = function () { var v = oPx.apply(this, arguments); try { var p = P(); if (opened() && p && (p.allies || []).some(function (a) { return a && a.cls === 'paladin' && !a._downed; })) v += 15; } catch (e) {} return v; };
  }
  // 暗黑騎士：吸血的治療 +50%；魔劍士：野外受到的治療 +15%
  var hookHeal = function () {
    var Rt = R(); if (!Rt || typeof Rt.heal !== 'function' || Rt.heal.__afkBlood) return; var o = Rt.heal;
    var f = function (target, amount, opt) {
      try {
        var src = String((opt && opt.source) || '');
        if (amount > 0 && has(target, 'darkknight') && /leech|vamp|drain|steal|吸血/i.test(src)) arguments[1] = amount * 1.5;
        if (amount > 0 && has(target, 'runeblade') && field()) arguments[1] = N(arguments[1]) * 1.15;
      } catch (e) {}
      return o.apply(this, arguments);
    };
    f.__afkBlood = true; Rt.heal = f; if (Rt.api && Rt.api.heal === o) Rt.api.heal = f;
  };
  hookHeal(); W.addEventListener('load', hookHeal);
  // 戰士：不受四龍副本・裂縫的房間傷害（afk-riftdungeons 讀）
  W.__afkBloodRoomImmune = function (x) { return has(x, 'warrior'); };
  // 狂戰士：血怒狂斧（afk-arts 讀）；副作用 ×2
  W.__afkBloodFaf = function (x) { return has(x, 'berserker'); };

  // ════════ 繼承繁星 ════════
  W.__afkMioAuraMult = function () { return starLv() >= 0 ? 1.2 : 1; };
  // 1 階：拉
  var ra = function (p) {
    try { var S = W.__afkScarab; if (!S || starLv() < 1 || !S.equipped(p)) return false; var s = S.store(p); return s.lv >= 100 && s.form >= 3 && !!(s.kh || (p.afkDimRift && p.afkDimRift.khepriEver)); /* 11-16：凱布利改成回莉娜換 */ } catch (e) { return false; }
  };
  var raName = function () { var p = P(), S = W.__afkScarab; if (!p || !S || !ra(p)) return; var d = DB.items[S.ID]; if (d && /^太陽神凱布利/.test(d.n || '')) { d.n = d.n.replace('太陽神凱布利', '太陽神拉'); d.img = 'assets/icons/items/afk_scarab_ra.png'; d.d = (d.d || '') + '（繼承繁星：一般攻擊命中時 5% 施放炎爆術、火球術、流星雨或火風暴，傷害＝（智力＋精神）×1.5＋100）'; } };
  var RA_SP = [['炎爆術', false], ['火球術', false], ['流星雨', true], ['火風暴', true]];
  // 12-04：太陽神等級上限——每種屬性分開判定（機率、傷害加成照太陽神的等級，afk-scarab 的 sunOf）
  var RA_EL = { fire: RA_SP, water: [['冰錐', false], ['冰雪暴', true]], wind: [['風刃', false], ['龍捲風', true]], earth: [['地裂術', false], ['震裂術', true]] };
  var RA_EZ = { fire: '火', water: '水', wind: '風', earth: '地' };
  var hookEv = function () {
    var g = G(); if (!g || g.__afkBloodEv) return; var o = g.event;
    g.event = function (name, c) {
      var r = o.apply(this, arguments);
      try {
        var p = P();
        if (name === 'afterHit' && c && c.actor === p && c.target && !c.generated && ['normal', 'auto'].indexOf(c.origin || 'normal') >= 0 && ra(p) && !(W.__afkTpBad && W.__afkTpBad(p, 'scarab'))) {
          var S = W.__afkScarab, sun = (S && S.sunOf) ? S.sunOf(S.store(p).lv) : { ch: { fire: 5 }, dmg: 0 }, d = p.d || {}, base = ((N(d.int) + N(d.wis)) * 1.5 + 100) * (1 + N(sun.dmg) / 100);
          var core = W.LineageClassCombat && W.LineageClassCombat.__cores;
          Object.keys(sun.ch).forEach(function (el) {
            if (!(c.target && c.target.curHp > 0) || Math.random() * 100 >= N(sun.ch[el])) return;
            var list = RA_EL[el], sp = list[Math.floor(Math.random() * list.length)];
            var ts = sp[1] ? mobs() : [c.target];
            ts.forEach(function (t) { var v = base * (typeof elementCounterMult === 'function' ? elementCounterMult(el, t.e) : 1); g.secondaryHit(p, t, Math.floor(v), 'magic'); });
            try { if (p.cls === 'mage' && core && core.addEle) core.addEle(el, c.target); } catch (e2) {}   // 法師：疊進元素輪盤
            log(tag('太陽神拉', '#fbbf24') + '降下' + sp[0] + '（' + RA_EZ[el] + '）！');
          });
        }
      } catch (e) {}
      return r;
    };
    g.__afkBloodEv = true;
  };
  hookEv(); W.addEventListener('load', hookEv);
  // 3 階：神聖衣＋全變身卡點亮（只給一次）
  var grantCards = function () {
    var p = P(), A = W.AFK_CARD_ASCENSION; if (!p || !A || !A.catalog || starLv() < 3) return;
    var b = p.afkBlood || (p.afkBlood = {}); if (b.cards) return;
    var s = p.cardAscension; if (!s || typeof s !== 'object') s = p.cardAscension = {};
    s.owned = s.owned || {}; s.copies = s.copies || {}; s.sealed = s.sealed || {}; s.cloth = s.cloth || {};
    var lit = 0;
    ['mythic', 'celestial', 'spacetime', 'samsara'].forEach(function (t) { (A.catalog[t] || []).forEach(function (row) { if (s.owned[row.id]) return; s.owned[row.id] = true; s.copies[row.id] = 1; if (t === 'samsara') s.sealed[row.id] = true; lit++; }); });
    var cl = (A.catalog.samsara || []).filter(function (row) { return !(s.cloth[row.id] && s.cloth[row.id].ex); });
    var pick = cl.length ? cl[Math.floor(Math.random() * cl.length)] : null;
    if (pick) { s.owned[pick.id] = true; delete s.sealed[pick.id]; s.copies[pick.id] = Math.max(2, N(s.copies[pick.id])); s.cloth[pick.id] = Object.assign({ uses: 0 }, s.cloth[pick.id] || {}, { ex: true }); }
    b.cards = 1;
    try { if (typeof logSys === 'function') logSys(tag('繼承繁星', '#fde68a') + '點亮了 ' + lit + ' 張變身卡' + (pick ? '，並得到神聖衣「' + pick.n + '」' : '') + '。'); } catch (e) {}
    try { if (typeof saveGame === 'function') saveGame(); } catch (e) {}
  };
  setInterval(function () { try { grantCards(); } catch (e) {} }, 3000);

  // ════════ 妖精「棲息者」、黑暗妖精「破壞神」（Ping 11-15 04:53）════════
  var isBow = function (e) { try { var w = e && e.eq && e.eq.wpn, d = w && DB.items[w.id]; return !!(d && d.isBow); } catch (er) { return false; } };
  var HUMAN = /^(玩家|血盟|黑暗妖精|黑暗精靈|亞人|妖魔|拉斯塔巴德|黑騎士|長老|蜥蜴人|狼人|食人妖精|牛人|卡司特|喀瑪|巨人|思克巴|蛇女|人形)$/;
  var isHuman = function (m) { return !!(m && (HUMAN.test(m.race || '') || /罪犯|盜賊|騎士|戰士|法師|弓手|將軍|王子|公主|女皇|女王/.test(m.n || ''))); };
  var WEAK = ['fireVulnerability', 'waterVulnerability', 'windVulnerability', 'earthVulnerability'];
  var hasWeak = function (m) { try { var api = R() && R().api; return !!(m && api && api.hasStatus && WEAK.some(function (k) { return api.hasStatus(m, k); })); } catch (e) { return false; } };
  // 拿弓 +5%（造成的傷害）；屬性弱點 +50%（黑暗妖精）
  var hookDmg2 = function () {
    var c = C(); if (!c || typeof c.damage !== 'function' || c.__afkBlood2) return; var o = c.damage;
    c.damage = function (actor, target, amount, opt) {
      var r = o.apply(this, arguments);
      try { if (r > 0 && actor && inParty(actor) && opened()) { if (actor.cls === 'elf' && isBow(actor)) r = Math.floor(r * 1.05); if (actor.cls === 'dark' && !(opt && opt.kind === 'true') && hasWeak(target)) r = Math.floor(r * 1.5); } } catch (e) {}
      return r;
    };
    c.__afkBlood2 = true;
  };
  hookDmg2(); W.addEventListener('load', hookDmg2);
  // 妖精拿弓：遠距離爆擊傷害 +50（重算之後加）
  var bowCrit = function (e) { try { if (e && e.d && has(e, 'elf') && isBow(e)) e.d.rangedCritDmg = N(e.d.rangedCritDmg) + 50; } catch (er) {} };
  if (typeof W.recomputeStats === 'function') { var oRe2 = W.recomputeStats; W.recomputeStats = function () { var r = oRe2.apply(this, arguments); bowCrit(P()); return r; }; }
  if (typeof W._allyLevelRecompute === 'function') { var oAl2 = W._allyLevelRecompute; W._allyLevelRecompute = function (ally) { var r = oAl2.apply(this, arguments); bowCrit(ally); return r; }; }
  // 黑暗妖精：對人形怪物爆擊傷害 +100%；爆擊時 5% 追擊（最多 5 下）
  var chasing = false;
  var hookEv2 = function () {
    var g = G(); if (!g || g.__afkBloodEv2) return; var o = g.event;
    g.event = function (name, c) {
      try {
        if (name === 'beforeHit' && c && c.critical && c.actor && c.target && has(c.actor, 'dark') && isHuman(c.target)) {
          var k = (c.kind === 'ranged' ? 'ranged' : c.kind === 'magic' ? 'magic' : 'melee') + 'CritDmg', cd = N(c.actor.d && c.actor.d[k]);
          c.damage = N(c.damage) * (200 + cd) / (100 + cd);
        }
      } catch (e) {}
      var r = o.apply(this, arguments);
      try {
        if (name === 'afterHit' && !chasing && c && c.critical && c.actor && c.target && has(c.actor, 'dark') && N(c.damage) > 0) {
          chasing = true; var n = 1, t = c.target, a = c.actor, k2 = (c.kind === 'ranged' ? 'ranged' : c.kind === 'magic' ? 'magic' : 'melee') + 'Crit';
          try {
            while (n < 5 && Math.random() < .05 && t.curHp > 0 && !t._dead) {
              n++; var v = N(c.damage);
              if (Math.random() * 100 < N(a.d && a.d[k2])) { var cd2 = N(a.d && a.d[k2 + 'Dmg']); v = v * (1 + (cd2 + (isHuman(t) ? 100 : 0)) / 100) / (1 + cd2 / 100); }
              trueHit(t, v);
            }
            if (n > 1) log(tag('破壞神', '#a78bfa') + '追擊 ' + (n - 1) + ' 下！');
          } finally { chasing = false; }
        }
      } catch (e) { chasing = false; }
      return r;
    };
    g.__afkBloodEv2 = true;
  };
  hookEv2(); W.addEventListener('load', hookEv2);
  // 妖精：屬性精靈每 3 秒施放最強單體魔法＋屬性弱點；精靈每下 +15% 面板
  var ELF_SP = { fire: 'sk_blaze', water: 'sk_frost_spike', wind: 'sk_holy_lightning', earth: 'sk_earthquake' };
  var isSpirit = function (x) { return !!(x && (x.skId === 'sk_elf_summon' || x.skId === 'sk_elf_summon2')); };
  var spiritsOf = function (e) {
    var p = P(), out = [];
    try { if (e === p) summonV2List().forEach(function (x) { if (isSpirit(x) && !x._downed && x.hp > 0) out.push(x); }); else if (e && isSpirit(e.summon) && !(e.summon._downed) && !(e.summon.hp <= 0)) out.push(e.summon); } catch (er) {}
    return out;
  };
  var panel = function (e) { var d = (e && e.d) || {}; return Math.max(N(d.rangedDmg), N(d.meleeDmg)) + N(d.extraDmg); };
  var hookComp2 = function () {
    var Rt = R(); if (!Rt || typeof Rt.companionDamage !== 'function' || Rt.companionDamage.__afkBlood2) return; var o = Rt.companionDamage;
    var f = function (owner, ent, target, dmg, opt) { var v = o.apply(this, arguments); try { if (v > 0 && has(owner, 'elf') && isSpirit(ent)) v = Math.floor(v + panel(owner) * .15); } catch (e) {} return v; };
    f.__afkBlood2 = true; Object.keys(o).forEach(function (k) { f[k] = o[k]; }); Rt.companionDamage = f;
  };
  hookComp2(); W.addEventListener('load', hookComp2);
  var elfAt = 0;
  setInterval(function () {
    try {
      var p = P(); if (!p || p.dead || !opened() || typeof state === 'undefined' || !state.running) return;
      var t = tk(); if (t - elfAt < 30) return; elfAt = t;
      var ms = mobs(); if (!ms.length || /^town_/.test(mapState.current || '')) return;
      var api = R() && R().api; if (!api || !api.cast) return;
      party().forEach(function (e) {
        if (e.cls !== 'elf' || (e === p ? p.dead : e._downed)) return;
        spiritsOf(e).forEach(function (sp) {
          var ele = sp.ele || 'water', sk = ELF_SP[ele] || ELF_SP.water, tg = ms.filter(function (m) { return m.curHp > 0 && !m._dead; });
          if (!tg.length) return; var m = tg[Math.floor(Math.random() * tg.length)];
          api.cast(m, sk, { actor: e, source: 'blood-elf' });
          if (m.curHp > 0 && !m._dead) api.status(m, ele + 'Vulnerability', 5, .2);
        });
      });
    } catch (e) {}
  }, 250);

  W.LineageBloodline = { isHuman: isHuman, hasWeak: hasWeak, isBow: isBow, INFO: INFO, desc: desc, opened: opened, starLv: starLv, has: has, isDragon: isDragon, isFour: isFour, ra: ra, grantCards: grantCards };
})();

}catch(e){try{console.error("[pack] afk-bloodline.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-nemesis.js */
/* afk-nemesis.js — 遺物「涅默西斯的符石劍」（Ping 11-15 15:20／15:23）
 *   單手劍，大小傷 18／33；所有能拿單手劍的職業都能用。掉落：次元裂縫「四龍副本・裂縫」通關時擲一次 1%。
 *   攻擊特殊功能（每階都有）：對龍系傷害 +50%；目標身上有四屬性弱點時再 +15%。
 *   符石爆裂：一般攻擊命中時 5／8／10／15／20% 機率，（力量＋智力）×2／3／4／5／6 魔法傷害（無屬性）。
 *   +10 起封印鎖鏈：被符石炸到的目標 3 秒內受到的傷害 +10%。
 *   昇華支配：泰坦覺醒，每 30 秒下一次命中的一般攻擊傷害 ×3；昇華支配 +5：每 20 秒、×5，並同時打到其他所有敵人。
 *   魔劍士拿：上面所有數值 ×1.15（冷卻秒數不變）。
 * ========================================================================== */
(function (W) {
  'use strict';
  if (typeof DB === 'undefined' || !DB.items) return;
  var KEY = 'relic_nemesis_runesword', NAME = '涅默西斯的符石劍';
  var N = function (x) { return Number(x) || 0; };
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var tk = function () { try { return N(state.ticks); } catch (e) { return 0; } };
  var G = function () { return W.LineageGrowth; };
  var C = function () { return W.AFK_CARD_COMBAT; };
  var log = function (h) { try { if (typeof logCombat === 'function' && !(typeof state !== 'undefined' && state.ff)) logCombat(h, 'player-special'); } catch (e) {} };
  var tag = function (t, c) { return '<span class="font-bold" style="color:' + c + '">【' + t + '】</span>'; };
  var STAGE_N = ['本體', '+5', '+10', '昇華支配', '昇華支配 +5'];
  var BURST_P = [5, 8, 10, 15, 20], BURST_K = [2, 3, 4, 5, 6];
  var tier = function (n, a) { return a != null ? (a >= 5 ? 4 : 3) : n >= 10 ? 2 : n >= 5 ? 1 : 0; };
  var LORE = '封印在古代兵器駐紮地的泰坦之劍，劍身的符石還在等待甦醒。單手劍。';
  var fxText = function (s) {
    var t = ['對龍系怪物造成的傷害 +50%；目標身上有火、水、風、地屬性弱點時再 +15%',
      '符石爆裂：一般攻擊命中時 ' + BURST_P[s] + '% 機率，對目標造成（力量＋智力）×' + BURST_K[s] + ' 的魔法傷害（無屬性）'];
    if (s >= 2) t.push('封印鎖鏈：被符石炸到的目標 3 秒內受到的傷害 +10%');
    if (s === 3) t.push('泰坦覺醒：每 30 秒一次，下一次命中的一般攻擊傷害 ×3');
    if (s === 4) t.push('泰坦覺醒：每 20 秒一次，下一次命中的一般攻擊傷害 ×5，並同時打到其他所有敵人');
    t.push('魔劍士使用時，以上數值 ×1.15');
    return t.join('；');
  };
  var base = { n: NAME, type: 'wpn', relic: true, noEnhance: true, dmgS: 18, dmgL: 33, hit: 12, dmgBonus: 14, req: 'royal,knight,elf,mage,dark,dragon', p: 10000, gachaWeight: 0,
    nemesisSword: true, noRiftRelic: true, img: 'assets/icons/newzones/涅默西斯的符石劍.webp', d: '【遺物】' + LORE + ' 〔' + STAGE_N[0] + '〕' + fxText(0) + '。' };
  if (!DB.items[KEY]) DB.items[KEY] = base;
  try { if (typeof WEAPON_TAGS !== 'undefined' && !WEAPON_TAGS[KEY]) WEAPON_TAGS[KEY] = ['單手劍']; } catch (e) {}
  try {
    if (typeof RELIC_CAT_ITEMS !== 'undefined' && typeof equipCatKey === 'function') { var ck = equipCatKey(KEY, DB.items[KEY]); if (ck && RELIC_CAT_ITEMS[ck] && RELIC_CAT_ITEMS[ck].indexOf(KEY) < 0) { RELIC_CAT_ITEMS[ck].push(KEY); RELIC_ITEM_CAT[KEY] = ck; } }
  } catch (e) {}

  // 合成／昇華後的說明
  var hookTier = function () {
    var o = W.__afkRelicTier; if (typeof o !== 'function' || o.__afkNemesis) return false;
    var f = function (d, b, n, asc) { var r = o.apply(this, arguments); try { if (d && b && b.nemesisSword) { var s = tier(N(n), asc); d.nemesisSword = true; d.d = '【遺物】' + LORE + ' 〔' + STAGE_N[s] + '〕' + fxText(s) + '。'; } } catch (e) {} return r; };
    f.__afkNemesis = true; W.__afkRelicTier = f; return true;
  };
  if (!hookTier()) W.addEventListener('load', hookTier);

  // 誰拿著、第幾階、魔劍士倍率
  var stageOf = function (e) {
    try { var w = e && e.eq && e.eq.wpn, d = w && DB.items[w.id]; if (!d || !d.nemesisSword) return -1; return tier(N(d.relicPlus), d.relicAsc != null ? N(d.relicAsc) : null); } catch (er) { return -1; }
  };
  var rk = function (e) { return e && e.cls === 'runeblade' ? 1.15 : 1; };
  var LB = function () { return W.LineageBloodline; };
  var DRAGON4 = /安塔瑞斯|法利昂|林德拜爾|巴拉卡斯/;
  var isDragon = function (m) { try { if (LB() && LB().isDragon) return LB().isDragon(m); } catch (e) {} return !!(m && (DRAGON4.test(m.n || '') || /^(龍|飛龍|龍龜)$/.test(m.race || ''))); };
  var WEAK = ['fireVulnerability', 'waterVulnerability', 'windVulnerability', 'earthVulnerability'];
  var hasWeak = function (m) { try { if (LB() && LB().hasWeak) return LB().hasWeak(m); var api = W.AFK_RELIC_RUNTIME && W.AFK_RELIC_RUNTIME.api; return !!(m && api && api.hasStatus && WEAK.some(function (k) { return api.hasStatus(m, k); })); } catch (e) { return false; } };
  var inParty = function (e) { var p = P(); return !!(e && p && (e === p || (p.allies || []).indexOf(e) >= 0)); };
  var SEAL = new WeakMap();   // 目標 → { until, k }

  // 龍系、屬性弱點、封印鎖鏈：造成的傷害
  var hookDmg = function () {
    var c = C(); if (!c || typeof c.damage !== 'function' || c.__afkNemesis) return; var o = c.damage;
    c.damage = function (actor, target, amount, opt) {
      var r = o.apply(this, arguments);
      try {
        if (r > 0 && target && inParty(actor)) {
          var s = stageOf(actor), m = 1;
          if (s >= 0) { var k = rk(actor); if (isDragon(target)) m += 0.5 * k; if (hasWeak(target)) m += 0.15 * k; }
          var sl = SEAL.get(target); if (sl && sl.until > tk()) m += 0.10 * sl.k;
          if (m !== 1) r = Math.floor(r * m);
        }
      } catch (e) {}
      return r;
    };
    c.__afkNemesis = true;
  };
  hookDmg(); W.addEventListener('load', hookDmg);

  // 符石爆裂、泰坦覺醒：一般攻擊命中
  var TITAN = new WeakMap(), busy = false;
  var foes = function () { try { return (mapState.mobs || []).filter(function (m) { return m && !m._dead && m.curHp > 0 && !m._isAlly && !m._allyName && m.race !== '建築'; }); } catch (e) { return []; } };
  var hookEv = function () {
    var g = G(); if (!g || typeof g.event !== 'function' || g.__afkNemesis) return; var o = g.event;
    g.event = function (name, c) {
      var a = c && c.actor, s = -1, normal = false, k = 1;
      try {
        normal = c && c.target && !c.generated && ['normal', 'auto'].indexOf(c.origin || 'normal') >= 0;
        s = (name === 'beforeHit' || name === 'afterHit') && normal && inParty(a) ? stageOf(a) : -1; k = rk(a);
        // 泰坦覺醒：冷卻好了 → 這一下傷害 ×3／×5
        if (name === 'beforeHit' && s >= 3 && !busy) {
          var ts = TITAN.get(a) || { next: 0 }; TITAN.set(a, ts);
          if (tk() >= ts.next) { var mult = (s === 4 ? 5 : 3) * k; ts.next = tk() + (s === 4 ? 200 : 300); ts.fire = { mult: mult, aoe: s === 4 }; c.damage = N(c.damage) * mult; }
        }
      } catch (e) {}
      var r = o.apply(this, arguments);
      try {
        if (name === 'afterHit' && s >= 0 && !busy && N(c.damage) > 0) {
          busy = true;
          try {
            var ts2 = TITAN.get(a);
            if (ts2 && ts2.fire) {
              var f = ts2.fire; ts2.fire = null;
              if (f.aoe) foes().forEach(function (m) { if (m !== c.target) g.secondaryHit(a, m, Math.floor(N(c.damage)), 'phys'); });
              log(tag('泰坦覺醒', '#fbbf24') + (a === P() ? '你' : (a._allyName || '隊友')) + '的符石劍甦醒——傷害 ×' + (Math.round(f.mult * 100) / 100) + (f.aoe ? '，震碎周圍所有敵人' : '') + '！');
            }
            if (Math.random() * 100 < BURST_P[s] * k && c.target.curHp > 0 && !c.target._dead) {
              var d = a.d || {}, v = (N(d.str) + N(d.int)) * BURST_K[s] * k;
              if (v > 0) g.secondaryHit(a, c.target, Math.floor(v), 'magic');
              if (s >= 2) SEAL.set(c.target, { until: tk() + 30, k: k });
            }
          } finally { busy = false; }
        }
      } catch (e) { busy = false; }
      return r;
    };
    g.__afkNemesis = true;
  };
  hookEv(); W.addEventListener('load', hookEv);

  // 掉落：四龍副本・裂縫通關時擲一次 1%
  var hookDrop = function () {
    var R = W.__afkRiftDg, d = R && R.BYID && R.BYID.dragons; if (!d || typeof d.reward !== 'function' || d.reward.__afkNemesis) return !!d;
    var o = d.reward;
    // 11-28 Ping：符石劍比照頭目遺物——拿到時必定帶遠古系詞條（遠古／永恆／不朽／太初）＋屬性五階（火水風地）。
    //   夢域鏡的遺物詞條只套用在打怪掉落；這把是通關結算直接給的，原本走不到詞條判定，拿到的都是白板。已拿到的不補。
    var R = function (k) { try { return typeof lootRng === 'function' ? lootRng(k) : Math.random(); } catch (e) { return Math.random(); } };
    var grant = function () {
      var ANC = [true, 'eternal', 'immortal', 'primordial'], ELE = ['fr', 'wa', 'wi', 'ea'];
      var oA = W.__afkRelicAffix;
      W.__afkRelicAffix = function (d, id) {
        if (id === KEY) return { bless: false, anc: ANC[Math.min(3, Math.floor(R('nemanc') * 4))], attr: ELE[Math.min(3, Math.floor(R('nemattr') * 4))] + '5' };
        return typeof oA === 'function' ? oA.apply(this, arguments) : null;
      };
      try { gainItem(KEY, 1, true, false); } finally { if (oA === undefined) delete W.__afkRelicAffix; else W.__afkRelicAffix = oA; }
    };
    var f = function () { var got = o.apply(this, arguments) || []; try { if (Math.random() < 0.01 && typeof gainItem === 'function') { grant(); got = got.concat([NAME]); } } catch (e) {} return got; };
    f.__afkNemesis = true; d.reward = f; return true;
  };
  if (!hookDrop()) W.addEventListener('load', hookDrop);

  var dexReg = function () { var X = W.AFK_DEX_EXTRA; if (X && X.acq && !X.acquire[KEY]) X.acq(KEY, '次元裂縫「四龍副本・裂縫」：通關時偶爾出現（每次通關只有一次機會）。'); };
  if (document.readyState === 'complete') setTimeout(dexReg, 0); else W.addEventListener('load', dexReg);
  W.__afkNemesis = { KEY: KEY, stageOf: stageOf, fxText: fxText };
})(window);

}catch(e){try{console.error("[pack] afk-nemesis.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-abnforce.js */
/* ============================================================================
 * afk-abnforce.js — 次元裂縫、GD之子的期待：敵人的異常狀態是「強制」的（隱藏規則，Ping 2026-11-13 17:31／17:40）
 *
 *   範圍：次元裂縫裡（不在村莊）以及 GD之子的期待裡，所有敵人（王與小怪）對你和傭兵施加的負面狀態。女神戰不算。經典模式沒有。
 *   ‧強制：裝備、娃娃的「免疫○○」不再生效；異常狀態抵抗最多只算 80%（抵抗中了就不會上身）。
 *   ‧上身後照「異常狀態持續時間」縮短（你本來就有；傭兵在這裡用他自己的來源算）。
 *   ‧每次上身有 5% 機率「持續時間的減少」算 2 倍：例如持續時間 −80% → 那一次 −160%，等於沒上身。
 *   做法：最外層包 playerStatusResisted／allyStatusResisted（核心的抵抗判定）、afk-balance1101 的衝擊之暈免疫在範圍內不算、AFK_RELIC_DEFENSE_BRIDGE.setStatus（副本機制直接上狀態的路徑），
 *         每 tick 看新上身或被刷新的狀態再做 5% 判定（跟 afk-carve 的持續時間同一套做法，這支載入在它們後面）。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'abnforce', name: '次元裂縫／GD 的強制異常', group: '遊戲玩法', desc: '次元裂縫與 GD之子的期待裡，敵人的異常狀態無視免疫、抵抗最多 80%；5% 機率持續時間的減少加倍' });
  if (T && !T.enabled('abnforce')) return;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var N = function (x) { return Number(x) || 0; };
  var CAP = 80, DOUBLE = 0.05;
  var DEBUFFS = ['stun', 'freeze', 'stone', 'poison', 'burn', 'scald', 'bleed', 'sleep', 'silence', 'paralyze', 'magicseal', 'armorBreak', 'slowAtk', 'bind',
    'blind', 'weaken', 'disease', 'potionFrost', 'foulWater', 'slow', 'broken', 'confuse', 'panic', 'terror', 'fragile', 'curse', 'decay', 'mrhalf'];
  var inTown = function () { try { return !!(DB.towns && DB.towns[mapState.current]) || String(mapState.current || '').indexOf('town_') === 0; } catch (e) { return false; } };
  var scope = function () {
    var p = P(); if (!p || p.classicMode) return false;
    try { var FB = W.__afkFinalBoss; if (FB && mapState.current === FB.MAP) return false; } catch (e) {}
    try { if (W.__afkGdRiftOn && W.__afkGdRiftOn()) return true; } catch (e) {}
    try { return !!(W.__afkDimRift && W.__afkDimRift.on() && !inTown()); } catch (e) { return false; }
  };
  var party = function () { var p = P(); if (!p) return []; return [p].concat(GiranPartyView.combatAllies(p).filter(function (a) { return a && !a._downed; })); };
  var isOurs = function (x) { var p = P(); return !!(x && p && (x === p || (p.allies || []).indexOf(x) >= 0)); };
  var RESF = { freeze: 'freezeResist', stun: 'stunResist', paralyze: 'paralyzeResist', sleep: 'sleepResist', slow: 'slowResist', poison: 'poisonResist' };
  // 抵抗＝全身的異常狀態抵抗＋該種類的抵抗（＋王者加護、鯤），不算免疫，最多 80%
  var resistOf = function (x, kind) {
    var r = 0, f = kind && RESF[kind];
    try { (typeof WEIGHT_COUNT_SLOTS !== 'undefined' ? WEIGHT_COUNT_SLOTS : []).forEach(function (k) { var e = x.eq && x.eq[k], dd = e && DB.items[e.id]; if (!dd) return; r += N(dd.abnormalResist); if (f) r += N(dd[f]); }); } catch (e) {}
    if (kind === 'stun' && x.skills && x.skills.indexOf('sk_royal_kingguard') >= 0) r += 20;
    try { if (x === P() && W.__afkCarve && W.__afkCarve.fx) r += N(W.__afkCarve.fx(x).abn); } catch (e) {}
    try { if (typeof W.__afkDimPanelF === 'function') r *= W.__afkDimPanelF(x); } catch (e) {}   // 次元裂縫的面板壓制
    return Math.min(CAP, Math.max(0, r));
  };
  var durOf = function (x) { try { return W.__afkCarve && W.__afkCarve.durTotal ? Math.max(0, Math.min(0.95, N(W.__afkCarve.durTotal(x)))) : 0; } catch (e) { return 0; } };
  var say = function (x, h) { try { if (typeof logCombat === 'function' && !(typeof state !== 'undefined' && state.ff)) logCombat(h, 'magic'); } catch (e) {} };
  var who = function (x) { return x === P() ? '你' : (x._allyName || x.name || '隊友'); };

  // ── 擋下一次（Ping 11-18 18:50）：次元魔眼、四龍之瞳、娃娃的「免疫○○」在範圍內各擋下一次，之後 15 分鐘照上面的強制規則 ──
  var IMMF = { freeze: 'immFreeze', stun: 'immStun', paralyze: 'immParalyze', sleep: 'immSleep', slow: 'immSlow', poison: 'immPoison', burn: 'immBurn', blind: 'immBlind' };
  var blockOnce = function (x, kind) {
    try {
      if (x === P() && typeof W.__afkEyeBlock === 'function' && W.__afkEyeBlock(kind)) return true;
      var it = x && x.eq && x.eq.doll, d = it && DB.items[it.id], f = IMMF[kind]; if (!d || !f || !d[f]) return false;
      var t = (typeof state !== 'undefined' && state.ticks) || 0, b = x._afkDollBlk || (x._afkDollBlk = {}); if ((b[kind] || 0) > t && b[kind] - t <= 9000) return false;
      b[kind] = t + 9000; say(x, '<span class="text-sky-300">' + who(x) + '的娃娃擋下了這一次（15 分鐘後才能再擋）。</span>'); return true;
    } catch (e) { return false; }
  };
  // ── 核心的抵抗判定（最外層）：範圍內只看抵抗（最多 80%），免疫不算 ──
  var hookRes = function () {
    ['playerStatusResisted', 'allyStatusResisted'].forEach(function (fn) {
      var o = W[fn]; if (typeof o !== 'function' || o.__afkForce) return;
      var f = fn === 'playerStatusResisted'
        ? function (kind, attacker, options) { if (options?.respectImmunity || !scope()) return o.apply(this, arguments); if (blockOnce(P(), kind)) return true; return Math.random() * 100 < resistOf(P(), kind); }
        : function (ally, kind, attacker, options) { if (options?.respectImmunity || !scope()) return o.apply(this, arguments); if (blockOnce(ally, kind)) return true; return Math.random() * 100 < resistOf(ally, kind); };
      f.__afkForce = true; W[fn] = f;
      try { (0, eval)(fn + ' = window.' + fn); } catch (e) {}
    });
  };
  hookRes(); W.addEventListener('load', hookRes);

  // ── 副本機制直接上的狀態：先判抵抗（最多 80%）──
  var hookSet = function () {
    var B = W.AFK_RELIC_DEFENSE_BRIDGE; if (!B || typeof B.setStatus !== 'function' || B.__afkForce) return;
    var o = B.setStatus;
    B.setStatus = function (actor, key, ticks, attacker, options) {
      if (options?.respectImmunity) return o.apply(this, arguments);
      try {
        if (N(ticks) > 0 && isOurs(actor) && DEBUFFS.indexOf(key) >= 0 && scope()) {
          var r = resistOf(actor, key), st = actor.statuses || actor._statuses || actor.st || (actor.statuses = {});
          if (r > 0 && Math.random() * 100 < r) { say(actor, '<span class="text-sky-300 font-bold">' + who(actor) + '抵抗了這次異常狀態。</span>'); return N(st[key]); }
          var out = o.apply(this, arguments);
          if (N(st[key]) < N(ticks)) st[key] = Math.max(1, Math.round(N(ticks)));   // 強制：遺物、技藝的免疫不算
          return N(st[key]);
        }
      } catch (e) {}
      return o.apply(this, arguments);
    };
    B.__afkForce = true;
  };
  hookSet(); W.addEventListener('load', hookSet);

  // ── 上身後：傭兵的持續時間縮短；5% 機率減少加倍 ──
  var last = new WeakMap();
  var tick = function () {
    if (!scope()) return;
    party().forEach(function (x) {
      var st = x.statuses || x._statuses; if (!st || typeof st !== 'object') return;
      var prev = last.get(x) || {}, now = {}, D = durOf(x), isP = x === P();
      DEBUFFS.forEach(function (k) {
        var v = N(st[k]), pv = N(prev[k]);
        if (v > 0 && v > pv) {
          // 你的持續時間縮短已經由各來源套過；傭兵在這裡套
          var orig = isP ? (D < 1 ? v / (1 - D) : v) : v;
          if (!isP && D > 0) v = Math.max(1, Math.round(orig * (1 - D)));
          if (D > 0 && Math.random() < DOUBLE) {
            var left = orig * (1 - 2 * D);
            if (left <= 0) { v = 0; say(x, '<span class="text-emerald-300 font-bold">' + who(x) + '身上的異常狀態一上身就消散了。</span>'); }
            else v = Math.max(1, Math.min(v, Math.round(left)));
          }
          if (v !== N(st[k])) st[k] = v;
        }
        now[k] = v;
      });
      last.set(x, now);
    });
  };
  var bind = function () { var X = W.__afkProc; if (X && X.on && !bind.done) { X.on('tick', tick); bind.done = true; } };
  bind(); W.addEventListener('load', bind);

  W.__afkAbnForce = { scope: scope, resistOf: resistOf, durOf: durOf, CAP: CAP, DOUBLE: DOUBLE };
})();

}catch(e){try{console.error("[pack] afk-abnforce.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-allygear.js */
/* ============================================================================
 * afk-allygear.js — 傭兵的兩個介面（Ping 2026-11-13 17:31 確認，參考 lostshin 版的做法、照本版架構重寫）
 *
 *   一、傭兵公會「裝備」改成圖形畫面（取代原本的文字清單 renderAllyEquipmentManager）：
 *       左：傭兵的紙娃娃（裝備 1／裝備 2）；右：隊長背包裡這名傭兵能穿的裝備（搜尋、部位篩選；點左邊部位也會篩選）。
 *       點一件 → 下方預覽穿上後能力的變化；雙擊背包裡的裝備＝穿上，雙擊部位＝卸下（Enter 也可以穿上選到的那件）。
 *       穿脫照舊走 allyEquipItem／allyUnequipItem（只能在安全區、會寫回那名傭兵自己的存檔）。不做強化。
 *   二、隊伍名單點傭兵 → 即時小視窗（能力：增益、異常狀態、角色能力；裝備：紙娃娃、負重、AC，只能看），每秒更新。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'allygear', name: '傭兵換裝畫面與隊員即時視窗', group: '介面', desc: '傭兵公會的圖形換裝畫面；隊伍名單點名字看隊員的增益、能力與裝備' });
  if (T && !T.enabled('allygear')) return;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var N = function (x) { return Number(x) || 0; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var strip = function (h) { return String(h || '').replace(/<[^>]*>/g, ''); };
  var fmt = function (v) { v = Math.round(N(v) * 10) / 10; return v.toLocaleString(); };

  // ── 紙娃娃（座標同 js/19 裝備視窗）──
  var PAGES = [
    [['helm', 50.0, 15.81], ['ear1', 19.4, 18.01], ['ear2', 80.1, 18.01], ['amulet', 50.0, 33.46], ['gloves', 19.4, 31.50], ['cloak', 80.1, 31.50], ['tshirt', 50.0, 42.77], ['wpn', 19.4, 44.98], ['shield', 80.1, 44.98, 'offwpn'],
      ['armor', 50.0, 52.08], ['ring1', 19.4, 58.46], ['ring2', 80.1, 58.46], ['belt', 50.0, 63.36], ['ring3', 19.4, 67.77], ['ring4', 80.1, 67.77], ['shin', 50.0, 72.67], ['boots', 50.0, 81.99], ['doll', 19.4, 80.76], ['arrow', 80.1, 80.76]],
    [['eye', 19.4, 15.81], ['rem_eye', 50.0, 15.81], ['rem_soul', 80.1, 15.81], ['rem_blood', 80.1, 31.50], ['rem_scale', 50.0, 52.08], ['rem_bone', 19.4, 31.50], ['rem_fang', 80.1, 44.98], ['rem_heart', 50.0, 63.36], ['rem_flesh', 50.0, 81.99], ['rem_claw', 19.4, 44.98],
      ['holy', 19.4, 80.76], ['engrave', 50.0, 72.67], ['bracelet', 80.1, 58.46], ['bracelet2', 80.1, 67.77], ['mio', 19.4, 67.77], ['sigil', 50.0, 33.46], ['guard', 19.4, 58.46]]
  ];
  var LBL = { helm: '頭盔', ear1: '耳環 1', ear2: '耳環 2', amulet: '項鍊', gloves: '手套', cloak: '斗篷', tshirt: 'T恤', wpn: '主手', shield: '盾牌', offwpn: '副手', armor: '盔甲', ring1: '戒指 1', ring2: '戒指 2', belt: '腰帶', ring3: '戒指 3', ring4: '戒指 4', shin: '脛甲', boots: '長靴', doll: '娃娃', arrow: '箭矢',
    eye: '魔眼', rem_eye: '遺骸・眼', rem_soul: '之魂', rem_blood: '遺骸・血', rem_scale: '遺骸・鱗', rem_bone: '遺骸・骨', rem_fang: '遺骸・牙', rem_heart: '遺骸・心', rem_flesh: '遺骸・肉', rem_claw: '遺骸・爪', holy: '聖物', engrave: '遠征徽記', bracelet: '手環', bracelet2: '手環', mio: '密奧', sigil: '聖紋', guard: '守護者' };
  var TPL = { royal: '王族', knight: '騎士', mage: '法師', elf: '妖精', dark: '黑妖', illusion: '幻術', dragon: '龍騎', warrior: '戰士' };
  var tplUrl = function (a) {
    var c = TPL[a && a.cls]; if (!c) return 'public/assets/login/EQ%20UI/' + encodeURIComponent('原圖.webp') + '?v=20260713';
    var av = String(a.avatar || ''), f = av.indexOf('女') === 0 || av === '公主';
    return 'public/assets/login/EQ%20UI/' + encodeURIComponent((f ? '女' : '男') + c + '.webp') + '?v=20260713';
  };
  var icon = function (d) { try { return typeof getIconUrl === 'function' ? getIconUrl(d) : (d.img || ''); } catch (e) { return ''; } };
  var enOf = function (it, d) { try { return typeof capEn === 'function' ? capEn(it.en, d) : N(it.en); } catch (e) { return N(it.en); } };
  var itemName = function (it, actor) {
    try { if (actor && typeof _withAllyEquipmentContext === 'function' && actor !== P()) return strip(_withAllyEquipmentContext(actor, function () { return getItemFullName(it); })); return strip(getItemFullName(it)); } catch (e) { var d = DB.items[it.id]; return d ? d.n : it.id; }
  };
  var doll = function (actor, page, mode) {
    var eq = actor.eq || {}, h = '<div class="ag-doll" data-ag-mode="' + mode + '"><img class="ag-doll-bg" src="' + tplUrl(actor) + '" alt="" draggable="false">';
    PAGES[page].forEach(function (pos) {
      var k = pos[0], alt = pos[3], key = alt && eq[alt] ? alt : k, it = eq[key], d = it && DB.items[it.id];
      if (page === 1 && !it && !/^(eye|rem_)/.test(k)) return;   // 第二頁：有裝東西才畫（聖物、徽記、手環…看本人的開放條件，這裡只列出已裝備的）
      var nm = d ? itemName(it, actor) : '';
      h += '<button type="button" class="equipment-visual-slot ag-slot' + (it ? ' is-filled' : ' is-empty') + '" data-ag-slot="' + key + '" style="left:' + pos[1] + '%;top:' + pos[2] + '%;width:19.67%;height:8.82%" title="' + esc(LBL[key] || key) + ' · ' + esc(nm || '尚未裝備') + '">';
      if (d) {
        var gc = ''; try { gc = typeof getGlowClass === 'function' ? (getGlowClass(it, d) || '') : ''; } catch (e) {}
        h += '<img src="' + esc(icon(d)) + '" alt="" class="' + esc(gc) + '" draggable="false">';
        if ((d.type === 'wpn' || d.type === 'arm' || d.type === 'acc') && !d.isArrow) h += '<span class="equipment-slot-equipped">E</span>';
        if (N(it.en) > 0) h += '<span class="equipment-slot-enhance">+' + enOf(it, d) + '</span>'; else if (N(it.cnt) > 1) h += '<span class="equipment-slot-count">' + N(it.cnt).toLocaleString() + '</span>';
      }
      h += '<span class="ag-slot-lbl">' + esc(LBL[key] || key) + '</span></button>';
    });
    return h + '</div>';
  };
  var pager = function (cur, attr) { return '<div class="ag-pages">' + [0, 1].map(function (i) { return '<button type="button" class="ag-page" ' + attr + '="' + i + '" aria-pressed="' + (cur === i) + '">裝備 ' + (i + 1) + '</button>'; }).join('') + '</div>'; };

  // ── 部位分類（篩選）──
  var groupOfKey = function (k) { return /^ring/.test(k) ? 'ring' : /^ear/.test(k) ? 'ear' : k === 'offwpn' ? 'shield' : /^bracelet/.test(k) ? 'bracelet' : k; };
  var groupOfDef = function (d) { if (!d) return ''; if (d.isArrow) return 'arrow'; if (d.type === 'wpn') return d.slot === 'offwpn' ? 'shield' : 'wpn'; var s = String(d.slot || ''); return groupOfKey(s); };
  var GROUPS = [['all', '全部部位'], ['wpn', '武器'], ['helm', '頭盔'], ['armor', '盔甲'], ['tshirt', 'T恤'], ['cloak', '斗篷'], ['gloves', '手套'], ['shield', '盾牌／副手'], ['boots', '長靴'], ['shin', '脛甲'], ['belt', '腰帶'], ['amulet', '項鍊'], ['ear', '耳環'], ['ring', '戒指'], ['doll', '娃娃'], ['arrow', '箭矢']];

  // ── 能力預覽：在複本上穿上去重算，比較前後 ──
  var STATS = [['HP', function (a) { return a.mhp; }], ['MP', function (a) { return a.mmp; }], ['AC', function (a) { return a.d && a.d.ac; }, true], ['魔防', function (a) { return a.d && a.d.mr; }],
    ['近距離傷害', function (a) { return a.d && a.d.meleeDmg; }], ['近距離命中', function (a) { return a.d && a.d.meleeHit; }], ['遠距離傷害', function (a) { return a.d && a.d.rangedDmg; }], ['遠距離命中', function (a) { return a.d && a.d.rangedHit; }],
    ['魔法傷害', function (a) { return a.d && a.d.magicDmg; }], ['魔法命中', function (a) { return a.d && a.d.magicHit; }], ['傷害減免', function (a) { return a.d && a.d.dr; }], ['迴避', function (a) { return a.d && a.d.er; }],
    ['力量', function (a) { return a.d && a.d.str; }], ['敏捷', function (a) { return a.d && a.d.dex; }], ['體質', function (a) { return a.d && a.d.con; }], ['智力', function (a) { return a.d && a.d.int; }], ['精神', function (a) { return a.d && a.d.wis; }], ['魅力', function (a) { return a.d && a.d.cha; }],
    ['負重', function (a) { return a.d && a.d.weightPct; }, true]];
  var quiet = function (fn) {
    var keep = {}, names = ['logSys', 'logCombat', 'saveGame', 'updateUI', 'renderTabs'];
    names.forEach(function (n) { keep[n] = W[n]; W[n] = function () {}; try { (0, eval)(n + ' = window.' + n); } catch (e) {} });
    try { return fn(); } finally { names.forEach(function (n) { W[n] = keep[n]; try { (0, eval)(n + ' = window.' + n); } catch (e) {} }); }
  };
  var snap = function (a) { return STATS.map(function (s) { return N(s[1](a)); }); };
  var preview = function (source, item) {
    try {
      return quiet(function () {
        var a = JSON.parse(JSON.stringify(source)), b = JSON.parse(JSON.stringify(source));
        _withAllyEquipmentContext(a, function () { recomputeStats(); });
        var ok = false;
        _withAllyEquipmentContext(b, function () { var t = JSON.parse(JSON.stringify(item)); t.cnt = 1; t.uid = 'agpv' + Date.now(); t._agpv = 1; b.inv.push(t); equipItem(t); ok = Object.values(b.eq || {}).some(function (x) { return x && x._agpv; }); recomputeStats(); });
        return { ok: ok, before: snap(a), after: snap(b) };
      });
    } catch (e) { return null; }
  };

  // ════════ 一、傭兵公會的換裝畫面 ════════
  var G = { slot: null, page: 0, group: 'all', q: '', sel: null, pv: null, pvFor: null };
  var render = function (div, slotN) {
    var ctx = typeof _allyManagerSource === 'function' ? _allyManagerSource(slotN, true) : null;
    if (!ctx) { try { renderAllyNPC(div); } catch (e) {} return; }
    if (G.slot !== String(slotN)) { G.slot = String(slotN); G.sel = null; G.pv = null; G.pvFor = null; G.page = 0; }
    var src = ctx.source, p = P(), allies = (p.allies || []).filter(Boolean);
    var inv = (p.inv || []).filter(function (it) { var d = it && DB.items[it.id]; return d && (d.type === 'wpn' || !!d.slot) && _allyCanEquipLeaderItem(src, it); });
    var q = G.q.trim().toLowerCase();
    var list = inv.filter(function (it) { var d = DB.items[it.id]; if (G.group !== 'all' && groupOfDef(d) !== G.group) return false; if (q && itemName(it).toLowerCase().indexOf(q) < 0 && String(d.n || '').toLowerCase().indexOf(q) < 0) return false; return true; });
    if (G.sel && !inv.some(function (it) { return String(it.uid) === G.sel; })) { G.sel = null; G.pv = null; }
    var selIt = G.sel ? inv.filter(function (it) { return String(it.uid) === G.sel; })[0] : null;
    if (selIt && G.pvFor !== G.sel) { G.pv = preview(src, selIt); G.pvFor = G.sel; }
    var h = '<div class="ag-wrap"><div class="ag-left">' + doll(src, G.page, 'guild') + pager(G.page, 'data-ag-page') + '</div><div class="ag-right">';
    h += '<div class="ag-head"><b>傭兵公會・換裝</b><button type="button" class="btn ag-btn" data-ag-back="1">返回</button></div>';
    var idx = allies.findIndex(function (a) { return String(a._slot) === G.slot; });
    h += '<div class="ag-pick"><button type="button" class="btn ag-btn" data-ag-step="-1" ' + (allies.length > 1 ? '' : 'disabled') + '>‹</button><select data-ag-ally>' + allies.map(function (a) { return '<option value="' + esc(a._slot) + '"' + (String(a._slot) === G.slot ? ' selected' : '') + '>' + esc((a._allyName || '隊員') + ' · ' + ((typeof CLAN_CLASS_NAMES !== 'undefined' && CLAN_CLASS_NAMES[a.cls]) || a.cls) + ' Lv.' + (a.lv || 1)) + '</option>'; }).join('') + '</select><button type="button" class="btn ag-btn" data-ag-step="1" ' + (allies.length > 1 ? '' : 'disabled') + '>›</button></div>';
    if(W.GiranTraining)h+=W.GiranTraining.controls(ctx);
    h += '<div class="ag-sub">隊長背包・可穿戴裝備（' + inv.length + '）</div>';
    h += '<div class="ag-filter"><select data-ag-group>' + GROUPS.map(function (g) { return '<option value="' + g[0] + '"' + (G.group === g[0] ? ' selected' : '') + '>' + g[1] + '</option>'; }).join('') + '</select><input type="search" data-ag-q placeholder="搜尋裝備" value="' + esc(G.q) + '"></div>';
    var LIM = 240, more = list.length - LIM; if (more > 0) list = list.slice(0, LIM);
    h += '<div class="ag-grid" tabindex="0">' + (list.length ? list.map(function (it) {
      var d = DB.items[it.id], c = Math.max(1, Math.floor(N(it.cnt) || 1));
      return '<button type="button" class="ag-item' + (String(it.uid) === G.sel ? ' sel' : '') + '" data-ag-item="' + esc(it.uid) + '" title="' + esc(itemName(it)) + '"><img src="' + esc(icon(d)) + '" alt="" draggable="false">' + (N(it.en) > 0 ? '<i>+' + enOf(it, d) + '</i>' : c > 1 ? '<i>' + c.toLocaleString() + '</i>' : '') + '<span>' + esc(itemName(it)) + '</span></button>';
    }).join('') + (more > 0 ? '<div class="ag-empty">還有 ' + more.toLocaleString() + ' 件沒有列出，請用搜尋或部位篩選。</div>' : '') : '<div class="ag-empty">' + (inv.length ? '沒有符合條件的裝備。' : '隊長背包沒有這名傭兵可穿戴的裝備。') + '</div>') + '</div>';
    h += '<div class="ag-pv">';
    var offIt = G.slotSel && src.eq && src.eq[G.slotSel];
    if (offIt) h += '<div class="ag-pv-h">身上：' + esc(itemName(offIt)) + '</div><button type="button" class="btn ag-btn ag-wear" data-ag-off="' + esc(G.slotSel) + '">卸下</button>';
    if (!selIt) { if (!offIt) h += '<div class="ag-note">點選裝備，預覽隊員能力的變化。</div>'; }
    else {
      h += '<div class="ag-pv-h">候選：' + esc(itemName(selIt)) + '</div>';
      var pv = G.pv;
      if (!pv) h += '<div class="ag-note">這件裝備無法預覽。</div>';
      else if (!pv.ok) h += '<div class="ag-note">這名隊員穿不上這件裝備。</div>';
      else {
        var rows = STATS.map(function (s, i) { var a = pv.before[i], b = pv.after[i]; if (Math.abs(b - a) < 0.05) return ''; var up = s[2] ? b < a : b > a; return '<tr><td>' + s[0] + '</td><td>' + fmt(a) + '</td><td>→</td><td class="' + (up ? 'up' : 'dn') + '">' + fmt(b) + '（' + (b > a ? '+' : '') + fmt(b - a) + '）</td></tr>'; }).join('');
        h += rows ? '<table class="ag-diff">' + rows + '</table>' : '<div class="ag-note">能力沒有變化。</div>';
      }
      h += '<button type="button" class="btn ag-btn ag-wear" data-ag-wear="1">穿上</button>';
    }
    h += '</div><div class="ag-hint">點背包裡的裝備再按「穿上」（或雙擊）；點左邊有裝備的部位再按「卸下」（或雙擊）；點左邊部位也會只列出那個部位的裝備。Enter 也可以穿上選到的裝備。只能在安全區操作。</div></div></div>';
    // 重畫時保留捲動位置（點了候選裝備不跳回最上面）
    var keep = []; try { ['.ag-grid', '.ag-right', '.ag-left'].forEach(function (q) { var e = div.querySelector(q); if (e) keep.push([q, e.scrollTop]); }); keep.push([null, div.scrollTop]); var pc = div.parentElement; if (pc) keep.push(['^', pc.scrollTop]); } catch (e) {}
    div.innerHTML = h;
    try { keep.forEach(function (k) { var e = k[0] === null ? div : k[0] === '^' ? div.parentElement : div.querySelector(k[0]); if (e && k[1]) e.scrollTop = k[1]; }); } catch (e) {}
    bindGuild(div);
    if (G.focusQ) { var qi = div.querySelector('[data-ag-q]'); if (qi) { qi.focus(); try { qi.setSelectionRange(qi.value.length, qi.value.length); } catch (e) {} } G.focusQ = false; }
  };
  var rerender = function () { var div = document.getElementById('interaction-content'); if (div && G.slot) render(div, G.slot); };
  var off = function (k) { if (!k) return; G.slotSel = null; try { allyUnequipItem(G.slot, k); } catch (e) {} };
  var wear = function (uid) { if (!uid) return; G.sel = null; G.pv = null; G.pvFor = null; try { allyEquipItem(G.slot, encodeURIComponent(String(uid))); } catch (e) {} };
  var bindGuild = function (div) {
    if (div.__agBound) return; div.__agBound = true;
    div.addEventListener('click', function (e) {
      if(W.GiranTraining&&W.GiranTraining.click(e,G.slot,div))return;
      if (!div.querySelector('.ag-wrap')) return;
      var t = e.target.closest('[data-ag-back],[data-ag-step],[data-ag-page],[data-ag-item],[data-ag-slot],[data-ag-wear],[data-ag-off]'); if (!t) return;
      if (t.hasAttribute('data-ag-back')) { try { closeAllyEquipmentManager(); } catch (er) {} return; }
      if (t.hasAttribute('data-ag-step')) { var al = (P().allies || []).filter(Boolean), i = al.findIndex(function (a) { return String(a._slot) === G.slot; }), n = al[(i + N(t.getAttribute('data-ag-step')) + al.length) % al.length]; if (n) openAllyEquipmentManager(n._slot); return; }
      if (t.hasAttribute('data-ag-page')) { G.page = N(t.getAttribute('data-ag-page')); rerender(); return; }
      if (t.hasAttribute('data-ag-wear')) { wear(G.sel); return; }
      if (t.hasAttribute('data-ag-off')) { off(t.getAttribute('data-ag-off')); return; }
      // 畫面每點一下都會重畫，瀏覽器的 dblclick 抓不到；自己用兩次點擊的間隔判斷雙擊
      var key = t.hasAttribute('data-ag-item') ? 'i:' + t.getAttribute('data-ag-item') : 's:' + t.getAttribute('data-ag-slot'), now = Date.now(), dbl = G.lastKey === key && now - G.lastAt < 500;
      G.lastKey = dbl ? null : key; G.lastAt = now;
      var stamp = function () { if (G.lastKey === key) G.lastAt = Date.now(); };   // 從重畫完開始算，預覽計算慢時不會漏掉第二下
      if (t.hasAttribute('data-ag-item')) { if (dbl) { wear(t.getAttribute('data-ag-item')); return; } G.sel = t.getAttribute('data-ag-item'); G.slotSel = null; rerender(); stamp(); return; }
      if (t.hasAttribute('data-ag-slot')) {
        var k = t.getAttribute('data-ag-slot'), filled = t.classList.contains('is-filled') && t.closest('.ag-doll');
        if (dbl && filled) { off(k); return; }
        var g = groupOfKey(k); G.group = GROUPS.some(function (x) { return x[0] === g; }) ? g : 'all'; G.slotSel = filled ? k : null; rerender(); stamp();
      }
    });
    div.addEventListener('change', function (e) {
      if (!div.querySelector('.ag-wrap')) return;
      if (e.target.matches('[data-ag-ally]')) { openAllyEquipmentManager(e.target.value); return; }
      if (e.target.matches('[data-ag-group]')) { G.group = e.target.value; rerender(); }
    });
    div.addEventListener('input', function (e) { if (!div.querySelector('.ag-wrap') || !e.target.matches('[data-ag-q]')) return; G.q = e.target.value; G.focusQ = true; rerender(); });
    div.addEventListener('keydown', function (e) { if (!div.querySelector('.ag-wrap')) return; if (e.key === 'Enter' && G.sel && !e.target.matches('input,select')) { e.preventDefault(); wear(G.sel); } });
  };
  var hookGuild = function () {
    if (typeof W.renderAllyEquipmentManager !== 'function' || W.renderAllyEquipmentManager.__ag) return;
    W.renderAllyEquipmentManager = function (div, slotN) { try { render(div, slotN); } catch (e) { console.warn('[allygear]', e); } };
    W.renderAllyEquipmentManager.__ag = true;
    try { (0, eval)('renderAllyEquipmentManager = window.renderAllyEquipmentManager'); } catch (e) {}
  };
  hookGuild(); W.addEventListener('load', hookGuild);

  // ════════ 二、隊伍名單點名字 → 即時視窗 ════════
  var PI = { slot: null, tab: 'ability', page: 0, timer: null, sig: '' };
  var allyOf = function (s) { var p = P(); return p ? (p.allies || []).filter(function (a) { return a && String(a._slot) === String(s); })[0] : null; };
  var buffRows = function (a) {
    var rows = [], seen = {}, add = function (name, sec, label, ic) { if (!name || seen[name]) return; seen[name] = 1; rows.push({ label: label || name, sec: Math.max(0, Math.ceil(N(sec))), icon: ic || name }); };
    var b = a.buffs || {};
    if (N(b.sk_greater_haste) > 0) add('加速術', b.sk_greater_haste, '強力加速術');
    if (N(b.haste) > 0 || a._equipHaste || a._wpnHaste || a._mercPermanentPotions) add('加速術', b.haste, '加速');
    if (N(b.brave) > 0) add('勇敢藥水', b.brave); if (N(b.blue) > 0) add('藍色藥水', b.blue); if (N(b.cautious) > 0) add('慎重藥水', b.cautious); if (N(b.elfcookie) > 0) add('精靈餅乾', b.elfcookie);
    if (a._setPoly || (N(b.poly) > 0 && a.poly)) add('變形術', b.poly, '變身');
    try { Object.keys(STATUS_ICON_SKILLS).forEach(function (id) { if (N(b[id]) > 0) add(STATUS_ICON_SKILLS[id], b[id], DB.skills[id] ? DB.skills[id].n : STATUS_ICON_SKILLS[id]); }); } catch (e) {}
    if(W.GiranPartyEffects)for(const r of GiranPartyEffects.current().rows){
      const active=r.members.get(a);if(!active||rows.some(row=>row.label===r.name||row.icon===STATUS_ICON_SKILLS[r.id]))continue;
      const d=r.id.startsWith('ttmi_food:')?DB.items[r.id.slice(10)]:null;
      const url=d&&typeof getIconUrl==='function'?getIconUrl(d):null;
      rows.push({label:r.name,sec:Number.isFinite(active.seconds)?active.seconds:0,icon:STATUS_ICON_SKILLS[r.id]||null,url});
    }
    return rows;
  };
  var debuffRows = function (a) { var out = [], st = a.statuses || {}; try { Object.keys(st).forEach(function (k) { var t = N(st[k]); if (t <= 0) return; out.push({ label: (typeof PLAYER_DEBUFF_NAME !== 'undefined' && PLAYER_DEBUFF_NAME[k]) || k, sec: Math.ceil(t / 10), icon: typeof PLAYER_DEBUFF_ICON !== 'undefined' ? PLAYER_DEBUFF_ICON[k] : null }); }); } catch (e) {} return out; };
  var iconsHtml = function (rows, empty) {
    if (!rows.length) return '<div class="ag-note">' + empty + '</div>';
    return '<div class="ag-icons">' + rows.map(function (r) { var t = r.label + (r.sec > 0 ? '｜剩餘 ' + r.sec + ' 秒' : ''); return (r.icon||r.url) ? '<span class="status-icon" title="' + esc(t) + '"><img src="' + esc(r.url||('assets/state-icons/'+encodeURIComponent(r.icon)+'.jpg')) + '" alt="' + esc(r.label) + '"></span>' : '<span class="ag-tag" title="' + esc(t) + '">' + esc(r.label) + '</span>'; }).join('') + '</div>';
  };
  var pct = function (v) { return fmt(v) + '%'; }, sgn = function (v) { v = N(v); return (v > 0 ? '+' : '') + fmt(v); };
  var abilityHtml = function (a, includeBuffs = true) {
    var d = a.d || {}, cond = a._downed ? '倒地' : (String(mapState.current || '').indexOf('town_') === 0 ? '就緒' : '戰鬥中');
    var h = '<div class="ag-cap">Lv.' + (a.lv || 1) + ' · ' + cond + ' · HP ' + fmt(a === player ? a.hp : a.curHp) + ' / ' + fmt(a.mhp) + ' · MP ' + fmt(a.mp) + ' / ' + fmt(a.mmp) + ' · 即時更新</div>';
    if (includeBuffs) h += '<h4>生效增益</h4>' + iconsHtml(buffRows(a), '目前沒有增益');
    h += '<h4>異常狀態</h4>' + iconsHtml(debuffRows(a), '目前沒有異常狀態');
    var six = [['力量', d.str], ['敏捷', d.dex], ['體質', d.con], ['智力', d.int], ['精神', d.wis], ['魅力', d.cha]];
    h += '<h4>角色能力</h4><div class="ag-six">' + six.map(function (x) { return '<span><b>' + x[0] + '</b>' + fmt(x[1]) + '</span>'; }).join('') + '</div>';
    var rows = [['近距離傷害', sgn(d.meleeDmg)], ['近距離命中', sgn(d.meleeHit)], ['近距離爆擊率', pct(d.meleeCrit)], ['近距離爆擊傷害', pct(d.meleeCritDmg)],
      ['遠距離傷害', sgn(d.rangedDmg)], ['遠距離命中', sgn(d.rangedHit)], ['遠距離爆擊率', pct(d.rangedCrit)], ['遠距離爆擊傷害', pct(d.rangedCritDmg)],
      ['魔法傷害', sgn(d.magicDmg)], ['魔法命中', sgn(d.magicHit)], ['額外魔法點數', sgn(d.extraMp)], ['魔法爆擊率', pct(d.magicCrit)], ['魔法爆擊傷害', pct(d.magicCritDmg)],
      ['AC', fmt(d.ac)], ['魔法防禦', fmt(d.mr)], ['傷害減免', fmt(d.dr)], ['迴避率', pct(Math.min(W.__afkEvadeCap || 100, typeof effResistPct === 'function' ? effResistPct(d.er) : N(d.er)))],
      ['HP 恢復量', fmt(d.hpR)], ['MP 恢復量', fmt(d.mpR)], ['MP 消耗減免', pct(d.mpReduce)],
      ['無屬性抗性', fmt(d.resNone)], ['火屬性抗性', fmt(d.resFire)], ['水屬性抗性', fmt(d.resWater)], ['風屬性抗性', fmt(d.resWind)], ['地屬性抗性', fmt(d.resEarth)]];
    h += '<div class="ag-stats">' + rows.map(function (r) { return '<div><span>' + r[0] + '</span><b>' + r[1] + '</b></div>'; }).join('') + '</div>';
    return h;
  };
  var gearHtml = function (a, page = PI.page) {
    var d = a.d || {}, tier = Math.max(0, Math.min(3, N(d.loadTier)));
    var h = '<div class="ag-cap">負重 ' + (isFinite(d.weightCur) && isFinite(d.weightLimit) ? fmt(d.weightCur) + ' / ' + fmt(d.weightLimit) + ' · ' : '') + fmt(d.weightPct) + '%' + (tier >= 2 ? '（一般攻擊變慢）' : '') + '　防禦 AC ' + fmt(d.ac) + '</div>';
    var hint = a === player ? '可在角色手冊的穿戴頁調整裝備。' : '可在傭兵公會管理隊員裝備。';
    return h + '<div class="ag-pi-doll">' + doll(a, page, 'view') + pager(page, 'data-pi-page') + '</div><div class="ag-note">' + hint + '</div>';
  };
  var box = function () {
    var el = document.getElementById('afk-pi'); if (el) return el;
    el = document.createElement('section'); el.id = 'afk-pi'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', '隊員狀態');
    el.innerHTML = '<header><b id="afk-pi-title"></b><button type="button" class="btn ag-btn" data-pi-close="1">關閉 ✕</button></header><nav><button type="button" data-pi-tab="ability">能力</button><button type="button" data-pi-tab="gear">裝備</button></nav><div id="afk-pi-body"></div>';
    document.body.appendChild(el);
    el.addEventListener('click', function (e) {
      var t = e.target.closest('[data-pi-close],[data-pi-tab],[data-pi-page]'); if (!t) return;
      if (t.hasAttribute('data-pi-close')) { closePI(); return; }
      if (t.hasAttribute('data-pi-tab')) { PI.tab = t.getAttribute('data-pi-tab'); PI.sig = ''; paintPI(); return; }
      if (t.hasAttribute('data-pi-page')) { PI.page = N(t.getAttribute('data-pi-page')); PI.sig = ''; paintPI(); }
    });
    return el;
  };
  var paintPI = function () {
    var el = document.getElementById('afk-pi'); if (!el || !PI.slot) return;
    var a = allyOf(PI.slot); if (!a) { el.querySelector('#afk-pi-body').innerHTML = '<div class="ag-note">這名隊員已經離隊。</div>'; return; }
    var cn = (typeof CLAN_CLASS_NAMES !== 'undefined' && CLAN_CLASS_NAMES[a.cls]) || a.cls;
    el.querySelector('#afk-pi-title').textContent = (a._allyName || '隊員') + '（' + cn + '）';
    [].forEach.call(el.querySelectorAll('[data-pi-tab]'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-pi-tab') === PI.tab)); });
    var html = PI.tab === 'gear' ? gearHtml(a) : abilityHtml(a);
    if (html !== PI.sig) { var body = el.querySelector('#afk-pi-body'), sc = body.scrollTop; body.innerHTML = html; body.scrollTop = sc; PI.sig = html; }
  };
  var openPI = function (slot) {
    if (document.body.classList.contains('giran-running') && W.GiranPanels?.inspectMember) {
      W.GiranPanels.inspectMember(slot);
      return;
    }
    PI.slot = String(slot); PI.sig = ''; PI.page = 0; var el = box(); el.classList.add('open');
    try { var sb = document.getElementById('squad-body'), r = sb && sb.getBoundingClientRect(); if (r && r.width && innerWidth > 760) { el.style.left = Math.max(8, Math.min(innerWidth - el.offsetWidth - 8, r.right + 8)) + 'px'; el.style.top = Math.max(8, Math.min(r.top, innerHeight - 700)) + 'px'; } else { el.style.left = ''; el.style.top = ''; } } catch (e) {}
    try { el.style.maxHeight = Math.max(240, innerHeight - el.getBoundingClientRect().top - 8) + 'px'; } catch (e) {}
    paintPI();
    if (!PI.timer) PI.timer = setInterval(function () { if (document.hidden) return; var el = document.getElementById('afk-pi'); if (!el || !el.classList.contains('open')) return; paintPI(); }, 1000);
  };
  var closePI = function () { var el = document.getElementById('afk-pi'); if (el) el.classList.remove('open'); PI.slot = null; if (PI.timer) { clearInterval(PI.timer); PI.timer = null; } };
  W.addEventListener('resize', function () { var el = document.getElementById('afk-pi'); if (!el || !el.classList.contains('open')) return; try { var t = el.getBoundingClientRect().top; if (t > innerHeight - 248) { el.style.top = Math.max(8, innerHeight - 700) + 'px'; t = el.getBoundingClientRect().top; } el.style.maxHeight = Math.max(240, innerHeight - t - 8) + 'px'; } catch (e) {} });
  document.addEventListener('click', function (e) {
    var card = e.target.closest && e.target.closest('#squad-tab-team .ally-compact-card'); if (!card) return;
    if (e.target.closest('button,select,input,a')) return;
    var hp = card.querySelector('[id^="squad-hp-"]'); if (!hp || /txt/.test(hp.id)) hp = card.querySelector('[id^="squad-hp-"]:not([id*="txt"])'); if (!hp) return;
    var s = hp.id.replace('squad-hp-', ''); if (PI.slot === s && document.getElementById('afk-pi') && document.getElementById('afk-pi').classList.contains('open')) { closePI(); return; } openPI(s);
  });

  // ── 樣式 ──
  var css = document.createElement('style');
  css.textContent = [
    '.ag-wrap{display:grid;grid-template-columns:minmax(220px,1fr) minmax(240px,1fr);gap:12px;align-items:start;color:#e2e8f0}',
    '@media(max-width:720px){.ag-wrap{grid-template-columns:1fr}}',
    '.ag-doll{position:relative;width:100%;aspect-ratio:1084/1447;border-radius:6px;overflow:hidden;background:#0b0a08}',
    '.ag-doll-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:fill;pointer-events:none}',
    '.ag-doll .ag-slot{position:absolute;z-index:2;display:flex;align-items:center;justify-content:center;padding:1%;border:0;background:transparent;transform:translate(-50%,-50%);cursor:pointer}',
    '.ag-doll .ag-slot img{width:82%;height:82%;object-fit:contain;filter:drop-shadow(0 2px 3px #000)}',
    '.ag-doll .ag-slot-lbl{position:absolute;left:0;right:0;bottom:-2px;text-align:center;font-size:10px;color:#d6cba8;text-shadow:0 1px 2px #000;pointer-events:none}',
    '.ag-doll .ag-slot:hover,.ag-doll .ag-slot:focus-visible{outline:2px solid #e8c36a;outline-offset:-2px}',
    '.ag-doll .equipment-slot-equipped{position:absolute;left:4%;top:3%;font:700 11px/1 serif;color:#fff;background:#1e40af;padding:1px 3px;border-radius:2px}',
    '.ag-doll .equipment-slot-enhance,.ag-doll .equipment-slot-count{position:absolute;right:4%;bottom:12%;color:#ffe07a;font-weight:800;font-size:11px;text-shadow:0 1px 2px #000}',
    '.ag-pages{display:flex;gap:6px;justify-content:center;margin-top:6px}.ag-page{flex:1;max-width:140px;padding:5px;border:1px solid #6b5a35;border-radius:4px;background:#1a1712;color:#e7d9b4}.ag-page[aria-pressed=true]{background:linear-gradient(#7c6940,#493d24);color:#fff3cf}',
    '.ag-right{display:flex;flex-direction:column;gap:8px;min-width:0}.ag-head{display:flex;justify-content:space-between;align-items:center}.ag-head b{font-size:18px;color:#fde68a}',
    '.ag-btn{padding:4px 12px;font-size:13px}.ag-pick{display:flex;gap:6px}.ag-pick select{flex:1;min-width:0;background:#0f172a;border:1px solid #475569;color:#e2e8f0;border-radius:4px;padding:4px}',
    '.ag-sub{color:#fcd34d;font-weight:700}.ag-filter{display:flex;gap:6px}.ag-filter select,.ag-filter input{background:#0f172a;border:1px solid #475569;color:#e2e8f0;border-radius:4px;padding:4px 6px}.ag-filter input{flex:1;min-width:0}',
    '.ag-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:6px;max-height:320px;overflow-y:auto;padding:2px;-webkit-overflow-scrolling:touch}',
    '.ag-item{position:relative;display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 4px;border:1px solid #3f3a2e;border-radius:4px;background:#161411;color:#e5e7eb;font-size:11px;line-height:1.25;text-align:center;cursor:pointer}',
    '.ag-item img{width:40px;height:40px;object-fit:contain}.ag-item i{position:absolute;right:4px;top:30px;font-style:normal;font-weight:800;color:#fcd34d;font-size:11px;text-shadow:0 1px 2px #000}',
    '.ag-item span{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;word-break:break-all}.ag-item.sel{border-color:#e8c36a;box-shadow:inset 0 0 0 1px #e8c36a;background:#2a2213}',
    '.ag-pv{border:1px solid #3f3a2e;border-radius:4px;background:#100f0d;padding:8px;min-height:80px}.ag-pv-h{color:#fde68a;font-weight:700;margin-bottom:4px}.ag-wear{margin-top:6px}',
    '.ag-diff{width:100%;font-size:12px;border-collapse:collapse}.ag-diff td{padding:2px 4px;border-bottom:1px solid #2a2620}.ag-diff td:nth-child(2),.ag-diff td:nth-child(4){text-align:right}.ag-diff .up{color:#86efac}.ag-diff .dn{color:#fca5a5}',
    '.ag-note,.ag-hint,.ag-empty{color:#94a3b8;font-size:12px}.ag-empty{grid-column:1/-1;padding:8px}',
    '#afk-pi{position:fixed;z-index:80;top:70px;left:max(8px,calc(50% - 560px));width:min(420px,calc(100vw - 16px));max-height:calc(100vh - 90px);display:none;flex-direction:column;background:#141210;border:2px solid #6b5a35;border-radius:8px;box-shadow:0 18px 40px #000c;color:#e2e8f0}',
    '#afk-pi.open{display:flex}#afk-pi header{display:flex;justify-content:space-between;align-items:center;padding:8px 10px;border-bottom:1px solid #3f3a2e}#afk-pi header b{font-size:17px;color:#fde68a}',
    '#afk-pi nav{display:flex;gap:6px;padding:8px 10px}#afk-pi nav button{flex:1;padding:6px;border:1px solid #6b5a35;border-radius:4px;background:#1a1712;color:#e7d9b4}#afk-pi nav button[aria-pressed=true]{background:linear-gradient(#7c6940,#493d24);color:#fff3cf}',
    '#afk-pi-body{flex:1;min-height:0;overflow-y:auto;padding:0 10px 10px;-webkit-overflow-scrolling:touch}#afk-pi h4{margin:10px 0 4px;color:#fcd34d;font-weight:700;font-size:14px}',
    '.ag-cap{color:#94a3b8;font-size:12px;margin:2px 0 4px}.ag-icons{display:flex;flex-wrap:wrap;gap:4px}.ag-icons .status-icon{width:32px;height:32px;display:inline-block;border:1px solid #475569;border-radius:3px;overflow:hidden}.ag-icons .status-icon img{width:100%;height:100%}',
    '.ag-tag{display:inline-block;padding:2px 6px;border:1px solid #7f1d1d;border-radius:3px;background:#3f1d1d;color:#fca5a5;font-size:12px}',
    '.ag-six{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}.ag-six span{display:flex;justify-content:space-between;padding:3px 6px;background:#1c1915;border:1px solid #2f2a22;border-radius:3px;font-size:13px}.ag-six b{color:#cbd5e1;font-weight:600;margin-right:6px}',
    '.ag-stats{display:grid;grid-template-columns:1fr 1fr;gap:3px;margin-top:6px}.ag-stats div{display:flex;justify-content:space-between;gap:6px;padding:3px 6px;background:#1c1915;border:1px solid #2f2a22;border-radius:3px;font-size:12px}.ag-stats b{color:#fde68a;font-weight:600}',
    '.ag-pi-doll{max-width:330px;margin:0 auto}',
    '#squad-tab-team .ally-compact-card{cursor:pointer}#squad-tab-team .ally-compact-card:hover{border-color:#a8894c}'
  ].join('\n');
  document.head.appendChild(css);

  W.__afkAllyGear = { render: render, openPI: openPI, closePI: closePI, preview: preview, doll: doll, abilityHtml, gearHtml };
})();

}catch(e){try{console.error("[pack] afk-allygear.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-raid.js */
/* ============================================================================
 * afk-raid.js — 多人討伐（非同步三人一隊；Ping 11-17 04:19）
 *
 *   奇岩村「次元討伐隊長 薇拉」：每期（台灣時間每天 20:00～隔天 20:00）每個角色可以進場一次（Lv80 以上、要連得上旅人伺服器）。
 *   進場順序每 3 人一隊：先進的人打完、後進的人看得到他；每個人都在自己的畫面裡「跟隊友一起打」。
 *   戰場：討伐的戰場，只有一隻「次元的吞噬者」（打不死）；打 5 分鐘，記你這一場打掉的血量（傭兵、召喚物都算）。
 *   時間到、你倒下或離開戰場就結束，自動把傷害回報伺服器。
 *   每天 20:00 結算：同一隊三人的傷害加總 → 獎勵等級 1～5（同隊每人一樣）；回來找薇拉領。
 *     等級門檻（隊伍總傷害）：1 億／10 億／50 億／200 億／1,000 億
 *     獎勵：血龍鑽 300／800／1,500／3,000／5,000，龍之鑽石 50／150／300／600／1,000
 *   伺服器：backend/heartbeat/raid.mjs（/raid/enter、/raid/report、/raid/status、/raid/claim）
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, L = W.__afkLore, K = W.__afkNpcKit;
  if (!L || !K || typeof DB === 'undefined') return;
  var MAP = 'afk_raid', MAP_N = '討伐的戰場', TOWN = 'town_giran', NPC_ID = 'afk_npc_raid', NPC_N = '次元討伐隊長 薇拉';
  var BOSS = 'afk_raid_boss', BOSS_N = '次元的吞噬者', PROTO = '巴風特';
  var LV_MIN = 80, FIGHT_MS = 5 * 60 * 1000;
  var TIERS = [1e8, 1e9, 5e9, 2e10, 1e11];
  var REWARD = [null, { bd: 300, dia: 50 }, { bd: 800, dia: 150 }, { bd: 1500, dia: 300 }, { bd: 3000, dia: 600 }, { bd: 5000, dia: 1000 }];
  var CLSN = { royal: '王族', knight: '騎士', elf: '妖精', mage: '法師', dark: '黑暗妖精', dragon: '龍騎士', illusion: '幻術士', warrior: '戰士' };
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var esc = K.esc, sys = L.sys, clog = L.clog;
  var fmt = function (n) { return Math.floor(Number(n) || 0).toLocaleString(); };
  var big = function (n) { n = Number(n) || 0; return n >= 1e8 ? (Math.floor(n / 1e6) / 100) + ' 億' : n >= 1e4 ? (Math.floor(n / 100) / 100) + ' 萬' : fmt(n); };
  var mmss = function (ms) { var s = Math.max(0, Math.ceil(ms / 1000)), m = Math.floor(s / 60); s %= 60; return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s; };
  var HB = function () { return W.AFK_HEARTBEAT && W.AFK_HEARTBEAT.api && W.AFK_HEARTBEAT.api() ? W.AFK_HEARTBEAT : null; };
  var req = function (path, extra) {
    var H = HB(); if (!H) return Promise.reject(new Error('旅人伺服器還沒開通，暫時不能參加多人討伐。'));
    return H.ensureId().then(function (id) {
      return fetch(H.api() + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(Object.assign({ uid: id.uid, token: id.token }, extra || {})) });
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (r.status === 404 && !d.error) throw new Error('伺服器還沒更新到有多人討伐，請告訴管理員。');
        if (!r.ok) { var e = new Error(d.error || ('連線失敗（' + r.status + '）')); e.status = r.status; throw e; }
        return d;
      });
    });
  };

  // ── 頭目與地圖 ──
  var protoId = function () { for (var k in DB.mobs) if (DB.mobs[k] && DB.mobs[k].n === PROTO) return k; return null; };
  (function () {
    var pk = protoId(), base = pk ? JSON.parse(JSON.stringify(DB.mobs[pk])) : {};
    ['n', 'afkTtmi', 'hard', 'img', 'transformTo', 'regenHp', 'regenFix', 'regenEvery'].forEach(function (k) { delete base[k]; });
    L.addMob(BOSS, Object.assign(base, { n: BOSS_N, boss: true, s: 'L', race: '惡魔', e: 'none', lv: 100, hp: 2e12, ac: -80, mr: 100, exp: 0, goldMin: 0, goldMax: 0, noGold: true, beh: '主動', afkRaid: true }), PROTO);
    try { var alias = (0, eval)('MOB_ANIM_ALIAS'), names = (0, eval)('MOB_ANIM_NAMES'); if (alias) alias[BOSS_N] = PROTO; if (names && names.add) names.add(BOSS_N); } catch (e) {}
    if (pk && DB.mobs[pk].img) DB.mobs[BOSS].img = DB.mobs[pk].img;
    DB.maps[MAP] = [BOSS];
    try { W.__afkNoOfflineMaps = (W.__afkNoOfflineMaps || []).concat([MAP]); } catch (e) {}
    try { SPECIAL_AREA_BG[MAP] = 'assets/area/1920x1080/rift_endless.jpg'; } catch (e) {}
    try { if (typeof SANCTUARY_MAP_NAMES !== 'undefined') SANCTUARY_MAP_NAMES[MAP] = MAP_N; } catch (e) {}
    try { if (typeof MAP_DESC !== 'undefined') MAP_DESC[MAP] = '次元的裂口在這裡張開。吞噬者打不死，只能在時間內盡量削下牠的力量。'; } catch (e) {}
  })();
  var here = function () { return typeof mapState !== 'undefined' && mapState.current === MAP; };

  // ── 這一場（存在角色上，重新整理也還在）──
  var store = function () { var p = P(); if (!p) return null; if (!p.afkRaid || typeof p.afkRaid !== 'object') p.afkRaid = {}; return p.afkRaid; };
  var run = function () { var s = store(); return s && s.run && !s.run.done ? s.run : null; };
  var bosses = function () { return (mapState.mobs || []).filter(function (m) { return m && m.afkRaid; }); };
  var dealt = function () { return bosses().reduce(function (s, m) { return s + Math.max(0, (Number(m.hp) || 0) - Math.max(0, Number(m.curHp) || 0)); }, 0); };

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
  var placeBoss = function () {
    var p = P(), base = JSON.parse(JSON.stringify(DB.mobs[BOSS])), lv = Math.max(LV_MIN, Number(p && p.lv) || LV_MIN), k = lv / 100;
    base.lv = lv;
    if (Array.isArray(base.dmg)) base.dmg = [base.dmg[0], Math.max(2, Math.round(base.dmg[1] * k * 1.2))];
    base.hit = Math.round((base.hit || 60) * k * 1.2); base.db = Math.round((base.db || 0) * k);
    mapState.mobs = [null, null, null, null, null]; mapState.spawnAt = [null, null, null, null, null];
    L.boss.place(2, base, { mobId: BOSS, afkRaid: true });
    try { mapState.targetIdx = 2; } catch (e) {}
  };
  var enter = function (info) {
    var p = P(), s = store(); if (!p || !s) return;
    try { if (typeof closeNpcInteraction === 'function') closeNpcInteraction(); } catch (e) {}
    try { if (typeof closeTownFloatWindow === 'function') closeTownFloatWindow(); } catch (e) {}
    s.run = { cycle: info.cycle, party: info.party, seat: info.seat, members: info.members || [], start: Date.now(), until: Date.now() + FIGHT_MS, dmg: 0, done: false };
    mapState.current = MAP; p.lastBattleMap = MAP; mapState.forceBoss = false;
    placeBoss();
    sys('<span class="font-bold" style="color:#c4b5fd">⚔️ 多人討伐開始！第 ' + info.party + ' 隊。5 分鐘內盡量削下「' + BOSS_N + '」的力量，隊友的傷害會一起算。</span>');
    try { if (typeof _vfxClearAll === 'function') _vfxClearAll(); } catch (e) {}
    showBattle(); hud();
  };
  var finish = function (why) {
    var r = run(); if (!r) return;
    if (here()) r.dmg = Math.max(r.dmg || 0, dealt());
    r.done = true; r.why = why;
    var p = P(), s = store();
    sys('<span class="font-bold" style="color:#c4b5fd">⚔️ 討伐結束（' + (why === 'time' ? '時間到' : why === 'dead' ? '你倒下了' : '離開戰場') + '）：你削下了 ' + big(r.dmg) + '。正在回報給討伐隊……</span>');
    report(r);
    if (here()) { try { if (p && !p.dead) { setMapSelectors(TOWN); changeMap(true); } } catch (e) {} }
    hud(); try { saveGame(); } catch (e) {}
  };
  var report = function (r) {
    if (r.reported) return;
    req('/raid/report', { cycle: r.cycle, dmg: Math.floor(r.dmg || 0) }).then(function () {
      r.reported = true; sys('<span style="color:#c4b5fd">傷害已回報。今天 20:00 結算後，回奇岩找薇拉領獎勵。</span>'); try { saveGame(); } catch (e) {}
    }).catch(function (e) {
      if (e.status === 409) { r.reported = true; return; }
      if (e.status === 410) { r.reported = true; sys('<span class="text-rose-300">回報失敗：' + esc(e.message) + '</span>'); return; }
      sys('<span class="text-rose-300">回報失敗（' + esc(e.message) + '），稍後會自動再試。</span>');
    });
  };
  // 沒回報成功的，之後再試
  setInterval(function () { try { var s = store(); if (s && s.run && s.run.done && !s.run.reported && Date.now() - s.run.start < 30 * 60000) report(s.run); } catch (e) {} }, 60000);

  // ── 戰鬥中 ──
  if (typeof W.spawnMob === 'function') {
    var oSpawn = W.spawnMob;
    W.spawnMob = function (idx) { if (here()) return; return oSpawn.apply(this, arguments); };   // 戰場只有一隻吞噬者
    try { (0, eval)('spawnMob = window.spawnMob'); } catch (e) {}
  }
  var lastFlavor = 0;
  if (typeof W.tick === 'function') {
    var oTick = W.tick;
    W.tick = function () {
      var r0 = oTick.apply(this, arguments);
      try {
        var r = run(), p = P();
        if (r && p) {
          if (!here()) finish('leave');
          else {
            if (!bosses().some(function (m) { return !m._dead && m.curHp > 0; })) { r.dmg = Math.max(r.dmg || 0, dealt()); placeBoss(); }
            r.dmg = Math.max(r.dmg || 0, dealt());
            if (p.dead) finish('dead');
            else if (Date.now() >= r.until) finish('time');
            else if (Date.now() - lastFlavor > 12000) { lastFlavor = Date.now(); flavor(r); }
          }
        }
        if (Date.now() - (hud.at || 0) > 1000) hud();
      } catch (e) {}
      return r0;
    };
  }
  var mates = function (r) { return (r.members || []).filter(function (m) { return !m.me; }); };
  var flavor = function (r) {
    var ms = mates(r); if (!ms.length) return;
    var m = ms[Math.floor(Math.random() * ms.length)];
    var acts = ['衝上前斬了吞噬者一刀', '放出一道強力魔法', '替隊伍擋下吞噬者的重擊', '對吞噬者的弱點連續猛攻', '高喊「再撐一下！」'];
    clog('<span style="color:#a5b4fc">【隊友】' + esc(m.name) + '（' + esc(CLSN[m.cls] || m.cls) + ' Lv' + esc(m.lv) + '）' + acts[Math.floor(Math.random() * acts.length)] + '。</span>');
  };
  // 畫面右上：隊伍與傷害
  var hud = function () {
    hud.at = Date.now();
    var box = document.getElementById('afk-raid-hud'), r = run();
    if (!r || !here()) { if (box) box.remove(); return; }
    var bv = document.getElementById('battle-view'); if (!bv) return;
    if (!box) { box = document.createElement('div'); box.id = 'afk-raid-hud'; box.style.cssText = 'position:absolute;top:8px;right:8px;z-index:30;min-width:200px;max-width:46%;background:rgba(15,10,30,.82);border:1px solid #7c3aed;border-radius:10px;padding:8px 10px;color:#e2e8f0;font-size:13px;line-height:1.5;pointer-events:none'; if (getComputedStyle(bv).position === 'static') bv.style.position = 'relative'; bv.appendChild(box); }
    var el = Math.min(1, (Date.now() - r.start) / FIGHT_MS), rows = [], seats = [0, 1, 2];
    var bySeat = {}; (r.members || []).forEach(function (m) { bySeat[m.seat] = m; });
    seats.forEach(function (i) {
      var m = bySeat[i];
      if (!m) { rows.push('<div style="color:#94a3b8">○ 等待之後進場的旅人</div>'); return; }
      var d = m.me ? r.dmg : (m.dmg != null ? m.dmg * el : null);
      rows.push('<div>' + (m.me ? '★ ' : '● ') + '<b style="color:' + (m.me ? '#fde68a' : '#c4b5fd') + '">' + esc(m.me ? '你' : m.name) + '</b> <span style="color:#94a3b8">' + esc(CLSN[m.cls] || '') + ' Lv' + esc(m.lv) + '</span><span style="float:right;margin-left:10px">' + (d == null ? '奮戰中' : big(d)) + '</span></div>');
    });
    box.innerHTML = '<div style="color:#c4b5fd;font-weight:700">⚔️ 多人討伐・第 ' + esc(r.party) + ' 隊 <span style="float:right;color:#fde68a">' + mmss(r.until - Date.now()) + '</span></div>' + rows.join('');
  };
  // 重新整理：還在戰場上就把這一場結算掉（打掉的血量以存檔裡記的為準）
  if (typeof W.loadGame === 'function') {
    var oLoad = W.loadGame;
    W.loadGame = function () {
      var r0 = oLoad.apply(this, arguments);
      try { var r = run(); if (r) setTimeout(function () { finish(Date.now() >= r.until ? 'time' : 'leave'); }, 500); else if (here()) { setMapSelectors(TOWN); changeMap(true); } } catch (e) {}
      return r0;
    };
    try { (0, eval)('loadGame = window.loadGame'); } catch (e) {}
  }

  // ── 薇拉的視窗 ──
  var st = { data: null, err: '', busy: false };
  var tierTxt = function (t) { var R = REWARD[t]; return t ? '等級 ' + t + '（血龍鑽 ' + fmt(R.bd) + '、龍之鑽石 ' + fmt(R.dia) + '）' : '沒有達到獎勵門檻'; };
  var grant = function (t) {
    var R = REWARD[t]; if (!R) return;
    try { gainItem('afk_blood_dia', R.bd, true, true); } catch (e) {}
    try { if (typeof W.pandoraAdjustSharedDiamonds === 'function') W.pandoraAdjustSharedDiamonds(R.dia); } catch (e) {}
    sys('<span class="font-bold" style="color:#fde68a">🎁 多人討伐獎勵 ' + tierTxt(t) + '</span>');
    try { saveGame(); } catch (e) {}
  };
  var refresh = function (div) {
    st.busy = true; paint(div);
    req('/raid/status').then(function (d) { st.data = d; st.err = ''; }).catch(function (e) { st.err = e.message; }).then(function () { st.busy = false; paint(div); });
  };
  var memberRows = function (ms) {
    return '<table style="width:100%;border-collapse:collapse;font-size:13px">' + [0, 1, 2].map(function (i) {
      var m = (ms || []).find(function (x) { return x.seat === i; });
      return '<tr style="border-bottom:1px solid #334155"><td style="padding:3px 4px">' + (i + 1) + '</td><td>' + (m ? (m.me ? '<b style="color:#fde68a">你</b>' : esc(m.name)) + ' <span style="color:#94a3b8">' + esc(CLSN[m.cls] || '') + ' Lv' + esc(m.lv) + '</span>' : '<span style="color:#94a3b8">還沒有人</span>') + '</td><td style="text-align:right">' + (m ? (m.dmg == null ? '<span style="color:#94a3b8">打完還沒回報</span>' : big(m.dmg)) : '') + '</td></tr>';
    }).join('') + '</table>';
  };
  var paint = function (div) {
    if (!div) return; K.css();
    var p = P(), d = st.data, h = '<div class="afk-ax"><p class="ax-lore">「次元的吞噬者打不死。我們能做的，就是輪流上去，把牠的力量一點一點削下來。」</p>';
    h += '<div class="ax-h">規則</div><ul style="margin:0 0 6px;padding-left:18px;font-size:13px">'
      + '<li>每天 20:00 到隔天 20:00 是一期，每期每個角色進場一次（Lv' + LV_MIN + ' 以上）。</li>'
      + '<li>照進場順序每 3 人一隊：先打完的隊友，你會看到他的傷害；之後進場的隊友，也會看到你。</li>'
      + '<li>每場 5 分鐘，記你這一場削下的血量（傭兵、召喚物都算）。倒下或離開戰場就提早結束。</li>'
      + '<li>20:00 結算：全隊傷害加總，到 1 億／10 億／50 億／200 億／1,000 億＝獎勵等級 1～5，同隊每人拿一樣的獎勵。</li></ul>';
    if (st.err) h += '<p style="color:#fca5a5">' + esc(st.err) + '</p>';
    if (st.busy && !d) h += '<p>讀取中……</p>';
    if (d) {
      var left = d.endsAt - d.serverTime;
      h += '<div class="ax-h">這一期（' + esc(d.cycle) + '，距離結算 ' + Math.floor(left / 3600000) + ' 小時 ' + Math.floor(left % 3600000 / 60000) + ' 分）</div>';
      if (d.entered) h += '<p>你在第 <b>' + d.party + '</b> 隊。</p>' + memberRows(d.members);
      else {
        var why = !p ? '請先進入遊戲。' : (Number(p.lv) || 1) < LV_MIN ? '需要 Lv' + LV_MIN + '。' : p.classicMode ? '經典模式不能參加。' : p.dead ? '先復活再進場。' : run() ? '你正在戰場上。' : '';
        h += '<p>' + (d.waiting ? '目前有一隊還差 ' + (3 - d.waiting) + ' 人，你進場會加入那一隊。' : '你進場會開一支新隊伍。') + '</p>'
          + '<p><button type="button" data-raid="enter"' + (why || st.busy ? ' disabled' : '') + '>⚔️ 進場討伐</button>' + (why ? ' <span style="color:#fca5a5">' + esc(why) + '</span>' : '') + '</p>';
      }
      if (d.last) {
        h += '<div class="ax-h">上一期（' + esc(d.last.cycle) + '）</div>' + memberRows(d.last.members) + '<p>全隊合計 <b>' + big(d.last.total) + '</b>：' + (d.last.reported ? tierTxt(d.last.tier) : '你那一次沒有回報傷害，沒有獎勵') + '</p>';
        if (d.last.reported && d.last.tier && !d.last.claimed) h += '<p><button type="button" data-raid="claim" data-cycle="' + esc(d.last.cycle) + '"' + (st.busy ? ' disabled' : '') + '>🎁 領取獎勵</button></p>';
        else if (d.last.claimed) h += '<p style="color:#94a3b8">已經領過了。</p>';
      }
    }
    h += '<p><button type="button" data-raid="refresh"' + (st.busy ? ' disabled' : '') + '>重新整理</button></p></div>';
    div.innerHTML = h;
    div.onclick = function (e) {
      var b = e.target.closest('[data-raid]'); if (!b || b.disabled) return;
      var a = b.getAttribute('data-raid'), p = P();
      if (a === 'refresh') refresh(div);
      else if (a === 'enter') {
        if (!p) return;
        if (typeof mercenaryRoleBattleBlocked === 'function' && mercenaryRoleBattleBlocked(MAP)) return;
        st.busy = true; paint(div);
        req('/raid/enter', { name: String(p.name || '旅人').slice(0, 12), cls: CLSN[p.cls] ? p.cls : 'knight', lv: Math.max(1, Math.min(999, Math.floor(Number(p.lv) || 1))) })
          .then(function (info) { st.busy = false; enter(info); })
          .catch(function (er) { st.busy = false; st.err = er.message; paint(div); });
      } else if (a === 'claim') {
        st.busy = true; paint(div);
        req('/raid/claim', { cycle: b.getAttribute('data-cycle') }).then(function (r) { grant(r.tier); }).catch(function (er) { st.err = er.message; }).then(function () { st.busy = false; refresh(div); });
      }
    };
  };
  K.addNpc(TOWN, { id: NPC_ID, n: NPC_N, title: '多人會所', type: 'quest', classicHide: true, d: '帶著次元討伐隊的女騎士。她把每天輪流上陣的冒險者編成三人一隊。' });
  // 11-17（Ping）：多人討伐先暫停，NPC 只顯示建設中（規劃好再打開：BUILDING 改 false）
  var BUILDING = true;
  // 12-03（Ping）：薇拉和「多人」那一格都是多人會所的入口——世界王（帶傭兵／單人在裡面選）和多人討伐都從這裡進
  var lobby = function (div, tab) {
    var WB = W.__afkWorldBoss, WR = W.__afkWbRaid; if (!div || !WB || !WR || !WB.paint || !WR.paint) return false;
    tab = tab || lobby.tab || 'wb'; lobby.tab = tab; K.css();
    div.innerHTML = '<div class="afk-ax"><div style="display:flex;gap:8px;margin-bottom:10px">' + [['wb', '世界王'], ['raid', '多人討伐']].map(function (t) {
      return '<button type="button" class="btn" data-lobby="' + t[0] + '" style="flex:1;padding:8px 0;font-weight:700;' + (t[0] === tab ? 'background:#92400e;border-color:#f59e0b;color:#fff' : '') + '">' + t[1] + '</button>'; }).join('') + '</div><div data-lobby-body></div></div>';
    // 測試用工具：只在本機測試站（127.0.0.1／localhost）出現，正式站一律不顯示（12-04 Ping）
    if (/^(127\.0\.0\.1|localhost)$/.test(location.hostname)) try {
      var tb = document.createElement('div'); tb.style.cssText = 'margin-bottom:10px;padding:6px 8px;border:1px dashed #b91c1c;border-radius:6px;font-size:12.5px;color:#fca5a5';
      tb.innerHTML = '測試用：' + ['日', '一', '二', '三', '四', '五', '六'].map(function (n, i) { return '<button type="button" class="btn" data-tday="' + i + '" style="padding:2px 8px;margin:0 2px;' + (W.__wbDay === i ? 'background:#7f1d1d;color:#fff' : '') + '">' + n + '</button>'; }).join('')
        + '<button type="button" class="btn" data-treset style="padding:2px 8px;margin-left:8px">次數歸零</button>';
      div.querySelector('.afk-ax').insertBefore(tb, div.querySelector('[data-lobby-body]'));
      [].forEach.call(tb.querySelectorAll('[data-tday]'), function (bt) { bt.onclick = function () { W.__wbDay = Number(bt.getAttribute('data-tday')); W.__wbRaidAnyDay = 1; lobby(div); }; });
      tb.querySelector('[data-treset]').onclick = function () { try { var s1 = WB.store(); s1.normal = 0; s1.solo = 0; var s2 = WR.store(); s2.runs = {}; } catch (e) {} W.__wbRaidAnyDay = 1; lobby(div); };
    } catch (e) {}
    try { (tab === 'wb' ? WB : WR).paint(div.querySelector('[data-lobby-body]')); } catch (e) { console.warn('[AFK-raid] 多人會所', e); }
    [].forEach.call(div.querySelectorAll('[data-lobby]'), function (b) { b.onclick = function () { lobby(div, b.getAttribute('data-lobby')); }; });
    return true;
  };
  W.__afkLobby = function (div) { return lobby(div); };   // 12-04 Ping：多人會所開放給所有人
  // 固定站位（次元版）沒有「多人」那一格：在角色的「天賦・巔峰」按鈕旁邊放「多人會所」
  var openLobby = function () {
    var old = document.getElementById('afk-lobby-win'); if (old) old.remove();
    var w = document.createElement('div'); w.id = 'afk-lobby-win';
    w.style.cssText = 'position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:10px';
    w.innerHTML = '<div style="width:min(720px,100%);max-height:92vh;display:flex;flex-direction:column;background:#1c1b22;border:1px solid #8a6d3b;border-radius:8px;color:#e5e7eb">'
      + '<div style="display:flex;align-items:center;padding:10px 14px;border-bottom:1px solid #4b4334"><b style="flex:1;font-size:18px;color:#fde68a">多人會所</b><button type="button" class="btn" data-x style="padding:4px 12px">關閉</button></div>'
      + '<div data-host style="padding:12px 14px;overflow:auto"></div></div>';
    document.body.appendChild(w);
    w.addEventListener('click', function (e) { if (e.target === w || (e.target.closest && e.target.closest('[data-x]'))) w.remove(); });
    if (!lobby(w.querySelector('[data-host]'))) w.querySelector('[data-host]').textContent = '多人會所還在準備中。';
    var tm = setInterval(function () {   // 進場後自動收起來
      try { if (!document.body.contains(w)) { clearInterval(tm); return; } var A = W.__afkWorldBoss, B = W.__afkWbRaid; if ((A && A.run && A.run()) || (B && B.run && B.run())) { w.remove(); clearInterval(tm); } } catch (e) {}
    }, 400);
  };
  W.__afkLobbyOpen = openLobby;
  setInterval(function () {
    try {
      if (document.documentElement.dataset.playMode !== 'dimension') return;
      var bar = document.getElementById('growth-launch'); if (!bar || bar.querySelector('[data-afk-lobby]')) return;
      var ref = bar.querySelector('button'), b = document.createElement('button'); b.type = 'button'; b.setAttribute('data-afk-lobby', '1');
      if (ref) b.className = ref.className; else b.className = 'btn';
      b.textContent = '多人會所'; b.style.marginLeft = '8px';
      b.addEventListener('click', function (e) { e.stopPropagation(); e.preventDefault(); openLobby(); });
      bar.appendChild(b);
    } catch (e) {}
  }, 1500);
  K.hookNpc(NPC_ID, NPC_N, '多人會所', function (div) {
    if (lobby(div)) return;   // 世界王、多人討伐開放前，只有測試裝置看得到會所
    if (BUILDING) { if (div) { K.css(); div.innerHTML = '<div class="afk-ax"><p class="ax-lore">「次元討伐隊還在整編，等人手到齊再找你。」</p><p style="font-size:15px;color:#fde68a;margin-top:10px">🚧 多人討伐建設中，敬請期待。</p></div>'; } return; }
    st.err = ''; paint(div); refresh(div);
  });
  W.__afkRaid = { enter: enter, finish: finish, run: run, TIERS: TIERS, REWARD: REWARD, MAP: MAP, BOSS: BOSS };
  try { console.log('[AFK-raid] 已啟用：多人討伐（奇岩 次元討伐隊長 薇拉）'); } catch (e) {}
})();

}catch(e){try{console.error("[pack] afk-raid.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
