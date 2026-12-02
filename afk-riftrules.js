var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* ============================================================================
 * afk-riftrules.js — 次元裂縫、夢域鏡的王與小怪新規則（Ping 11-17 04:19「上線」）
 *
 *   次元裂縫（含 GD、無盡的裂縫）／夢域鏡（削弱版）：
 *     ‧王的魔法屏障：出場帶最大 HP 15%／10% 的護盾；1 分鐘內沒打死再補一次（只補一次）
 *     ‧王的死亡傷害：王倒下時全隊扣最大 HP 10%／5%；出場 30 秒內打死改 15%／8%
 *     ‧王的近戰、遠程、魔法減傷：先減 5%／3% 再算其他
 *     ‧70 等以上地區的小怪：出場帶 10%／5% 護盾；死亡反噬見下方 RCV（11-20 改成 2 秒合併＋5 秒詛咒）
 *   死亡傷害直接扣最大 HP 的百分比（不吃減傷），最少留 1 HP，不會因此倒下。
 *   王的法術爆擊：afk-enemyx 本來就讓敵人的法術也會爆擊（夢域鏡 50%、×2.5；次元裂縫 70%、×3），這裡不再重複擲。
 *   無盡的裂縫另外的規則（面板再壓 25%、光環與王的傷害 ×2）在 afk-dimrift。
 * ========================================================================== */
(function () {
  'use strict';var __pi=__P.e(19683);try{
  var W = window;
  var P = function () {var __pi=__P.e(19628);try{ return (typeof player !== 'undefined' && player && player.cls) ? player : null; }finally{__P.x(__pi)}};
  var N = function (x) { return Number(x) || 0; };
  var tk = function () {var __pi=__P.e(19629);try{ return (typeof state !== 'undefined' && state && state.ticks) || 0; }finally{__P.x(__pi)}};
  var rift = function () {var __pi=__P.e(19630);try{ try { return typeof W.__afkDimRiftOn === 'function' && !!W.__afkDimRiftOn(); } catch (e) { return false; } }finally{__P.x(__pi)}};
  var dream = function () {var __pi=__P.e(19631);try{ try { return !!(W.__afkDreamHell && W.__afkDreamHell.on && W.__afkDreamHell.on()); } catch (e) { return false; } }finally{__P.x(__pi)}};
  var CFG = {
    rift: { barrier: 0.15, death: 0.10, deathFast: 0.15, bossDr: 0.05, mobDeath: 0.05, mobShield: 0.10 },
    dream: { barrier: 0.10, death: 0.05, deathFast: 0.08, bossDr: 0.03, mobDeath: 0.03, mobShield: 0.05 }
  };
  // 11-17（Ping）：女神單人試煉（次元突破者）不套屏障／護盾／反噬
  var soloFb = function () {var __pi=__P.e(19632);try{ try { var F = W.__afkFinalBoss; return !!(F && F.mode && (F.mode() === 'solo' || F.mode() === 'practice') && typeof state !== 'undefined' && state._afkFinalSpawned); } catch (e) { return false; } }finally{__P.x(__pi)}};
  var mode = function () {var __pi=__P.e(19633);try{ var p = P(); if (!p || p.classicMode || soloFb()) return null; return rift() ? CFG.rift : dream() ? CFG.dream : null; }finally{__P.x(__pi)}};
  var enemy = function (m) {var __pi=__P.e(19634);try{ return !!(m && m.curHp != null && !m._isAlly && !m._allyName && m.race !== '建築' && m.race !== '血盟' && !m._dummy && !m.afkRaid); }finally{__P.x(__pi)}};   // 多人討伐的吞噬者不套
  var inTown = function () {var __pi=__P.e(19635);try{ try { return typeof mapState !== 'undefined' && /^town_/.test(String(mapState.current || '')); } catch (e) { return true; } }finally{__P.x(__pi)}};
  var log = function (h) {var __pi=__P.e(19636);try{ try { if (typeof logCombat === 'function' && !(typeof state !== 'undefined' && state.ff)) logCombat(h, 'enemy'); } catch (e) {} }finally{__P.x(__pi)}};
  // 地區等級：那張地圖一般怪的最高等級
  var LVC = {};
  var mapLv = function () {var __pi=__P.e(19638);try{
    var k = String((typeof mapState !== 'undefined' && mapState.current) || ''); if (LVC[k] != null) return LVC[k];
    var pool = (typeof DB !== 'undefined' && DB.maps && DB.maps[k]) || [], mx = 0;
    pool.forEach(function (id) {var __pi=__P.e(19637);try{ var m = DB.mobs[id]; if (m && !m.boss) mx = Math.max(mx, N(m.lv)); }finally{__P.x(__pi)}});
    return (LVC[k] = mx);
  }finally{__P.x(__pi)}};
  var members = function () {var __pi=__P.e(19640);try{ var p = P(), out = []; if (!p) return out; if (!p.dead && p.hp > 0) out.push(p); GiranPartyView.combatAllies(p).forEach(function (a) {var __pi=__P.e(19639);try{ if (a && !a._downed && N(a.curHp) > 0) out.push(a); }finally{__P.x(__pi)}}); return out; }finally{__P.x(__pi)}};
  var hurtAll = function (pct) {var __pi=__P.e(19642);try{
    var p = P(); members().forEach(function (x) {var __pi=__P.e(19641);try{
      var mx = x === p ? N(p.mhp) : N(x.mhp), dmg = Math.floor(mx * pct * (typeof W.__afkRecoilMult === 'function' ? (N(W.__afkRecoilMult(x)) || 1) : 1));   // 標籤卡「怪物倒下時的反噬傷害 −%」
      if (!(dmg > 0)) return;
      if (x === p) p.hp = Math.max(1, N(p.hp) - dmg); else x.curHp = Math.max(1, N(x.curHp) - dmg);
    }finally{__P.x(__pi)}});
  }finally{__P.x(__pi)}};
  var shieldOf = function (m) { return N(m._rrShield); };
  // ── 11-20（Ping 選 B＋C）：小怪倒下的反噬改成「合併＋詛咒」——打得快不會被一路秒到 1 HP ──
  //   B：2 秒內倒下的小怪合成一次：第一隻 5%（夢域鏡 3%），之後每多一隻 +1%（+0.6%），一次最多 10%（6%）。
  //   C：合成後不直接扣，變成 5 秒的「臨終詛咒」平均扣完；疊在一起時每秒最多 3%（1.8%）。治療、吸血、回血都能抵。
  //   王倒下的反噬不變（單次事件）。RCV.v2 = false 會回到舊規則（每隻直接扣 5%／3%）。
  var RCV = { v2: true, win: 20, dur: 50,
    rift: { first: 0.05, inc: 0.01, cap: 0.10, dps: 0.03 },
    dream: { first: 0.03, inc: 0.006, cap: 0.06, dps: 0.018 },
    n: 0, until: 0, cur: [], layers: 0, stat: { kills: 0, hits: 0, pct: 0 } };
  var rcvCfg = function () {var __pi=__P.e(19643);try{ return rift() ? RCV.rift : RCV.dream; }finally{__P.x(__pi)}};
  // 11-20（Ping）：掛很久要變痛——每 1000 層，小怪的合併反噬與每秒上限 ×1.1（一層層往上加），最多 ×5（4 萬層）。
  //   以 Ping 的帳號（每秒約 5.7 隻）算，×5 時次元裂縫每秒最多 14.75%，約等於舊規則（每隻直接 5%）的一半。王倒下的反噬不乘。
  RCV.per = 1000; RCV.step = 0.1; RCV.maxMult = 5;
  var rcvMult = function () {var __pi=__P.e(19644);try{ return Math.min(RCV.maxMult, 1 + RCV.step * Math.floor(RCV.layers / RCV.per)); }finally{__P.x(__pi)}};
  var rcvKill = function () {var __pi=__P.e(19645);try{ if (!RCV.n) RCV.until = tk() + RCV.win; RCV.n++; RCV.layers++; RCV.stat.kills++; }finally{__P.x(__pi)}};
  // 狀態列「臨終詛咒 ×層數」：層數＝這趟（回村前）打倒的 70 等以上小怪數；正在扣血時顯示紅色，沒在扣時灰色
  (W.__afkStatusExtra = W.__afkStatusExtra || []).push(function () {var __pi=__P.e(19647);try{
    if (!RCV.v2 || !RCV.layers || !mode()) return null;
    var t = tk(), c = rcvCfg(), sum = 0, last = 0;
    RCV.cur.forEach(function (e) {var __pi=__P.e(19646);try{ if (e.until > t) { sum += e.ps; last = Math.max(last, e.until); } }finally{__P.x(__pi)}});
    var mu = rcvMult(), ps = Math.min(c.dps * mu, sum), act = ps > 0;
    return { t: '臨終詛咒 ×' + RCV.layers.toLocaleString(), c: act ? 'text-rose-400' : 'text-slate-400',
      ti: '這一趟打倒的 70 等以上小怪會留下臨終詛咒（回村清除）。每 1000 層，小怪倒下的反噬 ×1.1，最多 ×5' + (mu > 1 ? '（目前 ×' + (Math.round(mu * 10) / 10) + '）' : '') + '。' + (act ? '現在每秒扣全隊最大 HP ' + (Math.round(ps * 1000) / 10) + '%，還剩 ' + Math.ceil((last - t) / 10) + ' 秒。' : '目前沒有在扣血。') };
  }finally{__P.x(__pi)}});
  var rcvTick = function () {var __pi=__P.e(19649);try{
    if (!mode() || inTown()) { RCV.n = 0; RCV.cur.length = 0; RCV.layers = 0; return; }
    var t = tk(), c = rcvCfg();
    var mu = rcvMult();
    if (RCV.n && t >= RCV.until) { var pc = Math.min(c.cap, c.first + c.inc * (RCV.n - 1)) * mu; RCV.cur.push({ ps: pc * 10 / RCV.dur, until: t + RCV.dur }); RCV.n = 0; }
    if (!RCV.cur.length || t % 10) return;
    var sum = 0; RCV.cur = RCV.cur.filter(function (e) {var __pi=__P.e(19648);try{ if (e.until > t) { sum += e.ps; return true; } return false; }finally{__P.x(__pi)}});
    var d = Math.min(c.dps * mu, sum); if (d > 0) { hurtAll(d); RCV.stat.hits++; RCV.stat.pct += d; }
  }finally{__P.x(__pi)}};
  var bindRcv = function () {var __pi=__P.e(19650);try{ var X = W.__afkProc; if (X && X.on && !bindRcv.done) { X.on('tick', rcvTick); bindRcv.done = true; } }finally{__P.x(__pi)}};
  bindRcv(); W.addEventListener('load', function () { setTimeout(bindRcv, 200); });
  // ── 11-17（Ping）：戰鬥記錄「造成 0 點傷害」寫出原因（護盾吸收、免疫、幽影、沉眠之海）──
  //   擋下傷害的地方呼叫 __afkZeroMark(原因)；同一瞬間緊接著的「造成 0 點…傷害」記錄後面加上「（被擋下：原因）」。
  var ZW = { why: '', at: 0 };
  var zeroMark = W.__afkZeroMark = function (why) {var __pi=__P.e(19651);try{ ZW.why = String(why || ''); ZW.at = Date.now(); }finally{__P.x(__pi)}};
  var ZRX = /造成\s*((?:<[^>]*>)*)\s*0\s*((?:<\/[^>]*>)*)\s*點(魔法)?傷害/;
  if (typeof W.logCombat === 'function' && !W.logCombat.__afkZero) {
    var oLC = W.logCombat;
    var fLC = function (msg) {var __pi=__P.e(19653);try{
      try {
        if (ZW.why && typeof msg === 'string' && Date.now() - ZW.at <= 30 && ZRX.test(msg)) {
          var a = Array.prototype.slice.call(arguments);
          a[0] = msg.replace(ZRX, function (all) {var __pi=__P.e(19652);try{ return all + '<span style="color:#93c5fd">（被擋下：' + ZW.why.replace(/[<>&]/g, '') + '）</span>'; }finally{__P.x(__pi)}});
          return oLC.apply(this, a);
        }
      } catch (e) {}
      return oLC.apply(this, arguments);
    }finally{__P.x(__pi)}};
    fLC.__afkZero = true; W.logCombat = fLC;
    try { (0, eval)('logCombat = window.logCombat'); } catch (e) {}
  }
  // ── 出場與 1 分鐘補盾 ──
  var scan = function () {var __pi=__P.e(19654);try{
    var c = mode(); if (!c || inTown()) return;
    var t = tk(), L = (typeof mapState !== 'undefined' && mapState.mobs) || [], lv = null;
    for (var i = 0; i < L.length; i++) {
      var m = L[i]; if (!enemy(m) || m._dead || m.curHp <= 0) continue;
      if (!m._rrBorn) {
        m._rrBorn = t || 1;
        if (m.boss) { m._rrShield = m._rrShieldMax = Math.floor(N(m.hp) * c.barrier); m._rrBar = 1; log('<span class="font-bold" style="color:#93c5fd">【魔法屏障】</span>' + (m.n || '王') + ' 張開了屏障（' + Math.round(c.barrier * 100) + '% 最大 HP）。'); }
        else { if (lv === null) lv = mapLv(); if (lv >= 70) m._rrShield = m._rrShieldMax = Math.floor(N(m.hp) * c.mobShield); }
      } else if (m.boss && m._rrBar === 1 && t - m._rrBorn >= 600) {
        m._rrBar = 2; m._rrShield = m._rrShieldMax = shieldOf(m) + Math.floor(N(m.hp) * c.barrier);
        log('<span class="font-bold" style="color:#93c5fd">【魔法屏障】</span>' + (m.n || '王') + ' 再次張開屏障。');
      }
    }
  }finally{__P.x(__pi)}};
  if (typeof W.tick === 'function') {
    var oTick = W.tick;
    W.tick = function () {var __pi=__P.e(19655);try{ var t0 = tk(), r = oTick.apply(this, arguments); try { if (tk() !== t0) scan(); } catch (e) {} return r; }finally{__P.x(__pi)}};
  }
  if (typeof W.spawnMob === 'function') {
    var oSpawn = W.spawnMob;
    W.spawnMob = function () {var __pi=__P.e(19656);try{ var r = oSpawn.apply(this, arguments); try { scan(); } catch (e) {} return r; }finally{__P.x(__pi)}};
    try { (0, eval)('spawnMob = window.spawnMob'); } catch (e) {}
  }
  // ── 打到怪：王先減 5%／3%，再被護盾吸收 ──
  var hookDmg = function () {var __pi=__P.e(19658);try{
    var C = W.AFK_CARD_COMBAT; if (!C || typeof C.damage !== 'function' || C.damage.__afkRR || C.__hkRR) return;   // 只包一次（11-17 修：之前 load 後會被重複包好幾層）
    var o = C.damage;
    var f = function (actor, target, amount, opt) {var __pi=__P.e(19657);try{
      var v = o.apply(this, arguments);
      try {
        var c = mode(); if (!c || !(v > 0) || !enemy(target)) return v;
        try { onHit(actor, target, opt); } catch (e) {}
        if (target.boss && !(opt && opt.kind === 'true')) v = Math.max(1, Math.floor(v * (1 - c.bossDr)));
        var s = shieldOf(target);
        if (s > 0) {
          // 11-17（Ping）：碎盾易傷（打盾 ×(1+%)，最多 +50%）、穿透易傷（一半打盾、一半打血）
          var bk = SV.brk(target), pen = SV.pen(target), toS = pen ? v * 0.5 : v, hpPart = v - toS, mul = 1 + bk;
          var a = Math.min(s, toS * mul); target._rrShield = s - a;
          W.giranShieldImpact?.(target, a);
          v = Math.floor(hpPart + Math.max(0, toS - a / mul)); if (!(v > 0)) zeroMark('護盾吸收 ' + Math.floor(a).toLocaleString());
          if (target._rrShield <= 0) { if (target.boss) log('<span style="color:#93c5fd">' + (target.n || '王') + ' 的屏障破了。</span>'); }
          else if (tk() >= (target._rrAbsLog || 0)) { target._rrAbsLog = tk() + 50; log('<span style="color:#93c5fd">【' + (target.boss ? '魔法屏障' : '護盾') + '】' + (target.n || '怪物') + ' 的護盾吸收了傷害（還剩 ' + Math.ceil(target._rrShield).toLocaleString() + '）。</span>'); }   // 11-17：0 點傷害的原因要看得到（每 5 秒最多一行）
        }
      } catch (e) {}
      return v;
    }finally{__P.x(__pi)}};
    f.__afkRR = true; C.damage = f; C.__hkRR = true;
  }finally{__P.x(__pi)}};
  hookDmg(); W.addEventListener('load', function () {var __pi=__P.e(19659);try{ hookDmg(); setTimeout(hookDmg, 2000); }finally{__P.x(__pi)}});
  // ── 倒下時的傷害 ──
  if (typeof W.killMob === 'function') {
    var oKill = W.killMob;
    W.killMob = function (idx) {var __pi=__P.e(19660);try{
      var m = null; try { m = mapState.mobs[idx]; } catch (e) {}
      var r = oKill.apply(this, arguments);
      try {
        var c = mode();
        if (c && enemy(m) && (m._dead || N(m.curHp) <= 0) && !m._rrDeathDone && !inTown()) {
          m._rrDeathDone = 1;
          if (m.boss) {
            var fast = m._rrBorn && tk() - m._rrBorn <= 300, pct = fast ? c.deathFast : c.death;
            hurtAll(pct);
            log('<span class="font-bold" style="color:#fca5a5">【臨終的反噬】</span>' + (m.n || '王') + ' 倒下時反噬全隊：最大 HP −' + Math.round(pct * 100) + '%' + (fast ? '（30 秒內擊倒）' : '') + '。');
          } else if (mapLv() >= 70) { if (RCV.v2) rcvKill(); else { hurtAll(c.mobDeath); RCV.stat.kills++; RCV.stat.hits++; RCV.stat.pct += c.mobDeath; } }
        }
      } catch (e) {}
      return r;
    }finally{__P.x(__pi)}};
    try { (0, eval)('killMob = window.killMob'); } catch (e) {}
  }
  // ── 11-17（Ping）：碎盾易傷、穿透易傷的來源 ──
  //   碎盾易傷：魔法相消術、破壞盔甲、粉碎能量、究極光裂術、弱化術命中（各 +20%，8 秒）；鈍器遺物一般攻擊命中 20% 機率（+20%，8 秒）。
  //            不同來源相加、同一來源只算一次，最多 +50%。
  //   穿透易傷：三重矢、奪命之雷、會心一擊命中；精準目標增益期間全隊命中；帶穿透或貫穿特效的遺物武器一般攻擊命中 → 5 秒。
  //   你、傭兵施放都算；寵物的弱化／疾病技能成功給碎盾、技能追加的攻擊給穿透（11-18）。
  var BRK_SK = { sk_cancel: 1, sk_dark_armorbreak: 1, sk_illu_crush: 1, sk_disintegrate: 1, sk_weaken: 1 };
  var PEN_SK = { sk_elf_triple: 1, sk_dragon_deathlightning: 1, sk_dark_crit: 1 };
  var SV = {
    brk: function (m) {var __pi=__P.e(19661);try{ var o = m && m._svBrk, t = tk(), n = 0; if (!o) return 0; for (var k in o) if (o[k] > t) n += 0.20; return Math.min(0.5, n); }finally{__P.x(__pi)}},
    pen: function (m) {var __pi=__P.e(19662);try{ return !!(m && (m._svPen || 0) > tk()); }finally{__P.x(__pi)}},
    addBrk: function (m, src) {var __pi=__P.e(19663);try{ if (!m || m._dead) return; (m._svBrk = m._svBrk || {})[src] = tk() + 80; }finally{__P.x(__pi)}},
    addPen: function (m) {var __pi=__P.e(19664);try{ if (!m || m._dead) return; m._svPen = tk() + 50; }finally{__P.x(__pi)}}
  };
  var skKey = function (sk) {var __pi=__P.e(19665);try{ if (typeof sk === 'string') return sk; if (!sk || typeof DB === 'undefined') return ''; if (sk.id && DB.skills[sk.id] === sk) return sk.id; for (var k in BRK_SK) if (DB.skills[k] === sk) return k; for (var j in PEN_SK) if (DB.skills[j] === sk) return j; return ''; }finally{__P.x(__pi)}};
  var curTarget = function () {var __pi=__P.e(19666);try{ try { var m = mapState.mobs[mapState.targetIdx]; return m && !m._dead && m.curHp > 0 ? m : null; } catch (e) { return null; } }finally{__P.x(__pi)}};
  var onCast = function (sk) {var __pi=__P.e(19667);try{ var k = skKey(sk); if (!k || !(BRK_SK[k] || PEN_SK[k])) return; var m = curTarget(); if (!m) return; if (BRK_SK[k]) SV.addBrk(m, k); if (PEN_SK[k]) SV.addPen(m); }finally{__P.x(__pi)}};
  var wrapCast = function (name, idx) {var __pi=__P.e(19669);try{
    var o = W[name]; if (typeof o !== 'function' || o.__afkSV) return;
    var f = function () {var __pi=__P.e(19668);try{ var r = o.apply(this, arguments); try { if (r !== false && r != null && r !== 0) onCast(arguments[idx]); } catch (e) {} return r; }finally{__P.x(__pi)}};
    f.__afkSV = true; W[name] = f; try { (0, eval)(name + ' = window.' + name); } catch (e) {}
  }finally{__P.x(__pi)}};
  wrapCast('castSkill', 0); ['allyCastMagic', 'allyCastNonDamage', 'allyCastPhysicalSkill', 'allyCastCrush', 'allyCastFixedStatus'].forEach(function (n) { wrapCast(n, 1); });
  var party = function (a) {var __pi=__P.e(19670);try{ var p = P(); return !!(a && p && (a === p || (p.allies || []).indexOf(a) >= 0)); }finally{__P.x(__pi)}};
  var preciseOn = function () {var __pi=__P.e(19672);try{ var p = P(); if (!p) return false; if (p.buffs && (p.buffs.sk_royal_precise || 0) > 0) return true; return GiranPartyView.combatAllies(p).some(function (a) {var __pi=__P.e(19671);try{ return a && a.buffs && (a.buffs.sk_royal_precise || 0) > 0; }finally{__P.x(__pi)}}); }finally{__P.x(__pi)}};
  var wpnOf = function (a) {var __pi=__P.e(19673);try{ var w = a && a.eq && (a.eq.wpn || a.eq.weapon); return w && typeof DB !== 'undefined' ? DB.items[w.id] && { id: w.id, d: DB.items[w.id] } : null; }finally{__P.x(__pi)}};
  var bluntRelic = function (w) {var __pi=__P.e(19674);try{ if (!w || !w.d.relic) return false; try { return (getWeaponTags(w.id) || []).some(function (t) { return /鈍器/.test(t); }); } catch (e) { return false; } }finally{__P.x(__pi)}};
  var penRelic = function (w) {var __pi=__P.e(19675);try{ return !!(w && w.d.relic && (w.d.eff === 'pierce' || w.d.alsoPierce || w.d.ignHardSkin)); }finally{__P.x(__pi)}};
  var petSrc = function () {var __pi=__P.e(19676);try{ try { return typeof _combatSrc !== 'undefined' && _combatSrc === 'pet'; } catch (e) { return false; } }finally{__P.x(__pi)}};
  var petCasting = false;
  var onHit = function (actor, target, opt) {var __pi=__P.e(19677);try{
    if (!enemy(target) || !party(actor)) return;
    if (preciseOn()) SV.addPen(target);
    if (petSrc()) { if (petCasting) SV.addPen(target); return; }   // 寵物：技能追加的攻擊（撕咬、勾爪等）→ 穿透；不吃主人的武器
    var k = opt && opt.kind; if (k !== 'melee' && k !== 'ranged') return;
    var w = wpnOf(actor); if (!w) return;
    if (penRelic(w)) SV.addPen(target);
    if (bluntRelic(w) && Math.random() < 0.20) SV.addBrk(target, 'blunt');
  }finally{__P.x(__pi)}};
  // 11-18（Ping）：寵物也會觸發——弱化術、疾病類技能成功 → 碎盾（寵物來源 +20%，8 秒）；技能追加的攻擊 → 穿透 5 秒
  if (typeof W.petCastSkill === 'function' && !W.petCastSkill.__afkSV) {
    var oPet = W.petCastSkill;
    var fPet = function (p, d, target) {var __pi=__P.e(19678);try{
      var st = target && target.st, w0 = st ? Number(st.weaken) || 0 : 0, d0 = st ? Number(st.disease) || 0 : 0, r;
      petCasting = true;
      try { r = oPet.apply(this, arguments); } finally { petCasting = false; }
      try { var s1 = target && target.st; if (s1 && enemy(target) && ((Number(s1.weaken) || 0) > w0 || (Number(s1.disease) || 0) > d0)) SV.addBrk(target, 'pet'); } catch (e) {}
      return r;
    }finally{__P.x(__pi)}};
    fPet.__afkSV = true; W.petCastSkill = fPet; try { (0, eval)('petCastSkill = window.petCastSkill'); } catch (e) {}
  }
  W.__afkShieldVuln = { SV: SV, BRK_SK: BRK_SK, PEN_SK: PEN_SK, onHit: onHit };

  // ── 11-17（Ping）：怪物血條下方顯示護盾（藍條＋剩餘量），被打時數字往下掉 ──
  var fmtK = function (n) {var __pi=__P.e(19679);try{ n = Math.ceil(n); return n >= 1e8 ? (Math.round(n / 1e7) / 10) + '億' : n >= 1e4 ? (Math.round(n / 1e3) / 10) + '萬' : n.toLocaleString(); }finally{__P.x(__pi)}};
  var paintShields = function () {var __pi=__P.e(19680);try{
    if (typeof state !== 'undefined' && state.ff) return;
    var L = (typeof mapState !== 'undefined' && mapState.mobs) || [];
    for (var i = 0; i < L.length; i++) {
      var m = L[i]; if (!m || !m.uid) continue;
      var el = document.querySelector('.mob-target[data-uid="' + m.uid + '"]'); if (!el) continue;
      var host = el.giranHead || el, box = host.querySelector('.afk-rr-sh'), s = shieldOf(m);
      if (!(s > 0) || m._dead || !_showMobHp) { if (box) box.remove(); continue; }
      var mx = Math.max(s, N(m._rrShieldMax) || s), w = Math.max(2, Math.round(s / mx * 100));
      if (!box) {
        var bar = el.querySelector('.mob-hp-bar'); if (!bar) continue;
        box = document.createElement('div'); box.className = 'afk-rr-sh';
        box.style.cssText = 'display:flex;flex-direction:column;align-items:center;margin:-2px 0 2px;pointer-events:none';
        box.innerHTML = '<div style="width:50px;height:3px;background:#1e293b;border-radius:2px;overflow:hidden"><div class="afk-rr-shf" style="height:100%;background:#60a5fa"></div></div><div class="afk-rr-sht" style="font-size:10px;line-height:12px;color:#93c5fd;font-weight:700;text-shadow:0 0 3px #000"></div>';
        if (host === el) bar.after(box); else host.append(box);
      }
      box.querySelector('.afk-rr-shf').style.width = w + '%';
      var bk = SV.brk(m), t = '🛡 ' + fmtK(s) + (bk > 0 ? ' 碎盾+' + Math.round(bk * 100) + '%' : '') + (SV.pen(m) ? ' 穿透' : ''), tx = box.querySelector('.afk-rr-sht');
      if (tx.textContent !== t) { tx.textContent = t; box.title = '護盾還剩 ' + Math.ceil(s).toLocaleString() + '／' + Math.ceil(mx).toLocaleString() + '（打掉護盾前，傷害都被它吸收）'; }
    }
  }finally{__P.x(__pi)}};
  if (typeof W._renderMobsImpl === 'function') {
    var oRM = W._renderMobsImpl;
    W._renderMobsImpl = function () {var __pi=__P.e(19681);try{ var r = oRM.apply(this, arguments); try { paintShields(); } catch (e) {} return r; }finally{__P.x(__pi)}};
    try { (0, eval)('_renderMobsImpl = window._renderMobsImpl'); } catch (e) {}
  }
  setInterval(function () {var __pi=__P.e(19682);try{ try { if (mode()) paintShields(); } catch (e) {} }finally{__P.x(__pi)}}, 500);   // 傷害不一定會重畫怪物，半秒補一次數字
  W.__afkRiftRules = { CFG: CFG, mode: mode, mapLv: mapLv, RCV: RCV };
  try { console.log('[AFK-riftrules] 已啟用：次元裂縫／夢域鏡的王屏障、死亡反噬、王減傷、70 等以上小怪'); } catch (e) {}
}finally{__P.x(__pi)}})();
