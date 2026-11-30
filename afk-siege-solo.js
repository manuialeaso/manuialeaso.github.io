/* ============================================================================
 * afk-siege-solo.js — 單人攻城「一夫萬敵」（原型，只開給測試裝置；Ping 12-01 04:32 提出，未上線）
 *
 * 一個人（傭兵這場不出戰）從城外一路打進城：
 *   第 1 關 箭陣突進：城牆上的妖精箭陣每 3 秒齊射一次（扣最大 HP 4%（越拖越痛，最多 8%），並重硬直 0.6 秒），
 *                    守軍不斷補上，擊倒 30 名才能衝到城門下。
 *   第 2 關 破門：城門要打壞（城門不還手），箭陣照射，左右還有守軍；守軍的法師每 12 秒施放「相消術」，
 *                 把你身上的加速、勇水、藍水、慎水、精靈餅乾等增益全部消掉，並沉默 2 秒。
 *   第 3 關 守門將：箭陣停火，一對一決鬥守門將（複製你的面板 ×1.2）。
 *   第 4 關 車輪戰：守城精英一個接一個上（你的面板 ×0.8 起，每名 +12%），撐過 10 名＝攻城成功。
 * 重硬直與「不動」：被箭陣、守門將的重擊打中會重硬直（攻擊、施法延後）；每次重硬直累積 25 點不動值，
 *   滿 100 進入「不動」3 秒，這段時間不會再被打斷。
 * 你倒下或離開地圖＝結束，記錄打到第幾關、車輪戰撐了幾名。測試期間不給獎勵、不掉寶。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, MAP = 'afk_siege_solo';
  if (W.__afkSiegeSolo) return;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var S = function () { return (typeof state !== 'undefined' && state) ? state : {}; };
  var tk = function () { return S().ticks || 0; };
  var tester = function () { return W.__giranTester === true; };
  var CFG = {
    volleyEvery: 30, volleyPct: 0.04, volleyStagger: 6,
    cancelEvery: 120, cancelSilence: 20,
    heavyStagger: 8, poisePer: 25, poiseImmune: 30,
    guardGoal: 30, guardSlots: 4, generalK: 1.2, probeSec: 5,
    ttkGuard: 2.5, ttkGate: 45, ttkGeneral: 30, ttkElite: 18, volleyRamp: 0.005, volleyMax: 0.08, volleyRampEvery: 200,
    guardHitPct: 0.025, eliteHitPct: 0.05, heavyEvery: 40, heavyPct: 0.10,
    wheelFrom: 0.8, wheelStep: 0.12, wheelGoal: 10, wheelGap: 20
  };
  var STAGE_N = ['箭陣突進', '破門', '守門將', '車輪戰'];
  DB.maps[MAP] = [];
  W.__afkNoOfflineMaps = (W.__afkNoOfflineMaps || []).concat([MAP]);
  try { if (typeof SANCTUARY_MAP_NAMES !== 'undefined') SANCTUARY_MAP_NAMES[MAP] = '單人攻城（測試）'; } catch (e) {}
  try { if (typeof MAP_DESC !== 'undefined') MAP_DESC[MAP] = '一個人從城外打進城：頂著妖精箭陣擊倒守軍、打破城門、擊敗守門將，再撐過守城精英的車輪戰。'; } catch (e) {}
  try { if (typeof SPECIAL_AREA_BG !== 'undefined') SPECIAL_AREA_BG[MAP] = 'assets/area/siege-v2/肯特城門HD.png'; } catch (e) {}

  var run = null;
  var log = function (h) { try { if (!S().ff && typeof logSys === 'function') logSys('<span style="color:#fca5a5">' + h + '</span>'); } catch (e) {} };
  var clog = function (h) { try { if (!S().ff && typeof logCombat === 'function') logCombat(h, 'enemy'); } catch (e) {} };

  // ── 面板快照：守軍強度跟著你的面板走 ──
  var panel = function () {
    var p = P(), d = (p && p.d) || {}, w = p && p.eq && p.eq.wpn, wd = w && DB.items[w.id];
    var die = wd ? ((Number(wd.dmgS) || 1) + 1) / 2 + (Number(w.en) || 0) : 2;
    var atk = die + Math.max(Number(d.meleeDmg) || 0, Number(d.rangedDmg) || 0) + (Number(d.extraDmg) || 0);
    var iv = 1; try { iv = playerAttackIntervalTicks() / 10; } catch (e) {}
    return { lv: p.lv || 1, hp: p.mhp || 1000, atk: Math.max(1, atk), hit: Math.max(Number(d.meleeHit) || 0, Number(d.rangedHit) || 0),
      ac: Number(d.ac) || 0, er: Number(d.er) || 0, mr: Number(d.mr) || 0, dr: Number(d.dr) || 0, spd: Math.max(0.3, iv) };
  };
  var STRIP = ['trollPlayer', 'scale', 'mag', 'mag2', 'mag3', 'mag4', 'mag5', 'regenFix', 'onHitPoison', 'magicMelee', 'doubleDestroy', 'wild', 'drops', 'drop', 'card', 'cards'];
  var mk = function (tpl, o) {
    var b = DB.mobs[tpl] || DB.mobs.troll_knight, m = JSON.parse(JSON.stringify(b));
    STRIP.forEach(function (k) { delete m[k]; });
    m.exp = 0; m.goldMin = 0; m.goldMax = 0; m.noGold = true; m.regenHp = 0; m.noCharm = true; m.beh = '主動'; m.boss = false;
    Object.assign(m, o || {}); m.curHp = m.hp; m._ss = true;
    return m;
  };
  var place = function (idx, m) {
    var seq = 0; try { seq = (0, eval)('++_mobBornSeq'); } catch (e) {}
    Object.assign(m, { uid: uid(), _born: seq, _bornMs: Date.now(), _magCd: {}, justHit: false, st: newMobStatus() });
    mapState.mobs[idx] = m; return m;
  };
  var FODDER = ['de_gate_soldier', 'de_gate_spear', 'de_gate_patrol', 'de_gate_xbow', 'de_gate_apprentice'];
  var fodder = function () {
    var pn = run.pn, k = 1 + 0.02 * run.kills;
    var tpl = FODDER[Math.floor(Math.random() * FODDER.length)];
    var hit = Math.max(1, Math.round(pn.hp * CFG.guardHitPct * k));
    return mk(tpl, { lv: pn.lv, hp: Math.max(50, Math.round(run.gHp * k)), dmg: [1, Math.max(1, Math.round(hit * 0.4))], db: hit,
      hit: Math.round(pn.hit + pn.lv * 2), ac: 0, er: 0, mr: 0, atkSpd: 1.6, _ssKind: 'guard',
      _ssMage: tpl === 'de_gate_apprentice' });
  };
  var gate = function () {
    var pn = run.pn;
    return mk(DB.mobs.siege_gate ? 'siege_gate' : 'troll_knight', { n: '城門', lv: pn.lv, hp: Math.max(100, Math.round(run.gHp * CFG.ttkGate / CFG.ttkGuard)), dmg: [0, 0], db: 0, hit: 0, ac: 0, er: 0, mr: 0,
      atkSpd: 99, beh: '被動', _ssKind: 'gate', noMove: true });
  };
  var CLS = ['knight', 'royal', 'elf', 'mage', 'dark', 'dragon', 'illusion', 'warrior'];
  var CLS_N = { knight: '騎士', royal: '王族', elf: '妖精', mage: '法師', dark: '黑暗妖精', dragon: '龍騎士', illusion: '幻術士', warrior: '戰士' };
  var elite = function (k, name, kind, cls) {
    var pn = panel(); cls = cls || CLS[Math.floor(Math.random() * CLS.length)];
    var e = Math.max(1, Math.round(pn.hp * CFG.eliteHitPct * k));
    var ttk = kind === 'general' ? CFG.ttkGeneral : CFG.ttkElite;
    return mk('troll_' + cls, { n: name || ('守城精英・' + CLS_N[cls]), lv: pn.lv, hp: Math.max(100, Math.round(run.gHp * ttk / CFG.ttkGuard * k * run.eAdj)), _ssBornT: tk(),
      dmg: [1, Math.max(1, Math.round(e * 0.4))], db: e, hit: Math.round(pn.hit + pn.lv * 3), ac: 0,
      er: 0, mr: 0, dr: 0, atkSpd: 1.2, _ssKind: kind || 'elite', _ssK: k, boss: kind === 'general' });
  };

  // ── 重硬直與不動 ──
  var stagger = function (t, why) {
    var s = S(), p = P(); if (!run || !p || p.dead) return false;
    if (run.immuneUntil > tk()) return false;
    s.pDmgTick = (Number(s.pDmgTick) || 0) - t;
    s.pOffDmgTick = (Number(s.pOffDmgTick) || 0) - t;
    if (p.cds) p.cds.atkSk = Math.max(0, Number(p.cds.atkSk) || 0) + t;
    run.staggers++; run.poise += CFG.poisePer;
    if (run.poise >= 100) { run.poise = 0; run.immuneUntil = tk() + CFG.poiseImmune; run.immunes++; log('【不動】撐住了！3 秒內不會再被打斷。'); }
    return true;
  };
  // ── 箭陣齊射 ──
  var flash = function (c) { try { if (S().ff) return; var bv = document.getElementById('battle-view'); if (bv && bv.animate) bv.animate([{ boxShadow: 'inset 0 0 60px ' + c }, { boxShadow: 'inset 0 0 0 transparent' }], { duration: 350 }); } catch (e) {} };
  var volley = function () {
    var p = P(); if (!p || p.dead) return;
    var pct = Math.min(CFG.volleyMax, CFG.volleyPct + CFG.volleyRamp * Math.floor((tk() - run.t0) / CFG.volleyRampEvery));
    var dmg = Math.max(1, Math.floor((p.mhp || 1) * pct));
    if (typeof W.__afkTrueCut === 'function') dmg = W.__afkTrueCut(p, dmg);
    p.hp -= dmg; run.volleys++; run.volleyDmg += dmg;
    var st = stagger(CFG.volleyStagger, 'volley');
    flash('rgba(250,204,21,.55)');
    if (run.volleys % 5 === 1) clog('<span class="text-amber-300 font-bold">【妖精箭陣】</span>城牆上的箭雨落下，你受到 ' + dmg + ' 點傷害' + (st ? '，動作被打斷' : '') + '。');
    if (p.hp <= 0 && typeof killPlayer === 'function') killPlayer();
  };
  // ── 守門將、車輪精英的重擊：每 4 秒一次，扣最大 HP 6%×強度（真實傷害）並重硬直 ──
  var heavy = function (m) {
    var p = P(); if (!p || p.dead) return;
    var dmg = Math.max(1, Math.floor((p.mhp || 1) * CFG.heavyPct * (m._ssK || 1)));
    if (typeof W.__afkTrueCut === 'function') dmg = W.__afkTrueCut(p, dmg);
    p.hp -= dmg; run.heavies = (run.heavies || 0) + 1;
    var st = stagger(CFG.heavyStagger, 'heavy'); flash('rgba(239,68,68,.55)');
    if (run.heavies % 3 === 1) clog('<span class="text-red-400 font-bold">【重擊】</span>' + m.n + ' 一記重擊打在你身上：' + dmg + ' 點' + (st ? '，被打得踉蹌' : '') + '。');
    if (p.hp <= 0 && typeof killPlayer === 'function') killPlayer();
  };
  // ── 相消術 ──
  var BUFFS = ['haste', 'brave', 'blue', 'cautious', 'elfcookie', 'wafer', 'holyWalk', 'bloodlust'];
  var cancel = function () {
    var p = P(); if (!p || p.dead || !p.buffs) return;
    var gone = BUFFS.filter(function (k) { return (p.buffs[k] || 0) > 0; });
    gone.forEach(function (k) { p.buffs[k] = 0; });
    try { if (p.statuses) p.statuses.magicseal = Math.max(p.statuses.magicseal || 0, CFG.cancelSilence); } catch (e) {}
    try { recomputeStats(); } catch (e) {}
    run.cancels++;
    flash('rgba(167,139,250,.6)');
    clog('<span class="font-bold" style="color:#c4b5fd">【相消術】</span>守軍法師解除了你身上的增益' + (gone.length ? '（' + gone.length + ' 種）' : '') + '，並封住魔法 2 秒。');
  };

  // ── 傭兵這場不出戰 ──
  var bench = function () { var p = P(); (p.allies || []).forEach(function (a) { if (!a || a._ssBench) return; a._ssBench = { down: !!a._downed, hp: a.curHp }; a._downed = true; a.curHp = 0; a._reviveCd = 99999; }); };
  var unbench = function () { var p = P(); if (!p) return; (p.allies || []).forEach(function (a) { if (!a || !a._ssBench) return; a._downed = false; a.curHp = a.mhp; a._reviveCd = 0; a.statuses = {}; delete a._ssBench; }); };
  if (typeof W.tryAutoReviveMercScroll === 'function') {
    var oTAR = W.tryAutoReviveMercScroll;
    W.tryAutoReviveMercScroll = function (a) { if (a && a._ssBench) return false; return oTAR.apply(this, arguments); };
  }

  // ── 進出地圖 ──
  var showBattle = function () {
    if (S().ff) return;
    try {
      var tv = document.getElementById('town-view'), mp = tv.parentElement;
      document.getElementById('battle-view').classList.remove('hidden');
      document.getElementById('combat-log-panel').classList.remove('hidden');
      tv.classList.add('hidden'); tv.classList.remove('flex'); mp.classList.remove('flex-1', 'overflow-hidden');
    } catch (e) {}
  };
  var busy = function () {
    var p = P(); if (!p) return '請先進入遊戲。';
    if (!tester()) return '這個玩法還在測試，只開給測試裝置。';
    if (p.dead) return '倒下的狀態不能進場。';
    var s = S(); if (run) return '你已經在攻城了。';
    if (s.riftRun || s.dreamStar || s.prideClimb || s.oblivion || s.antharas || s._afkFinal || s.pvpDuel) return '正在進行副本或挑戰，先結束再說。';
    if (p.siege && p.siege.active) return '攻城戰進行中。';
    return '';
  };
  var start = function () {
    var why = busy(); if (why) { try { alert(why); } catch (e) {} return false; }
    var p = P();
    run = { t0: tk(), stage: 0, stageT0: tk(), gHp: Math.max(100, (p.mhp || 1000) * 0.5), eAdj: 1, lastKillT: tk(), kills: 0, wheel: 0, poise: 0, immuneUntil: 0, nextVolley: tk() + 50, nextCancel: tk() + CFG.cancelEvery,
      nextSpawn: 0, volleys: 0, volleyDmg: 0, staggers: 0, immunes: 0, cancels: 0, pn: panel(), from: mapState.current, done: false };
    bench();
    try { if (typeof closeNpcInteraction === 'function') closeNpcInteraction(); } catch (e) {}
    mapState.current = MAP;
    mapState.mobs = [null, null, null, null, null]; mapState.spawnAt = [null, null, null, null, null];
    mapState.targetIdx = -1; mapState.forceBoss = false;
    showBattle();
    try { applyAreaBackground(); } catch (e) {}
    try { recomputeStats(); if (!S().ff) { renderMobs(); syncMapSelectors(); updateUI(); } } catch (e) {}
    log('⚔ 單人攻城開始：' + STAGE_N[0] + '——頂著妖精箭陣擊倒 ' + CFG.guardGoal + ' 名守軍。');
    return true;
  };
  var REC = 'afk_siege_solo_rec';
  var finish = function (why) {
    if (!run) return; var r = run; run = null;
    var sec = Math.round((tk() - r.t0) / 10);
    var res = { at: Date.now(), win: why === 'win', stage: r.stage, stageN: STAGE_N[r.stage], wheel: r.wheel, kills: r.kills, sec: sec,
      volleys: r.volleys, volleyDmg: r.volleyDmg, gateSec: r.gateSec, genSec: r.genSec, heavies: r.heavies || 0, staggers: r.staggers, immunes: r.immunes, cancels: r.cancels, why: why };
    try { var all = JSON.parse(localStorage.getItem(REC) || '[]'); all.unshift(res); localStorage.setItem(REC, JSON.stringify(all.slice(0, 20))); } catch (e) {}
    (mapState.mobs || []).forEach(function (m, i) { if (m && m._ss) mapState.mobs[i] = null; });
    unbench();
    log('⚔ 單人攻城結束：' + (why === 'win' ? '攻城成功！' : '止步於「' + STAGE_N[r.stage] + '」') + (r.stage >= 3 ? '（車輪戰撐過 ' + r.wheel + ' 名）' : '') + '，用時 ' + Math.floor(sec / 60) + ' 分 ' + (sec % 60) + ' 秒。');
    if (mapState.current === MAP) {
      try { setMapSelectors(typeof getLastTown === 'function' ? getLastTown() : 'town_talking'); changeMap(true); } catch (e) {}
    }
    W.__afkSiegeSolo.last = res;
  };
  var leave = function () { if (run) finish('leave'); };

  // ── 擊倒：我的怪不經一般掉寶流程，直接算進度 ──
  if (typeof W.killMob === 'function') {
    var oKill = W.killMob;
    W.killMob = function (i) {
      var m = mapState.mobs && mapState.mobs[i];
      if (run && m && m._ss && mapState.current === MAP) { mapState.mobs[i] = null; onKill(m); try { if (!S().ff) renderMobs(); } catch (e) {} return; }
      return oKill.apply(this, arguments);
    };
    try { (0, eval)('killMob = window.killMob'); } catch (e) {}
  }
  if (typeof W.spawnMob === 'function') {
    var oSpawn = W.spawnMob;
    W.spawnMob = function () { if (mapState && mapState.current === MAP) return; return oSpawn.apply(this, arguments); };
    try { (0, eval)('spawnMob = window.spawnMob'); } catch (e) {}
  }
  var next = function (st) {
    run.stage = st; run.stageT0 = tk(); run.nextSpawn = tk() + 10;
    (mapState.mobs || []).forEach(function (m, i) { if (m && m._ss && (st >= 2 || m._ssKind !== 'guard')) mapState.mobs[i] = null; });
    log('⚔ 第 ' + (st + 1) + ' 關「' + STAGE_N[st] + '」' + ['', '：打破城門！守軍法師開始施放相消術。', '：箭陣停火，守門將出來了。', '：守城精英一個接一個上，撐過 ' + CFG.wheelGoal + ' 名。'][st]);
  };
  var onKill = function (m) {
    if (!run) return;
    var t = tk();
    if (m._ssKind === 'guard') { var act = Math.max(0.2, (t - run.lastKillT) / 10); run.lastKillT = t; run.gHp *= Math.max(0.6, Math.min(1.6, Math.sqrt(CFG.ttkGuard / act))); run.kills++; if (run.stage === 0 && run.kills >= CFG.guardGoal) next(1); return; }
    if (m._ssKind === 'gate') { run.gateSec = Math.round((t - run.stageT0) / 10); next(2); return; }
    if (m._ssKind === 'general') { var ga = Math.max(1, (t - (m._ssBornT || t)) / 10); run.eAdj *= Math.max(0.6, Math.min(1.6, Math.sqrt(CFG.ttkGeneral / ga))); run.genSec = Math.round(ga); next(3); return; }
    if (m._ssKind === 'elite') { var ea = Math.max(1, (t - (m._ssBornT || t)) / 10); run.eAdj *= Math.max(0.6, Math.min(1.6, Math.sqrt(CFG.ttkElite * (m._ssK || 1) / ea))); run.wheel++; run.nextSpawn = tk() + CFG.wheelGap; if (run.wheel >= CFG.wheelGoal) finish('win'); }
  };
  // 守門將、車輪精英的重擊：被打中時重硬直
  if (W.AFK_RELIC_RUNTIME && typeof W.AFK_RELIC_RUNTIME.incoming === 'function') {
    var R = W.AFK_RELIC_RUNTIME, oInc = R.incoming;
    R.incoming = function (actor, amount, attacker) {
      var d = oInc.apply(this, arguments);
      try { if (run && actor === P() && attacker && attacker._ss && (attacker._ssKind === 'general' || attacker._ssKind === 'elite') && d > (actor.mhp || 1) * 0.06) stagger(CFG.heavyStagger, 'heavy'); } catch (e) {}
      return d;
    };
  }

  // ── 主迴圈（跟遊戲時間走，快轉也對）──
  var lastT = 0;
  var tick = function () {
    if (!run) return;
    var p = P(), t = tk();
    if (!p || p.dead || mapState.current !== MAP) { finish(p && p.dead ? 'dead' : 'leave'); return; }
    if (t === lastT) return; lastT = t;
    var ms = mapState.mobs;
    (p.allies || []).forEach(function (a) { if (a && a._ssBench && !a._downed) { a._downed = true; a.curHp = 0; a._reviveCd = 99999; } });
    if (run.stage >= 2) ms.forEach(function (m) { if (m && m._ss && (m._ssKind === 'general' || m._ssKind === 'elite')) {
      var lim = (m._ssKind === 'general' ? CFG.ttkGeneral : CFG.ttkElite * (m._ssK || 1)) * 20;
      if (t - (m._ssBornT || t) > lim && t >= (m._ssDecay || 0)) { m._ssDecay = t + 100; m.hp = Math.max(100, Math.round(m.hp * 0.8)); m.curHp = Math.min(m.curHp, m.hp); run.eAdj *= 0.85; } if (!m._ssHeavyAt) m._ssHeavyAt = t + CFG.heavyEvery; else if (t >= m._ssHeavyAt) { m._ssHeavyAt = t + CFG.heavyEvery; heavy(m); } } });
    var empty = function () { for (var i = 0; i < 5; i++) if (!ms[i]) return i; return -1; };
    if (run.stage <= 1) {
      if (t - run.lastKillT > CFG.ttkGuard * 30 && t >= (run.decayAt || 0)) {   // 太久打不倒：守軍變弱（現場的也一起）
        run.decayAt = t + CFG.ttkGuard * 20; run.gHp *= 0.7;
        ms.forEach(function (m) { if (m && m._ssKind === 'guard') { m.hp = Math.max(50, Math.round(m.hp * 0.7)); m.curHp = Math.min(m.curHp, m.hp); } });
      }
      if (t >= run.nextVolley) { run.nextVolley = t + CFG.volleyEvery; volley(); }
      var mages = ms.some(function (m) { return m && m._ssMage; });
      if (run.stage === 1 && t >= run.nextCancel) { run.nextCancel = t + CFG.cancelEvery; cancel(); }
      else if (run.stage === 0 && mages && t >= run.nextCancel) { run.nextCancel = t + CFG.cancelEvery; cancel(); }
      if (run.stage === 1 && !ms.some(function (m) { return m && m._ssKind === 'gate'; })) place(0, gate());
      var slots = run.stage === 0 ? CFG.guardSlots : 2, have = ms.filter(function (m) { return m && m._ssKind === 'guard'; }).length;
      if (have < slots && t >= run.nextSpawn) { var i = empty(); if (i >= 0) { place(i, fodder()); run.nextSpawn = t + 8; } }
    } else if (run.stage === 2) {
      if (!ms.some(function (m) { return m && m._ssKind === 'general'; }) && t >= run.nextSpawn) { place(0, elite(CFG.generalK, '守門將', 'general', 'knight')); run.nextSpawn = 1e15; }
    } else if (run.stage === 3) {
      if (t >= run.nextCancel) { run.nextCancel = t + CFG.cancelEvery + 30; cancel(); }
      if (!ms.some(function (m) { return m && m._ssKind === 'elite'; }) && t >= run.nextSpawn) {
        place(0, elite(CFG.wheelFrom + CFG.wheelStep * run.wheel, null, 'elite')); run.nextSpawn = 1e15;
        log('⚔ 車輪戰第 ' + (run.wheel + 1) + ' 名上場。');
      }
    }
    try { if (!S().ff && (t % 5 === 0)) renderMobs(); } catch (e) {}
  };
  setInterval(function () { try { tick(); } catch (e) { console.warn('[siege-solo]', e); } }, 50);
  if (typeof W.tick === 'function') {
    var oT = W.tick;
    W.tick = function () { var r = oT.apply(this, arguments); try { if (run && S().ff) tick(); } catch (e) {} return r; };
  }

  // ── 入口：時空裂痕入口多一顆測試按鈕 ──
  if (typeof W.renderRiftEntrance === 'function') {
    var oEnt = W.renderRiftEntrance;
    W.renderRiftEntrance = function (container) {
      var r = oEnt.apply(this, arguments);
      try {
        if (tester() && container && !container.querySelector('#afk-ss-btn')) {
          var recs = []; try { recs = JSON.parse(localStorage.getItem(REC) || '[]'); } catch (e) {}
          var best = recs.reduce(function (b, x) { var v = x.stage * 100 + x.wheel; return v > b.v ? { v: v, x: x } : b; }, { v: -1, x: null }).x;
          var div = document.createElement('div');
          div.className = 'mt-3';
          div.innerHTML = '<button id="afk-ss-btn" class="btn w-full py-3 text-lg font-bold bg-red-950 hover:bg-red-900 border border-red-500 text-white">⚔ 單人攻城・一夫萬敵（測試版）</button>'
            + '<div class="text-xs text-slate-400 mt-1">一個人頂著妖精箭陣、相消術打進城，擊敗守門將後撐過車輪戰。傭兵這場不出戰；測試期間沒有獎勵。'
            + (best ? '最佳紀錄：' + (best.win ? '攻城成功' : '「' + best.stageN + '」') + (best.stage >= 3 ? '，車輪戰 ' + best.wheel + ' 名' : '') : '') + '</div>';
          container.appendChild(div);
          div.querySelector('button').onclick = function () { start(); };
        }
      } catch (e) {}
      return r;
    };
  }
  W.__afkSiegeSolo = { start: start, leave: leave, finish: finish, CFG: CFG, get run() { return run; }, stagger: stagger, MAP: MAP, REC: REC };
})();
