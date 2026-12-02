var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* ============================================================================
 * afk-paragon10k.js — 巔峰開放到 10000 等、命脈・星脈（Ping 2026-12-02；設計稿 claude/paragon10000-design-1202.md、bloodline-alt-1202.md）
 *   只開給測試裝置（W.__giranTester===true）。點數表在 merged/growth-core（vein、star、cBase…shareAll）；這裡只做效果。
 *   流派核心的數值經由 W.__afkCoreHooks 交給 merged/class-cores、class-borrow。
 *   共享解放：帳號裡有角色開了共享解放（巔峰 3000 等以上），C 組（同伴）、E 組（頂點）取全帳號點最多的那個角色的數值。
 * ========================================================================== */
(function () {
  'use strict';var __pi=__P.e(19068);try{
  var W = window;
  var N = function (x) { return Number(x) || 0; };
  var on = function () {var __pi=__P.e(18977);try{ return typeof player !== 'undefined' && player && player.cls && !player.classicMode; }finally{__P.x(__pi)}};
  var G = function () { return W.LineageGrowth; }, C = function () { return W.LineageGrowthCore; };
  var CC = function () { return W.LineageClassCombat; }, K = function () {var __pi=__P.e(18978);try{ var c = CC(); return c && c.__cores; }finally{__P.x(__pi)}};
  var API = function () {var __pi=__P.e(18979);try{ return W.AFK_RELIC_RUNTIME && W.AFK_RELIC_RUNTIME.api; }finally{__P.x(__pi)}};
  var T = function () {var __pi=__P.e(18980);try{ return N(typeof state !== 'undefined' && state && state.ticks) / 10; }finally{__P.x(__pi)}};
  var hp = function (x) {var __pi=__P.e(18981);try{ return N(x === player ? x.hp : x.curHp == null ? x.hp : x.curHp); }finally{__P.x(__pi)}}, mhp = function (x) { return N(x.mhp || x.maxHp) || 1; };
  var live = function (x) {var __pi=__P.e(18982);try{ return !!(x && !x.dead && !x._dead && !x._downed && hp(x) > 0); }finally{__P.x(__pi)}};
  var isBoss = function (m) {var __pi=__P.e(18983);try{ return !!(m && (m.boss || m.isBoss || m.rank === 'boss')); }finally{__P.x(__pi)}};
  var log = function (m) {var __pi=__P.e(18984);try{ TRC('p10k-log:' + String(m).split(/[：:]/)[0]); try { if (!(typeof state !== 'undefined' && state.ff) && typeof logSys === 'function') logSys('<span class="text-amber-300">' + m + '</span>'); } catch (e) {} }finally{__P.x(__pi)}};
  var ELS = ['fire', 'water', 'wind', 'earth'];
  var TRC = function (k, v) {var __pi=__P.e(18985);try{ var t = W.__afkCoreTrace; if (!t) return; var e = t[k] || (t[k] = { n: 0, max: -Infinity, min: Infinity }); e.n++; if (v != null) { if (v > e.max) e.max = v; if (v < e.min) e.min = v; } }finally{__P.x(__pi)}};

  // ── 點數 ──
  var SH = {}, shAt = -1e9, shSlot = null;
  function scanShare() {var __pi=__P.e(18987);try{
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
        Object.keys(Cg.paragon).forEach(function (k) {var __pi=__P.e(18986);try{
          var d = Cg.paragon[k]; if (!d.share && !(d.sg && tier[d.sg])) return;
          var v = Math.min(d.cap, Math.round(N(pg.points[k]) * d.step * 1000) / 1000); if (d.floor) v = Math.floor(v);
          if (v > N(out[k])) out[k] = v;
        }finally{__P.x(__pi)}});
      } catch (e) {}
    }
    return out;
  }finally{__P.x(__pi)}}
  function own(k) {var __pi=__P.e(18988);try{ try { return N(G().pct(player, k)); } catch (e) { return 0; } }finally{__P.x(__pi)}}
  // 12-02 效能：同一個 0.25 秒內重複查同一項直接用上次的結果（每一擊都會查好幾項）
  var VC = {}, vcAt = 0, vcSlot = null;
  function val(k) {var __pi=__P.e(18989);try{
    if (!on()) return 0;
    var tn = Date.now(); if (tn - vcAt > 250 || vcSlot !== currentSlot) { VC = {}; vcAt = tn; vcSlot = currentSlot; }
    if (k in VC) return VC[k];
    return (VC[k] = val0(k));
  }finally{__P.x(__pi)}}
  function val0(k) {var __pi=__P.e(18990);try{
    var d = C() && C().paragon[k], v = own(k);
    if (d && (d.share || d.sg)) { var now = Date.now(); if (now - shAt > 180000 || shSlot !== currentSlot) { shAt = now; shSlot = currentSlot; SH = scanShare(); } v = Math.max(v, N(SH[k])); }
    return v;
  }finally{__P.x(__pi)}}
  var opened = function (k) { return val(k) >= 1; };
  function mode() {var __pi=__P.e(18991);try{
    if (!on() || !opened('vein')) return null;
    if (!opened('star')) return 'team';
    var g = G() && G().read(player); return g && g.veinMode === 'team' ? 'team' : 'solo';
  }finally{__P.x(__pi)}}
  var VM = function () { return 1 + val('cVein') / 100; };
  // 傭兵照自己的定位：坦、補、輔助走命脈，輸出型走星脈（你只開命脈時全部走命脈）；傭兵的星脈只在打頭目時生效
  var TEAM_SCH = { 1: 1, 2: 1, 4: 1, 5: 1, 6: 1, 9: 1, 13: 1, 17: 1, 18: 1, 21: 1, 22: 1, 25: 1, 26: 1, 29: 1, 30: 1 };
  var TEAM_PARTNER = { knight: 1, royal: 1, illusion: 1, elf: 1 };
  function mercRole(x) {var __pi=__P.e(18992);try{
    var r = x && x.classPath && x.classPath.route || '', m = /^v3_[a-z]+_(\d+)$/.exec(r);
    if (m) return TEAM_SCH[+m[1]] ? 'team' : 'solo';
    var f = /^v3_[a-z]+_fusion_([a-z]+)$/.exec(r); if (f) return TEAM_PARTNER[f[1]] ? 'team' : 'solo';
    return x && (x.cls === 'knight' || x.cls === 'royal') ? 'team' : 'solo';
  }finally{__P.x(__pi)}}
  var isMerc = function (x) {var __pi=__P.e(18993);try{ return !!x && x !== player && (player.allies || []).indexOf(x) >= 0; }finally{__P.x(__pi)}};
  function mercMode(x) {var __pi=__P.e(18994);try{ if (!isMerc(x) || !on() || !opened('vein')) return null; if (!opened('star')) return 'team'; return mercRole(x); }finally{__P.x(__pi)}}
  var mercsOf = function (md, c) {var __pi=__P.e(18996);try{ return mercs().filter(function (x) {var __pi=__P.e(18995);try{ return mercMode(x) === md && (!c || x.cls === c); }finally{__P.x(__pi)}}); }finally{__P.x(__pi)}};
  var cls = function () {var __pi=__P.e(18997);try{ var k = K(); return k ? k.cls() : ''; }finally{__P.x(__pi)}};
  var team = function () {var __pi=__P.e(18998);try{ var k = K(); try { return k ? k.team() : [player]; } catch (e) { return [player]; } }finally{__P.x(__pi)}};
  var mobs = function () {var __pi=__P.e(18999);try{ var k = K(); return k ? k.mobs() : []; }finally{__P.x(__pi)}};
  var free = function () {var __pi=__P.e(19000);try{ var k = K(); return !!(k && k.freeMode()); }finally{__P.x(__pi)}};
  var near = function (a, b, r) {var __pi=__P.e(19001);try{ var k = K(); if (!k || !k.freeMode()) return true; var d = k.cells(a, b); return !d || d.d <= r; }finally{__P.x(__pi)}};
  var mercs = function () {var __pi=__P.e(19002);try{ return (player.allies || []).filter(live); }finally{__P.x(__pi)}};
  // 「單人」：自由走動＝身邊 5 格內沒有傭兵；次元模式＝沒有帶傭兵出戰（寵物、召喚物、護衛不算）
  var solo = function () {var __pi=__P.e(19003);try{ var a = mercs(); return free() ? !a.some(function (x) { return near(player, x, 5); }) : !a.length; }finally{__P.x(__pi)}};
  var heal = function (x, n) {var __pi=__P.e(19004);try{ TRC('p10k-heal'); var a = API(); if (a && live(x) && n > 0) try { a.heal(x, n, { owner: player, source: 'paragon10k' }); } catch (e) {} }finally{__P.x(__pi)}};
  var shield = function (x, n) {var __pi=__P.e(19005);try{ var a = API(); if (a && live(x) && n > 0) try { a.shield(x, n, { owner: player, source: 'paragon10k' }); } catch (e) {} }finally{__P.x(__pi)}};
  var lowest = function () {var __pi=__P.e(19007);try{ return team().filter(live).sort(function (a, b) {var __pi=__P.e(19006);try{ return hp(a) / mhp(a) - hp(b) / mhp(b); }finally{__P.x(__pi)}})[0]; }finally{__P.x(__pi)}};
  var S = { once: {}, bless: new Map(), blessAt: -99, giveAt: -99, cast: 0, paid: 0, paidSince: 0, dnext: 0, stopAt: -1e9, bossShieldAt: -99, bossShieldArmed: false,
    flagAt: 'init', harvestAt: 'init', burstAt: 'init', rageAt: 'init', stepAt: 'init', spiritAt: 'init', cloneGoneAt: 'init', invUntil: 0, invAt: -99, poisonNext: false, stealthUntil: 0, mpAt: -99, shieldHalf: false };

  // ── 流派核心的數值（class-cores、class-borrow 讀）──
  var st = function (c) {var __pi=__P.e(19008);try{ var m = mode(); return m === 'solo' && cls() === c; }finally{__P.x(__pi)}}, tm = function (c) {var __pi=__P.e(19009);try{ var m = mode(); return m === 'team' && cls() === c; }finally{__P.x(__pi)}};
  W.__afkCoreHooks = {
    base: function () { return val('cBase') / 100; },
    core: function () { return val('cCore') / 100; },
    chainAdd: function () { return val('cChain') / 100; },
    comboCdr: function () { return val('cCombo'); },
    vulnCap: function () { return val('bVuln') / 100; },
    mixAdd: function () { return val('bMix') / 100; },
    oathKeep: function () { return st('knight') ? 1 : 0; },
    oathBoss: function () {var __pi=__P.e(19010);try{ return st('knight') ? .36 * VM() : 0; }finally{__P.x(__pi)}},
    orderMult: function () {var __pi=__P.e(19011);try{ return st('royal') && solo() ? 2.2 * VM() : 1; }finally{__P.x(__pi)}},
    orderAll: function () { return st('royal') && solo(); },
    distAdd: function () {var __pi=__P.e(19012);try{ return st('elf') && solo() ? .24 * VM() : 0; }finally{__P.x(__pi)}},
    spiritCrit: function (t) { return st('elf') && isBoss(t); },
    burstMult: function () {var __pi=__P.e(19013);try{ return st('mage') && mobs().length === 1 ? 1.8 * VM() : 1; }finally{__P.x(__pi)}},
    burstKeep: function () {var __pi=__P.e(19014);try{ var P = K() && K().state; return st('mage') && P && (N(P.burstN) + 1) % 3 === 0; }finally{__P.x(__pi)}},
    stepCd: function () {var __pi=__P.e(19015);try{ var k = K(), t = k && k.curTarget(); return st('dark') && isBoss(t) ? 4 : 8; }finally{__P.x(__pi)}},
    backAdd: function (t) {var __pi=__P.e(19016);try{ var P = K() && K().state, v = 0; if (st('dark') && isBoss(t)) v += .36 * VM(); if (tm('dark') && P && T() - N(P.stepAt) <= 3) v += .2 * VM(); return v; }finally{__P.x(__pi)}},
    rageAdd: function () { return st('warrior') ? 5 : 0; },
    cloneCap: function () {var __pi=__P.e(19017);try{ return tm('illusion') ? 3 : st('illusion') ? 1 : 2; }finally{__P.x(__pi)}},
    cloneMult: function () {var __pi=__P.e(19018);try{ return st('illusion') ? 2.4 * VM() : 1; }finally{__P.x(__pi)}},
    cloneFinal: function () { return st('illusion') ? 6 : 3; },
    spiritPer: function (t) {var __pi=__P.e(19019);try{ return st('elf') && isBoss(t) ? 8 : 10; }finally{__P.x(__pi)}}
  };
  // 遺物（afk-relicmech 讀）、融會（極意、神聖衣、匣之讀）
  W.__afkRelicPg = { proc: function () { return val('rProc'); }, asc: function () { return val('rAsc') / 100; }, affix: function () { return val('rAffix') / 100; }, save: function () { return val('rSave') / 100; } };
  W.__afkFusionMult = function () { return val('xAll') ? 1.1 : 1; };
  var rmSig = '';
  setInterval(function () {var __pi=__P.e(19020);try{ try { var sg = [val('rAsc'), val('rAffix')].join(','); if (sg !== rmSig) { rmSig = sg; if (W.__afkRelicMech && W.__afkRelicMech.bump) W.__afkRelicMech.bump(); } } catch (e) {} }finally{__P.x(__pi)}}, 5000);

  // ── 打出去 ──
  function outgoing(c) {var __pi=__P.e(19021);try{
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
  }finally{__P.x(__pi)}}
  function afterHit(c) {var __pi=__P.e(19022);try{
    var k = K(); if (!k || c.actor !== player || !c.target || !(c.actualDamage > 0)) return;
    var t = c.target, md = mode(), cl = cls();
    if (S.poisonNext) { S.poisonNext = false; try { API().dot(t, 'poison', { owner: player, layers: 3, source: 'paragon10k' }); } catch (e) {} }
    if (md === 'solo' && cl === 'royal' && !(hp(t) > 0)) k.state.flagCut = Math.min(12, N(k.state.flagCut) + 1.2);
    if (md === 'team' && cl === 'dragon') heal(player, c.actualDamage * .05 * VM());
    if (md === 'solo' && cl === 'warrior' && T() < N(k.state.rageUntil)) heal(player, c.actualDamage * .06 * VM());
  }finally{__P.x(__pi)}}
  // ── 同伴出手 ──
  function petHit(c) {var __pi=__P.e(19023);try{
    if (c.actualDamage != null || !c.target) return; var m = 1;
    if (val('xAura')) m *= 1.05;
    if (mode() === 'team' && cls() === 'royal') m *= 1 + .05 * VM();
    if (Math.random() < val('mChain') / 100) m *= 2;
    c.damage *= m;
  }finally{__P.x(__pi)}}
  // ── 被打 ──
  function incoming(c) {var __pi=__P.e(19026);try{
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
    if (mm === 'team' && v.cls === 'knight' && c.damage >= hp(v) && !S.once['share' + (v.n || '')]) { S.once['share' + (v.n || '')] = 1; team().filter(live).filter(function (x) { return x !== v; }).forEach(function (x, i, L) {var __pi=__P.e(19024);try{ shield(x, mhp(v) * .5 / Math.max(1, L.length)); }finally{__P.x(__pi)}}); log('守誓之血（' + (v.n || '傭兵') + '）：倒下前把生命分給全隊'); }
    if (v === player && c.damage >= hp(player) && md === 'team' && cl === 'knight' && !S.once.share) { S.once.share = 1; var L = team().filter(live).filter(function (x) { return x !== player; }); L.forEach(function (x) {var __pi=__P.e(19025);try{ shield(x, mhp(player) * .5 / Math.max(1, L.length)); }finally{__P.x(__pi)}}); log('守誓之血：倒下前把生命分給全隊'); }
  }finally{__P.x(__pi)}}
  function heals(name, c) {var __pi=__P.e(19027);try{
    if (name !== 'beforeHeal') return; var md = mode(), cl = cls(), mine = c.healer === player || c.owner === player || c.actor === player, k = K();
    if (md === 'team' && cl === 'royal' && k && T() < N(k.state.orderUntil) && k.inFlag(c.recipient || c.actor)) c.amount *= 1 + .2 * VM();
    if (md === 'team' && cl === 'mage' && mine) c.amount *= 1 + .2 * VM();
    var hr = c.healer || c.owner || c.actor; if (hr !== player && mercMode(hr) === 'team' && hr.cls === 'mage') c.amount *= 1 + .2 * VM();
  }finally{__P.x(__pi)}}
  function beforeCast(c) {var __pi=__P.e(19028);try{
    if (c.actor !== player || mode() !== 'team' || cls() !== 'mage') return;
    S.cast++; if (S.cast % 6 === 0) { c.mpCost = 0; }
  }finally{__P.x(__pi)}}
  function compStats(c) {var __pi=__P.e(19029);try{ if (c.companion) c.maxHpMult = N(c.maxHpMult || 1) * (1 + val('mHp') / 100); }finally{__P.x(__pi)}}

  // ── 每 0.5 秒 ──
  function tick() {var __pi=__P.e(19041);try{
    if (!on() || player.dead) return; var k = K(); if (!k) return;
    var P = k.state, now = T(), md = mode(), cl = cls(), ML = mobs(), api = API();
    if (!ML.length) S.once = {};
    // 自己扣血（龍騎）
    // 王族
    if (P.orderAt !== S.flagAt) { var first = S.flagAt === 'init'; S.flagAt = P.orderAt; if (!first && md === 'team' && cl === 'royal' && api) { team().filter(live).forEach(function (x) {var __pi=__P.e(19031);try{ var st0 = x.statuses || x.st || {}; var bad = Object.keys(st0).find(function (q) {var __pi=__P.e(19030);try{ return st0[q] > 0 && /poison|burn|scald|bleed|stun|freeze|silence|slow|weaken|disease|blind|curse|magicseal/.test(q); }finally{__P.x(__pi)}}); if (bad && api.removeStatus) try { api.removeStatus(x, bad); } catch (e) {} }finally{__P.x(__pi)}}); log('仁君之血：插旗，全隊解除 1 個減益'); } }
    if (md === 'team' && cl === 'royal' && now - S.giveAt >= 5) { S.giveAt = now; var lo = team().filter(live).filter(function (x) { return x !== player; }).sort(function (a, b) {var __pi=__P.e(19032);try{ return hp(a) / mhp(a) - hp(b) / mhp(b); }finally{__P.x(__pi)}})[0]; if (lo && hp(lo) < mhp(lo) && api) { var got = N(api.payHp(player, mhp(player) * .03)); heal(lo, got * VM()); } }
    // 傭兵的命脈：王族每 5 秒分 HP、妖精每 3 秒屬性祝福
    if (now - N(S.mGiveAt) >= 5) { S.mGiveAt = now; mercsOf('team', 'royal').forEach(function (r) {var __pi=__P.e(19034);try{ var lo2 = team().filter(live).filter(function (x) { return x !== r; }).sort(function (a, b) {var __pi=__P.e(19033);try{ return hp(a) / mhp(a) - hp(b) / mhp(b); }finally{__P.x(__pi)}})[0]; if (lo2 && hp(lo2) < mhp(lo2) && hp(r) > mhp(r) * .3) { var g2 = Math.floor(mhp(r) * .03); r.curHp = N(r.curHp) - g2; heal(lo2, g2 * VM()); } }finally{__P.x(__pi)}}); }
    if (now - N(S.mBlessAt) >= 3) { S.mBlessAt = now; mercsOf('team', 'elf').forEach(function (e, i) {var __pi=__P.e(19035);try{ var L2 = team().filter(live), y = L2[Math.floor(Math.random() * L2.length)], e2 = ELS[(Math.floor(now / 3) + i + 1) % 4]; if (y) { S.bless.set(y, { e: e2, until: now + 5 }); if (e2 === 'water') heal(y, mhp(y) * .02 * VM()); } }finally{__P.x(__pi)}}); }
    S.bless.forEach(function (b, x) {var __pi=__P.e(19036);try{ if (now >= b.until || !live(x)) S.bless.delete(x); }finally{__P.x(__pi)}});
    // 妖精：屬性祝福
    if (md === 'team' && cl === 'elf' && now - S.blessAt >= 3) { S.blessAt = now; var L = team().filter(live), x = L[Math.floor(Math.random() * L.length)], e = ELS[Math.floor(now / 3) % 4]; if (x) { S.bless.set(x, { e: e, until: now + 5 }); if (e === 'water') heal(x, mhp(x) * .02 * VM()); } }
    if (P.spiritAt !== S.spiritAt) { var f0 = S.spiritAt === 'init'; S.spiritAt = P.spiritAt; if (!f0) { if (md === 'team' && cl === 'elf') S.bless.forEach(function (b) { b.until += 2; }); if (md === 'solo' && cl === 'elf' && isBoss(P.spiritT) && api) { var we = (player.eq && player.eq.wpn && W.DB && DB.items[player.eq.wpn.id] && DB.items[player.eq.wpn.id].ele) || 'wind'; try { api.status(P.spiritT, we + 'Vulnerability', 4, .2); } catch (e) {} } } }
    // 法師
    if (md === 'team' && cl === 'mage' && now - S.mpAt >= 2) { S.mpAt = now; try { player.mp = Math.min(N(player.mmp), N(player.mp) + N(player.mmp) * .01); } catch (e) {} }
    if (P.burstAt !== S.burstAt) { var f1 = S.burstAt === 'init'; S.burstAt = P.burstAt; if (!f1 && md === 'team' && cl === 'mage') { var amt = k.B() * 2.5 * .1; team().filter(live).forEach(function (y) {var __pi=__P.e(19037);try{ heal(y, Math.min(mhp(y) * .1, amt) * VM()); }finally{__P.x(__pi)}}); log('聖輝之血：元素爆發同時治療全隊'); } }
    // 黑暗妖精：影步後下一擊附 3 層毒
    if (P.stepAt !== S.stepAt) { var f2 = S.stepAt === 'init'; S.stepAt = P.stepAt; if (!f2 && md === 'team' && cl === 'dark') S.poisonNext = true; }
    // 戰士：狂怒時周圍的怪 3 秒只打你
    if (P.rageAt !== S.rageAt) { var f3 = S.rageAt === 'init'; S.rageAt = P.rageAt; if (!f3 && md === 'team' && cl === 'warrior') { ML.forEach(function (m) {var __pi=__P.e(19038);try{ if (!near(player, m, 3) || typeof ironGuardTaunt !== 'function') return; try { ironGuardTaunt(m, player); if (m._ironGuardTaunt) m._ironGuardTaunt.until = state.ticks + 30; } catch (e) {} }finally{__P.x(__pi)}}); log('鋼鐵之血：狂怒，怪物只打你'); } }
    // 龍騎士：收割
    if (P.harvestAt !== S.harvestAt) { var f4 = S.harvestAt === 'init'; S.harvestAt = P.harvestAt; if (!f4) {
      if (md === 'team' && cl === 'dragon' && S.paidSince > 0) { var back = S.paidSince * .3; heal(player, back / 2); var lw = lowest(); if (lw) heal(lw, back / 2); S.paidSince = 0; }
      if (md === 'solo' && cl === 'dragon') { var tg = k.curTarget(); if (tg && isBoss(tg)) k.addVuln(tg, 'slayer', .18 * VM(), 3); if (tg) { var sm = k.ms(tg); sm.weak = Math.min(5, N(sm.weak) + 2); } } } }
    // 幻術士：分身消失
    if (P.cloneGoneAt !== S.cloneGoneAt) { var f5 = S.cloneGoneAt === 'init'; S.cloneGoneAt = P.cloneGoneAt; if (!f5 && md === 'team' && cl === 'illusion') {
      var by = P.cloneGoneBy; if (live(by)) { if (isBoss(by)) k.stun(by, .3); else k.ms(by).conf = now + 1; }
      if (now - S.invAt >= 20) { S.invAt = now; S.invUntil = now + 2; log('夢之血：分身消失，全隊隱形 2 秒'); } } }
    // 頂點・時停
    if (val('xStop') && ML.length && now - S.stopAt >= 120) { S.stopAt = now; ML.forEach(function (m) {var __pi=__P.e(19039);try{ if (isBoss(m)) k.stun(m, .5); else try { api.status(m, 'stun', 2); } catch (e) {} }finally{__P.x(__pi)}}); log('頂點・時停：全場的怪停 2 秒'); }
    // 同伴復活時間
    var rv = val('mRevive') / 100 + (md === 'team' && cl === 'royal' ? .3 * VM() : 0);
    if (rv > 0) [].concat(player.allies || [], player.pets || [], player.guardsV2 || []).forEach(function (x) {var __pi=__P.e(19040);try{ if (x && x._downed && N(x._reviveCd) > 0 && !x._p10kRv) { x._p10kRv = 1; x._reviveCd = Math.max(1, Math.floor(N(x._reviveCd) * (1 - Math.min(.6, rv)))); } else if (x && !x._downed && x._p10kRv) delete x._p10kRv; }finally{__P.x(__pi)}});
    // 召喚上限
    capSummons(Math.floor(val('mCap')));
  }finally{__P.x(__pi)}}
  function capSummons(n) {var __pi=__P.e(19043);try{
    try {
      var list = player.summonsV2 || []; var mine = list.filter(function (x) { return x && x._p10kExtra; });
      for (var i = list.length - 1; i >= 0; i--) { var x = list[i]; if (x && x._p10kExtra && (!(N(x.hp) > 0) || mine.length > n)) { list.splice(i, 1); mine = list.filter(function (y) { return y && y._p10kExtra; }); } }
      if (!n || mine.length >= n || !list.some(function (x) {var __pi=__P.e(19042);try{ return x && !x._p10kExtra && !x._armyExtra; }finally{__P.x(__pi)}})) return;
      var form = typeof _sumDefaultForm === 'function' ? _sumDefaultForm(player) : null, e = form && typeof _sumTierOf === 'function' ? _sumTierOf(form) : null; if (!e) return;
      list.push({ uid: typeof uid === 'function' ? uid() : 'p10k' + Math.random(), skId: 'sk_summon', form: form, lv: e.mob.lv, hp: e.mob.hp, mhp: e.mob.hp, _atkCd: 5, _p10kExtra: true, _classSpirit: true, _classExpires: (API() ? API().now() : 0) + 600 });
    } catch (e) {}
  }finally{__P.x(__pi)}}
  setInterval(function () {var __pi=__P.e(19044);try{ try { tick(); } catch (e) { err(e); } }finally{__P.x(__pi)}}, 500);
  // 換角色、測試裝置以外：多召的收回
  setInterval(function () {var __pi=__P.e(19045);try{ try { if (typeof player === 'undefined' || !player || !player.summonsV2) return; if (!on() || !Math.floor(val('mCap'))) player.summonsV2 = player.summonsV2.filter(function (x) { return !(x && x._p10kExtra); }); } catch (e) {} }finally{__P.x(__pi)}}, 2000);
  function err(e) {var __pi=__P.e(19046);try{ try { var l = W.__afkCoreErr || (W.__afkCoreErr = []); if (l.length < 50) l.push('paragon10k: ' + String(e && e.stack || e).slice(0, 300)); } catch (x) {} }finally{__P.x(__pi)}}

  // ── 龍騎命脈：自己扣血 → 全隊下一擊加成 ──
  function hookPay() {var __pi=__P.e(19048);try{ var a = API(); if (!a || !a.payHp || a.payHp.__p10k) return; var o = a.payHp; a.payHp = function (who, n) {var __pi=__P.e(19047);try{ var r = o.apply(this, arguments); try { if (who === player && on() && cls() === 'dragon' && mode() === 'team' && r > 0) { var pct = r / mhp(player) * 100; S.dnext = Math.min(.2, S.dnext + pct * .02 * VM()); S.paidSince += r; } } catch (e) {} return r; }finally{__P.x(__pi)}}; a.payHp.__p10k = 1; }finally{__P.x(__pi)}}
  // ── 傭兵得到你的能力 ──
  function hookAttr() {var __pi=__P.e(19051);try{ var o = W.__afkAttrBoost; if (o && o.__p10k) return; var f = function (actor, d) {var __pi=__P.e(19050);try{ var r = typeof o === 'function' ? o.apply(this, arguments) : undefined; try { var v = val('mStat') / 100; if (v > 0 && actor && actor !== player && d && (player.allies || []).indexOf(actor) >= 0 && player.d) ['str', 'dex', 'con', 'int', 'wis', 'cha'].forEach(function (k) {var __pi=__P.e(19049);try{ d[k] = N(d[k]) + Math.floor(N(player.d[k]) * v); }finally{__P.x(__pi)}}); } catch (e) {} return r; }finally{__P.x(__pi)}}; f.__p10k = true; W.__afkAttrBoost = f; }finally{__P.x(__pi)}}
  // ── 中毒＋出血每秒上限 ──
  var DOTX = new WeakMap();
  function hookDot() {var __pi=__P.e(19053);try{ var o = W.__afkDotGate; if (typeof o !== 'function' || o.__p10k) return; var f = function (m, dmg) {var __pi=__P.e(19052);try{ var allow = o.apply(this, arguments); try { var v = val('bDot') / 100; if (v > 0 && allow < dmg && m) { var sec = Math.floor(T()), b = DOTX.get(m); if (!b || b.sec !== sec) { b = { sec: sec, used: 0 }; DOTX.set(m, b); } var cap = mhp(m) * .005 * v, ext = Math.max(0, Math.min(dmg - allow, cap - b.used)); b.used += ext; allow += ext; } } catch (e) {} return allow; }finally{__P.x(__pi)}}; f.__p10k = true; W.__afkDotGate = f; }finally{__P.x(__pi)}}
  // ── 頂點・不朽：每場第一次倒下時原地站起來（排在所有免死效果最後）──
  function hookDeath() {var __pi=__P.e(19055);try{ var o = W.killPlayer; if (typeof o !== 'function' || o.__p10k) return; var f = function () {var __pi=__P.e(19054);try{ try { if (on() && val('xImmortal') && !S.once.immortal && mobs().length) { S.once.immortal = 1; player.hp = Math.max(1, Math.floor(mhp(player) * .3)); player.dead = false; log('頂點・不朽：倒下後原地站起來'); return; } } catch (e) {} return o.apply(this, arguments); }finally{__P.x(__pi)}}; f.__p10k = true; W.killPlayer = f; try { (0, eval)('killPlayer = window.killPlayer'); } catch (e) {} }finally{__P.x(__pi)}}

  function wrap() {var __pi=__P.e(19058);try{
    var c = CC(); if (!c || !c.__cores || c.__p10k) return !!(c && c.__p10k);
    // 傭兵大絕冷卻
    var oc = c.cast; c.cast = function (id, target, sel, p) {var __pi=__P.e(19056);try{ var cds = p && p !== player && p.classPath && p.classPath.cooldowns, before = cds ? cds.ult : null; var r = oc.apply(this, arguments); try { var v = val('mUlt') / 100; if (v > 0 && cds && (player.allies || []).indexOf(p) >= 0) { var now = Date.now(); if (N(cds.ult) > now && cds.ult !== before) cds.ult = now + (cds.ult - now) * (1 - v); } } catch (e) {} return r; }finally{__P.x(__pi)}};
    var orig = c.event;
    c.event = function (name, x) {var __pi=__P.e(19057);try{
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
    }finally{__P.x(__pi)}};
    c.__p10k = true; return true;
  }finally{__P.x(__pi)}}
  (function boot(n) {var __pi=__P.e(19059);try{ var ok = wrap(); try { hookPay(); hookAttr(); hookDot(); hookDeath(); } catch (e) {} if (!ok && n < 120) setTimeout(function () { boot(n + 1); }, 500); }finally{__P.x(__pi)}})(0);
  setInterval(function () {var __pi=__P.e(19060);try{ try { hookPay(); hookAttr(); hookDot(); hookDeath(); } catch (e) {} }finally{__P.x(__pi)}}, 5000);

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
  var vein = function (i) {var __pi=__P.e(19061);try{ var v = VEIN[cls()] || VEIN[player && player.cls]; return v ? '【' + v[i][0] + '】' + v[i][1] : '覺醒職業的命脈、星脈之後另外設計。'; }finally{__P.x(__pi)}};
  W.__afkPgDesc = {
    vein: function () {var __pi=__P.e(19062);try{ return '團隊路線，再花 65 點開（要先開血脈）。' + vein(0); }finally{__P.x(__pi)}},
    star: function () {var __pi=__P.e(19063);try{ return '單人路線，再花 100 點開（要先開血脈、命脈）。「單人」＝自由走動時身邊 5 格內沒有傭兵；次元模式＝沒有帶傭兵出戰。' + vein(1) + ' 命脈、星脈同時只生效一條，切換一次 50,000 血龍鑽。傭兵照自己的定位：坦、補、輔助型走命脈，輸出型走星脈（你只開命脈時全部走命脈）；傭兵的星脈只在打頭目時生效。'; }finally{__P.x(__pi)}},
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
  function decorate() {var __pi=__P.e(19066);try{
    if (!on()) return;
    var ov = document.getElementById('growth-overlay'); if (!ov || ov.hidden || ov.classList.contains('hidden')) return;   // 12-02 效能：巔峰頁沒開就不做 var Cg = C(); if (Cg && Cg.paragon.bloodline) Cg.paragon.bloodline.name = '血脈';
    var art = document.querySelector('article[data-paragon="star"]'); if (!art || art.querySelector('.p10k-vein')) return;
    if (!opened('star')) return;
    var cur = mode(), box = document.createElement('div'); box.className = 'p10k-vein'; box.style.cssText = 'margin-top:6px;display:flex;gap:6px;align-items:center;flex-wrap:wrap';
    box.innerHTML = '<span>目前生效：<b>' + (cur === 'team' ? '命脈' : '星脈') + '</b></span><button type="button" data-p10k="' + (cur === 'team' ? 'solo' : 'team') + '">切換成' + (cur === 'team' ? '星脈' : '命脈') + '（50,000 血龍鑽）</button>';
    box.querySelector('button').addEventListener('click', function (ev) {var __pi=__P.e(19065);try{
      var to = ev.currentTarget.getAttribute('data-p10k'); if (!confirm('花 50,000 血龍鑽，把生效的路線切換成「' + (to === 'team' ? '命脈' : '星脈') + '」？')) return;
      try { G().transaction('命脈切換', function () {var __pi=__P.e(19064);try{ G().spendBlood(50000); G().read(player).veinMode = to; }finally{__P.x(__pi)}}); log('已切換成' + (to === 'team' ? '命脈' : '星脈')); box.remove(); }
      catch (e) { alert(e && e.message || String(e)); }
    }finally{__P.x(__pi)}});
    art.appendChild(box);
  }finally{__P.x(__pi)}}
  (function nm(n) {var __pi=__P.e(19067);try{ var Cg = C(); if (Cg && Cg.paragon.bloodline) { Cg.paragon.bloodline.name = '血脈'; return; } if (n < 60) setTimeout(function () { nm(n + 1); }, 500); }finally{__P.x(__pi)}})(0);
  setInterval(function () { try { decorate(); } catch (e) {} }, 1000);
  W.__afkParagon10k = { val: val, mode: mode, solo: solo, scanShare: scanShare, S: S };
}finally{__P.x(__pi)}})();
