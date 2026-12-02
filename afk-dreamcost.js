var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* ==========================================================================
 * afk-dreamcost.js — 席琳夢域鏡的代價（玩家 2026-10-22 指定）；開關沿用 dreamhell
 *
 * 一、席琳夢域鏡（不論是否轉生、任何地區）
 *   ‧一般怪死亡：全隊每人扣最大 HP 1%（玩家 2026-10-24；原本的 5% 已移除），身上有魔法屏障的人不受影響
 *   ‧王死亡：全隊受到當前 HP 10% 真實傷害，並吸走你與傭兵當前 MP 的 10%
 *   ‧王登場的衝擊（最大 HP 10%／傳送控制戒指 15%）在 afk-dreamhell 的 bossEntryBlast
 *
 * 二、轉生後進入席琳夢域鏡
 *   ‧所有技能的 MP／HP 消耗 ×2（你與傭兵都一樣）
 *   ‧復活與召喚的代價（返生術 MP、召喚術／造屍術／召喚屬性精靈 MP、復活卷軸張數）再 ×2，
 *     例：召喚術 80 MP → 技能 ×2 → 復活 ×2 ＝ 320 MP；復活卷軸 1 張 → 2 張
 *     對象：傭兵、寵物、召喚物（你自己的原地復活不算）（城堡護衛是時間到自動復活，不用道具或法術，不受影響）
 *   ‧這場戰鬥（進入這張地圖後）累積死亡次數（傭兵、寵物、召喚物、城堡護衛倒下都算）：
 *       20 次 → 復活代價再 ×2；50、60、80、100 次各再 ×2（卷軸 2→4→8→16→32→64 張）
 *       （2026-11-03 10:22 改）倒下滿 100 次：這場戰鬥之後不能再復活（卷軸、耳環、返生術以外的復活法術、寵物都不行）。
 *       這個 100 次上限不論有沒有轉生都算，範圍是席琳夢域鏡、攻城戰、副本；倍率 ×2 仍只在轉生後的夢域鏡。
 *       （2026-11-04 03:14）終焉第一階層（已轉生的「席琳夢境」）與第二階層（「席琳幻影」）這兩場改成 30 次；其他地方照舊 100 次。
 *     換地圖、離開席琳夢域鏡、或你自己倒下（＝這場戰鬥結束）都歸零；你自己的原地復活照原本規則，不受倍率影響
 *   ‧用復活卷軸復活（你與傭兵）：HP 100% 復活，但吸走當前 MP 10%（寵物照原本規則）
 *
 * 三、寵物 MP 自然恢復：改吃你自己的面板「MP 恢復」（比寵物原本的高就用你的，寵物裝備加成照加；任何地區都有效）
 * ========================================================================== */
(function () {
  'use strict';var __pi=__P.e(7219);try{
  var T = window.AFK_TOGGLES;
  if (T && !T.enabled('dreamhell')) return;
  if (typeof DB === 'undefined' || typeof window.killMob !== 'function') return;

  var S = function () {var __pi=__P.e(7176);try{ return (typeof state !== 'undefined' && state) ? state : {}; }finally{__P.x(__pi)}};
  var dreamOn = function () {var __pi=__P.e(7177);try{ try { return !!(player && player.sherineDream && player.sherineMad); } catch (e) { return false; } }finally{__P.x(__pi)}};
  var reborn = function () {var __pi=__P.e(7178);try{ try { return !!(player && player.rebirth > 0); } catch (e) { return false; } }finally{__P.x(__pi)}};
  var active = function () { return dreamOn() && reborn(); };
  // 100 次上限的範圍：席琳夢域鏡（不論轉生）、攻城戰、副本（2026-11-03 10:22）
  var instanceMap = function () {var __pi=__P.e(7179);try{
    try {
      var st = S(), c = (typeof mapState !== 'undefined' && mapState) ? String(mapState.current || '') : '';
      if (!c || /^town_/.test(c)) return false;
      if (st.riftRun || st.dreamStar || st._afkFinal) return true;
      var cat = typeof mapCategoryOf === 'function' ? mapCategoryOf(c) : '';
      if (cat === 'siege' || cat === 'special' || cat === 'rift') return true;
      return /^afk_|_nest|_lair$|^antharas_|^fafurion_|^valakas_|^lindvior_|king_.*room$/.test(c);
    } catch (e) { return false; }
  }finally{__P.x(__pi)}};
  var limitOn = function () { return dreamOn() || instanceMap(); };
  var clog = function (h, k) {var __pi=__P.e(7180);try{ try { if (!S().ff) logCombat(h, k || 'enemy'); } catch (e) {} }finally{__P.x(__pi)}};

  // ── 全隊扣 HP（真實傷害）──
  var teamHit = function (pct, why) {var __pi=__P.e(7184);try{
    var hit = [];
    try {
      if (!player.dead) {
        var d0 = Math.floor(Math.max(0, player.hp || 0) * pct); if (d0 > 0) { player.hp -= d0; hit.push('你 ' + d0); }
        if (player.hp <= 0 && typeof killPlayer === 'function') killPlayer();
      }
      GiranPartyView.combatAllies().forEach(function (x) {var __pi=__P.e(7181);try{
        if (!x || x._downed || !(x.curHp > 0)) return;
        var d = Math.floor(Math.max(0, x.curHp || 0) * pct); if (d <= 0) return; x.curHp -= d; hit.push((x._allyName || '傭兵') + ' ' + d);
        if (x.curHp <= 0) { x.curHp = 0; x._downed = true; x._reviveCd = 150; }
      }finally{__P.x(__pi)}});
      try {
        (typeof petsOutList === 'function' ? petsOutList() : []).forEach(function (pt) {var __pi=__P.e(7182);try{
          if (!pt || pt._downed || !(pt.hp > 0)) return;
          var mh = typeof petMhpEff === 'function' ? petMhpEff(pt) : (pt.mhp || pt.hp);
          var d = Math.floor(Math.max(0, pt.hp || 0) * pct); if (d <= 0) return; pt.hp -= d; hit.push('寵物' + pt.form + ' ' + d);
          if (pt.hp <= 0 && typeof _petDown === 'function') _petDown(pt, why);
        }finally{__P.x(__pi)}});
        if (typeof petMarkDirty === 'function') petMarkDirty();
      } catch (e) {}
      try {
        (player.summonsV2 || []).forEach(function (sm) {var __pi=__P.e(7183);try{
          if (!sm || sm._downed || !(sm.hp > 0)) return;
          var d = Math.floor(Math.max(0, sm.hp || 0) * pct); if (d <= 0) return; sm.hp -= d; hit.push('召喚' + sm.form + ' ' + d);
          if (sm.hp <= 0) { sm.hp = 0; sm._downed = true; sm._diedAt = Date.now(); }
        }finally{__P.x(__pi)}});
      } catch (e) {}
    } catch (e) {}
    return hit;
  }finally{__P.x(__pi)}};

  // 小怪死亡（玩家 2026-10-24）：全隊每人扣最大 HP 1%（真實傷害）；身上有魔法屏障的人不受影響
  var shielded = function (x) {var __pi=__P.e(7185);try{ return !!(x && x.buffs && (x.buffs.sk_magic_shield || 0) > 0); }finally{__P.x(__pi)}};
  var mobCurse = function () {var __pi=__P.e(7188);try{
    try {
      var eat = function (e, d) {var __pi=__P.e(7186);try{ return typeof window.__afkShieldEat === 'function' ? window.__afkShieldEat(e, d) : d; }finally{__P.x(__pi)}};   // 11-18 Ping：一般怪先扣護盾（王的詛咒照舊真實傷害）
      if (!player.dead && !shielded(player)) { var d0 = eat(player, Math.max(1, Math.floor((player.mhp || 0) * 0.01))); if (d0 > 0) player.hp -= d0; if (player.hp <= 0 && typeof killPlayer === 'function') killPlayer(); }
      GiranPartyView.combatAllies().forEach(function (x) {var __pi=__P.e(7187);try{
        if (!x || x._downed || !(x.curHp > 0) || shielded(x)) return;
        x.curHp -= eat(x, Math.max(1, Math.floor((x.mhp || 0) * 0.01)));
        if (x.curHp <= 0) { x.curHp = 0; x._downed = true; x._reviveCd = 150; }
      }finally{__P.x(__pi)}});
    } catch (e) {}
  }finally{__P.x(__pi)}};
  // ── 一、怪物死亡的代價 ──
  var oKill = window.killMob;
  window.killMob = function (idx) {var __pi=__P.e(7190);try{
    var m = (typeof mapState !== 'undefined' && mapState.mobs) ? mapState.mobs[idx] : null;
    var was = !!(m && !m._dead);
    var r = oKill.apply(this, arguments);
    try {
      if (was && m._dead && dreamOn() && m.race !== '建築' && !m._dsBlast) {   // 暗夢星迴自爆的那隻不算擊殺
        // 時空裂痕裡每秒最多一次（玩家 2026-11-03 23:39；afk-rift2 __afkRiftOnce）
        if (!m.boss && (typeof window.__afkRiftOnce !== 'function' || window.__afkRiftOnce('mobCurse'))) mobCurse();
        if (m.boss && (typeof window.__afkRiftOnce !== 'function' || window.__afkRiftOnce('bossCurse'))) {
          var hit = teamHit(0.10, m.n + '的死亡詛咒'), mp = [];
          var d0 = Math.floor((player.mp || 0) * 0.1); if (d0 > 0 && !player.dead) { player.mp -= d0; mp.push('你 ' + d0); }
          GiranPartyView.combatAllies().forEach(function (x) {var __pi=__P.e(7189);try{ if (!x || x._downed) return; var d = Math.floor((x.mp || 0) * 0.1); if (d > 0) { x.mp -= d; mp.push((x._allyName || '傭兵') + ' ' + d); } }finally{__P.x(__pi)}});
          clog('<span class="text-fuchsia-300 font-bold">' + m.n + ' 倒下時吐出最後的詛咒。</span>全隊當前 HP 10% 真實傷害（' + hit.join('、') + '）' + (mp.length ? '，並吸走 MP 10%（' + mp.join('、') + '）' : ''));
        }
      }
    } catch (e) {}
    return r;
  }finally{__P.x(__pi)}};

  // ── 二、轉生夢域：死亡次數與倍率 ──
  var deaths = 0, mapAt = null, cdUntil = 0, STEPS = [20, 50, 60, 80, 100];
  var reviveMult = function () {var __pi=__P.e(7191);try{ var k = 1; STEPS.forEach(function (s) { if (deaths >= s) k *= 2; }); return 2 * k; }finally{__P.x(__pi)}};
  var LIMIT = 100, LIMIT_FINAL = 30;
  // 2026-11-04 03:14（玩家）：終焉第一階層（已轉生打的 'first'＝席琳夢境）與第二階層（'tier2'＝席琳幻影）只能倒下 30 次
  //   還沒轉生的初次輪迴（一轉女神）、二轉決戰、第三階層、單人試煉、其他副本照舊 100 次
  var finalTight = function () {var __pi=__P.e(7192);try{
    try {
      var FB = window.__afkFinalBoss; if (!FB || !FB.on || !FB.on()) return false;
      var md = FB.mode();
      return md === 'tier2' || (md === 'first' && player.rebirth > 0);
    } catch (e) { return false; }
  }finally{__P.x(__pi)}};
  var limitNow = function () {var __pi=__P.e(7193);try{ return finalTight() ? LIMIT_FINAL : LIMIT; }finally{__P.x(__pi)}};
  var onCd = function () {var __pi=__P.e(7194);try{ return limitOn() && deaths >= limitNow(); }finally{__P.x(__pi)}};   // 名稱沿用：倒下滿上限＝這場戰鬥不能再復活
  var setCd = function () {};
  var countDeath = function (who) {var __pi=__P.e(7195);try{
    if (!limitOn()) return;
    deaths++;
    if (deaths === limitNow()) clog('<span class="text-red-500 font-bold">死者之門關上了：這場戰鬥已經倒下 ' + limitNow() + ' 次，之後不能再復活。</span>', 'system');
    if (!active()) return;
    if (STEPS.indexOf(deaths) >= 0) {
      clog('<span class="text-red-400 font-bold">這場戰鬥已有 ' + deaths + ' 次倒下。</span>死者歸來的代價更沉重了： ×' + reviveMult() + '（復活卷軸 ' + reviveMult() + ' 張）' + (deaths >= 100 ? '，每次復活後 10 秒內不能再復活（寵物除外）' : '') + '。', 'enemy');
    }
  }finally{__P.x(__pi)}};
  var resetIfMoved = function () {var __pi=__P.e(7196);try{
    var c = (typeof mapState !== 'undefined' && mapState) ? mapState.current : null;
    if (c !== mapAt || !limitOn()) { if (deaths) deaths = 0; mapAt = c; cdUntil = 0; }
  }finally{__P.x(__pi)}};

  if (typeof window.killPlayer === 'function') {
    var oKP = window.killPlayer;
    window.killPlayer = function () {var __pi=__P.e(7197);try{ var was = !player.dead; var r = oKP.apply(this, arguments); if (was && player.dead && limitOn() && deaths) { deaths = 0; cdUntil = 0; applyCost(); } return r; }finally{__P.x(__pi)}};   // 你倒下＝這場戰鬥結束，次數歸零
  }
  // 傭兵、寵物、召喚物、城堡護衛倒下：每 tick 比對
  var seen = typeof WeakSet === 'function' ? new WeakSet() : null;
  var scanDowns = function () {var __pi=__P.e(7199);try{
    if (!seen) return;
    var all = [].concat(GiranPartyView.combatAllies(), player.summonsV2 || [], player.guardsV2 || []);
    try { all = all.concat(typeof petsOutList === 'function' ? petsOutList() : []); } catch (e) {}
    all.forEach(function (x) {var __pi=__P.e(7198);try{
      if (!x) return;
      if (x._downed) { if (!seen.has(x)) { seen.add(x); countDeath(); } }
      else if (seen.has(x)) seen.delete(x);
    }finally{__P.x(__pi)}});
  }finally{__P.x(__pi)}};

  // 技能 MP／HP 消耗：轉生夢域中直接把技能表的消耗加倍（離開就還原）
  var REVIVE_SK = { sk_resurrection: 1, sk_summon: 1, sk_zombie: 1, sk_elf_summon: 1, sk_elf_summon2: 1 };
  var base = null, applied = 0;   // applied＝目前套用中的復活倍率（0＝沒套用）
  var applyCost = function () {var __pi=__P.e(7202);try{
    var want = active() ? reviveMult() : 0;
    if (want === applied) return;
    if (!base) { base = {}; Object.keys(DB.skills).forEach(function (k) {var __pi=__P.e(7200);try{ var s = DB.skills[k]; if (s && (s.mp || s.hpCost)) base[k] = { mp: s.mp, hp: s.hpCost }; }finally{__P.x(__pi)}}); }
    Object.keys(base).forEach(function (k) {var __pi=__P.e(7201);try{
      var s = DB.skills[k], b = base[k]; if (!s) return;
      var mul = want ? 2 * (REVIVE_SK[k] ? want : 1) : 1;
      if (b.mp) { var v = Number(b.mp) * mul; if (b.mp._afkDmg) { v = Object(v); v._afkDmg = true; } s.mp = v; }   // 保留傷害型法術的標記（afk-rebirth-rules）
      if (b.hp) s.hpCost = b.hp * mul;
    }finally{__P.x(__pi)}});
    applied = want;
  }finally{__P.x(__pi)}};
  window.__afkDreamCost = { LIMIT: 100, LIMIT_FINAL: LIMIT_FINAL, limit: limitNow, finalTight: finalTight, limitOn: limitOn, instanceMap: instanceMap, deaths: function () { return deaths; }, mult: reviveMult, setDeaths: function (n) { deaths = n; applyCost(); }, active: active, onCd: onCd, applyCost: applyCost };

  if (typeof window.tick === 'function') {
    var oTick = window.tick;
    window.tick = function () {var __pi=__P.e(7203);try{
      try { return oTick.apply(this, arguments); } finally { try {
        resetIfMoved();
        if (limitOn()) scanDowns();
        applyCost();
      } catch (e) {} }
    }finally{__P.x(__pi)}};
  }

  // 復活卷軸張數 ×倍率：不夠就當作沒有卷軸；夠的話原本扣 1 張，之後補扣其餘
  var scrollCount = function () {var __pi=__P.e(7204);try{ var inv = player.inv || [], s = 0; for (var k = 0; k < inv.length; k++) { var i = inv[k]; if (i && i.id === 'scroll_revive') s = s + (i.cnt || 0); } return s; }finally{__P.x(__pi)}};   // 背包上千格、每 tick 會問好幾次：不用 reduce 閉包
  var takeScrolls = function (n) {var __pi=__P.e(7206);try{
    for (var i = 0; i < (player.inv || []).length && n > 0; i++) {
      var it = player.inv[i]; if (!it || it.id !== 'scroll_revive') continue;
      var t = Math.min(n, it.cnt || 0); it.cnt -= t; n -= t;
    }
    player.inv = player.inv.filter(function (i) {var __pi=__P.e(7205);try{ return !(i && i.id === 'scroll_revive' && !(i.cnt > 0)); }finally{__P.x(__pi)}});
  }finally{__P.x(__pi)}};
  var withScrolls = function (fn, opt) {var __pi=__P.e(7209);try{
    return function () {var __pi=__P.e(7208);try{
      if (opt && opt.cd && onCd()) {
        if (opt.say) clog('<span class="text-slate-400">死者之門已經關上：這場戰鬥倒下滿 ' + limitNow() + ' 次，不能再復活。</span>', 'system');
        return false;
      }
      if (!active()) return fn.apply(this, arguments);
      var need = reviveMult(), have = scrollCount(), hidden = [];
      if (have < need) { (player.inv || []).forEach(function (i) {var __pi=__P.e(7207);try{ if (i && i.id === 'scroll_revive') { i.id = '__afk_hidden_scroll'; hidden.push(i); } }finally{__P.x(__pi)}}); }
      var mp0 = player.mp, r;
      try { r = fn.apply(this, arguments); }
      finally { hidden.forEach(function (i) { i.id = 'scroll_revive'; }); }
      var used = hidden.length ? 0 : have - scrollCount();
      if (used > 0) takeScrolls(used * (need - 1));
      if (opt && opt.cd && (used > 0 || player.mp < mp0)) setCd();
      return r;
    }finally{__P.x(__pi)}};
  }finally{__P.x(__pi)}};
  if (typeof window.reviveMercenary === 'function') window.reviveMercenary = withScrolls(window.reviveMercenary, { cd: true, say: true });
  if (typeof window.tryAutoReviveMercScroll === 'function') window.tryAutoReviveMercScroll = withScrolls(window.tryAutoReviveMercScroll, { cd: true });
  if (typeof window.petRevive === 'function') window.petRevive = withScrolls(window.petRevive, { cd: true });
  if (typeof window.petsTick === 'function') {
    // ⚡ 11-12 效能：寵物只有「這一 tick 開始時已經倒地」才可能吃復活卷軸；沒有倒地的寵物就不用前後各掃一次上千格背包
    var oPT = window.petsTick, wPT = withScrolls(oPT);
    window.petsTick = function () {var __pi=__P.e(7210);try{
      var outs = []; try { outs = (typeof petsOutList === 'function' ? petsOutList() : []) || []; } catch (e) { return wPT.apply(this, arguments); }
      for (var i = 0; i < outs.length; i++) if (outs[i] && outs[i]._downed) return wPT.apply(this, arguments);
      return oPT.apply(this, arguments);
    }finally{__P.x(__pi)}};
  }

  // 100 次起：召喚術等也算復活，冷卻中不能施放
  ['castSkillInner', 'manualCast'].forEach(function (fnName) {var __pi=__P.e(7212);try{
    var o = window[fnName]; if (typeof o !== 'function') return;
    window[fnName] = function (skId) {var __pi=__P.e(7211);try{
      if (REVIVE_SK[skId] && skId !== 'sk_resurrection' && onCd()) return false;
      var mp0 = player.mp, r = o.apply(this, arguments);
      if (active() && REVIVE_SK[skId] && skId !== 'sk_resurrection' && player.mp < mp0) setCd();
      return r;
    }finally{__P.x(__pi)}};
  }finally{__P.x(__pi)}});

  // 復活卷軸：HP 100%，吸走當前 MP 10%（你與傭兵）
  if (typeof window.reviveInPlace === 'function') {
    var oRIP = window.reviveInPlace;
    window.reviveInPlace = function () {var __pi=__P.e(7213);try{
      var wasDead = player.dead, sc0 = scrollCount(), mp0 = player.mp;
      // 你自己的返生術：只吃技能 ×2，不吃復活倍率
      var rk = DB.skills.sk_resurrection, keep = rk && rk.mp, r;
      if (rk && applied && base && base.sk_resurrection) rk.mp = base.sk_resurrection.mp * 2;
      try { r = oRIP.apply(this, arguments); } finally { if (rk && keep != null) rk.mp = keep; }
      try {
        if (active() && wasDead && !player.dead && scrollCount() < sc0) {
          player.hp = player.mhp; var d = Math.floor((player.mp || 0) * 0.1); player.mp -= d;
          clog('<span class="text-yellow-300">卷軸燃盡，生命重新灌滿——夢魘取走了 ' + d + ' MP 作為代價。</span>', 'heal');
          try { updateUI(); } catch (e) {}
        }
      } catch (e) {}
      return r;
    }finally{__P.x(__pi)}};
  }
  if (typeof window._reviveAllyDone === 'function') {
    var oRAD = window._reviveAllyDone;
    window._reviveAllyDone = function (ally, via) {var __pi=__P.e(7214);try{
      // 2026-11-03：同一拍倒下又被救起（巨靈的承諾耳環跳過冷卻）時，每拍結束的掃描看不到 → 復活這一刻補算一次倒下
      try { if (ally && limitOn() && seen && !seen.has(ally)) countDeath(); if (ally && seen) seen.delete(ally); } catch (e) {}
      var r = oRAD.apply(this, arguments);
      try {
        if (active() && ally && String(via || '').indexOf('復活卷軸') >= 0) {
          ally.curHp = ally.mhp || ally.curHp; var d = Math.floor((ally.mp || 0) * 0.1); ally.mp -= d;
        }
      } catch (e) {}
      return r;
    }finally{__P.x(__pi)}};
  }

  // ── 三、寵物 MP 恢復吃你的面板 ──
  var petHooked = false;
  var petRegenHook = function () {var __pi=__P.e(7216);try{
    if (petHooked || typeof window.petDerive !== 'function') return;
    petHooked = true;
    var oPD = window.petDerive;
    window.petDerive = function (p) {var __pi=__P.e(7215);try{
      var d = oPD.apply(this, arguments);
      try {
        if (d && p && typeof PET_BOOK !== 'undefined' && PET_BOOK[p.form]) {
          var own = PET_BOOK[p.form].mpReg || 0, mine = Math.floor(Number(player && player.d && player.d.mpR) || 0);
          if (mine > own) d.mpRegBonus = (d.mpRegBonus || 0) + (mine - own);
        }
      } catch (e) {}
      return d;
    }finally{__P.x(__pi)}};
  }finally{__P.x(__pi)}};
  petRegenHook(); setTimeout(petRegenHook, 0);


  // ── 反射傷害歸給真正出手的人（玩家 2026-10-22 回報：傭兵打的也全反彈給玩家）──
  //   有些傭兵出手的路徑（借用玩家的施法／觸發函式）呼叫反射時沒帶傭兵 → 一律算到你頭上。
  //   傭兵回合中（核心 _dpsAllyTurn）反射沒指定對象時，改給正在行動的那名傭兵。
  var curAlly = null;
  if (typeof window.processAllyStatusTick === 'function') {
    var oPAS = window.processAllyStatusTick;
    window.processAllyStatusTick = function (ally) {var __pi=__P.e(7217);try{ curAlly = ally || null; return oPAS.apply(this, arguments); }finally{__P.x(__pi)}};
  }
  if (typeof window.reflectWallOnDamage === 'function') {
    var oRWD = window.reflectWallOnDamage;
    window.reflectWallOnDamage = function (mob, dmg, kind, ally) {var __pi=__P.e(7218);try{
      try {
        if (!ally && curAlly && !curAlly._downed && typeof _dpsAllyTurn !== 'undefined' && _dpsAllyTurn) {
          var a = Array.prototype.slice.call(arguments); a[3] = curAlly; return oRWD.apply(this, a);
        }
      } catch (e) {}
      return oRWD.apply(this, arguments);
    }finally{__P.x(__pi)}};
  }

  console.log('[AFK-dreamcost] 已啟用：席琳夢域鏡死亡詛咒、轉生夢域技能與復活代價、寵物 MP 恢復吃玩家面板');
}finally{__P.x(__pi)}})();
