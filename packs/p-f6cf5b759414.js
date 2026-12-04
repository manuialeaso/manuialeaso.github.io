/* 合併檔（發版時自動產生，原始檔在各自的 .js）：afk-cardregions.js, afk-riftrules.js, afk-clanadmin.js, afk-dmglabel.js, afk-explog.js, afk-hybrid.js, afk-relicmix.js, afk-statsrc.js, afk-tagcard-data.js */
;try{/*@ afk-cardregions.js */
/* ============================================================================
 * afk-cardregions.js — 怪物卡冊補上新地圖、新地區、新副本（Ping 11-17 04:19「用地區分就好」）
 *
 *   新地區自成一頁：佩特拉（8 張圖）。時光屋的怪都是各地原本就有卡的怪，不另開一頁。
 *   其他新圖照所在地區併進原本的頁：
 *     歐瑞＋雪壁營地 3 張、哈汀的時空、冰之女王的宮殿（單人）；肯特＋肯特地監 1～4 樓；燃柳＋妖魔城堡地監；
 *     風木＋風木城堡地監；拉斯塔巴德＋吉爾塔斯的祭壇；古魯丁＋炎之深淵、屍魂塔（單人）；說話之島＋幽靈船；
 *     亞丁＋謀叛者的低語、中央寺院（單人）；威頓＋火龍巢穴（單人）；傲慢之塔＋信念之塔 1～4 樓；奇岩＋破滅的奇岩地監 1～4 樓。
 *   夢域鏡、次元裂縫的副本（暗夢星迴、次元裂縫各副本、時空裂痕）用的都是原本就有卡的怪，頭目在王者卡冊，不另外加。
 *   保底：併進新怪之前已經達成的地區完成階，讀檔時記下來，不會因為多了新怪而掉（要升到更高階才需要新怪的卡）。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window;
  var ADD = {
    oren: ['snow_sanctum', 'snow_lava', 'snow_collapse', 'afk_hardin_time', 'afk_solo_ice'],
    kent: ['cd_kent_1', 'cd_kent_2', 'cd_kent_3', 'cd_kent_4'],
    burningwillow: ['cd_orc'],
    windwood: ['cd_windwood'],
    rastabad: ['afk_giltas_altar'],
    gludin: ['afk_flame_depth', 'afk_solo_soul'],
    talkingisland: ['afk_ghostship'],
    aden: ['afk_traitor_whisper', 'afk_solo_central'],
    witon: ['afk_solo_firedragon'],
    tower: ['afk_solo_belief1', 'afk_solo_belief2', 'afk_solo_belief3', 'afk_solo_belief4'],
    giran: ['afk_solo_ruin1', 'afk_solo_ruin2', 'afk_solo_ruin3', 'afk_solo_ruin4']
  };
  var NEW = [
    { key: 'petra', name: '佩特拉', stat: 'dr', vals: [1, 2, 3, 4, 5], maps: ['petra_baobab', 'petra_oasis', 'petra_canyon', 'petra_dry', 'petra_bandit', 'petra_nemesis', 'petra_ruins', 'petra_sandhell'] }
  ];
  var NAMES = {
    snow_sanctum: '古龍的聖地', snow_lava: '凝固的熔岩地帶', snow_collapse: '崩塌的雪壁', afk_hardin_time: '哈汀的時空', afk_solo_ice: '冰之女王的宮殿（單人）',
    cd_kent_1: '肯特地監1樓', cd_kent_2: '肯特地監2樓', cd_kent_3: '肯特地監3樓', cd_kent_4: '肯特地監4樓', cd_orc: '妖魔城堡地監（污濁之地）', cd_windwood: '風木城堡地監',
    afk_giltas_altar: '吉爾塔斯的祭壇', afk_flame_depth: '炎之深淵', afk_solo_soul: '屍魂塔（單人）', afk_ghostship: '幽靈船', afk_traitor_whisper: '謀叛者的低語',
    afk_solo_central: '中央寺院（單人）', afk_solo_firedragon: '火龍巢穴（單人）',
    afk_solo_belief1: '信念之塔1樓', afk_solo_belief2: '信念之塔2樓', afk_solo_belief3: '信念之塔3樓', afk_solo_belief4: '信念之塔4樓',
    afk_solo_ruin1: '破滅的奇岩地監1樓', afk_solo_ruin2: '破滅的奇岩地監2樓', afk_solo_ruin3: '破滅的奇岩地監3樓', afk_solo_ruin4: '破滅的奇岩地監4樓',
    petra_baobab: '猴麵包樹森林', petra_oasis: '佩特拉綠洲', petra_canyon: '砂之沙漠峽谷', petra_dry: '乾枯的沙漠地帶', petra_bandit: '盜賊團營地',
    petra_nemesis: '古代兵器涅默西斯駐紮地', petra_ruins: '廢墟都市入口', petra_sandhell: '沙地獄', time_room: '時光屋'
  };
  var ok = function () { try { return typeof CARD_REGIONS !== 'undefined' && typeof CARD_REGION_MOBS !== 'undefined' && typeof DB !== 'undefined'; } catch (e) { return false; } };
  // 併進新怪之前的名單（保底用）
  var OLD = null;
  var snapOld = function () { if (OLD || !ok()) return; OLD = {}; CARD_REGIONS.forEach(function (r) { OLD[r.key] = (CARD_REGION_MOBS[r.key] || []).slice(); }); };
  var done = {};
  var reg = function (rk, mk) {
    var tag = rk + '|' + mk; if (done[tag]) return false;
    var pool = DB.maps[mk]; if (!pool || !pool.length) return false;
    done[tag] = 1;
    var names = CARD_REGION_MOBS[rk] = CARD_REGION_MOBS[rk] || [], added = false;
    var one = function (mid, mob) {
      var nm = mob.n; if (!nm) return;
      if (names.indexOf(nm) < 0) { names.push(nm); added = true; }
      if (!CARD_MOB_INFO[nm]) {
        CARD_MOB_INFO[nm] = { id: mid, mob: mob };
        CARD_TIERS.forEach(function (ct) {
          DB.items[cardId(nm, ct.t)] = { n: nm + ' 的' + ct.sfx, type: 'misc', eff: 'card', cardTier: ct.t, cardMob: nm, c: ct.col, img: ct.img, p: ct.price, gachaWeight: ct.weight,
            d: '怪物卡片。使用以在卡片收集冊中登錄「' + nm + '」（' + ct.sfx + '效果）。' };
        });
      }
      (CARD_MOB_REGIONS[nm] = CARD_MOB_REGIONS[nm] || []); if (CARD_MOB_REGIONS[nm].indexOf(rk) < 0) CARD_MOB_REGIONS[nm].push(rk);
      (CARD_MOB_MAPS[nm] = CARD_MOB_MAPS[nm] || []); if (CARD_MOB_MAPS[nm].indexOf(mk) < 0) CARD_MOB_MAPS[nm].push(mk);
    };
    pool.forEach(function (mid) {
      var mob = DB.mobs[mid]; if (!mob || !mob.n || mob.race === '血盟' || mob.race === '建築') return;
      if (mob.boss) return;   // 頭目收在王者卡冊
      one(mid, mob);
      var seen = {}; seen[mid] = 1; var t = mob.transformTo;
      while (t && DB.mobs[t] && DB.mobs[t].n && !seen[t]) { seen[t] = 1; one(t, DB.mobs[t]); t = DB.mobs[t].transformTo; }
    });
    if (NAMES[mk] && typeof _CARD_MAP_NAMES !== 'undefined' && !_CARD_MAP_NAMES[mk]) _CARD_MAP_NAMES[mk] = NAMES[mk];
    if (added) names.sort(function (a, b) { return ((CARD_MOB_INFO[a].mob.lv) || 0) - ((CARD_MOB_INFO[b].mob.lv) || 0); });
    return added;
  };
  var ensure = function () {
    if (!ok()) return;
    snapOld();
    NEW.forEach(function (r) { if (!CARD_REGIONS.some(function (x) { return x.key === r.key; })) { CARD_REGIONS.push({ key: r.key, name: r.name, stat: r.stat, vals: r.vals, maps: r.maps.slice() }); } });
    Object.keys(ADD).forEach(function (rk) { ADD[rk].forEach(function (mk) { if (reg(rk, mk)) { var R = CARD_REGIONS.find(function (x) { return x.key === rk; }); if (R && Array.isArray(R.maps) && R.maps.indexOf(mk) < 0) R.maps.push(mk); } }); });
    NEW.forEach(function (r) { r.maps.forEach(function (mk) { reg(r.key, mk); }); });
  };
  // ── 保底：併進新怪前已經達成的完成階 ──
  // 用原本的完成階算法（含其他外掛加的更高階），只是把名單暫時換回併進新怪前的
  var keepFor = function (p, base) {
    if (!p || !OLD || !base) return null;
    var k = p.cardRegionKeep;
    if (!k || k.v !== 1 || k.who !== p) {
      if (!k || k.v !== 1) {
        k = { v: 1, t: {} };
        Object.keys(ADD).forEach(function (rk) {
          var cur = CARD_REGION_MOBS[rk]; if (!OLD[rk]) return;
          CARD_REGION_MOBS[rk] = OLD[rk];
          try { var t = Number(base(rk)) || 0; if (t > 0) k.t[rk] = t; } catch (e) {}
          CARD_REGION_MOBS[rk] = cur;
        });
        p.cardRegionKeep = k;
      }
      try { Object.defineProperty(k, 'who', { value: p, enumerable: false, configurable: true, writable: true }); } catch (e) {}
    }
    return k.t;
  };
  var wrapTier = function () {
    var o = W.cardRegionTier; if (typeof o !== 'function' || o.__afkCR) return;
    var f = function (key) {
      var v = o.apply(this, arguments);
      try { var p = typeof player !== 'undefined' ? player : null, t = keepFor(p, o); if (t && t[key] > v) v = t[key]; } catch (e) {}
      return v;
    };
    f.__afkCR = true; W.cardRegionTier = f;
    try { (0, eval)('cardRegionTier = window.cardRegionTier'); } catch (e) {}
  };
  ensure(); wrapTier();
  W.addEventListener('load', function () { ensure(); wrapTier(); setTimeout(ensure, 3000); });
  if (typeof W.loadGame === 'function') {
    var oLoad = W.loadGame;
    W.loadGame = function () { try { ensure(); } catch (e) {} var r = oLoad.apply(this, arguments); try { if (typeof cardRegionTier === 'function') cardRegionTier('oren'); } catch (e) {} return r; };
    try { (0, eval)('loadGame = window.loadGame'); } catch (e) {}
  }
  W.__afkCardRegions = { ensure: ensure, ADD: ADD, NEW: NEW };
  try { console.log('[AFK-cardregions] 已啟用：怪物卡冊補上新地區與副本'); } catch (e) {}
})();

}catch(e){try{console.error("[pack] afk-cardregions.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-riftrules.js */
/* ============================================================================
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
  'use strict';
  var W = window;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var N = function (x) { return Number(x) || 0; };
  var tk = function () { return (typeof state !== 'undefined' && state && state.ticks) || 0; };
  var rift = function () { try { return typeof W.__afkDimRiftOn === 'function' && !!W.__afkDimRiftOn(); } catch (e) { return false; } };
  var dream = function () { try { return !!(W.__afkDreamHell && W.__afkDreamHell.on && W.__afkDreamHell.on()); } catch (e) { return false; } };
  var CFG = {
    rift: { barrier: 0.15, death: 0.10, deathFast: 0.15, bossDr: 0.05, mobDeath: 0.05, mobShield: 0.10 },
    dream: { barrier: 0.10, death: 0.05, deathFast: 0.08, bossDr: 0.03, mobDeath: 0.03, mobShield: 0.05 }
  };
  // 11-17（Ping）：女神單人試煉（次元突破者）不套屏障／護盾／反噬
  var soloFb = function () { try { var F = W.__afkFinalBoss; return !!(F && F.mode && (F.mode() === 'solo' || F.mode() === 'practice') && typeof state !== 'undefined' && state._afkFinalSpawned); } catch (e) { return false; } };
  var mode = function () { var p = P(); if (!p || p.classicMode || soloFb()) return null; return rift() ? CFG.rift : dream() ? CFG.dream : null; };
  var enemy = function (m) { return !!(m && m.curHp != null && !m._isAlly && !m._allyName && m.race !== '建築' && m.race !== '血盟' && !m._dummy && !m.afkRaid); };   // 多人討伐的吞噬者不套
  var inTown = function () { try { return typeof mapState !== 'undefined' && /^town_/.test(String(mapState.current || '')); } catch (e) { return true; } };
  var log = function (h) { try { if (typeof logCombat === 'function' && !(typeof state !== 'undefined' && state.ff)) logCombat(h, 'enemy'); } catch (e) {} };
  // 地區等級：那張地圖一般怪的最高等級
  var LVC = {};
  var mapLv = function () {
    var k = String((typeof mapState !== 'undefined' && mapState.current) || ''); if (LVC[k] != null) return LVC[k];
    var pool = (typeof DB !== 'undefined' && DB.maps && DB.maps[k]) || [], mx = 0;
    pool.forEach(function (id) { var m = DB.mobs[id]; if (m && !m.boss) mx = Math.max(mx, N(m.lv)); });
    return (LVC[k] = mx);
  };
  var members = function () { var p = P(), out = []; if (!p) return out; if (!p.dead && p.hp > 0) out.push(p); GiranPartyView.combatAllies(p).forEach(function (a) { if (a && !a._downed && N(a.curHp) > 0) out.push(a); }); return out; };
  var hurtAll = function (pct) {
    var p = P(); members().forEach(function (x) {
      var mx = x === p ? N(p.mhp) : N(x.mhp), dmg = Math.floor(mx * pct * (typeof W.__afkRecoilMult === 'function' ? (N(W.__afkRecoilMult(x)) || 1) : 1));   // 標籤卡「怪物倒下時的反噬傷害 −%」
      if (!(dmg > 0)) return;
      if (x === p) p.hp = Math.max(1, N(p.hp) - dmg); else x.curHp = Math.max(1, N(x.curHp) - dmg);
    });
  };
  var shieldOf = function (m) { return N(m._rrShield); };
  // ── 11-20（Ping 選 B＋C）：小怪倒下的反噬改成「合併＋詛咒」——打得快不會被一路秒到 1 HP ──
  //   B：2 秒內倒下的小怪合成一次：第一隻 5%（夢域鏡 3%），之後每多一隻 +1%（+0.6%），一次最多 10%（6%）。
  //   C：合成後不直接扣，變成 5 秒的「臨終詛咒」平均扣完；疊在一起時每秒最多 3%（1.8%）。治療、吸血、回血都能抵。
  //   王倒下的反噬不變（單次事件）。RCV.v2 = false 會回到舊規則（每隻直接扣 5%／3%）。
  var RCV = { v2: true, win: 20, dur: 50,
    rift: { first: 0.05, inc: 0.01, cap: 0.10, dps: 0.03 },
    dream: { first: 0.03, inc: 0.006, cap: 0.06, dps: 0.018 },
    n: 0, until: 0, cur: [], layers: 0, stat: { kills: 0, hits: 0, pct: 0 } };
  var rcvCfg = function () { return rift() ? RCV.rift : RCV.dream; };
  // 11-20（Ping）：掛很久要變痛——每 1000 層，小怪的合併反噬與每秒上限 ×1.1（一層層往上加），最多 ×5（4 萬層）。
  //   以 Ping 的帳號（每秒約 5.7 隻）算，×5 時次元裂縫每秒最多 14.75%，約等於舊規則（每隻直接 5%）的一半。王倒下的反噬不乘。
  RCV.per = 1000; RCV.step = 0.1; RCV.maxMult = 5;
  var rcvMult = function () { return Math.min(RCV.maxMult, 1 + RCV.step * Math.floor(RCV.layers / RCV.per)); };
  var rcvKill = function () { if (!RCV.n) RCV.until = tk() + RCV.win; RCV.n++; RCV.layers++; RCV.stat.kills++; };
  // 狀態列「臨終詛咒 ×層數」：層數＝這趟（回村前）打倒的 70 等以上小怪數；正在扣血時顯示紅色，沒在扣時灰色
  (W.__afkStatusExtra = W.__afkStatusExtra || []).push(function () {
    if (!RCV.v2 || !RCV.layers || !mode()) return null;
    var t = tk(), c = rcvCfg(), sum = 0, last = 0;
    RCV.cur.forEach(function (e) { if (e.until > t) { sum += e.ps; last = Math.max(last, e.until); } });
    var mu = rcvMult(), ps = Math.min(c.dps * mu, sum), act = ps > 0;
    return { t: '臨終詛咒 ×' + RCV.layers.toLocaleString(), c: act ? 'text-rose-400' : 'text-slate-400',
      ti: '這一趟打倒的 70 等以上小怪會留下臨終詛咒（回村清除）。每 1000 層，小怪倒下的反噬 ×1.1，最多 ×5' + (mu > 1 ? '（目前 ×' + (Math.round(mu * 10) / 10) + '）' : '') + '。' + (act ? '現在每秒扣全隊最大 HP ' + (Math.round(ps * 1000) / 10) + '%，還剩 ' + Math.ceil((last - t) / 10) + ' 秒。' : '目前沒有在扣血。') };
  });
  var rcvTick = function () {
    if (!mode() || inTown()) { RCV.n = 0; RCV.cur.length = 0; RCV.layers = 0; return; }
    var t = tk(), c = rcvCfg();
    var mu = rcvMult();
    if (RCV.n && t >= RCV.until) { var pc = Math.min(c.cap, c.first + c.inc * (RCV.n - 1)) * mu; RCV.cur.push({ ps: pc * 10 / RCV.dur, until: t + RCV.dur }); RCV.n = 0; }
    if (!RCV.cur.length || t % 10) return;
    var sum = 0; RCV.cur = RCV.cur.filter(function (e) { if (e.until > t) { sum += e.ps; return true; } return false; });
    var d = Math.min(c.dps * mu, sum); if (d > 0) { hurtAll(d); RCV.stat.hits++; RCV.stat.pct += d; }
  };
  var bindRcv = function () { var X = W.__afkProc; if (X && X.on && !bindRcv.done) { X.on('tick', rcvTick); bindRcv.done = true; } };
  bindRcv(); W.addEventListener('load', function () { setTimeout(bindRcv, 200); });
  // ── 11-17（Ping）：戰鬥記錄「造成 0 點傷害」寫出原因（護盾吸收、免疫、幽影、沉眠之海）──
  //   擋下傷害的地方呼叫 __afkZeroMark(原因)；同一瞬間緊接著的「造成 0 點…傷害」記錄後面加上「（被擋下：原因）」。
  var ZW = { why: '', at: 0 };
  var zeroMark = W.__afkZeroMark = function (why) { ZW.why = String(why || ''); ZW.at = Date.now(); };
  var ZRX = /造成\s*((?:<[^>]*>)*)\s*0\s*((?:<\/[^>]*>)*)\s*點(魔法)?傷害/;
  if (typeof W.logCombat === 'function' && !W.logCombat.__afkZero) {
    var oLC = W.logCombat;
    var fLC = function (msg) {
      try {
        if (ZW.why && typeof msg === 'string' && Date.now() - ZW.at <= 30 && ZRX.test(msg)) {
          var a = Array.prototype.slice.call(arguments);
          a[0] = msg.replace(ZRX, function (all) { return all + '<span style="color:#93c5fd">（被擋下：' + ZW.why.replace(/[<>&]/g, '') + '）</span>'; });
          return oLC.apply(this, a);
        }
      } catch (e) {}
      return oLC.apply(this, arguments);
    };
    fLC.__afkZero = true; W.logCombat = fLC;
    try { (0, eval)('logCombat = window.logCombat'); } catch (e) {}
  }
  // ── 出場與 1 分鐘補盾 ──
  var scan = function () {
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
  };
  if (typeof W.tick === 'function') {
    var oTick = W.tick;
    W.tick = function () { var t0 = tk(), r = oTick.apply(this, arguments); try { if (tk() !== t0) scan(); } catch (e) {} return r; };
  }
  if (typeof W.spawnMob === 'function') {
    var oSpawn = W.spawnMob;
    W.spawnMob = function () { var r = oSpawn.apply(this, arguments); try { scan(); } catch (e) {} return r; };
    try { (0, eval)('spawnMob = window.spawnMob'); } catch (e) {}
  }
  // ── 打到怪：王先減 5%／3%，再被護盾吸收 ──
  var hookDmg = function () {
    var C = W.AFK_CARD_COMBAT; if (!C || typeof C.damage !== 'function' || C.damage.__afkRR || C.__hkRR) return;   // 只包一次（11-17 修：之前 load 後會被重複包好幾層）
    var o = C.damage;
    var f = function (actor, target, amount, opt) {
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
    };
    f.__afkRR = true; C.damage = f; C.__hkRR = true;
  };
  hookDmg(); W.addEventListener('load', function () { hookDmg(); setTimeout(hookDmg, 2000); });
  // ── 倒下時的傷害 ──
  if (typeof W.killMob === 'function') {
    var oKill = W.killMob;
    W.killMob = function (idx) {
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
    };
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
    brk: function (m) { var o = m && m._svBrk, t = tk(), n = 0; if (!o) return 0; for (var k in o) if (o[k] > t) n += 0.20; return Math.min(0.5, n); },
    pen: function (m) { return !!(m && (m._svPen || 0) > tk()); },
    addBrk: function (m, src) { if (!m || m._dead) return; (m._svBrk = m._svBrk || {})[src] = tk() + 80; },
    addPen: function (m) { if (!m || m._dead) return; m._svPen = tk() + 50; }
  };
  var skKey = function (sk) { if (typeof sk === 'string') return sk; if (!sk || typeof DB === 'undefined') return ''; if (sk.id && DB.skills[sk.id] === sk) return sk.id; for (var k in BRK_SK) if (DB.skills[k] === sk) return k; for (var j in PEN_SK) if (DB.skills[j] === sk) return j; return ''; };
  var curTarget = function () { try { var m = mapState.mobs[mapState.targetIdx]; return m && !m._dead && m.curHp > 0 ? m : null; } catch (e) { return null; } };
  var onCast = function (sk) { var k = skKey(sk); if (!k || !(BRK_SK[k] || PEN_SK[k])) return; var m = curTarget(); if (!m) return; if (BRK_SK[k]) SV.addBrk(m, k); if (PEN_SK[k]) SV.addPen(m); };
  var wrapCast = function (name, idx) {
    var o = W[name]; if (typeof o !== 'function' || o.__afkSV) return;
    var f = function () { var r = o.apply(this, arguments); try { if (r !== false && r != null && r !== 0) onCast(arguments[idx]); } catch (e) {} return r; };
    f.__afkSV = true; W[name] = f; try { (0, eval)(name + ' = window.' + name); } catch (e) {}
  };
  wrapCast('castSkill', 0); ['allyCastMagic', 'allyCastNonDamage', 'allyCastPhysicalSkill', 'allyCastCrush', 'allyCastFixedStatus'].forEach(function (n) { wrapCast(n, 1); });
  var party = function (a) { var p = P(); return !!(a && p && (a === p || (p.allies || []).indexOf(a) >= 0)); };
  var preciseOn = function () { var p = P(); if (!p) return false; if (p.buffs && (p.buffs.sk_royal_precise || 0) > 0) return true; return GiranPartyView.combatAllies(p).some(function (a) { return a && a.buffs && (a.buffs.sk_royal_precise || 0) > 0; }); };
  var wpnOf = function (a) { var w = a && a.eq && (a.eq.wpn || a.eq.weapon); return w && typeof DB !== 'undefined' ? DB.items[w.id] && { id: w.id, d: DB.items[w.id] } : null; };
  var bluntRelic = function (w) { if (!w || !w.d.relic) return false; try { return (getWeaponTags(w.id) || []).some(function (t) { return /鈍器/.test(t); }); } catch (e) { return false; } };
  var penRelic = function (w) { return !!(w && w.d.relic && (w.d.eff === 'pierce' || w.d.alsoPierce || w.d.ignHardSkin)); };
  var petSrc = function () { try { return typeof _combatSrc !== 'undefined' && _combatSrc === 'pet'; } catch (e) { return false; } };
  var petCasting = false;
  var onHit = function (actor, target, opt) {
    if (!enemy(target) || !party(actor)) return;
    if (preciseOn()) SV.addPen(target);
    if (petSrc()) { if (petCasting) SV.addPen(target); return; }   // 寵物：技能追加的攻擊（撕咬、勾爪等）→ 穿透；不吃主人的武器
    var k = opt && opt.kind; if (k !== 'melee' && k !== 'ranged') return;
    var w = wpnOf(actor); if (!w) return;
    if (penRelic(w)) SV.addPen(target);
    if (bluntRelic(w) && Math.random() < 0.20) SV.addBrk(target, 'blunt');
  };
  // 11-18（Ping）：寵物也會觸發——弱化術、疾病類技能成功 → 碎盾（寵物來源 +20%，8 秒）；技能追加的攻擊 → 穿透 5 秒
  if (typeof W.petCastSkill === 'function' && !W.petCastSkill.__afkSV) {
    var oPet = W.petCastSkill;
    var fPet = function (p, d, target) {
      var st = target && target.st, w0 = st ? Number(st.weaken) || 0 : 0, d0 = st ? Number(st.disease) || 0 : 0, r;
      petCasting = true;
      try { r = oPet.apply(this, arguments); } finally { petCasting = false; }
      try { var s1 = target && target.st; if (s1 && enemy(target) && ((Number(s1.weaken) || 0) > w0 || (Number(s1.disease) || 0) > d0)) SV.addBrk(target, 'pet'); } catch (e) {}
      return r;
    };
    fPet.__afkSV = true; W.petCastSkill = fPet; try { (0, eval)('petCastSkill = window.petCastSkill'); } catch (e) {}
  }
  W.__afkShieldVuln = { SV: SV, BRK_SK: BRK_SK, PEN_SK: PEN_SK, onHit: onHit };

  // ── 11-17（Ping）：怪物血條下方顯示護盾（藍條＋剩餘量），被打時數字往下掉 ──
  var fmtK = function (n) { n = Math.ceil(n); return n >= 1e8 ? (Math.round(n / 1e7) / 10) + '億' : n >= 1e4 ? (Math.round(n / 1e3) / 10) + '萬' : n.toLocaleString(); };
  var paintShields = function () {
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
  };
  if (typeof W._renderMobsImpl === 'function') {
    var oRM = W._renderMobsImpl;
    W._renderMobsImpl = function () { var r = oRM.apply(this, arguments); try { paintShields(); } catch (e) {} return r; };
    try { (0, eval)('_renderMobsImpl = window._renderMobsImpl'); } catch (e) {}
  }
  setInterval(function () { try { if (mode()) paintShields(); } catch (e) {} }, 500);   // 傷害不一定會重畫怪物，半秒補一次數字
  W.__afkRiftRules = { CFG: CFG, mode: mode, mapLv: mapLv, RCV: RCV };
  try { console.log('[AFK-riftrules] 已啟用：次元裂縫／夢域鏡的王屏障、死亡反噬、王減傷、70 等以上小怪'); } catch (e) {}
})();

}catch(e){try{console.error("[pack] afk-riftrules.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-clanadmin.js */
/* ============================================================================
 * afk-clanadmin.js — 盟主讓位、解散血盟（Ping 11-17）
 *
 *   血盟頁面（自己是盟主時）多兩個按鈕：
 *     ‧讓位：把盟主交給同模式（一般／經典）下自己的另一個王族角色，免費。
 *     ‧解散血盟：確認兩次後，刪掉這個模式的血盟（名字、陣營、城堡、成員貢獻、血盟增益）。
 *       血盟等級（全模式共用的血盟經驗）保留；解散後可以重新花 30,000 金幣創盟。
 *   原本「血盟不會解散」的說明一併拿掉。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var esc = function (s) { return typeof clanEsc === 'function' ? clanEsc(s) : String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var after = function () {
    if (typeof SAVE_SLOT_MAX !== 'undefined' && typeof _clanScanCache !== 'undefined') try { _clanScanCache.at = 0; } catch (e) {}
    try { clanSyncCurrentPlayer(); } catch (e) {}
    if (typeof saveGame === 'function') saveGame();
    if (typeof updateUI === 'function') updateUI();
    try { renderClanTab(); } catch (e) {}
  };
  var heirs = function (p) {
    var me = clanRoleId(p);
    return clanScanRoles(clanModeKey(p)).filter(function (r) { return r.id !== me && r.player && r.player.cls === 'royal'; });
  };
  W.afkClanTransfer = function () {
    var p = P(); if (!p || !clanIsLeaderRole(p)) { alert('只有盟主可以讓位。'); return; }
    var sel = document.getElementById('afk-clan-heir'); var id = sel ? sel.value : '';
    var r = heirs(p).filter(function (x) { return x.id === id; })[0];
    if (!r) { alert('請選擇要接任的王族角色。'); return; }
    if (!confirm('把盟主讓給「' + (r.player.name || '王族') + '」？\n讓位後你仍是血盟成員。')) return;
    var mode = clanModeKey(p), me = clanRoleId(p);
    var res = _clanWithLock(function (st) {
      var info = st.modes[mode]; if (!info) return { commit: false, error: '你尚未加入血盟。' };
      if (info.leaderId !== me) return { commit: false, error: '你已經不是盟主了。' };
      info.leaderId = r.id;
      if (!st.members[r.id]) st.members[r.id] = { mode: mode, contribution: 0, buffOn: false, buffAt: 0 };
      return {};
    });
    if (!res.ok) { alert(res.error || '讓位失敗。'); return; }
    if (typeof logSys === 'function') logSys('<span class="text-amber-300 font-bold">盟主已讓給「' + esc(r.player.name || '王族') + '」。</span>');
    after();
  };
  W.afkClanDisband = function () {
    var p = P(); if (!p || !clanIsLeaderRole(p)) { alert('只有盟主可以解散血盟。'); return; }
    var info = clanGetModeInfo(p); if (!info) return;
    if (!confirm('確定要解散血盟「' + info.name + '」？\n血盟名字、陣營、城堡、所有成員的貢獻與血盟增益都會清除（血盟等級保留）。')) return;
    var typed = prompt('再確認一次：請輸入血盟名字「' + info.name + '」才會解散。');
    if (typed == null) return;
    if (String(typed).trim() !== info.name) { alert('名字不符，沒有解散。'); return; }
    var mode = clanModeKey(p), me = clanRoleId(p);
    var res = _clanWithLock(function (st) {
      var cur = st.modes[mode]; if (!cur) return { commit: false, error: '血盟已不存在。' };
      if (cur.leaderId !== me) return { commit: false, error: '你已經不是盟主了。' };
      st.modes[mode] = null;
      Object.keys(st.members).forEach(function (id) { if (st.members[id] && st.members[id].mode === mode) delete st.members[id]; });
      return {};
    });
    if (!res.ok) { alert(res.error || '解散失敗。'); return; }
    p.bloodPledge = null; p.clanName = null;
    if (typeof logSys === 'function') logSys('<span class="text-red-300 font-bold">血盟「' + esc(info.name) + '」已解散。</span>');
    after();
  };
  var paint = function () {
    var p = P(), div = document.getElementById('tab-clan'); if (!p || !div) return;
    try {
      var walker = document.createTreeWalker(div, NodeFilter.SHOW_TEXT), n;
      while ((n = walker.nextNode())) if (n.nodeValue.indexOf('・血盟不會解散') >= 0) n.nodeValue = n.nodeValue.replace('・血盟不會解散', '');
    } catch (e) {}
    if (div.querySelector('.afk-clan-admin') || !clanGetModeInfo(p) || !clanIsLeaderRole(p)) return;
    var hs = heirs(p);
    var box = document.createElement('div');
    box.className = 'afk-clan-admin border-t border-slate-700 pt-3';
    box.innerHTML = '<div class="text-slate-100 font-bold mb-2">盟主管理</div>'
      + '<div class="flex gap-2 mb-2">'
      + (hs.length ? '<select id="afk-clan-heir" class="min-w-0 flex-1 bg-slate-900 border border-slate-600 text-white px-2 py-2 rounded">' + hs.map(function (r) { return '<option value="' + esc(r.id) + '">' + esc(r.player.name || '王族') + '（Lv' + (r.player.lv || 1) + '）</option>'; }).join('') + '</select>'
        + '<button class="btn px-3 py-2 font-bold bg-amber-800 border-amber-500 text-amber-100" onclick="afkClanTransfer()">讓位</button>'
        : '<div class="flex-1 text-slate-400 text-sm py-2">同模式下沒有其他王族角色可以接任。</div>')
      + '</div>'
      + '<button class="btn w-full py-2 font-bold bg-red-950 border-red-700 text-red-200" onclick="afkClanDisband()">解散血盟</button>'
      + '<div class="text-xs text-slate-400 mt-2">讓位免費。解散會清除血盟名字、陣營、城堡、成員貢獻與增益；血盟等級保留，之後可以重新創盟。</div>';
    var inp = document.getElementById('clan-rename-input');
    var anchor = inp && inp.closest('.border-t');
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(box, anchor.nextSibling); else (div.firstElementChild || div).appendChild(box);
  };
  var hook = function () {
    if (typeof W.renderClanTab !== 'function' || W.renderClanTab.__afkAdmin) return;
    var o = W.renderClanTab;
    var f = function () { var v = o.apply(this, arguments); try { paint(); } catch (e) {} return v; };
    f.__afkAdmin = true; W.renderClanTab = f;
  };
  hook(); W.addEventListener('load', hook);
})();

}catch(e){try{console.error("[pack] afk-clanadmin.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-dmglabel.js */
/* ============================================================================
 * afk-dmglabel.js — 增傷效果的種類標示（Ping 11-17 20:49「開始製作」）
 *
 *   裝備、遺物、卡片、魔法娃娃的說明裡，提升傷害的字樣前面加上種類：
 *     〔近戰〕近距離傷害、近距離爆擊傷害
 *     〔遠程〕遠距離傷害、遠距離爆擊傷害
 *     〔魔法〕魔法傷害、攻擊魔法造成的傷害、額外魔法點數、魔法爆擊傷害
 *     〔屬性〕火／水／風／地屬性傷害、屬性傷害
 *     〔通用〕額外傷害（近戰、遠程、魔法都吃）、造成的傷害、對頭目傷害、最終傷害、爆擊傷害
 *   「受到的…傷害」「傷害減免」「反彈」「吸收」這類防禦字樣不標。
 *   作法：包 buildItemDescHTML（全遊戲的物品說明都走它：背包、裝備欄、倉庫、黑市、圖鑑、百科），
 *   只改標籤以外的文字，不動數值、不改資料。技能、光環：遊戲的浮動說明框（.game-tooltip）內容一變就補標；百科的能力名稱表一起標。
 *   標籤卡（卡片鑲嵌）之後跟卡片系統一起做。外掛開關 dmglabel。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'dmglabel', name: '增傷種類標示', group: '介面', desc: '物品說明裡提升傷害的字樣前面標上〔近戰〕〔遠程〕〔魔法〕〔屬性〕〔通用〕' });
  if (T && !T.enabled('dmglabel')) return;

  var RX = /(近\/遠\/魔法爆擊傷害|近距離爆擊傷害|近距離傷害|近戰傷害|遠距離爆擊傷害|遠距離傷害|遠程傷害|攻擊魔法造成的傷害|魔法爆擊傷害|魔法傷害|法術傷害|額外魔法點數|[火水風地]屬性(?:魔法)?傷害|屬性傷害|額外傷害|最終傷害|所有傷害|對頭目(?:造成的)?傷害|造成的傷害|爆擊傷害)(?!減免|抗性|吸收)/g;
  var NO = /受到|減免|承受|反彈|吸收|抵銷|免疫|敵人|怪物|對你|不受|不吃|不算|無視/;
  var KIND = function (w) {
    if (/^近\/遠/.test(w)) return 'all';
    if (/^近/.test(w)) return 'melee';
    if (/^遠/.test(w)) return 'ranged';
    if (/^[火水風地]屬性|^屬性/.test(w)) return 'ele';
    if (/魔法|法術/.test(w)) return 'magic';
    return 'all';
  };
  var NAME = { melee: '近戰', ranged: '遠程', magic: '魔法', ele: '屬性', all: '通用' };
  var tagText = function (s, html) {
    return s.replace(RX, function (w, _g, off, str) {
      var pre = str.slice(Math.max(0, off - 8), off);
      if (/〕\s*$/.test(pre) || NO.test(pre)) return w;
      if (/^\s*(?:[−\-－]|歸零|減半|魔法|影響|的傷害)/.test(str.slice(off + w.length, off + w.length + 4))) return w;   // 降低傷害的不標
      var k = KIND(w);
      return (html ? '<span class="afk-dl afk-dl-' + k + '">〔' + NAME[k] + '〕</span>' : '〔' + NAME[k] + '〕') + w;
    });
  };
  // HTML：只改標籤之外的文字（屬性值、title 不動）
  var tagHtml = function (h) {
    if (!h || typeof h !== 'string' || h.indexOf('傷害') < 0 && h.indexOf('魔法點數') < 0) return h;
    return h.replace(/(<[^>]*>)|([^<]+)/g, function (all, tag, txt, off, str) {
      if (tag) return tag;
      if (/〕<\/span>$/.test(str.slice(Math.max(0, off - 8), off))) return txt.charAt(0) + tagText(txt.slice(1), true);   // 已標過（被包了兩層時）
      return tagText(txt, true);
    });
  };
  var css = function () {
    if (document.getElementById('afk-dl-css')) return;
    var s = document.createElement('style'); s.id = 'afk-dl-css';
    s.textContent = '.afk-dl{font-size:.85em;font-weight:700;letter-spacing:0}.afk-dl-melee{color:#fb923c}.afk-dl-ranged{color:#4ade80}.afk-dl-magic{color:#a78bfa}.afk-dl-ele{color:#fbbf24}.afk-dl-all{color:#cbd5e1}';
    (document.head || document.documentElement).appendChild(s);
  };
  try { css(); } catch (e) {}
  var hook = function () {
    var o = W.buildItemDescHTML; if (typeof o !== 'function' || o.__afkDL || o.__afkDLin) return;
    var f = function () { var r = o.apply(this, arguments); try { return tagHtml(r); } catch (e) { return r; } };
    f.__afkDL = true; W.buildItemDescHTML = f;
    try { (0, eval)('buildItemDescHTML = window.buildItemDescHTML'); } catch (e) {}
  };
  hook(); try { W.addEventListener('load', function () { hook(); setTimeout(hook, 2000); }); } catch (e) {}
  // 11-17（Ping）：技能、光環的說明也標——遊戲的浮動說明框（技能頁滑鼠移上去那個）內容一變就補上標籤
  var SEL = '.game-tooltip,#pandora-tooltip';
  var watched = typeof WeakSet === 'function' ? new WeakSet() : null;
  var fix = function (el) { try { var h = el.innerHTML, n = tagHtml(h); if (n !== h) el.innerHTML = n; } catch (e) {} };
  var watch = function () {
    if (!watched || typeof MutationObserver !== 'function') return;
    document.querySelectorAll(SEL).forEach(function (el) {
      if (watched.has(el)) return; watched.add(el);
      var busy = false, mo = new MutationObserver(function () { if (busy) return; busy = true; fix(el); busy = false; mo.takeRecords(); });
      mo.observe(el, { childList: true, subtree: true, characterData: true });
      fix(el);
    });
  };
  setInterval(watch, 1500);
  W.__afkDmgLabel = { text: function (s) { return tagText(String(s == null ? '' : s), false); }, html: tagHtml, NAME: NAME };
})();

}catch(e){try{console.error("[pack] afk-dmglabel.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-explog.js */
/* ============================================================================
 * afk-explog.js — 經驗日誌（Ping 11-17 22:39：先做給我看，再決定上線）
 *
 *   戰鬥日誌／系統日誌旁邊多一個「經驗日誌」分頁：每打倒一隻怪記一行
 *     「你獲得了經驗值 354。下次升級還差 12,345 經驗。」
 *   升級時另外記一行。一轉 Lv100 以後的巔峰經驗也一起顯示（離下一級巔峰還差多少）。
 *   外掛開關 explog（設定裡可以關掉，關掉就整個分頁不出現）。打太快（快轉／補跑）也照記不漏，先排隊再一次寫進畫面，最多留 200 行。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'explog', name: '經驗日誌分頁', group: '介面', desc: '戰鬥日誌、系統日誌旁邊多一個「經驗日誌」分頁：每次打倒怪物顯示得到多少經驗、離下次升級還差多少' });
  if (T && !T.enabled('explog')) return;
  var MAX = 200;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var N = function (v) { v = Number(v); return isFinite(v) ? v : 0; };
  // 11-21 效能：toLocaleString 很慢（補跑每隻怪都會叫），改成自己加千分位（結果一樣）
  var fmt = function (n) { return String(Math.max(0, Math.floor(Number(n) || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, ','); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var cap = function (p) { try { return typeof W.__afkLvCap === 'function' ? W.__afkLvCap(p) : 100; } catch (e) { return 100; } };
  var req = function (lv) { try { return typeof getExpReq === 'function' ? Number(getExpReq(lv)) || 0 : 0; } catch (e) { return 0; } };
  var on = false;   // 目前是否在經驗分頁
  // 巔峰（一轉 Lv100 以後另外累積的經驗）
  var pcost = function (p, lv) { try { var C = W.LineageGrowthCore; return C.xpCost(Number(p.rebirth) || 0, req(100), lv); } catch (e) { return 0; } };
  var par = function (p) {
    try {
      var G = W.LineageGrowth, C = W.LineageGrowthCore; if (!p || !G || !C) return null;
      var g = G.read(p); if (!g || !g.paragon) return null;
      var lv = Number(g.paragon.level) || 0, mx = lv >= C.PMAX;
      return { lv: lv, xp: Number(g.paragon.xp) || 0, cost: mx ? 0 : pcost(p, lv + 1), max: mx };
    } catch (e) { return null; }
  };

  // ── 畫面：分頁按鈕＋日誌框 ──
  var mount = function () {
    if (document.getElementById('logtab-btn-exp')) return true;
    var bs = document.getElementById('logtab-btn-sys'), sl = document.getElementById('sys-log');
    if (!bs || !sl) return false;
    var b = document.createElement('button');
    b.id = 'logtab-btn-exp'; b.type = 'button'; b.className = 'logtab-btn'; b.textContent = '經驗日誌';
    b.addEventListener('click', function () { show(true); });
    bs.parentNode.insertBefore(b, bs.nextSibling);
    var box = document.createElement('div');
    box.id = 'exp-log'; box.className = 'hidden flex-1 p-4 overflow-y-auto log-bg rounded-b-xl shadow-inner text-base';
    sl.parentNode.insertBefore(box, sl.nextSibling);
    return true;
  };
  var show = function (yes) {
    if (!mount()) return;
    on = !!yes;
    var box = document.getElementById('exp-log'), b = document.getElementById('logtab-btn-exp');
    if (on) {
      try { W.switchLogTab('combat'); } catch (e) {}
      on = true;
      ['combat-log', 'sys-log', 'combat-log-unlock', 'sys-log-unlock'].forEach(function (id) { var e = document.getElementById(id); if (e) e.classList.add('hidden'); });
      var pills = document.getElementById('combat-filter-pills'); if (pills) pills.classList.add('hidden');
      ['logtab-btn-combat', 'logtab-btn-sys'].forEach(function (id) { var e = document.getElementById(id); if (e) e.classList.remove('logtab-on'); });
      box.classList.remove('hidden'); b.classList.add('logtab-on'); document.body.classList.add('afk-explog-on');
      box.scrollTop = box.scrollHeight;
    } else {
      box.classList.add('hidden'); b.classList.remove('logtab-on'); document.body.classList.remove('afk-explog-on');
    }
  };
  if (typeof W.switchLogTab === 'function') {
    var oSw = W.switchLogTab;
    W.switchLogTab = function () { if (on) { on = false; var box = document.getElementById('exp-log'), b = document.getElementById('logtab-btn-exp'); if (box) box.classList.add('hidden'); if (b) b.classList.remove('logtab-on'); document.body.classList.remove('afk-explog-on'); } return oSw.apply(this, arguments); };
    try { (0, eval)('switchLogTab = window.switchLogTab'); } catch (e) {}
  }
  // 11-18（Ping）：打太快時不能漏——補跑／前景跟不上（state.ff）也照記，先放佇列，下一個空檔一次寫進畫面（只留最後 MAX 行）
  var Q = [], flushT = 0;
  var flush = function () {
    flushT = 0;
    if (!Q.length || !mount()) { if (Q.length) flushT = setTimeout(flush, 1000); return; }
    var box = document.getElementById('exp-log');
    var atBottom = on && box.scrollHeight - box.scrollTop - box.clientHeight < 40;
    var list = Q.splice(0, Q.length);
    if (list.length > MAX) list = list.slice(-MAX);
    box.insertAdjacentHTML('beforeend', list.join(''));
    while (box.children.length > MAX) box.removeChild(box.firstChild);
    if (atBottom) box.scrollTop = box.scrollHeight;
  };
  var add = function (html) {
    var row = '<div class="log-entry text-slate-100">' + html + '</div>';
    Q.push(W.GiranJournal ? W.GiranJournal.markup('exp-log',row) : row);
    if (Q.length > MAX * 2) Q.splice(0, Q.length - MAX);
    if (!flushT) flushT = setTimeout(flush, 120);
  };

  // ── 記錄：包 killMob，比對打倒前後的等級與經驗 ──
  if (typeof W.killMob === 'function') {
    var oKill = W.killMob;
    W.killMob = function (idx) {
      var p = P(), m = null, wasDead = false, lv0 = 0, ex0 = 0, pg0 = par(p);
      try { m = mapState.mobs[idx]; wasDead = m && m._dead; if (p) { lv0 = Number(p.lv) || 1; ex0 = Number(p.exp) || 0; } } catch (e) {}
      var r = oKill.apply(this, arguments);
      try {
        if (!p || p !== P() || !m || wasDead || !m._dead) return r;
        var lv1 = Number(p.lv) || 1, ex1 = Number(p.exp) || 0, gain;
        if (lv1 === lv0) gain = ex1 - ex0;
        else { gain = Math.max(0, req(lv0) - ex0); for (var l = lv0 + 1; l < lv1; l++) gain += req(l); gain += ex1; }
        var name = esc(m.n || '怪物'), atCap = lv1 >= cap(p), need = req(lv1) - ex1, pg1 = par(p);
        var pgain = 0;
        if (pg0 && pg1) { if (pg1.lv === pg0.lv) pgain = pg1.xp - pg0.xp; else { pgain = Math.max(0, pg0.cost - pg0.xp) + pg1.xp; for (var q = pg0.lv + 1; q < pg1.lv; q++) pgain += pcost(p, q + 1); } }
        if (!(gain > 0) && !(pgain > 0)) {
          // 11-18（Ping）：滿等（巔峰也滿或沒開）也要顯示：給這隻怪的經驗（參考值）
          if (!atCap) return r;
          var ref = 0;
          try { ref = Math.floor(N(m.exp) * (1 + (typeof partyExpBonusPct === 'function' ? N(partyExpBonusPct()) : 0) / 100) * (1 + (typeof dollFieldVal === 'function' ? N(dollFieldVal('expBonus')) : 0) / 100)); } catch (e) {}
          if (!(ref > 0)) return r;
          add('擊殺 <span class="text-amber-100">' + name + '</span>　經驗參考值 <b class="text-amber-200">' + fmt(ref) + '</b>' + '<br><span class="text-slate-400">已滿等（Lv.' + lv1 + '）' + (pg1 && pg1.max ? '，巔峰也已滿' : '') + '</span>');
          return r;
        }
        // 格式（Ping 11-17 22:44）：擊殺 怪物名稱　獲得經驗 xxxx ／ 下次升級所需 yyyy！
        var line = '擊殺 <span class="text-amber-100">' + name + '</span>';
        if (gain > 0) line += '　獲得經驗 <b class="text-amber-200">' + fmt(gain) + '</b>';
        if (pgain > 0) line += '　' + (gain > 0 ? '巔峰經驗' : '獲得巔峰經驗') + ' <b class="text-fuchsia-200">' + fmt(pgain) + '</b>';
        if (gain > 0 && !atCap) line += '<br><span class="text-sky-300">下次升級所需 ' + fmt(need) + '！</span>';
        else if (pgain > 0) line += pg1.max ? '<br><span class="text-slate-400">巔峰已滿</span>' : '<br><span class="text-fuchsia-300">下次巔峰升級（P' + (pg1.lv + 1) + '）所需 ' + fmt(pg1.cost - pg1.xp) + '！</span>';
        add(line);
        if (lv1 > lv0) add('<span class="text-yellow-300 font-bold">升級了！目前 Lv.' + lv1 + '。</span>');
        if (pg0 && pg1 && pg1.lv > pg0.lv) add('<span class="text-fuchsia-300 font-bold">巔峰升級了！目前 P' + pg1.lv + '。</span>');
      } catch (e) {}
      return r;
    };
    try { (0, eval)('killMob = window.killMob'); } catch (e) {}
  }
  try { var cs = document.createElement('style'); cs.textContent = 'body.afk-explog-on #lm-log-options,body.afk-explog-on #lm-log-empty{display:none!important}'; document.head.appendChild(cs); } catch (e) {}   // 手機：經驗分頁不顯示戰鬥訊息篩選
  var tryMount = function () { if (!mount()) setTimeout(tryMount, 1000); };
  tryMount();
  W.__afkExpLog = { show: show, add: add };
})();

}catch(e){try{console.error("[pack] afk-explog.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-hybrid.js */
/* ============================================================================
 * afk-hybrid.js — 混傷、屬性段、混合易傷、傳承法術（Ping 11-17 設計：Projects claude/hybrid-damage-design.md、hybrid-damage-decisions.md）
 *
 *   1. 屬性段：拿有屬性的武器打出物理傷害時，多一段屬性傷害＝物理傷害 × 武器屬性階 × 3%（沒有屬性詞綴、武器本身帶屬性＝1 階）。
 *      屬性段吃目標的屬性抗：×（1 − 抗 ÷ 200），最多減 85%；怪物對自己的屬性有 100 抗。屬性段也吃屬性剋制（×1.4／×0.6）。
 *   2. 易傷（Ping 11-17 21:36）：物理／魔法／屬性易傷，命中、技能、遺物、符文、屬性卷軸各類各算一次，合計最多 50%；
 *      寵物撕咬（物理＋魔法各 5%）、元素怪自己的屬性 5% 另計。詳見下方「易傷」段。
 *   3. 妖精的遠距離一般攻擊＝70% 物理＋30% 魔法（兩種易傷都吃、兩種都疊）。
 *   4. 光環：職業進化（選了流派）或覺醒轉職的角色＝混傷角色，傭兵給的幻覺光環「額外傷害」也加魔法傷害、「魔法傷害」也加額外傷害。
 *   5. 傳承法術：流派固定給（下表）；選了流派就自動學會（Ping 11-18 16:29，原本要用魔法書學），等級要求照書上原本的等級。非本職的攻擊法術效果 75%。
 *      〔幻覺三件組〕＝幻覺：歐吉、幻覺：巫妖、幻覺：鑽石高崙一起學。
 *   6. 血咒派：吸血鬼之吻（含武器觸發）效果 ×2，同時附加一次寒冷戰慄（也 ×2）。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window;
  var LEGACY = {"魔法騎士": ["火焰武器", "烈炎武器", "★極道落雷", "★火風暴"], "守護騎士": ["聖結界", "靈魂昇華", "鋼鐵防護", "護甲身軀"], "聖騎士": ["全部治癒術", "治癒能量風暴", "聖潔之光", "生命的祝福", "生命之泉"], "血咒騎士": ["★吸血鬼之吻", "魔力奪取"], "王庭近衛": ["聖結界", "大地屏障", "強力加速術"], "風誓劍衛": ["風之疾走", "體能激發", "★龍捲風"], "秘典劍使": ["魔法相消術", "魔法封印", "★雷霆風暴"], "蝕毒影衛": ["附加劇毒", "暗影閃避", "雙重破壞", "★暗影衝擊"], "血怒狂戰士": ["狂暴術", "燃燒鬥志", "雙重破壞"], "龍語連刃": ["雙重破壞", "★會心一擊", "強力加速術"], "鏡心騎士": ["鏡反射", "魔法屏障", "鏡像", "泰坦：魔法", "泰坦：岩石", "疼痛的歡愉"], "征服君主": ["狂暴術", "強力加速術", "亡命之徒", "★烈炎術"], "守誓君主": ["聖結界", "靈魂昇華", "大地屏障", "護甲身軀"], "光輝君主": ["全部治癒術", "治癒能量風暴", "聖潔之光", "生命的祝福", "生命之泉"], "噬血暴君": ["★吸血鬼之吻", "魔力奪取"], "王盾統帥": ["聖結界", "鋼鐵防護", "堅固防護", "反擊屏障"], "森庭領主": ["風之神射", "精準射擊", "生命之泉", "★三重矢", "★精靈之暈"], "王庭咒師": ["魔法相消術", "魔法封印", "★火風暴", "★雷霆風暴"], "夜冠君主": ["附加劇毒", "暗隱術", "雙重破壞", "燃燒鬥志", "★暗影衝擊"], "戰旗暴君": ["狂暴術", "尖刺盔甲", "體魄強健術", "泰坦：岩石"], "龍誓王": ["強力加速術", "屬性防禦", "龍之護鎧", "★流星雨"], "鏡廷之主": ["鏡反射", "鏡像", "魔法屏障", "〔幻覺三件組〕"], "風矢遊俠": ["強力加速術", "迴避提升", "精準目標", "★龍捲風"], "四季詠者": ["★流星雨", "★寒冰尖刺", "★雷霆風暴", "★震裂術"], "靈契使": ["召喚術", "造屍術", "體力回復術", "魔法屏障"], "血月詠者": ["★吸血鬼之吻", "魔力奪取"], "森林盾衛": ["聖結界", "堅固防護", "反擊屏障", "護甲身軀"], "王庭遊俠": ["狂暴術", "強力加速術", "全部治癒術", "精準目標"], "星弦術師": ["★火風暴", "★冰雪暴", "★雷霆風暴", "★究極光裂術"], "暗林獵手": ["附加劇毒", "暗隱術", "暗影閃避", "迴避提升", "★暗影衝擊"], "荒野戰弓": ["狂暴術", "燃燒鬥志", "體魄強健術", "泰坦：子彈"], "龍鱗射手": ["弱化術", "雙重破壞", "★破壞盔甲", "★奪命之雷"], "鏡羽幻射": ["鏡反射", "鏡像", "專注", "魔法屏障"], "奧術賢者": ["能量激發", "烈焰之魂", "屬性之火", "★污濁之水"], "星輝導師": ["生命的祝福", "生命之泉", "大地的祝福", "世界樹的呼喚"], "亡靈召喚師": ["召喚強力屬性精靈", "附加劇毒", "★驚悚死神", "〔幻覺三件組〕"], "血咒術士": ["★吸血鬼之吻", "魔力奪取"], "符甲賢者": ["鋼鐵防護", "堅固防護", "反擊屏障", "護甲身軀", "泰坦：魔法"], "星冠導師": ["屬性防禦", "大地的祝福", "精準目標"], "元素共鳴者": ["召喚強力屬性精靈", "烈炎武器", "屬性之火", "★污濁之水"], "暗蝕咒師": ["附加劇毒", "暗隱術", "暗影閃避", "迴避提升", "★暗影衝擊"], "血焰術士": ["燃燒鬥志", "烈焰之魂", "力量提升"], "龍語法師": ["屬性防禦", "能量激發", "★岩漿之箭", "★奪命之雷"], "幻夢編織者": ["暗隱術", "影之防護", "鏡反射", "鏡像", "〔幻覺三件組〕"], "影刃刺客": ["強力加速術", "狂暴術", "體能激發"], "毒影行者": ["弱化術", "★疾病術", "★毒咒", "★木乃伊的詛咒"], "夜幕守望": ["隱身術", "聖結界", "鏡反射"], "血影祭刃": ["★吸血鬼之吻", "魔力奪取"], "暗誓衛": ["聖結界", "鋼鐵防護", "反擊屏障", "護甲身軀"], "夜幕密使": ["全部治癒術", "魔法屏障", "強力加速術"], "月影獵刃": ["精準射擊", "風之疾走", "強力加速術", "★三重矢", "★精靈之暈"], "秘毒術士": ["魔法相消術", "★疾病術", "★冰錐", "★毒咒"], "血爪狂徒": ["狂暴術", "體力回復術", "尖刺盔甲", "狂暴"], "蝕龍獵手": ["弱化術", "強力加速術", "血之渴望", "★岩牢"], "影鏡殺手": ["鏡反射", "鏡像", "★心靈破壞", "★沉睡之霧"], "泰坦鬥士": ["狂暴術", "體魄強健術", "增幅防禦", "★衝擊之暈"], "不屈戰衛": ["聖結界", "靈魂昇華", "鋼鐵防護", "體力回復術"], "戰吼統領": ["強力加速術", "狂暴術", "祝福魔法武器", "勇猛意志"], "血怒戰神": ["★吸血鬼之吻", "魔力奪取"], "鐵壁破陣者": ["聖結界", "堅固防護", "反擊屏障", "大地屏障"], "戰旗統領": ["強力加速術", "魔法屏障", "全部治癒術", "閃亮之盾"], "獸靈鬥士": ["召喚術", "召喚屬性精靈", "風之疾走"], "符文戰狂": ["火焰武器", "祝福魔法武器", "★烈炎術", "★冰矛圍籬"], "影爪狂徒": ["暗影閃避", "迴避提升", "附加劇毒", "雙重破壞", "★暗影衝擊"], "龍血破軍": ["雙重破壞", "狂暴術", "血之渴望", "★破壞盔甲"], "幻甲巨人": ["鏡反射", "魔法相消術", "魔法屏障", "疼痛的歡愉", "〔幻覺三件組〕"], "鎖鏈獵龍者": ["雙重破壞", "精準射擊", "燃燒鬥志", "★破壞盔甲"], "龍鱗守護者": ["聖結界", "靈魂昇華", "鋼鐵防護", "護甲身軀"], "龍語祭司": ["全部治癒術", "治癒能量風暴", "屬性防禦", "生命的祝福"], "血鱗咒騎": ["★吸血鬼之吻", "魔力奪取"], "龍盾守望": ["聖結界", "堅固防護", "大地屏障", "反擊屏障"], "龍庭旗手": ["強力加速術", "狂暴術", "祝福魔法武器", "勇猛意志"], "翡翠龍使": ["召喚強力屬性精靈", "屬性防禦", "生命之泉", "大地的祝福"], "古語龍巫": ["魔法封印", "★流星雨", "★雷霆風暴", "★冰雪暴"], "暗鱗獵殺者": ["附加劇毒", "暗隱術", "暗影閃避", "迴避提升", "★暗影衝擊"], "龍血狂戰": ["狂暴術", "燃燒鬥志", "體力回復術", "狂暴"], "夢鱗行者": ["鏡反射", "鏡像", "魔法屏障", "〔幻覺三件組〕"], "幻刃術士": ["強力加速術", "狂暴術", "雙重破壞", "★極道落雷"], "鏡域織者": ["聖結界", "絕對屏障", "魔法封印", "鏡反射"], "夢靈塑師": ["召喚術", "召喚強力屬性精靈", "生命之泉"], "血鏡咒師": ["★吸血鬼之吻", "魔力奪取"], "鏡盾騎士": ["聖結界", "靈魂昇華", "堅固防護", "護甲身軀"], "幻廷指揮者": ["強力加速術", "狂暴術", "全部治癒術", "勇猛意志"], "森夢使": ["召喚強力屬性精靈", "生命的祝福", "風之神射", "★三重矢", "★精靈之暈"], "秘夢賢者": ["★火風暴", "★冰雪暴", "★雷霆風暴", "★震裂術"], "夜夢刺客": ["附加劇毒", "暗隱術", "雙重破壞", "★會心一擊", "★暗影衝擊"], "血鏡鬥士": ["狂暴術", "燃燒鬥志", "體力回復術", "護甲身軀"], "龍夢塑形師": ["屬性防禦", "強力加速術", "★流星雨", "★岩漿之箭"]};
  var AWAKEN = {"berserker:iron": ["增幅防禦", "尖刺盔甲", "★衝擊之暈"], "berserker:banner": ["勇猛意志", "閃亮之盾", "精準目標"], "berserker:dragon": ["血之渴望", "龍之護鎧", "★岩漿之箭"], "thunder:wind": ["風之疾走", "風之神射", "暴風神射"], "thunder:sage": ["強力加速術", "魔法屏障", "★極道落雷", "★雷霆風暴"], "thunder:phantom": ["鏡像", "專注", "〔幻覺三件組〕"], "paladin:oath": ["勇猛意志", "閃亮之盾", "王者加護"], "paladin:spirit": ["火焰武器", "烈炎武器", "屬性防禦", "大地屏障"], "paladin:radiant": ["聖結界", "靈魂昇華", "全部治癒術", "★究極光裂術"], "darkknight:steel": ["反擊屏障", "堅固防護", "★衝擊之暈"], "darkknight:curse": ["弱化術", "★吸血鬼之吻", "★疾病術"], "darkknight:drake": ["血之渴望", "★奪命之雷", "★驚悚死神"], "runeblade:rune": ["祝福魔法武器", "★火風暴", "★冰雪暴"], "runeblade:shadow": ["暗影閃避", "迴避提升", "★暗影衝擊"], "runeblade:mirror": ["鏡像", "疼痛的歡愉", "〔幻覺三件組〕"]};
  var TRIO = ['幻覺：歐吉', '幻覺：巫妖', '幻覺：鑽石高崙'];
  var N = function (v) { v = Number(v); return isFinite(v) ? v : 0; };
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var now = function () { return (typeof state !== 'undefined' && state && N(state.ticks)) || 0; };
  // ── 技能名稱 → 代號 ──
  var BYNAME = null;
  var byName = function () {
    if (BYNAME) return BYNAME; BYNAME = {};
    Object.keys(DB.skills || {}).forEach(function (id) { var s = DB.skills[id]; if (s && s.n && !BYNAME[s.n]) BYNAME[s.n] = id; });
    return BYNAME;
  };
  var expand = function (arr) {
    var out = [], m = byName();
    (arr || []).forEach(function (s) {
      var n = String(s).replace('★', '').trim();
      (n === '〔幻覺三件組〕' ? TRIO : [n]).forEach(function (x) { if (m[x] && out.indexOf(m[x]) < 0) out.push(m[x]); });
    });
    return out;
  };
  // ── 角色的流派 ──
  var TREES = null;
  var tree = function (id) {
    if (!TREES) { TREES = {}; try { (W.LineageClassCatalog.trees || []).forEach(function (t) { TREES[t.id] = t; }); } catch (e) {} }
    return TREES[id] || null;
  };
  var routeKey = function (p) {
    if (!p) return '';
    var r = p.classPath && p.classPath.route; if (r) { var t = tree(r); return t ? 't:' + t.name : ''; }
    var a = p.awkTransfer; if (a && N(a.stage) > 0 && a.route) return 'a:' + p.cls + ':' + a.route;
    return '';
  };
  var CACHE = {};
  var legacy = function (p) {
    var k = routeKey(p); if (!k) return [];
    if (CACHE[k]) return CACHE[k];
    var arr = k.charAt(0) === 't' ? LEGACY[k.slice(2)] : AWAKEN[k.slice(2)];
    return (CACHE[k] = expand(arr));
  };
  var isHybrid = function (p) { return !!routeKey(p); };
  var isBlood = function (p) { var r = p && p.classPath && p.classPath.route, t = r && tree(r); return !!(t && t.category === '血咒派'); };
  var natLv = function (sk) { var ks = ['reqM', 'reqE', 'reqK', 'reqD', 'reqRoy', 'reqDk', 'reqW', 'reqI']; for (var i = 0; i < ks.length; i++) if (sk && sk[ks[i]] != null) return sk[ks[i]]; return 1; };
  // ── 學習：流派的傳承法術也能學 ──
  var oReq = null;
  var isNative = function (p, id) { var sk = DB.skills[id]; if (!sk || !oReq) return true; var pp = P(); if (pp !== p) return true; try { return oReq(sk, id) != null; } catch (e) { return true; } };
  var hookReq = function () {
    if (typeof W.skillReqLv !== 'function' || W.skillReqLv.__afkHybrid || W.__hkHybridReq) return; W.__hkHybridReq = true;
    oReq = W.skillReqLv;
    var f = function (sk, id) {
      var r = oReq.apply(this, arguments);
      if (r != null || W.__afkHybridOff) return r;
      var p = P(); if (!p || !id) return r;
      return legacy(p).indexOf(id) >= 0 ? natLv(sk) : r;
    };
    f.__afkHybrid = true; W.skillReqLv = f;
  };
  // ── 法術傷害：非本職攻擊法術 75%；血咒派吸血鬼之吻 ×2＋寒冷戰慄 ×2 ──
  var avg = function (sk) { if (!sk || !sk.dmgDice) return 1; return sk.dmgDice[0] * (sk.dmgDice[1] + 1) / 2 + N(sk.dmgBase); };
  var hookSpell = function () {
    var R = W.AFK_RELIC_RUNTIME; if (!R || typeof R.spellDamage !== 'function' || R.spellDamage.__afkHybrid || R.__hkHybridSp) return; R.__hkHybridSp = true;
    var o = R.spellDamage;
    var f = function (actor, target, amount, skill, extra) {
      var sid = (extra && extra.skillId) || (skill && skill.id) || '', vamp = false;
      if (!W.__afkHybridOff) try {
        if (actor && actor.cls && actor === P()) {
          var sd = DB.skills[sid];
          if (sd && sd.type === 'atk' && legacy(actor).indexOf(sid) >= 0 && !isNative(actor, sid)) amount = amount * 0.75;
          if (isBlood(actor) && (sid === 'sk_vampire' || (skill && skill.n === '吸血鬼之吻'))) { amount = amount * 2; vamp = true; }
        }
      } catch (e) {}
      var v = o.call(this, actor, target, amount, skill, extra);
      if (vamp) {   // 寒冷戰慄放到這一下結算完之後（不打斷遺物系統的這一下）
        var cs = Math.max(1, Math.floor(N(v) * avg(DB.skills.sk_cold_shiver) / avg(DB.skills.sk_vampire)));
        setTimeout(function () {
          try {
            if (!target || target._dead || !(N(target.curHp) > 0)) return;
            var C = W.AFK_CARD_COMBAT; var d = C ? C.damage(actor, target, cs, { kind: 'magic' }) : cs;
            d = Math.max(0, Math.floor(N(d))); if (!d) return;
            target.curHp -= d; actor.hp = Math.min(N(actor.mhp), N(actor.hp) + d);
            target.justHit = 'magic';
            if (target.curHp <= 0 && typeof killMob === 'function') { var i = mapState.mobs.indexOf(target); if (i >= 0) killMob(i); }
          } catch (e) {}
        }, 0);
      }
      return v;
    };
    f.__afkHybrid = true; R.spellDamage = f;
  };
  // ── 易傷（Ping 11-17 21:36 定案）、屬性段 ──
  //   三種易傷：物理（ph）、魔法（mg）、屬性（el.火水風地）。每種＝各類來源各取最高一次相加，合計最多 50%：
  //     hit 命中觸發 5～10%（身上遺物有第二詞綴 +2.5、第三詞綴 +2.5）；skill 技能 5～10%（技能強化 0～3 階：5／6.5／8／10）；
  //     relic 特定遺物 5～10%（+0 5%，每 +3 多 1%）；rune 符文之語 5～10%（★0～3：5／6.67／8.33／10）；scroll 屬性卷軸 5～8%（屬性階 1～5）；
  //     card 標籤卡 每張 5%、同一種最多 20%（afk-tagcard 呼叫 cardVuln）；限界突破的卡讓上限 +5%。
  //   另計（不佔 50%）：寵物撕咬＝每層物理、魔法各 1%，基本上限 5 層（11-18）；元素怪對自己的屬性 5%。現有的脆弱、弱點曝光、遺物火易傷照舊另外算。
  //   持續 5 秒（再次觸發刷新）。
  var VULN = typeof WeakMap === 'function' ? new WeakMap() : null;
  var DUR = 50, CAP = 0.5, PET = 0.05, NAT = 0.05;
  var vs = function (t) { if (!VULN || !t || typeof t !== 'object') return null; var s = VULN.get(t); if (!s) { s = { ph: {}, mg: {}, el: {}, pet: 0, petN: 0 }; VULN.set(t, s); } return s; };
  var put = function (box, src, v) { if (!box) return; var c = box[src], t = now(); if (!c || c[1] <= t || c[0] <= v) box[src] = [v, t + DUR]; else c[1] = t + DUR; };
  var capNow = function () { var p = P(); return CAP + Math.max(0, Math.min(0.2, N(p && p._afkVulnCapUp))); };   // 標籤卡「限界突破：易傷上限 +5%」
  var sum = function (box) { var t = now(), n = 0; for (var k in box) if (box[k][1] > t) n += box[k][0]; return Math.min(capNow(), n); };
  var elBox = function (s, ele) { return s.el[ele] || (s.el[ele] = {}); };
  // 寵物撕咬（Ping 11-18 04:28）：每咬一次疊 1 層，每層物理、魔法易傷各 +1%，基本上限 5 層，5 秒（咬到就刷新）。
  //   標籤卡「寵物撕咬易傷層數上限 +5」→ 上限 10 層（之後卡片系統設 player._afkPetBiteCap）。
  var petCap = function () { var p = P(); return 5 + Math.max(0, Math.floor(N(p && p._afkPetBiteCap))); };
  var petV = function (s) { return s.pet > now() ? Math.min(s.petN || 0, petCap()) * 0.01 : 0; };
  var V = {
    ph: function (t, s) { s = s || vs(t); return s ? sum(s.ph) + petV(s) : 0; },
    mg: function (t, s) { s = s || vs(t); return s ? sum(s.mg) + petV(s) : 0; },
    el: function (t, ele, s) { s = s || vs(t); return (s ? sum(elBox(s, ele)) : 0) + (t && t.e === ele ? NAT : 0); }
  };
  var RESK = { fire: 'resFire', water: 'resWater', wind: 'resWind', earth: 'resEarth' };
  var ELE4 = { fire: 1, water: 1, wind: 1, earth: 1 };
  var wpnEle = function (a) {
    var inst = a && a.eq && a.eq.wpn; if (!inst) return null;
    var base = DB.items[inst.id]; if (!base) return null;
    var ele = null, tier = 0;
    try { ele = typeof getWpnEle === 'function' ? getWpnEle(inst, base, a) : base.ele; } catch (e) { ele = base.ele; }
    if (!ELE4[ele]) return null;
    try { var af = typeof getAttrAffix === 'function' ? getAttrAffix(inst.attr) : null; tier = af && af.ele === ele ? N(af.tier) : 0; } catch (e) {}
    return { ele: ele, tier: Math.max(1, tier), scroll: tier };
  };
  var resOf = function (t, ele) { return Math.max(-50, (t.e === ele ? 100 : 0) + N(t[RESK[ele]]) + N(t.d && t.d[RESK[ele]])); };
  // 身上的裝備（每 tick 快取）
  var EQK = ['wpn', 'shield', 'armor', 'helm', 'cloak', 'gloves', 'boots', 'shin', 'tshirt', 'ring1', 'ring2', 'ring3', 'ring4', 'ear1', 'ear2', 'amulet', 'belt'];
  var GEAR = typeof WeakMap === 'function' ? new WeakMap() : null;
  // 特定遺物（Ping 11-17 21:37：清單照提案全部）：鈍器→物理；說明有破甲→物理；有削魔／封印→魔法；自帶屬性或說明有灼熱／冰凍／抗性下降→該屬性（推不出屬性→魔法）
  var RLC = null;
  var relicKind = function (bid) {
    if (!RLC) {
      RLC = {};
      Object.keys(DB.items).forEach(function (id) {
        var d = DB.items[id]; if (!d || !d.relic || !d.n || d.gmOnly || d.bossRelicKey || id.indexOf('~') >= 0 || !/^(wpn|arm|acc)$/.test(d.type)) return;
        var t = (d.d || '') + ' ' + (d.relicRole || ''), k = null, tags = [];
        try { tags = d.type === 'wpn' && typeof getWeaponTags === 'function' ? getWeaponTags(id) || [] : []; } catch (e) {}
        var de = ELE4[d.e] ? d.e : ELE4[d.ele] ? d.ele : null;
        var nameEle = /火|焰|熔|灼|炎|爆/.test(d.n) ? 'fire' : /水|雪|冰|海|凜/.test(d.n) ? 'water' : /風|鷹|雷/.test(d.n) ? 'wind' : /地|岩|石|蟻|土/.test(d.n) ? 'earth' : null;
        if (tags.some(function (x) { return /鈍器/.test(x); })) k = 'ph';
        else if (/破甲|AC\s*[+＋]|防禦.{0,4}降|盔甲破壞|破壞盔甲|物理.{0,4}易傷|脆弱|碎甲/.test(t)) k = 'ph';
        else if (/魔防\s*[−\-－]|魔防.{0,4}降|魔法.{0,4}易傷|魔法.{0,4}弱點|削弱魔|封印/.test(t)) k = 'mg';
        else if (d.type === 'wpn' && de) k = 'el:' + de;
        else if (/抗性\s*[−\-－]|抗性.{0,4}降|屬性.{0,4}易傷|弱點|灼熱|凍結|冰凍|雷擊|侵蝕/.test(t)) k = (de || nameEle) ? 'el:' + (de || nameEle) : 'mg';
        if (k) RLC[id] = k;
      });
    }
    return RLC[bid] || null;
  };
  var baseId = function (id) { return String(id || '').split('~')[0]; };
  var gearOf = function (a) {
    if (!a || !a.eq) return null;
    var c = GEAR && GEAR.get(a), t = now(); if (c && c.t === t) return c;
    c = { t: t, fx2: false, fx3: false, rel: {} };
    EQK.forEach(function (k) {
      var it = a.eq[k]; if (!it || !it.id) return; var d = DB.items[it.id]; if (!d || !d.relic) return;
      if (d.relicFx) c.fx2 = true; if (d.relicFx3) c.fx3 = true;
      var rk = relicKind(baseId(it.id)); if (!rk) return;
      var v = 0.05 + Math.min(5, Math.floor(N(it.en) / 3)) / 100;
      if (!c.rel[rk] || c.rel[rk] < v) c.rel[rk] = v;
    });
    if (GEAR) GEAR.set(a, c);
    return c;
  };
  var hitVal = function (a) { var g = gearOf(a); return 0.05 + (g && g.fx2 ? 0.025 : 0) + (g && g.fx3 ? 0.025 : 0); };
  var skillVal = function (a) { var st = 0; try { st = W.__afkSkillUp && W.__afkSkillUp.stageOf ? N(W.__afkSkillUp.stageOf(a)) : N(a && a.afkSkillUp); } catch (e) {} return [0.05, 0.065, 0.08, 0.10][Math.max(0, Math.min(3, st))]; };
  var RUNE_PH = ['shatter', 'skyfall', 'kingsway'], RUNE_MG = ['thunder', 'judgment', 'zenith'], RUNE_EL = ['regicide', 'dragonslay', 'dreamhunt'];
  var runeVal = function (a, list) {
    var R = W.__afkRuneFx; if (!R || !R.Wd) return 0; var best = 0;
    list.forEach(function (id) { try { if (R.Wd(a, id) > 0) { var st = Math.round((N(R.WK(a, id)) - 1) / 0.1); best = Math.max(best, 0.05 + Math.max(0, Math.min(3, st)) * 0.05 / 3); } } catch (e) {} });
    return best;
  };
  // 打出傷害的人給目標上易傷（命中、遺物、符文、屬性卷軸；技能另外在施放時給）
  var applyOnHit = function (a, t, s, pf, mf, we) {
    var hv = hitVal(a);
    if (pf > 0) put(s.mg, 'hit', hv);
    if (mf > 0) put(s.ph, 'hit', hv);
    if (we) {
      put(elBox(s, we.ele), 'hit', hv);
      if (we.scroll > 0) put(elBox(s, we.ele), 'scroll', 0.05 + (Math.min(5, we.scroll) - 1) * 0.0075);
    }
    var g = gearOf(a);
    if (g) for (var rk in g.rel) { if (rk === 'ph') put(s.ph, 'relic', g.rel[rk]); else if (rk === 'mg') put(s.mg, 'relic', g.rel[rk]); else put(elBox(s, rk.slice(3)), 'relic', g.rel[rk]); }
    var rp = runeVal(a, RUNE_PH), rm = runeVal(a, RUNE_MG), re = we ? runeVal(a, RUNE_EL) : 0;
    if (rp) put(s.ph, 'rune', rp); if (rm) put(s.mg, 'rune', rm); if (re) put(elBox(s, we.ele), 'rune', re);
    if (a.buffs && N(a.buffs.sk_dark_double) > 0) put(s.ph, 'skill', skillVal(a));   // 雙重破壞期間：物理易傷
  };
  // 技能：弱化術、魔法相消術→魔法；破壞盔甲→物理；屬性攻擊魔法→該屬性
  var SK_MG = { sk_weaken: 1, sk_cancel: 1 }, SK_PH = { sk_dark_armorbreak: 1 };
  var skId = function (sk) { if (typeof sk === 'string') return sk; if (!sk) return ''; if (sk.id && DB.skills[sk.id] === sk) return sk.id; var m = byName(); return (sk.n && m[sk.n]) || ''; };
  var onSkill = function (a, sk) {
    if (W.__afkHybridOff || !a) return;
    var id = skId(sk), d = DB.skills[id]; if (!d) return;
    var el = d.type === 'atk' && ELE4[d.ele] ? d.ele : null;
    if (!SK_MG[id] && !SK_PH[id] && !el) return;
    var t = null; try { t = mapState.mobs[mapState.targetIdx]; } catch (e) {}
    if (!t || t._dead || !(N(t.curHp) > 0)) return;
    var s = vs(t); if (!s) return; var v = skillVal(a);
    if (SK_MG[id]) put(s.mg, 'skill', v); if (SK_PH[id]) put(s.ph, 'skill', v); if (el) put(elBox(s, el), 'skill', v);
  };
  var hookSkills = function () {
    var wrap = function (name, ai, si) {
      var o = W[name]; if (typeof o !== 'function' || o.__afkHyV) return;
      var f = function () { var r = o.apply(this, arguments); try { if (r !== false && r != null && r !== 0) onSkill(ai < 0 ? P() : arguments[ai], arguments[si]); } catch (e) {} return r; };
      f.__afkHyV = true; W[name] = f; try { (0, eval)(name + ' = window.' + name); } catch (e) {}
    };
    wrap('castSkill', -1, 0); ['allyCastMagic', 'allyCastNonDamage', 'allyCastPhysicalSkill', 'allyCastCrush', 'allyCastFixedStatus'].forEach(function (n) { wrap(n, 0, 1); });
  };
  // 寵物撕咬：物理、魔法各 5%（另計）
  var hookPet = function () {
    var R = W.AFK_RELIC_RUNTIME; if (!R || typeof R.companionDamage !== 'function' || R.__hkHybridPet) return; R.__hkHybridPet = true;
    var o = R.companionDamage;
    R.companionDamage = function (owner, pet, target, dmg, extra) {
      try { if (!W.__afkHybridOff && extra && extra.kind === 'pet' && target && !target._isAlly) { var s = vs(target); if (s) { if (!(s.pet > now())) s.petN = 0; s.petN = Math.min(petCap(), (s.petN || 0) + 1); s.pet = now() + DUR; } } } catch (e) {}
      return o.apply(this, arguments);
    };
  };
  var stat = { seg: 0, segN: 0 };
  var hookDmg = function () {
    var C = W.AFK_CARD_COMBAT; if (!C || typeof C.damage !== 'function' || C.damage.__afkHybrid || C.__hkHybrid) return;   // 只包一次（11-17 修：之前 load 後會被重複包好幾層）
    var o = C.damage;
    var f = function (actor, target, amount, opt) {
      if (!W.__afkHybridOff) try {
        if (amount > 0 && actor && target && !target._isAlly && target !== P() && !(target.cls && target.eq)) {
          var kind = opt && opt.kind, phys = kind === 'melee' || kind === 'ranged' || kind === 'phys', mag = kind === 'magic' || kind === 'mag';
          if (phys || mag) {
            var s = vs(target);
            var pf = phys ? 1 : 0, mf = mag ? 1 : 0;
            if (phys && kind === 'ranged' && actor.cls === 'elf') { pf = 0.7; mf = 0.3; }   // 妖精遠攻：70 物理／30 魔法
            var qg = mag && qiguHit && qiguHit === actor; if (qg) { qiguHit = null; pf = 0.5; mf = 0.5; }   // 奇古獸遺物：50 物理／50 魔法（Ping 11-18 17:51）
            var mult = pf * (1 + V.ph(target, s)) + mf * (1 + V.mg(target, s));
            var add = 0, we = (phys || qg) && actor.eq ? wpnEle(actor) : null;
            if (qg && we && we.scroll < 5) we = null;   // 奇古獸遺物的屬性段：屬性詞綴 5 階才算
            if (we) {
              var red = Math.min(0.85, resOf(target, we.ele) / 200);
              var cm = typeof elementCounterMult === 'function' ? elementCounterMult(we.ele, target.e) : 1;
              add = amount * pf * we.tier * 0.03 * (1 - red) * cm * (1 + V.el(target, we.ele, s));
              if (add > 0) { stat.seg += add; stat.segN++; }
            }
            if (s && actor.eq) applyOnHit(actor, target, s, pf, mf, we);
            else if (s) { if (pf > 0) put(s.mg, 'hit', 0.05); if (mf > 0) put(s.ph, 'hit', 0.05); }
            amount = amount * mult + add;
          }
        }
      } catch (e) {}
      return o.call(this, actor, target, amount, opt);
    };
    f.__afkHybrid = true; C.damage = f; C.__hkHybrid = true;
  };
  // ── 光環：混傷角色兩邊都吃 ──
  var hookAura = function () {
    if (typeof W.teamIlluAura !== 'function' || W.teamIlluAura.__afkHybrid || W.__hkHybridAura) return; W.__hkHybridAura = true;
    var o = W.teamIlluAura;
    var f = function (forWho, forMinion) {
      var r = o.apply(this, arguments);
      if (!W.__afkHybridOff) try { if (r && !forMinion && forWho && isHybrid(forWho)) { var ed = N(r.ed), md = N(r.md); r = Object.assign({}, r, { ed: ed + md, md: md + ed }); } } catch (e) {}
      return r;
    };
    f.__afkHybrid = true; W.teamIlluAura = f;
  };
  // ── 施放：精靈屬性魔法（要選屬性）給別職業用時，施放當下暫時當成該屬性 ──
  var hookCast = function () {
    if (typeof W.castSkillInner !== 'function' || W.castSkillInner.__afkHybrid || W.__hkHybridCast) return; W.__hkHybridCast = true;
    var o = W.castSkillInner;
    var f = function (id) {
      var p = P(), sk = DB.skills[id];
      if (W.__afkHybridOff || !p || !sk || !(sk.reqEle || sk.reqEleAny) || p.cls === 'elf' || legacy(p).indexOf(id) < 0) return o.apply(this, arguments);
      var keep = p.elfEle; p.elfEle = sk.reqEle || keep || 'fire';
      try { return o.apply(this, arguments); } finally { p.elfEle = keep; }
    };
    f.__afkHybrid = true; W.castSkillInner = f;
  };
  // ── 傳承法術：屬性魔法（精靈的火／水／風／地魔法）不是妖精也能學、能勾自動施放（Ping 11-18 15:44）──
  //   施放時 hookCast 已經會暫時當成該屬性；這裡補「學」跟「自動施法清單」兩處的屬性檢查。妖精本人照舊要屬性相符。
  var eleLegacy = function (p, id) { var sk = DB.skills[id]; return !!(p && sk && (sk.reqEle || sk.reqEleAny) && p.cls !== 'elf' && legacy(p).indexOf(id) >= 0); };
  var hookLearn = function () {
    if (typeof W.useItem !== 'function' || W.useItem.__afkHyLearn) return;
    var o = W.useItem;
    var f = function (u) {
      var p = P(), it = null, d = null;
      if (!W.__afkHybridOff && p) try { it = (p.inv || []).find(function (x) { return x && (x.uid === u || String(x.uid) === String(u)); }); d = it && DB.items[it.id]; } catch (e) {}
      if (!d || d.type !== 'skillbk' || !eleLegacy(p, d.sk)) return o.apply(this, arguments);
      var sk = DB.skills[d.sk], keep = p.elfEle; p.elfEle = sk.reqEle || keep || 'fire';
      try { return o.apply(this, arguments); } finally { p.elfEle = keep; }
    };
    f.__afkHyLearn = true; W.useItem = f; try { (0, eval)('useItem = window.useItem'); } catch (e) {}
  };
  var hookSelects = function () {
    if (typeof W.renderSkillSelects !== 'function' || W.renderSkillSelects.__afkHyEle) return;
    var o = W.renderSkillSelects;
    var f = function () {
      var r = o.apply(this, arguments);
      try {
        var p = P(); if (p && !W.__afkHybridOff) legacy(p).forEach(function (id) {
          if (!eleLegacy(p, id) || (p.skills || []).indexOf(id) < 0) return;
          var need = W.skillReqLv(DB.skills[id], id); if (need == null || N(p.lv) < need) return;
          document.querySelectorAll('option[value="' + id + '"]').forEach(function (op) { op.disabled = false; op.classList.remove('text-slate-500'); });
          var cb = document.getElementById('auto-sk-' + id); if (cb) { cb.disabled = false; if (cb.dataset && cb.dataset.unavail) cb.dataset.unavail = '0'; }
        });
      } catch (e) {}
      return r;
    };
    f.__afkHyEle = true; W.renderSkillSelects = f; try { (0, eval)('renderSkillSelects = window.renderSkillSelects'); } catch (e) {}
  };
  // ── 技能書加一頁「傳承」：這個流派全部的傳承法術（已學、未學、要幾級）──
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var hookBook = function () {
    if (W.LineageClassUI || typeof W.renderClassicSkillBook !== 'function' || W.renderClassicSkillBook.__afkHyBook) return;
    var o = W.renderClassicSkillBook;
    var f = function (sDiv) {
      if (W.LineageClassUI) return o.apply(this, arguments);
      var p = P(), st = typeof classicSkillBookState !== 'undefined' ? classicSkillBookState : null;
      var ids = (p && !W.__afkHybridOff) ? legacy(p) : [];
      if (!ids.length || !st) { if (st && st.mode === 'legacy') st.mode = 'general'; return o.apply(this, arguments); }
      var leg = st.mode === 'legacy';
      if (leg) st.mode = 'general';
      var r;
      try { r = o.apply(this, arguments); } finally { if (leg) st.mode = 'legacy'; }
      try {
        var win = sDiv && sDiv.querySelector('.classic-skill-window'); if (!win) return r;
        var bar = win.querySelector('.classic-skill-mode');
        if (bar) {
          if (leg) bar.querySelectorAll('button').forEach(function (b) { b.classList.remove('active'); });
          var b = document.createElement('button'); b.type = 'button'; b.textContent = '傳承'; if (leg) b.className = 'active';
          b.setAttribute('onclick', "classicSkillChooseMode('legacy')"); bar.appendChild(b);
        }
        if (!leg) return r;
        win.setAttribute('data-skill-mode', 'legacy');
        var hd = win.querySelector('.classic-skill-heading'); if (hd) hd.textContent = '傳承法術';
        var strip = win.querySelector('.classic-skill-tier-strip'); if (strip) strip.style.visibility = 'hidden';
        var cells = ids.map(function (id) {
          var sk = DB.skills[id], learned = (p.skills || []).indexOf(id) >= 0, need = W.skillReqLv(sk, id);
          var usable = learned && need != null && N(p.lv) >= need;
          var dim = learned ? (usable ? '' : ' classic-skill-unavailable') : ' classic-skill-unlearned';
          var status = !learned ? ('未學習・Lv' + (need == null ? '?' : need)) : (usable ? '已學習' : '需要 Lv' + need);
          var img = '<img src="' + (typeof getIconUrl === 'function' ? getIconUrl(sk, true) : '') + '" onerror="this.style.display=\'none\';" alt="' + esc(sk.n) + '">'
            + '<span class="classic-skill-name">' + esc(sk.n) + '</span><span class="classic-skill-status">' + status + '</span>';
          var tip = ' data-tip-skill="' + id + '" title="' + esc(sk.n) + (learned ? '' : '（到 Lv' + need + ' 就能用）') + '"';
          if (usable && sk.type === 'manual') return '<button class="classic-skill-cell tip-host' + dim + '"' + tip + ' onclick="manualCast(\'' + id + '\')">' + img + '</button>';
          return '<div class="classic-skill-cell tip-host' + dim + '"' + tip + '>' + img + (!learned ? '<span class="classic-skill-lock">◆</span>' : '') + '</div>';
        });
        var per = typeof CLASSIC_PAGE_CELLS === 'number' ? CLASSIC_PAGE_CELLS : 16;
        while (cells.length < per || cells.length % 4) cells.push('<div class="classic-skill-cell classic-skill-empty"></div>');
        var grid = win.querySelector('.classic-skill-grid'); if (grid) grid.innerHTML = cells.join('');
      } catch (e) {}
      return r;
    };
    f.__afkHyBook = true; W.renderClassicSkillBook = f; try { (0, eval)('renderClassicSkillBook = window.renderClassicSkillBook'); } catch (e) {}
  };
  // ── 傳承法術自動學會（Ping 11-18 16:29）：選了流派（或覺醒轉職）就加進已學技能；已經選過的角色讀檔後補上 ──
  var grantLegacy = function () {
    var p = P(); if (!p || W.__afkHybridOff || (typeof state !== 'undefined' && state && state.ff)) return;
    var ids = legacy(p); if (!ids.length) return;
    p.skills = p.skills || []; var add = [];
    ids.forEach(function (id) { if (DB.skills[id] && p.skills.indexOf(id) < 0) { p.skills.push(id); add.push(DB.skills[id].n); } });
    if (!add.length) return;
    try { if (typeof renderTabs === 'function') renderTabs(true); if (typeof renderSkillSelects === 'function') renderSkillSelects(); } catch (e) {}
    try { if (typeof logSys === 'function') logSys('<span class="text-cyan-300">流派的傳承法術：學會了 ' + add.join('、') + '。</span>'); } catch (e) {}
  };
  W.__afkGrantLegacy = grantLegacy;
  setInterval(function () { try { grantLegacy(); } catch (e) {} }, 3000);
  // ── 奇古獸遺物＝混傷遺物（Ping 11-18 17:51）：普攻 50 物理／50 魔法（兩種易傷、兩邊命中效果）；
  //   屬性詞綴未滿 5 階＝無屬性（不套屬性剋制、沒有屬性段）。一般奇古獸照舊。 ──
  var qiguHit = null, qiguNoEle = null;
  var isQiguRelic = function (wd) { return !!(wd && wd.qigu && (wd.relic || wd.relicBase || (typeof isRelic === 'function' && isRelic(wd)))); };
  var attrTier = function (a) { try { var inst = a && a.eq && a.eq.wpn, af = inst && typeof getAttrAffix === 'function' ? getAttrAffix(inst.attr) : null; return af ? N(af.tier) : 0; } catch (e) { return 0; } };
  var hookQigu = function () {
    if (typeof W.getAttrAffix === 'function' && !W.getAttrAffix.__afkQg) {
      var og = W.getAttrAffix;
      var g = function (attr) { if (qiguNoEle && qiguNoEle.attr === attr) { qiguNoEle = null; return null; } return og.apply(this, arguments); };   // 只擋奇古獸主擊判定屬性的那一次
      g.__afkQg = true; W.getAttrAffix = g; try { (0, eval)('getAttrAffix = window.getAttrAffix'); } catch (e) {}
    }
    var wrap = function (name, actorOf, wpnOf) {
      var o = W[name]; if (typeof o !== 'function' || o.__afkQg) return;
      var f = function () {
        var a = actorOf(arguments), wd = wpnOf(arguments);
        if (W.__afkHybridOff || !a || !isQiguRelic(wd)) return o.apply(this, arguments);
        var inst = a.eq && a.eq.wpn;
        qiguHit = a; qiguNoEle = (inst && inst.attr && attrTier(a) < 5) ? { attr: inst.attr } : null;
        try { return o.apply(this, arguments); } finally { qiguHit = null; qiguNoEle = null; }
      };
      f.__afkQg = true; W[name] = f; try { (0, eval)(name + ' = window.' + name); } catch (e) {}
    };
    wrap('qiguPlayerAttack', function () { return P(); }, function (a) { return a[1]; });
    wrap('allyQiguAttack', function (a) { return a[0]; }, function (a) { return a[2]; });
  };
  var hookAll = function () { hookQigu(); hookReq(); hookSpell(); hookDmg(); hookAura(); hookCast(); hookSkills(); hookPet(); hookLearn(); hookSelects(); hookBook(); };
  hookAll(); W.addEventListener('load', function () { hookAll(); setTimeout(hookAll, 3000); });
  W.LineageHybrid = { LEGACY: LEGACY, AWAKEN: AWAKEN, legacy: legacy, isHybrid: isHybrid, isBlood: isBlood, routeKey: routeKey, stat: stat,
    V: V, relicKind: relicKind, gearOf: gearOf,
    addVuln: function (t, k, src, v) { if (W.__afkHybridOff || !(v > 0)) return; var s = vs(t); if (!s) return; if (k === 'ph') put(s.ph, src, v); else if (k === 'mg') put(s.mg, src, v); else if (ELE4[k]) put(elBox(s, k), src, v); },
    cardVuln: function (t, k, v) { return this.addVuln(t, k, 'card', v); },   // 標籤卡（afk-tagcard）用
    vuln: function (t) { var s = vs(t); return s ? { ph: V.ph(t, s), mg: V.mg(t, s), el: { fire: V.el(t, 'fire', s), water: V.el(t, 'water', s), wind: V.el(t, 'wind', s), earth: V.el(t, 'earth', s) } } : null; } };
})();

}catch(e){try{console.error("[pack] afk-hybrid.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-relicmix.js */
/* ============================================================================
 * afk-relicmix.js — 遺物武器特效混合（Ping 11-18 18:01）
 *
 *   A. 繼承（資料在 afk-relicplus 的 inheritMix）：
 *      共鳴：fxResonance＝這把也算共鳴武器；觸發機率減半（戰鬥中判定時一半的機會不算）。
 *      魔擊：relicMagicStrike＋fxMagicStrike；觸發機率減半。
 *      攻擊施法：第二觸發槽 procSkill2（核心本來就有，機率在繼承時已減半）。
 *   B. 連鎖：共鳴、魔擊、攻擊施法打出的傷害，命中後可以再觸發這三種各一次（只連 1 層，機率是平常的一半）。
 *      目前只做你本人（傭兵的出手函式另外一套，之後再接）。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window;
  if (typeof DB === 'undefined') return;
  var S = function () { return (typeof state !== 'undefined' && state) ? state : {}; };
  var defOf = function (id) { return id && DB.items[id] ? DB.items[id] : null; };

  // ── A：共鳴 ──
  var hookRes = function () {
    var o = W.isResonanceWeapon; if (typeof o !== 'function' || W.__afkMixRes) return; W.__afkMixRes = true;
    var f = function (item) {
      if (o.apply(this, arguments)) return true;
      var id = typeof item === 'string' ? item : item && item.id, d = defOf(id);
      try { if (typeof W.__afkDimRes === 'function' && W.__afkDimRes(id)) return true; } catch (e) {}   // 次元遺物魔杖 +2
      if (!d || !d.fxResonance) return false;
      return S().inTick ? Math.random() < d.fxResonance : true;   // 戰鬥判定時一半機會（＝機率減半）；畫面顯示照算是共鳴武器
    };
    f.__afkMix = true; W.isResonanceWeapon = f; try { (0, eval)('isResonanceWeapon = window.isResonanceWeapon'); } catch (e) {}
  };
  // ── A：魔擊（你本人走 magicStrikeProc；傭兵走 AFK_RELIC_WEAPON_BRIDGE.magicStrikeChance）──
  var hookMs = function () {
    var o = W.magicStrikeProc;
    if (typeof o === 'function' && !W.__afkMixMs) {
      W.__afkMixMs = true;
      var f = function () {
        try { var w = player && player.eq && player.eq.wpn, d = w && defOf(w.id); if (d && d.fxMagicStrike && d.eff !== 'magicstrike' && Math.random() >= d.fxMagicStrike) return; } catch (e) {}
        return o.apply(this, arguments);
      };
      f.__afkMix = true; W.magicStrikeProc = f; try { (0, eval)('magicStrikeProc = window.magicStrikeProc'); } catch (e) {}
    }
    var B = W.AFK_RELIC_WEAPON_BRIDGE;
    if (B && typeof B.magicStrikeChance === 'function' && !B.magicStrikeChance.__afkMix) {
      var oc = B.magicStrikeChance;
      B.magicStrikeChance = function (a, d) { var v = oc.apply(this, arguments); try { if (d && d.fxMagicStrike && d.eff !== 'magicstrike') v = v * d.fxMagicStrike; } catch (e) {} return v; };
      B.magicStrikeChance.__afkMix = true;
    }
  };

  // ── B：連鎖 ──
  var inProc = false, chain = false;
  var PROCS = ['wandLightArrowProc', 'magicStrikeProc', 'weaponSpellProc'];
  var runChain = function (t) {
    chain = true;
    try {
      PROCS.forEach(function (n) {
        if (!t || !(t.curHp > 0) || (player && player.dead)) return;
        if (Math.random() >= 0.5) return;   // 連鎖的機率是平常的一半
        try { W[n](t); } catch (e) {}
      });
    } finally { chain = false; }
  };
  var hookChain = function () {
    PROCS.forEach(function (n) {
      var o = W[n]; if (typeof o !== 'function' || (W.__afkMixCh = W.__afkMixCh || {})[n]) return; W.__afkMixCh[n] = true;
      var f = function (t) {
        if (inProc || chain || (player && player.classicMode)) return o.apply(this, arguments);
        var tg = t && typeof t === 'object' ? t : null, hp0 = tg ? Number(tg.curHp) : NaN, r;
        inProc = true;
        try { r = o.apply(this, arguments); } finally { inProc = false; }
        try { if (tg && isFinite(hp0) && Number(tg.curHp) < hp0 && tg.curHp > 0) runChain(tg); } catch (e) {}
        return r;
      };
      f.__afkChain = true; W[n] = f; try { (0, eval)(n + ' = window.' + n); } catch (e) {}
    });
  };
  // ── 追擊（11-18 18:24）：遺物詞綴沒有可繼承的特效時給 relicChase（%）；一般攻擊後照機率再打一次（全身相加）──
  var chaseOf = function (a) { var t = 0; try { Object.keys(a.eq || {}).forEach(function (k) { var it = a.eq[k], d = it && defOf(it.id); if (d && d.relicChase) t += Number(d.relicChase) || 0; }); } catch (e) {} return t; };
  var hookChase = function () {
    var o = W.playerAttack;
    if (typeof o === 'function' && !W.__afkMixChase) {
      W.__afkMixChase = true;
      var f = function () {
        var r = o.apply(this, arguments);
        try { var x; if (!W.__afkChasing && player && !player.dead && (x = chaseOf(player)) > 0 && Math.random() * 100 < x) { W.__afkChasing = true; try { o.apply(this, arguments); } finally { W.__afkChasing = false; } } } catch (e) { W.__afkChasing = false; }
        return r;
      };
      W.playerAttack = f; try { (0, eval)('playerAttack = window.playerAttack'); } catch (e) {}
    }
    var oa = W.allyAttackOnce;
    if (typeof oa === 'function' && !W.__afkMixChaseA) {
      W.__afkMixChaseA = true;
      var fa = function (ally) {
        var r = oa.apply(this, arguments);
        try { var x; if (ally && !ally.__afkChase && !ally._downed && (x = chaseOf(ally)) > 0 && Math.random() * 100 < x) { ally.__afkChase = true; try { oa.apply(this, arguments); } finally { ally.__afkChase = false; } } } catch (e) {}
        return r;
      };
      W.allyAttackOnce = fa; try { (0, eval)('allyAttackOnce = window.allyAttackOnce'); } catch (e) {}
    }
  };
  var hookAll = function () { hookRes(); hookMs(); hookChain(); hookChase(); };
  hookAll(); W.addEventListener('load', function () { hookAll(); setTimeout(hookAll, 3000); });
  W.__afkRelicMix = { inChain: function () { return chain; } };
})();

}catch(e){try{console.error("[pack] afk-relicmix.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-statsrc.js */
/* ============================================================================
 * afk-statsrc.js — 六大屬性的來源明細（Ping 11-18 15:13）
 *
 *   能力分頁點力量／敏捷／體質／智力／精神／魅力，原本的「下一個能力門檻」視窗裡多一塊「點數從哪裡來」：
 *     創角基礎、配點、萬能藥、裝備本身、魔法與增益、套裝／收集／願望／遺物詞綴、其他系統加成（至高的支配、天賦、巔峰、卡片換算等）、
 *     之後才加的（四大軍王、白鳥套裝、夢域魅力）。各列相加＝總值（超過上限的部分照樣算，跟門檻視窗同一個總值）。
 *   作法：包住 __afkAttrBoost（屬性換算戰鬥數值前的最後一站），記下那一刻前後的數值；裝備、魔法照核心的加法自己再算一次。
 *   外掛開關 statsrc。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'statsrc', name: '屬性來源明細', group: '介面', desc: '能力分頁點六大屬性的數字，列出點數從哪裡來' });
  if (T && !T.enabled('statsrc')) return;
  var K6 = ['str', 'dex', 'con', 'int', 'wis', 'cha'], NM = { str: '力量', dex: '敏捷', con: '體質', int: '智力', wis: '精神', cha: '魅力' };
  var N = function (v) { v = Number(v); return isFinite(v) ? v : 0; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var cp = function (d) { var o = {}; K6.forEach(function (k) { o[k] = N(d[k]); }); return o; };

  // 記錄：換算前（pre）、外掛加完（post）
  var hook = function () {
    var o = W.__afkAttrBoost;
    if (o && o.__afkSrc) return;
    var f = function (p, d) {
      var pre = d ? cp(d) : null, r;
      try { r = typeof o === 'function' ? o.apply(this, arguments) : undefined; }
      finally { try { if (p && d && pre) Object.defineProperty(p, '_afkStatSrc', { value: { pre: pre, post: cp(d) }, writable: true, configurable: true, enumerable: false });   /* 不進存檔 */ } catch (e) {} }
      return r;
    };
    f.__afkSrc = true; W.__afkAttrBoost = f;
  };
  hook();
  W.addEventListener('load', function () { hook(); setTimeout(hook, 3000); setTimeout(hook, 8000); });

  var rows = function (p, k) {
    var out = [], b = N(p.base && p.base[k]), a = N(p.alloc && p.alloc[k]), pn = N(p.panacea && p.panacea[k]);
    var eq = 0, eqList = [];
    Object.keys(p.eq || {}).forEach(function (s) {
      var it = p.eq[s], dd = it && DB.items[it.id]; if (!dd) return;
      var v = N(dd[k]);
      if (k === 'str' && dd.swordStr && s !== 'wpn' && p.eq.wpn) { try { var tg = getWeaponTags(p.eq.wpn.id); if (tg.indexOf('單手劍') >= 0 || tg.indexOf('雙手劍') >= 0) v += N(dd.swordStr); } catch (e) {} }
      if (v) { eq += v; eqList.push((dd.n || it.id) + ' ' + (v > 0 ? '+' : '') + v); }
    });
    var bf = 0, bfList = [];
    Object.keys(p.buffs || {}).forEach(function (s) { var sk = DB.skills && DB.skills[s]; if (N(p.buffs[s]) > 0 && sk && sk.d && N(sk.d[k])) { bf += N(sk.d[k]); bfList.push((sk.n || s) + ' +' + N(sk.d[k])); } });
    var tot = typeof W.__afkStatTotal === 'function' ? N(W.__afkStatTotal(k)) : N(p.d && p.d[k]);
    var src = p._afkStatSrc, pre = src ? src.pre[k] : null, post = src ? src.post[k] : null;
    out.push(['創角基礎', b, '']);
    out.push(['配點', a, '升級點數（Lv50 起每級 1 點、星辰藥水）分配的點數']);
    out.push(['萬能藥', pn, '']);
    out.push(['裝備本身', eq, eqList.join('、')]);
    out.push(['魔法、增益', bf, bfList.join('、')]);
    if (pre != null) {
      out.push(['套裝、收集、願望、遺物詞綴', pre - b - a - pn - eq - bf, '套裝效果、魔法娃娃全收集、巨靈的願望、百變的透明內衣、百變化身等']);
      out.push(['其他系統加成', post - pre, '至高的支配全能力、天賦、巔峰、城堡、標籤卡換算等']);
      if (tot !== post) out.push(['之後才加的', tot - post, '四大軍王、白鳥套裝的魅力、席琳夢域的魅力等']);
    } else out.push(['其他', tot - b - a - pn - eq - bf, '']);
    return { rows: out, total: tot };
  };
  var html = function (k) {
    var p = (typeof player !== 'undefined' && player && player.cls) ? player : null; if (!p || !p.d || !NM[k]) return '';
    var r = rows(p, k);
    var h = '<div class="afk-ss"><b class="afk-ss-t">點數從哪裡來</b><table>';
    r.rows.forEach(function (x) {
      if (!x[1] && x[0] !== '創角基礎' && x[0] !== '配點') return;
      h += '<tr><td>' + esc(x[0]) + (x[2] ? '<small>' + esc(x[2]) + '</small>' : '') + '</td><td class="' + (x[1] < 0 ? 'neg' : '') + '">' + (x[1] > 0 ? '+' : '') + x[1] + '</td></tr>';
    });
    h += '<tr class="sum"><td>合計</td><td>' + r.total + '</td></tr></table>';
    if (N(p.bonus) > 0) h += '<p class="afk-ss-n">還有 ' + N(p.bonus) + ' 點升級點數沒分配。</p>';
    return h + '</div>';
  };
  // 掛在原本的「下一個能力門檻」視窗裡（點六大屬性就會開那個視窗）
  var lastStat = null;
  document.addEventListener('click', function (e) {
    var el = e.target && e.target.closest && e.target.closest('#tab-stats .ability-primary-control');
    if (!el) return;
    lastStat = K6.filter(function (k) { return el.classList.contains('ability-primary-' + k); })[0] || null;
  }, true);
  document.addEventListener('keydown', function (e) { var el = e.target && e.target.closest && e.target.closest('#tab-stats .ability-primary-control'); if (el) lastStat = K6.filter(function (k) { return el.classList.contains('ability-primary-' + k); })[0] || null; }, true);
  var inject = function () {
    var m = document.getElementById('attribute-help'); if (!m || m.querySelector('.afk-ss')) return;
    var k = lastStat;
    if (!k) { var t = (m.querySelector('h2') || {}).textContent || ''; k = K6.filter(function (x) { return t.indexOf(NM[x]) === 0; })[0]; }
    var body = m.querySelector('.attribute-help-body'); if (!body || !k) return;
    var first = body.querySelector('p');
    var box = document.createElement('div'); box.innerHTML = html(k);
    if (first && first.nextSibling) body.insertBefore(box.firstChild, first.nextSibling); else body.appendChild(box.firstChild);
  };
  if (typeof MutationObserver === 'function') new MutationObserver(function (ms) { for (var i = 0; i < ms.length; i++) if (ms[i].addedNodes.length) { inject(); break; } }).observe(document.body || document.documentElement, { childList: true });
  var css = document.createElement('style');
  css.textContent = '#attribute-help .afk-ss{border:1px solid #766846;background:#151b22;padding:8px 10px;margin:0 0 12px}'
    + '#attribute-help .afk-ss-t{color:#dcc58e;margin-bottom:4px}#attribute-help .afk-ss table{width:100%;border-collapse:collapse}'
    + '#attribute-help .afk-ss td{padding:3px 2px;border-top:1px solid #2a323c;vertical-align:top;font-size:13px}'
    + '#attribute-help .afk-ss td:last-child{text-align:right;font-weight:700;color:#e5d9b4;white-space:nowrap;padding-left:8px}#attribute-help .afk-ss td.neg{color:#fca5a5}'
    + '#attribute-help .afk-ss small{display:block;font-size:11px;color:#8f999e}#attribute-help .afk-ss tr.sum td{border-top:2px solid #766846;color:#fff}'
    + '#attribute-help .afk-ss-n{margin:6px 0 0;font-size:12px;color:#93c5fd}';
  (document.head || document.documentElement).appendChild(css);
  W.__afkStatSrc = { rows: rows, html: html };
})();

}catch(e){try{console.error("[pack] afk-statsrc.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-tagcard-data.js */
/* afk-tagcard-data.js — 標籤卡能力資料（752 張：一般怪 621、頭目 131；由 scratchpad gen_tag.py 依怪物等級、種族、屬性、法術產生）
 *   每張：b 頭目、i 怪物編號、lv、r 種族、e 屬性、z 大小、s[星] = 該星新增的能力 [{k: 種類, …}]；文字在 afk-tagcard.js 組。 */
window.AFK_TAGCARD_DATA={"妖魔":{"b":0,"s":[[{"k":"parity","a":"dex","b":"str","n":16,"odd":0}],[{"k":"pet","v":6}],[{"k":"chase","c":2}],[{"k":"resist","c":10}]],"i":"orc","lv":2,"r":"妖魔","e":"fire","z":"S"},"哥布林":{"b":0,"s":[[{"k":"lowDr","v":7}],[{"k":"parity","a":"dex","b":"int","n":16,"odd":1}],[{"k":"leech","v":0.2}],[{"k":"bite","n":5}]],"i":"goblin","lv":2,"r":"哥布林","e":"earth","z":"S"},"妖魔弓箭手":{"b":0,"s":[[{"k":"bite","n":5}],[{"k":"parity","a":"wis","b":"dex","n":16,"odd":0}],[{"k":"chase","c":2}],[{"k":"resist","c":10}]],"i":"orc_archer","lv":3,"r":"妖魔","e":"fire","z":"S"},"地靈":{"b":0,"s":[[{"k":"parity","a":"con","b":"str","n":16,"odd":1}],[{"k":"race","r":"地靈","v":6}],[{"k":"magDr","v":3}],[{"k":"killHeal","v":2}]],"i":"gremlin","lv":3,"r":"地靈","e":"earth","z":"S"},"侏儒":{"b":0,"s":[[{"k":"regen","v":0.5}],[{"k":"parity","a":"wis","b":"cha","n":16,"odd":0}],[{"k":"bite","n":5}],[{"k":"chase","c":2}]],"i":"侏儒","lv":5,"r":"侏儒","e":"earth","z":"S"},"狼":{"b":0,"s":[[{"k":"echo","c":2}],[{"k":"parity","a":"wis","b":"str","n":16,"odd":1}],[{"k":"bite","n":5}],[{"k":"recoil","v":15}]],"i":"nm_003","lv":4,"r":"動物","e":"wind","z":"S"},"人形殭屍":{"b":0,"s":[[{"k":"parity","a":"int","b":"con","n":16,"odd":0}],[{"k":"boss","v":7}],[{"k":"killMp","v":5}],[{"k":"physDr","v":3}]],"i":"zombie","lv":6,"r":"不死","e":"earth","z":"S"},"妖魔鬥士":{"b":0,"s":[[{"k":"summon","v":6}],[{"k":"parity","a":"int","b":"str","n":16,"odd":1}],[{"k":"boss","v":7}],[{"k":"dr","v":2}]],"i":"fighter","lv":8,"r":"妖魔","e":"fire","z":"S"},"冰原狼人":{"b":0,"s":[[{"k":"killHeal","v":2}],[{"k":"parity","a":"dex","b":"wis","n":16,"odd":1}],[{"k":"bite","n":5}],[{"k":"boss","v":7}]],"i":"ice_wolf","lv":8,"r":"狼人","e":"wind","z":"S"},"狼人":{"b":0,"s":[[{"k":"bossDr","v":3}],[{"k":"parity","a":"dex","b":"str","n":16,"odd":0}],[{"k":"petHeal","c":3}],[{"k":"mpTick","v":4}]],"i":"wolf","lv":9,"r":"狼人","e":"wind","z":"S"},"侏儒戰士":{"b":0,"s":[[{"k":"petHeal","c":3}],[{"k":"parity","a":"int","b":"wis","n":16,"odd":0}],[{"k":"boss","v":6}],[{"k":"lowDr","v":7}]],"i":"gnome_warrior","lv":9,"r":"侏儒","e":"earth","z":"S"},"骷髏":{"b":0,"s":[[{"k":"parity","a":"con","b":"cha","n":16,"odd":0}],[{"k":"size","s":"S","v":5}],[{"k":"mpTick","v":4}],[{"k":"ero","v":10}]],"i":"skeleton","lv":10,"r":"不死","e":"earth","z":"S"},"妖魔法師":{"b":0,"s":[[{"k":"parity","a":"int","b":"wis","n":16,"odd":0}],[{"k":"vuln","t":"fire","v":5}],[{"k":"ero","v":10}],[{"k":"killMp","v":5}]],"i":"orc_mage","lv":12,"r":"妖魔","e":"fire","z":"S"},"石頭高崙":{"b":0,"s":[[{"k":"parity","a":"int","b":"str","n":16,"odd":1}],[{"k":"summon","v":8}],[{"k":"ero","v":10}],[{"k":"echo","c":2}]],"i":"stone_golem","lv":13,"r":"高崙","e":"earth","z":"L"},"哈柏哥布林":{"b":0,"s":[[{"k":"parity","a":"wis","b":"int","n":16,"odd":0}],[{"k":"cheat","cd":270}],[{"k":"killHeal","v":2}],[{"k":"summon","v":8}]],"i":"hobgoblin","lv":14,"r":"哥布林","e":"earth","z":"S"},"黑騎士":{"b":0,"s":[[{"k":"parity","a":"dex","b":"con","n":16,"odd":0}],[{"k":"summon","v":7}],[{"k":"bossDr","v":3}],[{"k":"magic","v":8}]],"i":"b_knight","lv":16,"r":"黑騎士","e":"none","z":"S"},"食屍鬼":{"b":0,"s":[[{"k":"parity","a":"cha","b":"int","n":16,"odd":0}],[{"k":"boss","v":5}],[{"k":"mpTick","v":4}],[{"k":"magDr","v":3}]],"i":"ghoul","lv":16,"r":"不死","e":"earth","z":"S"},"史巴托":{"b":0,"s":[[{"k":"parity","a":"con","b":"cha","n":16,"odd":0}],[{"k":"bite","n":5}],[{"k":"regen","v":0.5}],[{"k":"ele","e":"earth","v":5}]],"i":"sparto","lv":16,"r":"不死","e":"earth","z":"S"},"萊肯":{"b":0,"s":[[{"k":"ele","e":"wind","v":8}],[{"k":"parity","a":"con","b":"str","n":16,"odd":0}],[{"k":"pet","v":5}],[{"k":"resist","c":10}]],"i":"lycan","lv":17,"r":"狼人","e":"wind","z":"S"},"龍龜":{"b":0,"s":[[{"k":"petHeal","c":3}],[{"k":"parity","a":"int","b":"dex","n":16,"odd":1}],[{"k":"nextPhys","c":3}],[{"k":"dr","v":2}]],"i":"dragon_turtle","lv":24,"r":"龍龜","e":"water","z":"L"},"蘑菇":{"b":0,"s":[[{"k":"parity","a":"int","b":"wis","n":16,"odd":0}],[{"k":"shield","v":16}],[{"k":"summon","v":5}],[{"k":"size","s":"S","v":5}]],"i":"nm_002","lv":4,"r":"蘑菇","e":"earth","z":"S"},"甘地妖魔":{"b":0,"s":[[{"k":"parity","a":"cha","b":"str","n":16,"odd":0}],[{"k":"race","r":"妖魔","v":5}],[{"k":"cheat","cd":270}],[{"k":"potion","v":16}]],"i":"gandi_orc","lv":10,"r":"妖魔","e":"fire","z":"S"},"羅孚妖魔":{"b":0,"s":[[{"k":"potion","v":14}],[{"k":"parity","a":"wis","b":"dex","n":16,"odd":0}],[{"k":"pet","v":5}],[{"k":"boss","v":6}]],"i":"rova_orc","lv":13,"r":"妖魔","e":"fire","z":"S"},"阿吐巴妖魔":{"b":0,"s":[[{"k":"killHeal","v":2}],[{"k":"parity","a":"cha","b":"str","n":16,"odd":0}],[{"k":"pet","v":7}],[{"k":"magic","v":6}]],"i":"atuba_orc","lv":15,"r":"妖魔","e":"fire","z":"S"},"都達瑪拉妖魔":{"b":0,"s":[[{"k":"parity","a":"int","b":"dex","n":16,"odd":1}],[{"k":"petHeal","c":3}],[{"k":"race","r":"妖魔","v":5}],[{"k":"cheat","cd":270}]],"i":"duda_orc","lv":15,"r":"妖魔","e":"fire","z":"S"},"那魯加妖魔":{"b":0,"s":[[{"k":"parity","a":"dex","b":"con","n":16,"odd":1}],[{"k":"killMp","v":5}],[{"k":"bite","n":5}],[{"k":"ranged","v":5}]],"i":"neruga_orc","lv":17,"r":"妖魔","e":"fire","z":"S"},"污染的安特":{"b":0,"s":[[{"k":"parity","a":"cha","b":"con","n":16,"odd":0}],[{"k":"echo","c":2}],[{"k":"lowDr","v":9}],[{"k":"regen","v":0.5}]],"i":"nm_007","lv":6,"r":"安特","e":"none","z":"S"},"污染的潘":{"b":0,"s":[[{"k":"ero","v":10}],[{"k":"parity","a":"con","b":"cha","n":16,"odd":1}],[{"k":"killMp","v":5}],[{"k":"bite","n":5}]],"i":"nm_009","lv":10,"r":"潘","e":"fire","z":"S"},"袋鼠":{"b":0,"s":[[{"k":"parity","a":"wis","b":"cha","n":16,"odd":1}],[{"k":"resist","c":10}],[{"k":"bite","n":5}],[{"k":"potion","v":16}]],"i":"wild_kangaroo","lv":5,"r":"動物","e":"none","z":"S"},"污染的地精靈":{"b":0,"s":[[{"k":"bite","n":5}],[{"k":"parity","a":"str","b":"wis","n":16,"odd":0}],[{"k":"ele","e":"earth","v":7}],[{"k":"eleDr","e":"earth","v":5}]],"i":"nm_001","lv":3,"r":"元素","e":"earth","z":"S"},"卡司特":{"b":0,"s":[[{"k":"chase","c":2}],[{"k":"parity","a":"wis","b":"cha","n":16,"odd":0}],[{"k":"resist","c":10}],[{"k":"leech","v":0.2}]],"i":"gaster","lv":21,"r":"卡司特","e":"earth","z":"S"},"夏洛伯":{"b":0,"s":[[{"k":"size","s":"L","v":6}],[{"k":"parity","a":"int","b":"dex","n":16,"odd":1}],[{"k":"petHeal","c":3}],[{"k":"cheat","cd":270}]],"i":"spider","lv":14,"r":"蜘蛛","e":"earth","z":"L"},"長老":{"b":0,"s":[[{"k":"size","s":"S","v":5}],[{"k":"parity","a":"cha","b":"con","n":16,"odd":0}],[{"k":"resist","c":10}],[{"k":"killMp","v":5}]],"i":"elder","lv":21,"r":"長老","e":"none","z":"S"},"克特":{"b":1,"s":[[{"k":"eleDr","e":"fire","v":13.0},{"k":"race","r":"黑騎士","v":6.5}],[{"k":"cast","sk":"盾擊","c":1}],[{"k":"bossLow","v":13.0},{"k":"castUp","sk":"盾擊","c":5}],[{"k":"counter","sk":"極道落雷","c":3},{"k":"leech","v":0.6},{"k":"castUp","sk":"盾擊","c":8}]],"i":"kurt","lv":65,"r":"黑騎士","e":"none","z":"S"},"牧羊犬":{"b":0,"s":[[{"k":"melee","v":8}],[{"k":"parity","a":"str","b":"int","n":16,"odd":0}],[{"k":"pet","v":7}],[{"k":"lowDr","v":10}]],"i":"nm_035","lv":5,"r":"動物","e":"earth","z":"S"},"杜賓狗":{"b":0,"s":[[{"k":"regen","v":0.5}],[{"k":"parity","a":"cha","b":"con","n":16,"odd":1}],[{"k":"bite","n":5}],[{"k":"nextPhys","c":3}]],"i":"doberman","lv":6,"r":"動物","e":"fire","z":"S"},"漂浮之眼":{"b":0,"s":[[{"k":"nextPhys","c":3}],[{"k":"parity","a":"str","b":"con","n":16,"odd":0}],[{"k":"cheat","cd":270}],[{"k":"mpTick","v":4}]],"i":"floating_eye","lv":7,"r":"眼魔","e":"none","z":"S"},"骷髏弓箭手":{"b":0,"s":[[{"k":"parity","a":"cha","b":"wis","n":16,"odd":0}],[{"k":"petHeal","c":3}],[{"k":"mpTick","v":4}],[{"k":"nextPhys","c":3}]],"i":"skel_archer","lv":12,"r":"不死","e":"earth","z":"S"},"骷髏斧手":{"b":0,"s":[[{"k":"parity","a":"cha","b":"dex","n":16,"odd":1}],[{"k":"summon","v":7}],[{"k":"regen","v":0.5}],[{"k":"echo","c":2}]],"i":"skel_axe","lv":13,"r":"不死","e":"earth","z":"S"},"骷髏槍兵":{"b":0,"s":[[{"k":"parity","a":"str","b":"int","n":16,"odd":1}],[{"k":"cheat","cd":270}],[{"k":"killMp","v":5}],[{"k":"summon","v":7}]],"i":"skel_spear","lv":13,"r":"不死","e":"earth","z":"S"},"巴風特":{"b":1,"s":[[{"k":"eleDr","e":"earth","v":12.2},{"k":"ele","e":"earth","v":6.1}],[{"k":"cast","sk":"地裂術","c":1}],[{"k":"bossDr","v":10.2},{"k":"castUp","sk":"地裂術","c":5}],[{"k":"counter","sk":"震裂術","c":3},{"k":"summon","v":7},{"k":"castUp","sk":"地裂術","c":8}]],"i":"baphomet","lv":61,"r":"惡魔","e":"earth","z":"S"},"妖魔巡守":{"b":0,"s":[[{"k":"parity","a":"str","b":"wis","n":16,"odd":0}],[{"k":"pet","v":8}],[{"k":"vuln","t":"fire","v":5}],[{"k":"magDr","v":3}]],"i":"orc_scout","lv":14,"r":"妖魔","e":"fire","z":"S"},"黑暗精靈":{"b":0,"s":[[{"k":"parity","a":"int","b":"con","n":16,"odd":1}],[{"k":"bite","n":5}],[{"k":"race","r":"黑暗精靈","v":7}],[{"k":"cheat","cd":270}]],"i":"dark_elf","lv":27,"r":"黑暗精靈","e":"earth","z":"S"},"歐吉":{"b":0,"s":[[{"k":"killHeal","v":2}],[{"k":"parity","a":"dex","b":"cha","n":16,"odd":1}],[{"k":"bite","n":5}],[{"k":"magic","v":8}]],"i":"ogre_warrior","lv":28,"r":"歐吉","e":"none","z":"L"},"卡司特王":{"b":0,"s":[[{"k":"parity","a":"cha","b":"wis","n":16,"odd":1}],[{"k":"petHeal","c":4}],[{"k":"melee","v":6}],[{"k":"dr","v":3}]],"i":"gaster_king","lv":33,"r":"卡司特","e":"earth","z":"S"},"猴子":{"b":0,"s":[[{"k":"vuln","t":"water","v":5}],[{"k":"parity","a":"cha","b":"str","n":16,"odd":0}],[{"k":"summon","v":7}],[{"k":"resist","c":10}]],"i":"wild_monkey","lv":5,"r":"動物","e":"none","z":"S"},"狂野之毒":{"b":0,"s":[[{"k":"recoil","v":15}],[{"k":"parity","a":"wis","b":"str","n":16,"odd":1}],[{"k":"bite","n":5}],[{"k":"shield","v":14}]],"i":"pirate_wildpoison","lv":18,"r":"動物","e":"wind","z":"S"},"狂暴蜥蜴人":{"b":0,"s":[[{"k":"summon","v":5}],[{"k":"parity","a":"wis","b":"str","n":16,"odd":1}],[{"k":"nextPhys","c":3}],[{"k":"bossDr","v":3}]],"i":"pirate_lizardrage","lv":20,"r":"蜥蜴人","e":"wind","z":"S"},"狂野毒牙":{"b":0,"s":[[{"k":"nextPhys","c":3}],[{"k":"parity","a":"cha","b":"wis","n":16,"odd":1}],[{"k":"summon","v":5}],[{"k":"lowDr","v":9}]],"i":"pirate_wildfang","lv":18,"r":"動物","e":"earth","z":"S"},"狂野之魔":{"b":0,"s":[[{"k":"bossDr","v":3}],[{"k":"parity","a":"str","b":"cha","n":16,"odd":1}],[{"k":"pet","v":6}],[{"k":"potion","v":16}]],"i":"pirate_wilddemon","lv":20,"r":"動物","e":"wind","z":"S"},"高等蜥蜴人":{"b":0,"s":[[{"k":"parity","a":"cha","b":"con","n":16,"odd":1}],[{"k":"nextPhys","c":3}],[{"k":"ero","v":10}],[{"k":"killHeal","v":2}]],"i":"pirate_lizardhigh","lv":25,"r":"蜥蜴人","e":"water","z":"S"},"藍尾蜥蜴":{"b":0,"s":[[{"k":"killHeal","v":2}],[{"k":"parity","a":"int","b":"dex","n":16,"odd":1}],[{"k":"summon","v":6}],[{"k":"echo","c":2}]],"i":"pirate_bluetail","lv":24,"r":"動物","e":"water","z":"S"},"奇異鸚鵡":{"b":0,"s":[[{"k":"cheat","cd":270}],[{"k":"parity","a":"cha","b":"con","n":16,"odd":0}],[{"k":"petHeal","c":3}],[{"k":"potion","v":10}]],"i":"pirate_parrot","lv":25,"r":"動物","e":"wind","z":"S"},"藏寶箱":{"b":0,"s":[[{"k":"mpTick","v":4}],[{"k":"parity","a":"wis","b":"int","n":16,"odd":0}],[{"k":"pet","v":5}],[{"k":"boss","v":7}]],"i":"pirate_chest","lv":1,"r":"寶箱","e":"none","z":"S"},"老虎":{"b":0,"s":[[{"k":"parity","a":"str","b":"dex","n":16,"odd":1}],[{"k":"size","s":"S","v":8}],[{"k":"pet","v":6}],[{"k":"ero","v":10}]],"i":"wild_tiger","lv":5,"r":"動物","e":"earth","z":"S"},"高麗幼犬":{"b":0,"s":[[{"k":"parity","a":"cha","b":"str","n":16,"odd":1}],[{"k":"regen","v":0.5}],[{"k":"summon","v":6}],[{"k":"ele","e":"earth","v":5}]],"i":"wild_koreapup","lv":5,"r":"動物","e":"none","z":"S"},"浣熊":{"b":0,"s":[[{"k":"race","r":"動物","v":8}],[{"k":"parity","a":"con","b":"int","n":16,"odd":0}],[{"k":"summon","v":8}],[{"k":"physDr","v":3}]],"i":"wild_raccoon","lv":5,"r":"動物","e":"none","z":"S"},"海賊骷髏":{"b":0,"s":[[{"k":"parity","a":"cha","b":"str","n":16,"odd":1}],[{"k":"resist","c":10}],[{"k":"potion","v":16}],[{"k":"petHeal","c":3}]],"i":"pirate_skeleton","lv":25,"r":"不死","e":"earth","z":"S"},"重裝蜥蜴人":{"b":0,"s":[[{"k":"parity","a":"con","b":"wis","n":16,"odd":0}],[{"k":"pet","v":6}],[{"k":"ele","e":"wind","v":6}],[{"k":"ero","v":10}]],"i":"pirate_lizardheavy","lv":24,"r":"蜥蜴人","e":"wind","z":"S"},"海賊骷髏士兵":{"b":0,"s":[[{"k":"chase","c":2}],[{"k":"parity","a":"con","b":"str","n":16,"odd":1}],[{"k":"killHeal","v":2}],[{"k":"lowDr","v":9}]],"i":"pirate_skelsoldier","lv":28,"r":"不死","e":"earth","z":"S"},"海賊骷髏刀手":{"b":0,"s":[[{"k":"parity","a":"con","b":"int","n":16,"odd":0}],[{"k":"chase","c":3}],[{"k":"shield","v":10}],[{"k":"magDr","v":4}]],"i":"pirate_skelblade","lv":32,"r":"不死","e":"earth","z":"S"},"海賊骷髏首領":{"b":0,"s":[[{"k":"summon","v":7}],[{"k":"parity","a":"con","b":"str","n":16,"odd":1}],[{"k":"potion","v":14}],[{"k":"boss","v":8}]],"i":"pirate_skelchief","lv":32,"r":"不死","e":"earth","z":"S"},"德雷克":{"b":1,"s":[[{"k":"eleDr","e":"earth","v":8.4},{"k":"ele","e":"earth","v":4.2}],[{"k":"cast","sk":"迴旋斬","c":1}],[{"k":"boss","v":8.4},{"k":"castUp","sk":"迴旋斬","c":5}],[{"k":"dual","a":"earth","b":"wind","v":5},{"k":"size","s":"S","v":4.2},{"k":"castUp","sk":"迴旋斬","c":8}]],"i":"pirate_drake","lv":42,"r":"不死","e":"earth","z":"S"},"地之牙":{"b":0,"s":[[{"k":"melee","v":6}],[{"k":"parity","a":"wis","b":"str","n":16,"odd":1}],[{"k":"bossDr","v":4}],[{"k":"leech","v":0.4}]],"i":"elf_earthfang","lv":40,"r":"元素","e":"earth","z":"S"},"風之牙":{"b":0,"s":[[{"k":"bite","n":5}],[{"k":"parity","a":"con","b":"int","n":16,"odd":1}],[{"k":"echo","c":3}],[{"k":"ero","v":15}]],"i":"elf_windfang","lv":40,"r":"元素","e":"wind","z":"S"},"水之牙":{"b":0,"s":[[{"k":"killMp","v":8}],[{"k":"parity","a":"dex","b":"cha","n":16,"odd":1}],[{"k":"bite","n":5}],[{"k":"race","r":"元素","v":8}]],"i":"elf_waterfang","lv":40,"r":"元素","e":"water","z":"S"},"火之牙":{"b":0,"s":[[{"k":"parity","a":"int","b":"wis","n":16,"odd":0}],[{"k":"boss","v":7}],[{"k":"physDr","v":4}],[{"k":"potion","v":16}]],"i":"elf_firefang","lv":40,"r":"元素","e":"fire","z":"S"},"水靈之主":{"b":0,"s":[[{"k":"parity","a":"str","b":"dex","n":16,"odd":1}],[{"k":"size","s":"S","v":5}],[{"k":"dr","v":3}],[{"k":"killHeal","v":3}]],"i":"elf_waterlord","lv":45,"r":"元素","e":"water","z":"S"},"深淵食屍鬼":{"b":0,"s":[[{"k":"parity","a":"cha","b":"int","n":16,"odd":1}],[{"k":"petHeal","c":4}],[{"k":"killHeal","v":3}],[{"k":"vuln","t":"mg","v":5}]],"i":"abyss_ghoul","lv":45,"r":"不死","e":"earth","z":"S"},"深淵弓箭手":{"b":0,"s":[[{"k":"parity","a":"int","b":"str","n":16,"odd":1}],[{"k":"race","r":"不死","v":6}],[{"k":"potion","v":14}],[{"k":"eleDr","e":"earth","v":8}]],"i":"abyss_archer","lv":45,"r":"不死","e":"earth","z":"S"},"地靈之主":{"b":0,"s":[[{"k":"parity","a":"int","b":"cha","n":16,"odd":1}],[{"k":"vuln","t":"mg","v":5}],[{"k":"physDr","v":4}],[{"k":"killHeal","v":3}]],"i":"elf_earthlord","lv":45,"r":"元素","e":"earth","z":"S"},"風靈之主":{"b":0,"s":[[{"k":"resist","c":15}],[{"k":"parity","a":"str","b":"wis","n":16,"odd":0}],[{"k":"killMp","v":8}],[{"k":"summon","v":7}]],"i":"elf_windlord","lv":45,"r":"元素","e":"wind","z":"S"},"火靈之主":{"b":0,"s":[[{"k":"vuln","t":"mg","v":5}],[{"k":"parity","a":"str","b":"cha","n":16,"odd":0}],[{"k":"resist","c":15}],[{"k":"leech","v":0.4}]],"i":"elf_firelord","lv":45,"r":"元素","e":"fire","z":"S"},"西斯":{"b":0,"s":[[{"k":"size","s":"S","v":6}],[{"k":"parity","a":"cha","b":"wis","n":16,"odd":1}],[{"k":"potion","v":16}],[{"k":"lowDr","v":10}]],"i":"abyss_sith","lv":50,"r":"不死","e":"earth","z":"S"},"深淵水靈":{"b":0,"s":[[{"k":"parity","a":"cha","b":"dex","n":16,"odd":1}],[{"k":"dr","v":3}],[{"k":"mpTick","v":6}],[{"k":"petHeal","c":4}]],"i":"abyss_water","lv":55,"r":"元素","e":"water","z":"S"},"深淵地靈":{"b":0,"s":[[{"k":"parity","a":"int","b":"wis","n":16,"odd":1}],[{"k":"killHeal","v":3}],[{"k":"bite","n":5}],[{"k":"race","r":"元素","v":6}]],"i":"abyss_earth","lv":55,"r":"元素","e":"earth","z":"S"},"深淵風靈":{"b":0,"s":[[{"k":"chase","c":3}],[{"k":"parity","a":"str","b":"wis","n":16,"odd":0}],[{"k":"ero","v":15}],[{"k":"mpTick","v":6}]],"i":"abyss_wind","lv":55,"r":"元素","e":"wind","z":"S"},"深淵火靈":{"b":0,"s":[[{"k":"parity","a":"cha","b":"dex","n":16,"odd":1}],[{"k":"regen","v":1.0}],[{"k":"bite","n":5}],[{"k":"nextPhys","c":4}]],"i":"abyss_fire","lv":55,"r":"元素","e":"fire","z":"S"},"曼波兔":{"b":0,"s":[[{"k":"resist","c":15}],[{"k":"parity","a":"int","b":"wis","n":16,"odd":1}],[{"k":"potion","v":10}],[{"k":"pet","v":8}]],"i":"mambo_rabbit","lv":50,"r":"精靈","e":"none","z":"S"},"深淵之主":{"b":1,"s":[[{"k":"eleDr","e":"earth","v":13.0},{"k":"race","r":"惡魔","v":6.5}],[{"k":"cast","sk":"火焰之舞","c":1}],[{"k":"boss","v":13.0},{"k":"castUp","sk":"火焰之舞","c":5}],[{"k":"counter","sk":"燃燒的火球","c":3},{"k":"size","s":"S","v":6.5},{"k":"castUp","sk":"火焰之舞","c":8}]],"i":"abyss_lord","lv":65,"r":"惡魔","e":"none","z":"S"},"魔蝙蝠":{"b":0,"s":[[{"k":"parity","a":"int","b":"cha","n":16,"odd":0}],[{"k":"potion","v":12}],[{"k":"pet","v":5}],[{"k":"size","s":"S","v":8}]],"i":"demon_bat","lv":22,"r":"野獸","e":"wind","z":"S"},"黑暗妖精盜賊":{"b":0,"s":[[{"k":"parity","a":"cha","b":"wis","n":16,"odd":0}],[{"k":"nextPhys","c":3}],[{"k":"resist","c":10}],[{"k":"potion","v":12}]],"i":"de_thief","lv":28,"r":"黑暗妖精","e":"wind","z":"S"},"闇之精靈":{"b":0,"s":[[{"k":"parity","a":"cha","b":"dex","n":16,"odd":1}],[{"k":"size","s":"S","v":5}],[{"k":"magDr","v":3}],[{"k":"mpTick","v":4}]],"i":"dark_spirit_mob","lv":25,"r":"元素","e":"earth","z":"S"},"犰狳":{"b":0,"s":[[{"k":"nextPhys","c":3}],[{"k":"parity","a":"int","b":"dex","n":16,"odd":0}],[{"k":"bite","n":5}],[{"k":"lowDr","v":7}]],"i":"armadillo","lv":25,"r":"野獸","e":"earth","z":"S"},"魔熊":{"b":0,"s":[[{"k":"boss","v":7}],[{"k":"parity","a":"dex","b":"con","n":16,"odd":1}],[{"k":"bite","n":5}],[{"k":"resist","c":10}]],"i":"demon_bear","lv":26,"r":"野獸","e":"earth","z":"L"},"黑暗妖精警衛(十字弓)":{"b":0,"s":[[{"k":"parity","a":"dex","b":"cha","n":16,"odd":0}],[{"k":"shield","v":10}],[{"k":"petHeal","c":4}],[{"k":"melee","v":6}]],"i":"de_gate_xbow","lv":36,"r":"黑暗妖精","e":"none","z":"S"},"黑暗妖精魔法學徒":{"b":0,"s":[[{"k":"bite","n":5}],[{"k":"parity","a":"dex","b":"int","n":16,"odd":1}],[{"k":"chase","c":2}],[{"k":"magDr","v":3}]],"i":"de_gate_apprentice","lv":26,"r":"黑暗妖精","e":"none","z":"S"},"歐姆民兵":{"b":0,"s":[[{"k":"bite","n":5}],[{"k":"parity","a":"dex","b":"con","n":16,"odd":1}],[{"k":"magDr","v":3}],[{"k":"boss","v":8}]],"i":"ohm_militia","lv":26,"r":"歐姆","e":"none","z":"S"},"毒蠍":{"b":0,"s":[[{"k":"echo","c":2}],[{"k":"parity","a":"con","b":"str","n":16,"odd":1}],[{"k":"bossDr","v":3}],[{"k":"shield","v":12}]],"i":"scorpion","lv":26,"r":"毒蠍","e":"fire","z":"L"},"闇精靈王":{"b":0,"s":[[{"k":"parity","a":"int","b":"str","n":16,"odd":0}],[{"k":"dr","v":2}],[{"k":"regen","v":0.5}],[{"k":"petHeal","c":3}]],"i":"dark_spirit_king","lv":28,"r":"元素","e":"earth","z":"L"},"黑暗妖精警衛(矛)":{"b":0,"s":[[{"k":"shield","v":10}],[{"k":"parity","a":"int","b":"str","n":16,"odd":1}],[{"k":"pet","v":7}],[{"k":"size","s":"S","v":5}]],"i":"de_gate_spear","lv":40,"r":"黑暗妖精","e":"none","z":"S"},"金屬蜈蚣":{"b":0,"s":[[{"k":"leech","v":0.4}],[{"k":"parity","a":"cha","b":"str","n":16,"odd":1}],[{"k":"summon","v":5}],[{"k":"ele","e":"earth","v":5}]],"i":"metal_centipede","lv":30,"r":"蜈蚣","e":"earth","z":"L"},"莫妮亞":{"b":0,"s":[[{"k":"regen","v":1.0}],[{"k":"parity","a":"wis","b":"dex","n":16,"odd":1}],[{"k":"pet","v":5}],[{"k":"vuln","t":"earth","v":5}]],"i":"monia","lv":30,"r":"蜘蛛","e":"earth","z":"S"},"黑暗棲林者":{"b":0,"s":[[{"k":"ele","e":"fire","v":5}],[{"k":"parity","a":"str","b":"dex","n":16,"odd":0}],[{"k":"lowDr","v":8}],[{"k":"regen","v":1.0}]],"i":"darkdweller","lv":33,"r":"黑暗棲林者","e":"none","z":"S"},"歐姆裝甲兵":{"b":0,"s":[[{"k":"parity","a":"cha","b":"con","n":16,"odd":1}],[{"k":"shield","v":14}],[{"k":"physDr","v":3}],[{"k":"pet","v":5}]],"i":"ohm_armor","lv":23,"r":"歐姆","e":"water","z":"L"},"黑虎":{"b":0,"s":[[{"k":"parity","a":"wis","b":"cha","n":16,"odd":0}],[{"k":"vuln","t":"fire","v":5}],[{"k":"petHeal","c":4}],[{"k":"physDr","v":4}]],"i":"de_train_blacktiger","lv":40,"r":"野獸","e":"fire","z":"S"},"黑暗精靈使":{"b":0,"s":[[{"k":"chase","c":3}],[{"k":"parity","a":"wis","b":"int","n":16,"odd":0}],[{"k":"cheat","cd":240}],[{"k":"killHeal","v":3}]],"i":"dark_spirit_caller","lv":45,"r":"黑暗妖精","e":"earth","z":"S"},"喚獸師":{"b":0,"s":[[{"k":"parity","a":"wis","b":"str","n":16,"odd":0}],[{"k":"potion","v":12}],[{"k":"summon","v":6}],[{"k":"melee","v":6}]],"i":"de_train_summoner","lv":30,"r":"拉斯塔巴德","e":"earth","z":"S"},"黑暗妖精巡守":{"b":0,"s":[[{"k":"parity","a":"dex","b":"cha","n":16,"odd":0}],[{"k":"killHeal","v":3}],[{"k":"bite","n":5}],[{"k":"ele","e":"wind","v":5}]],"i":"de_gate_patrol","lv":38,"r":"黑暗妖精","e":"none","z":"S"},"黑暗妖精士兵":{"b":0,"s":[[{"k":"parity","a":"str","b":"dex","n":16,"odd":0}],[{"k":"bossDr","v":4}],[{"k":"killHeal","v":3}],[{"k":"petHeal","c":4}]],"i":"de_gate_soldier","lv":38,"r":"黑暗妖精","e":"none","z":"S"},"黑法師":{"b":0,"s":[[{"k":"cheat","cd":240}],[{"k":"parity","a":"dex","b":"wis","n":16,"odd":1}],[{"k":"killMp","v":8}],[{"k":"summon","v":7}]],"i":"de_lab_blackmage","lv":32,"r":"黑暗妖精","e":"none","z":"S"},"烈炎獸":{"b":0,"s":[[{"k":"killMp","v":8}],[{"k":"parity","a":"cha","b":"con","n":16,"odd":1}],[{"k":"bite","n":5}],[{"k":"echo","c":3}]],"i":"fire_beast","lv":48,"r":"地獄犬","e":"fire","z":"S"},"馴獸師":{"b":0,"s":[[{"k":"killMp","v":8}],[{"k":"parity","a":"str","b":"wis","n":16,"odd":1}],[{"k":"bite","n":5}],[{"k":"race","r":"黑暗妖精","v":6}]],"i":"beast_tamer","lv":40,"r":"黑暗妖精","e":"none","z":"S"},"黑暗妖精將軍":{"b":0,"s":[[{"k":"parity","a":"con","b":"cha","n":16,"odd":1}],[{"k":"vuln","t":"wind","v":5}],[{"k":"magDr","v":4}],[{"k":"regen","v":1.0}]],"i":"de_gate_general","lv":43,"r":"黑暗妖精","e":"none","z":"S"},"黑騎士搜索隊":{"b":0,"s":[[{"k":"parity","a":"dex","b":"int","n":16,"odd":0}],[{"k":"potion","v":14}],[{"k":"resist","c":10}],[{"k":"pet","v":7}]],"i":"nm_011","lv":16,"r":"黑騎士","e":"none","z":"S"},"食人妖精":{"b":0,"s":[[{"k":"parity","a":"dex","b":"wis","n":16,"odd":0}],[{"k":"petHeal","c":3}],[{"k":"echo","c":2}],[{"k":"eleDr","e":"fire","v":8}]],"i":"ogre","lv":22,"r":"食人妖精","e":"fire","z":"L"},"小獵犬":{"b":0,"s":[[{"k":"parity","a":"int","b":"wis","n":16,"odd":1}],[{"k":"ele","e":"water","v":6}],[{"k":"summon","v":8}],[{"k":"bossDr","v":3}]],"i":"wild_beagle","lv":5,"r":"動物","e":"none","z":"S"},"柯利":{"b":0,"s":[[{"k":"parity","a":"str","b":"int","n":16,"odd":1}],[{"k":"potion","v":10}],[{"k":"summon","v":6}],[{"k":"race","r":"動物","v":5}]],"i":"wild_collie","lv":5,"r":"動物","e":"none","z":"S"},"楊果里恩":{"b":0,"s":[[{"k":"parity","a":"wis","b":"con","n":16,"odd":0}],[{"k":"chase","c":2}],[{"k":"summon","v":6}],[{"k":"physDr","v":3}]],"i":"ungoliant","lv":18,"r":"蜘蛛","e":"earth","z":"L"},"西瑪":{"b":1,"s":[[{"k":"eleDr","e":"wind","v":8.4},{"k":"race","r":"四色","v":4.2}],[{"k":"cast","sk":"極光雷電","c":1}],[{"k":"bossLow","v":8.4},{"k":"castUp","sk":"極光雷電","c":5}],[{"k":"counter","sk":"暴風之刃","c":3},{"k":"size","s":"S","v":4.2},{"k":"castUp","sk":"極光雷電","c":8}]],"i":"sema","lv":42,"r":"四色","e":"none","z":"S"},"巴土瑟":{"b":1,"s":[[{"k":"eleDr","e":"earth","v":8.6},{"k":"race","r":"四色","v":4.3}],[{"k":"cast","sk":"地裂術","c":1}],[{"k":"boss","v":8.6},{"k":"castUp","sk":"地裂術","c":5}],[{"k":"counter","sk":"大地崩裂","c":3},{"k":"killHeal","v":3},{"k":"castUp","sk":"地裂術","c":8}]],"i":"batus","lv":43,"r":"四色","e":"none","z":"S"},"卡士柏":{"b":1,"s":[[{"k":"eleDr","e":"earth","v":8.8},{"k":"race","r":"四色","v":4.4}],[{"k":"cast","sk":"燃燒的火球","c":1}],[{"k":"bossLow","v":8.8},{"k":"castUp","sk":"燃燒的火球","c":5}],[{"k":"counter","sk":"烈焰風暴","c":3},{"k":"size","s":"S","v":4.4},{"k":"castUp","sk":"燃燒的火球","c":8}]],"i":"casper","lv":44,"r":"四色","e":"none","z":"S"},"馬庫爾":{"b":1,"s":[[{"k":"eleDr","e":"earth","v":9.0},{"k":"race","r":"四色","v":4.5}],[{"k":"cast","sk":"光箭","c":1}],[{"k":"boss","v":9.0},{"k":"castUp","sk":"光箭","c":5}],[{"k":"counter","sk":"冰霜新星","c":3},{"k":"regen","v":1.0},{"k":"castUp","sk":"光箭","c":8}]],"i":"marcus","lv":45,"r":"四色","e":"none","z":"S"},"地獄犬":{"b":0,"s":[[{"k":"parity","a":"con","b":"cha","n":16,"odd":0}],[{"k":"pet","v":6}],[{"k":"ele","e":"fire","v":8}],[{"k":"recoil","v":15}]],"i":"cerberus","lv":24,"r":"惡魔","e":"fire","z":"S"},"死亡騎士":{"b":1,"s":[[{"k":"physDr","v":5},{"k":"ele","e":"earth","v":7.5}],[{"k":"cast","sk":"地面震裂","c":1}],[{"k":"boss","v":15.0},{"k":"castUp","sk":"地面震裂","c":5}],[{"k":"counter","sk":"吸血鬼之吻","c":3},{"k":"size","s":"S","v":7.5},{"k":"castUp","sk":"地面震裂","c":8}]],"i":"dk","lv":75,"r":"不死","e":"earth","z":"S"},"怪手":{"b":0,"s":[[{"k":"parity","a":"wis","b":"str","n":16,"odd":0}],[{"k":"bite","n":5}],[{"k":"race","r":"魔法生物","v":6}],[{"k":"bossDr","v":3}]],"i":"nm_008","lv":8,"r":"魔法生物","e":"wind","z":"S"},"食人妖精王":{"b":0,"s":[[{"k":"parity","a":"con","b":"cha","n":16,"odd":0}],[{"k":"potion","v":16}],[{"k":"petHeal","c":4}],[{"k":"size","s":"L","v":7}]],"i":"ogre_king","lv":30,"r":"食人妖精","e":"fire","z":"L"},"巫師":{"b":0,"s":[[{"k":"pet","v":7}],[{"k":"parity","a":"int","b":"dex","n":16,"odd":1}],[{"k":"echo","c":3}],[{"k":"physDr","v":4}]],"i":"necromancer","lv":42,"r":"長老","e":"none","z":"S"},"安普長老":{"b":0,"s":[[{"k":"chase","c":2}],[{"k":"parity","a":"cha","b":"str","n":16,"odd":1}],[{"k":"ero","v":10}],[{"k":"shield","v":10}]],"i":"nm_006","lv":6,"r":"安普","e":"wind","z":"S"},"歐熊":{"b":0,"s":[[{"k":"killMp","v":5}],[{"k":"parity","a":"int","b":"dex","n":16,"odd":0}],[{"k":"petHeal","c":3}],[{"k":"boss","v":7}]],"i":"bear","lv":15,"r":"動物","e":"earth","z":"L"},"哈維":{"b":0,"s":[[{"k":"parity","a":"con","b":"str","n":16,"odd":0}],[{"k":"potion","v":10}],[{"k":"pet","v":8}],[{"k":"chase","c":2}]],"i":"harpy","lv":26,"r":"哈維","e":"wind","z":"S"},"巴列斯":{"b":1,"s":[[{"k":"ero","v":20},{"k":"ele","e":"earth","v":7.0}],[{"k":"cast","sk":"燃燒的火球","c":1}],[{"k":"boss","v":14.0},{"k":"castUp","sk":"燃燒的火球","c":5}],[{"k":"counter","sk":"地獄犬噴吐","c":3},{"k":"pet","v":6},{"k":"castUp","sk":"燃燒的火球","c":8}]],"i":"baless","lv":70,"r":"惡魔","e":"earth","z":"S"},"蜥蜴人":{"b":0,"s":[[{"k":"boss","v":5}],[{"k":"parity","a":"cha","b":"int","n":16,"odd":0}],[{"k":"cheat","cd":270}],[{"k":"shield","v":12}]],"i":"lizardman","lv":15,"r":"蜥蜴人","e":"water","z":"S"},"巨蟻":{"b":0,"s":[[{"k":"physDr","v":3}],[{"k":"parity","a":"cha","b":"dex","n":16,"odd":1}],[{"k":"bite","n":5}],[{"k":"mpTick","v":4}]],"i":"ant","lv":12,"r":"昆蟲","e":"earth","z":"S"},"邪惡蜥蜴":{"b":0,"s":[[{"k":"ero","v":15}],[{"k":"parity","a":"dex","b":"str","n":16,"odd":1}],[{"k":"potion","v":14}],[{"k":"bite","n":5}]],"i":"evil_lizard","lv":36,"r":"邪惡蜥蜴","e":"water","z":"L"},"巨大兵蟻":{"b":0,"s":[[{"k":"chase","c":2}],[{"k":"parity","a":"str","b":"int","n":16,"odd":1}],[{"k":"pet","v":8}],[{"k":"resist","c":10}]],"i":"giant_ant","lv":20,"r":"昆蟲","e":"earth","z":"L"},"格利芬":{"b":0,"s":[[{"k":"chase","c":3}],[{"k":"parity","a":"wis","b":"cha","n":16,"odd":0}],[{"k":"summon","v":7}],[{"k":"magDr","v":4}]],"i":"griffon","lv":31,"r":"格利芬","e":"wind","z":"L"},"白螞蟻群":{"b":0,"s":[[{"k":"parity","a":"cha","b":"str","n":16,"odd":1}],[{"k":"chase","c":2}],[{"k":"pet","v":5}],[{"k":"lowDr","v":10}]],"i":"ant_white","lv":25,"r":"昆蟲","e":"fire","z":"S"},"巨大白螞蟻":{"b":0,"s":[[{"k":"parity","a":"wis","b":"cha","n":16,"odd":0}],[{"k":"leech","v":0.2}],[{"k":"petHeal","c":3}],[{"k":"race","r":"昆蟲","v":7}]],"i":"ant_giant_white","lv":28,"r":"昆蟲","e":"water","z":"L"},"強化巨蟻":{"b":0,"s":[[{"k":"parity","a":"cha","b":"dex","n":16,"odd":1}],[{"k":"chase","c":3}],[{"k":"petHeal","c":4}],[{"k":"resist","c":15}]],"i":"ant_enh","lv":31,"r":"昆蟲","e":"wind","z":"S"},"強化白螞蟻群":{"b":0,"s":[[{"k":"chase","c":3}],[{"k":"parity","a":"dex","b":"str","n":16,"odd":1}],[{"k":"bite","n":5}],[{"k":"dr","v":3}]],"i":"ant_enh_white","lv":34,"r":"昆蟲","e":"fire","z":"S"},"巨大突擊螞蟻":{"b":0,"s":[[{"k":"recoil","v":20}],[{"k":"parity","a":"con","b":"dex","n":16,"odd":0}],[{"k":"summon","v":8}],[{"k":"shield","v":12}]],"i":"ant_assault","lv":37,"r":"昆蟲","e":"wind","z":"S"},"巨大強化白螞蟻":{"b":0,"s":[[{"k":"ele","e":"fire","v":5}],[{"k":"parity","a":"int","b":"con","n":16,"odd":1}],[{"k":"petHeal","c":4}],[{"k":"cheat","cd":240}]],"i":"ant_giant_enh_white","lv":40,"r":"昆蟲","e":"fire","z":"L"},"巨大守護螞蟻":{"b":0,"s":[[{"k":"parity","a":"str","b":"int","n":16,"odd":0}],[{"k":"chase","c":3}],[{"k":"pet","v":8}],[{"k":"bossDr","v":4}]],"i":"ant_guard","lv":44,"r":"昆蟲","e":"none","z":"L"},"巨蟻女皇":{"b":1,"s":[[{"k":"eleDr","e":"earth","v":14.0},{"k":"ele","e":"earth","v":7.0}],[{"k":"cast","sk":"震裂術","c":1}],[{"k":"bossDr","v":11.7},{"k":"castUp","sk":"震裂術","c":5}],[{"k":"dual","a":"earth","b":"wind","v":5},{"k":"bite","n":5},{"k":"castUp","sk":"震裂術","c":8}]],"i":"ant_queen","lv":70,"r":"螞蟻","e":"earth","z":"L"},"鱷魚":{"b":0,"s":[[{"k":"parity","a":"dex","b":"con","n":16,"odd":0}],[{"k":"ele","e":"water","v":5}],[{"k":"summon","v":5}],[{"k":"ero","v":10}]],"i":"croc","lv":10,"r":"動物","e":"water","z":"S"},"穴居人":{"b":0,"s":[[{"k":"pet","v":6}],[{"k":"parity","a":"dex","b":"cha","n":16,"odd":0}],[{"k":"bossDr","v":3}],[{"k":"size","s":"S","v":5}]],"i":"troglodyte","lv":15,"r":"亞人","e":"water","z":"S"},"蛇女":{"b":0,"s":[[{"k":"parity","a":"dex","b":"int","n":16,"odd":0}],[{"k":"resist","c":10}],[{"k":"killMp","v":5}],[{"k":"pet","v":8}]],"i":"lamia","lv":22,"r":"蛇女","e":"water","z":"L"},"巨大鱷魚":{"b":0,"s":[[{"k":"parity","a":"con","b":"int","n":16,"odd":0}],[{"k":"bossDr","v":4}],[{"k":"summon","v":8}],[{"k":"regen","v":1.0}]],"i":"giant_croc","lv":32,"r":"動物","e":"water","z":"L"},"多眼怪":{"b":0,"s":[[{"k":"parity","a":"str","b":"cha","n":16,"odd":1}],[{"k":"magic","v":6}],[{"k":"bossDr","v":4}],[{"k":"regen","v":1.0}]],"i":"beholder","lv":33,"r":"眼魔","e":"wind","z":"L"},"貓":{"b":0,"s":[[{"k":"killMp","v":5}],[{"k":"parity","a":"con","b":"wis","n":16,"odd":0}],[{"k":"summon","v":7}],[{"k":"echo","c":2}]],"i":"wild_cat","lv":5,"r":"動物","e":"none","z":"S"},"變形怪":{"b":0,"s":[[{"k":"parity","a":"wis","b":"con","n":16,"odd":1}],[{"k":"ero","v":15}],[{"k":"regen","v":1.0}],[{"k":"bite","n":5}]],"i":"doppelganger","lv":33,"r":"變形怪","e":"earth","z":"S"},"變形怪首領":{"b":1,"s":[[{"k":"lowDr","v":8},{"k":"ele","e":"wind","v":6.5}],[{"k":"cast","sk":"冰雪暴","c":1}],[{"k":"bossDr","v":10.8},{"k":"castUp","sk":"冰雪暴","c":5}],[{"k":"counter","sk":"火風暴","c":3},{"k":"recoil","v":25},{"k":"castUp","sk":"冰雪暴","c":8}]],"i":"doppel_boss","lv":65,"r":"變形怪","e":"wind","z":"S"},"蟹人":{"b":0,"s":[[{"k":"parity","a":"str","b":"int","n":16,"odd":0}],[{"k":"bossDr","v":3}],[{"k":"mpTick","v":4}],[{"k":"petHeal","c":3}]],"i":"crabman","lv":18,"r":"螃蟹","e":"water","z":"S"},"蟑螂人":{"b":0,"s":[[{"k":"shield","v":12}],[{"k":"parity","a":"cha","b":"wis","n":16,"odd":1}],[{"k":"petHeal","c":3}],[{"k":"melee","v":5}]],"i":"roach","lv":12,"r":"昆蟲","e":"earth","z":"S"},"鼠人":{"b":0,"s":[[{"k":"parity","a":"dex","b":"wis","n":16,"odd":0}],[{"k":"magDr","v":3}],[{"k":"leech","v":0.2}],[{"k":"summon","v":6}]],"i":"ratman","lv":20,"r":"鼠人","e":"earth","z":"S"},"人魚":{"b":0,"s":[[{"k":"parity","a":"dex","b":"int","n":16,"odd":0}],[{"k":"regen","v":0.5}],[{"k":"bite","n":5}],[{"k":"nextPhys","c":3}]],"i":"mermaid","lv":16,"r":"人魚","e":"water","z":"S"},"鯊魚":{"b":0,"s":[[{"k":"summon","v":5}],[{"k":"parity","a":"int","b":"con","n":16,"odd":1}],[{"k":"nextPhys","c":3}],[{"k":"dr","v":2}]],"i":"nm_010","lv":16,"r":"鯊魚","e":"water","z":"L"},"海星":{"b":0,"s":[[{"k":"ranged","v":5}],[{"k":"parity","a":"dex","b":"str","n":16,"odd":1}],[{"k":"cheat","cd":270}],[{"k":"leech","v":0.2}]],"i":"starfish","lv":20,"r":"海星","e":"water","z":"L"},"希爾黛斯":{"b":0,"s":[[{"k":"magDr","v":3}],[{"k":"parity","a":"con","b":"dex","n":16,"odd":1}],[{"k":"regen","v":0.5}],[{"k":"bite","n":5}]],"i":"sildeis","lv":24,"r":"元素","e":"water","z":"S"},"伊萊克頓":{"b":0,"s":[[{"k":"parity","a":"int","b":"cha","n":16,"odd":0}],[{"k":"bite","n":5}],[{"k":"nextPhys","c":3}],[{"k":"cheat","cd":270}]],"i":"electon","lv":28,"r":"鮟鱇","e":"water","z":"L"},"奎斯坦修":{"b":0,"s":[[{"k":"parity","a":"str","b":"cha","n":16,"odd":1}],[{"k":"killHeal","v":2}],[{"k":"bite","n":5}],[{"k":"ele","e":"water","v":5}]],"i":"crustacean","lv":29,"r":"寄居蟹","e":"water","z":"L"},"法利昂":{"b":1,"s":[[{"k":"eleDr","e":"water","v":18.6},{"k":"ele","e":"water","v":9.3}],[{"k":"cast","sk":"巨水炮","c":1}],[{"k":"bossDr","v":15.5},{"k":"castUp","sk":"巨水炮","c":5}],[{"k":"counter","sk":"寒冰噴吐","c":3},{"k":"lowDr","v":7},{"k":"limit","v":5},{"k":"castUp","sk":"巨水炮","c":8}]],"i":"fafurion","lv":93,"r":"龍","e":"water","z":"L"},"強盜":{"b":0,"s":[[{"k":"parity","a":"str","b":"int","n":16,"odd":0}],[{"k":"shield","v":12}],[{"k":"summon","v":6}],[{"k":"ele","e":"fire","v":8}]],"i":"bandit","lv":28,"r":"強盜","e":"none","z":"S"},"強盜頭目":{"b":0,"s":[[{"k":"race","r":"強盜","v":5}],[{"k":"parity","a":"cha","b":"str","n":16,"odd":0}],[{"k":"magDr","v":4}],[{"k":"shield","v":10}]],"i":"bandit_boss","lv":35,"r":"強盜","e":"none","z":"S"},"火炎蛋":{"b":0,"s":[[{"k":"mpTick","v":6}],[{"k":"parity","a":"dex","b":"wis","n":16,"odd":0}],[{"k":"pet","v":5}],[{"k":"chase","c":3}]],"i":"fire_egg","lv":39,"r":"元素","e":"fire","z":"S"},"獨眼巨人":{"b":0,"s":[[{"k":"parity","a":"cha","b":"dex","n":16,"odd":0}],[{"k":"melee","v":8}],[{"k":"ero","v":15}],[{"k":"killMp","v":8}]],"i":"cyclops","lv":40,"r":"巨人","e":"wind","z":"L"},"熊貓":{"b":0,"s":[[{"k":"killHeal","v":2}],[{"k":"parity","a":"int","b":"con","n":16,"odd":0}],[{"k":"pet","v":5}],[{"k":"magic","v":7}]],"i":"wild_panda","lv":5,"r":"動物","e":"none","z":"S"},"妖魔殭屍":{"b":0,"s":[[{"k":"bite","n":5}],[{"k":"parity","a":"dex","b":"str","n":16,"odd":1}],[{"k":"leech","v":0.2}],[{"k":"echo","c":2}]],"i":"orc_zombie","lv":10,"r":"不死","e":"earth","z":"S"},"骷髏神射手":{"b":0,"s":[[{"k":"pet","v":8}],[{"k":"parity","a":"con","b":"cha","n":16,"odd":0}],[{"k":"regen","v":0.5}],[{"k":"chase","c":2}]],"i":"skel_sniper","lv":27,"r":"不死","e":"earth","z":"S"},"骷髏警衛":{"b":0,"s":[[{"k":"pet","v":6}],[{"k":"parity","a":"int","b":"cha","n":16,"odd":0}],[{"k":"killMp","v":5}],[{"k":"melee","v":7}]],"i":"skel_guard","lv":27,"r":"不死","e":"earth","z":"S"},"骷髏鬥士":{"b":0,"s":[[{"k":"parity","a":"str","b":"dex","n":16,"odd":1}],[{"k":"magic","v":8}],[{"k":"potion","v":12}],[{"k":"cheat","cd":270}]],"i":"skel_fighter","lv":29,"r":"不死","e":"earth","z":"S"},"亞力安":{"b":0,"s":[[{"k":"leech","v":0.4}],[{"k":"parity","a":"cha","b":"str","n":16,"odd":1}],[{"k":"petHeal","c":4}],[{"k":"vuln","t":"ph","v":5}]],"i":"arian","lv":34,"r":"亞力安","e":"earth","z":"L"},"飛龍":{"b":1,"s":[[{"k":"eleDr","e":"wind","v":9.6},{"k":"ele","e":"wind","v":4.8}],[{"k":"cast","sk":"火焰噴吐","c":1}],[{"k":"bossLow","v":9.6},{"k":"castUp","sk":"火焰噴吐","c":5}],[{"k":"dual","a":"wind","b":"earth","v":5},{"k":"killHeal","v":3},{"k":"castUp","sk":"火焰噴吐","c":8}]],"i":"wyvern","lv":48,"r":"飛龍","e":"wind","z":"L"},"黑長者":{"b":1,"s":[[{"k":"cheat","cd":240},{"k":"race","r":"長老","v":5.0}],[{"k":"cast","sk":"龍捲風","c":1}],[{"k":"bossDr","v":8.3},{"k":"castUp","sk":"龍捲風","c":5}],[{"k":"counter","sk":"靈光箭","c":3},{"k":"bite","n":5},{"k":"castUp","sk":"龍捲風","c":8}]],"i":"blackelder","lv":50,"r":"長老","e":"none","z":"S"},"多羅":{"b":0,"s":[[{"k":"size","s":"L","v":7}],[{"k":"parity","a":"cha","b":"str","n":16,"odd":1}],[{"k":"magDr","v":3}],[{"k":"killHeal","v":2}]],"i":"troll","lv":28,"r":"多羅","e":"earth","z":"L"},"阿魯巴":{"b":0,"s":[[{"k":"killHeal","v":3}],[{"k":"parity","a":"wis","b":"cha","n":16,"odd":0}],[{"k":"bossDr","v":4}],[{"k":"pet","v":5}]],"i":"aruba","lv":35,"r":"巨人","e":"earth","z":"L"},"思克巴":{"b":0,"s":[[{"k":"parity","a":"con","b":"int","n":16,"odd":1}],[{"k":"summon","v":8}],[{"k":"echo","c":3}],[{"k":"bossDr","v":4}]],"i":"succubus","lv":37,"r":"思克巴","e":"earth","z":"S"},"思克巴女皇":{"b":0,"s":[[{"k":"parity","a":"dex","b":"cha","n":16,"odd":1}],[{"k":"race","r":"思克巴","v":5}],[{"k":"lowDr","v":7}],[{"k":"killMp","v":8}]],"i":"succubus_queen","lv":41,"r":"思克巴","e":"earth","z":"S"},"安塔瑞斯":{"b":1,"s":[[{"k":"resist","c":25},{"k":"ele","e":"earth","v":9.3}],[{"k":"cast","sk":"毒氣風暴","c":1}],[{"k":"bossDr","v":15.5},{"k":"castUp","sk":"毒氣風暴","c":5}],[{"k":"counter","sk":"地裂術","c":3},{"k":"size","s":"L","v":9.3},{"k":"limit","v":5},{"k":"castUp","sk":"毒氣風暴","c":8}]],"i":"antaras","lv":93,"r":"龍","e":"earth","z":"L"},"火焰弓箭手":{"b":0,"s":[[{"k":"bite","n":5}],[{"k":"parity","a":"dex","b":"int","n":16,"odd":1}],[{"k":"cheat","cd":240}],[{"k":"echo","c":3}]],"i":"fire_archer","lv":36,"r":"亞人","e":"fire","z":"S"},"爆彈花":{"b":0,"s":[[{"k":"nextPhys","c":3}],[{"k":"parity","a":"cha","b":"str","n":16,"odd":0}],[{"k":"cheat","cd":270}],[{"k":"shield","v":10}]],"i":"bomb_flower","lv":29,"r":"爆彈花","e":"fire","z":"S"},"龍蠅":{"b":0,"s":[[{"k":"parity","a":"str","b":"int","n":16,"odd":1}],[{"k":"lowDr","v":7}],[{"k":"summon","v":5}],[{"k":"killHeal","v":3}]],"i":"dragon_fly","lv":33,"r":"昆蟲","e":"wind","z":"S"},"火焰戰士":{"b":0,"s":[[{"k":"parity","a":"dex","b":"str","n":16,"odd":1}],[{"k":"nextPhys","c":4}],[{"k":"cheat","cd":240}],[{"k":"potion","v":14}]],"i":"fire_warrior","lv":35,"r":"亞人","e":"fire","z":"S"},"火蜥蜴":{"b":0,"s":[[{"k":"parity","a":"con","b":"cha","n":16,"odd":0}],[{"k":"bite","n":5}],[{"k":"nextPhys","c":4}],[{"k":"lowDr","v":7}]],"i":"salamander","lv":38,"r":"元素","e":"fire","z":"S"},"熔岩高崙":{"b":0,"s":[[{"k":"summon","v":6}],[{"k":"parity","a":"int","b":"cha","n":16,"odd":0}],[{"k":"eleDr","e":"fire","v":5}],[{"k":"chase","c":3}]],"i":"lava_golem","lv":43,"r":"高崙","e":"fire","z":"L"},"阿西塔基奧":{"b":0,"s":[[{"k":"parity","a":"int","b":"str","n":16,"odd":1}],[{"k":"killHeal","v":3}],[{"k":"summon","v":5}],[{"k":"vuln","t":"fire","v":5}]],"i":"ashitakio","lv":45,"r":"阿西塔基奧","e":"fire","z":"L"},"伊弗利特":{"b":1,"s":[[{"k":"ero","v":15},{"k":"ele","e":"fire","v":4.5}],[{"k":"cast","sk":"火之矛","c":1}],[{"k":"bossDr","v":7.5},{"k":"castUp","sk":"火之矛","c":5}],[{"k":"dual","a":"fire","b":"water","v":5},{"k":"size","s":"L","v":4.5},{"k":"castUp","sk":"火之矛","c":8}]],"i":"ifrit","lv":45,"r":"惡魔","e":"fire","z":"L"},"不死鳥":{"b":1,"s":[[{"k":"eleDr","e":"fire","v":13.8},{"k":"ele","e":"fire","v":6.9}],[{"k":"cast","sk":"火焰雨","c":1}],[{"k":"bossDr","v":11.5},{"k":"castUp","sk":"火焰雨","c":5}],[{"k":"counter","sk":"流星雨","c":3},{"k":"regen","v":1.5},{"k":"castUp","sk":"火焰雨","c":8}]],"i":"phoenix","lv":69,"r":"不死鳥","e":"fire","z":"L"},"巴拉卡斯":{"b":1,"s":[[{"k":"magDr","v":6},{"k":"ele","e":"fire","v":9.5}],[{"k":"cast","sk":"火牢","c":1}],[{"k":"bossDr","v":15.8},{"k":"castUp","sk":"火牢","c":5}],[{"k":"counter","sk":"流星雨","c":3},{"k":"mpTick","v":10},{"k":"limit","v":5},{"k":"castUp","sk":"火牢","c":8}]],"i":"valakas","lv":95,"r":"龍","e":"fire","z":"L"},"熊":{"b":0,"s":[[{"k":"potion","v":16}],[{"k":"parity","a":"cha","b":"str","n":16,"odd":0}],[{"k":"bite","n":5}],[{"k":"magic","v":6}]],"i":"nm_005","lv":5,"r":"動物","e":"earth","z":"S"},"哈士奇":{"b":0,"s":[[{"k":"size","s":"S","v":6}],[{"k":"parity","a":"cha","b":"int","n":16,"odd":0}],[{"k":"petHeal","c":3}],[{"k":"resist","c":10}]],"i":"nm_004","lv":5,"r":"動物","e":"water","z":"S"},"雪人":{"b":0,"s":[[{"k":"parity","a":"wis","b":"cha","n":16,"odd":0}],[{"k":"shield","v":12}],[{"k":"petHeal","c":3}],[{"k":"echo","c":2}]],"i":"nm_012","lv":28,"r":"元素","e":"water","z":"S"},"艾爾摩士兵":{"b":0,"s":[[{"k":"petHeal","c":4}],[{"k":"parity","a":"str","b":"cha","n":16,"odd":1}],[{"k":"killMp","v":8}],[{"k":"chase","c":3}]],"i":"nm_014","lv":30,"r":"不死","e":"earth","z":"S"},"艾爾摩法師":{"b":0,"s":[[{"k":"parity","a":"str","b":"int","n":16,"odd":1}],[{"k":"pet","v":5}],[{"k":"shield","v":16}],[{"k":"chase","c":3}]],"i":"nm_015","lv":31,"r":"不死","e":"earth","z":"L"},"冰原老虎":{"b":0,"s":[[{"k":"shield","v":16}],[{"k":"parity","a":"str","b":"cha","n":16,"odd":0}],[{"k":"petHeal","c":4}],[{"k":"ele","e":"water","v":5}]],"i":"nm_019","lv":33,"r":"動物","e":"water","z":"S"},"雪怪":{"b":0,"s":[[{"k":"chase","c":3}],[{"k":"parity","a":"str","b":"cha","n":16,"odd":0}],[{"k":"bossDr","v":4}],[{"k":"regen","v":1.0}]],"i":"nm_020","lv":33,"r":"雪怪","e":"water","z":"L"},"艾爾摩將軍":{"b":0,"s":[[{"k":"petHeal","c":4}],[{"k":"parity","a":"con","b":"dex","n":16,"odd":0}],[{"k":"potion","v":14}],[{"k":"race","r":"不死","v":5}]],"i":"nm_021","lv":35,"r":"不死","e":"earth","z":"S"},"狐狸":{"b":0,"s":[[{"k":"parity","a":"wis","b":"dex","n":16,"odd":1}],[{"k":"ranged","v":7}],[{"k":"bite","n":5}],[{"k":"physDr","v":3}]],"i":"wild_fox","lv":5,"r":"動物","e":"none","z":"S"},"冰石高崙":{"b":0,"s":[[{"k":"parity","a":"con","b":"dex","n":16,"odd":0}],[{"k":"potion","v":12}],[{"k":"physDr","v":4}],[{"k":"petHeal","c":4}]],"i":"nm_017","lv":32,"r":"高崙","e":"water","z":"L"},"鋼鐵高崙":{"b":0,"s":[[{"k":"summon","v":6}],[{"k":"parity","a":"str","b":"dex","n":16,"odd":0}],[{"k":"bossDr","v":4}],[{"k":"nextPhys","c":4}]],"i":"nm_022","lv":35,"r":"高崙","e":"earth","z":"L"},"聖伯納犬":{"b":0,"s":[[{"k":"parity","a":"cha","b":"dex","n":16,"odd":1}],[{"k":"race","r":"動物","v":7}],[{"k":"pet","v":7}],[{"k":"eleDr","e":"earth","v":8}]],"i":"wild_stbernard","lv":5,"r":"動物","e":"none","z":"S"},"暴走兔":{"b":0,"s":[[{"k":"parity","a":"cha","b":"con","n":16,"odd":1}],[{"k":"regen","v":0.5}],[{"k":"bite","n":5}],[{"k":"magic","v":7}]],"i":"wild_rabbit","lv":5,"r":"動物","e":"none","z":"S"},"冰人":{"b":0,"s":[[{"k":"parity","a":"wis","b":"cha","n":16,"odd":0}],[{"k":"magDr","v":4}],[{"k":"mpTick","v":6}],[{"k":"bite","n":5}]],"i":"nm_046","lv":30,"r":"元素","e":"water","z":"L"},"紙人":{"b":0,"s":[[{"k":"echo","c":2}],[{"k":"parity","a":"con","b":"str","n":16,"odd":1}],[{"k":"magDr","v":3}],[{"k":"mpTick","v":4}]],"i":"nm_013","lv":28,"r":"魔法生物","e":"wind","z":"S"},"密密":{"b":0,"s":[[{"k":"summon","v":8}],[{"k":"parity","a":"str","b":"con","n":16,"odd":0}],[{"k":"ele","e":"earth","v":7}],[{"k":"recoil","v":20}]],"i":"nm_016","lv":31,"r":"魔法生物","e":"earth","z":"S"},"活鎧甲":{"b":0,"s":[[{"k":"parity","a":"int","b":"con","n":16,"odd":1}],[{"k":"pet","v":7}],[{"k":"race","r":"魔法生物","v":7}],[{"k":"resist","c":15}]],"i":"nm_018","lv":33,"r":"魔法生物","e":"earth","z":"S"},"影魔":{"b":0,"s":[[{"k":"bite","n":5}],[{"k":"parity","a":"str","b":"dex","n":16,"odd":0}],[{"k":"potion","v":16}],[{"k":"ele","e":"earth","v":5}]],"i":"nm_025","lv":41,"r":"不死","e":"earth","z":"S"},"鬼魂":{"b":0,"s":[[{"k":"summon","v":6}],[{"k":"parity","a":"dex","b":"cha","n":16,"odd":1}],[{"k":"regen","v":1.0}],[{"k":"nextPhys","c":4}]],"i":"nm_026","lv":42,"r":"不死","e":"earth","z":"S"},"紅鬼魂":{"b":0,"s":[[{"k":"parity","a":"str","b":"con","n":16,"odd":1}],[{"k":"bite","n":5}],[{"k":"mpTick","v":6}],[{"k":"nextPhys","c":4}]],"i":"nm_027","lv":43,"r":"不死","e":"earth","z":"S"},"死神":{"b":0,"s":[[{"k":"race","r":"不死","v":6}],[{"k":"parity","a":"int","b":"cha","n":16,"odd":0}],[{"k":"leech","v":0.4}],[{"k":"recoil","v":20}]],"i":"nm_033","lv":45,"r":"不死","e":"earth","z":"S"},"象牙塔紙人":{"b":0,"s":[[{"k":"parity","a":"cha","b":"str","n":16,"odd":0}],[{"k":"chase","c":3}],[{"k":"recoil","v":20}],[{"k":"killMp","v":8}]],"i":"iv_paper","lv":50,"r":"魔法生物","e":"wind","z":"S"},"象牙塔石頭高崙":{"b":0,"s":[[{"k":"parity","a":"cha","b":"dex","n":16,"odd":0}],[{"k":"potion","v":14}],[{"k":"recoil","v":20}],[{"k":"bite","n":5}]],"i":"iv_stone_golem","lv":50,"r":"高崙","e":"wind","z":"L"},"象牙塔鋼鐵高崙":{"b":0,"s":[[{"k":"regen","v":1.0}],[{"k":"parity","a":"int","b":"dex","n":16,"odd":0}],[{"k":"lowDr","v":7}],[{"k":"bite","n":5}]],"i":"iv_iron_golem","lv":51,"r":"高崙","e":"wind","z":"L"},"象牙塔果凍怪":{"b":0,"s":[[{"k":"dr","v":3}],[{"k":"parity","a":"str","b":"cha","n":16,"odd":1}],[{"k":"shield","v":14}],[{"k":"summon","v":5}]],"i":"iv_jelly","lv":52,"r":"史萊姆","e":"wind","z":"L"},"象牙塔活鎧甲":{"b":0,"s":[[{"k":"parity","a":"con","b":"wis","n":16,"odd":1}],[{"k":"potion","v":12}],[{"k":"petHeal","c":4}],[{"k":"boss","v":6}]],"i":"iv_armor","lv":53,"r":"魔法生物","e":"wind","z":"S"},"象牙塔死亡之劍":{"b":0,"s":[[{"k":"parity","a":"con","b":"cha","n":16,"odd":1}],[{"k":"cheat","cd":240}],[{"k":"mpTick","v":6}],[{"k":"pet","v":5}]],"i":"iv_deathsword","lv":55,"r":"魔法生物","e":"wind","z":"S"},"象牙塔閃電球":{"b":0,"s":[[{"k":"parity","a":"dex","b":"con","n":16,"odd":1}],[{"k":"recoil","v":20}],[{"k":"potion","v":16}],[{"k":"pet","v":7}]],"i":"iv_lightball","lv":55,"r":"元素","e":"wind","z":"S"},"象牙塔密密":{"b":0,"s":[[{"k":"parity","a":"cha","b":"wis","n":16,"odd":0}],[{"k":"summon","v":7}],[{"k":"ele","e":"wind","v":8}],[{"k":"physDr","v":4}]],"i":"iv_mimi","lv":50,"r":"魔法生物","e":"wind","z":"S"},"象牙塔長者":{"b":0,"s":[[{"k":"parity","a":"wis","b":"dex","n":16,"odd":1}],[{"k":"killMp","v":8}],[{"k":"pet","v":8}],[{"k":"chase","c":3}]],"i":"iv_elder","lv":55,"r":"長者","e":"wind","z":"S"},"象牙塔黑長者":{"b":0,"s":[[{"k":"size","s":"S","v":6}],[{"k":"parity","a":"str","b":"int","n":16,"odd":0}],[{"k":"dr","v":3}],[{"k":"shield","v":12}]],"i":"iv_blackelder","lv":57,"r":"長者","e":"wind","z":"S"},"象牙塔奇美拉":{"b":0,"s":[[{"k":"ele","e":"wind","v":7}],[{"k":"parity","a":"con","b":"cha","n":16,"odd":0}],[{"k":"pet","v":8}],[{"k":"eleDr","e":"wind","v":5}]],"i":"iv_chimera","lv":55,"r":"奇美拉","e":"wind","z":"S"},"象牙塔蛇女":{"b":0,"s":[[{"k":"cheat","cd":240}],[{"k":"parity","a":"wis","b":"con","n":16,"odd":1}],[{"k":"shield","v":16}],[{"k":"pet","v":6}]],"i":"iv_lamia","lv":56,"r":"蛇女","e":"wind","z":"L"},"象牙塔黑魔法師":{"b":0,"s":[[{"k":"parity","a":"dex","b":"str","n":16,"odd":0}],[{"k":"pet","v":7}],[{"k":"vuln","t":"wind","v":5}],[{"k":"eleDr","e":"wind","v":7}]],"i":"iv_blackmage","lv":58,"r":"法師","e":"wind","z":"S"},"象牙塔死神":{"b":0,"s":[[{"k":"petHeal","c":4}],[{"k":"parity","a":"con","b":"wis","n":16,"odd":1}],[{"k":"shield","v":12}],[{"k":"race","r":"不死","v":8}]],"i":"iv_reaper","lv":58,"r":"不死","e":"wind","z":"S"},"象牙塔影魔":{"b":0,"s":[[{"k":"bite","n":5}],[{"k":"parity","a":"con","b":"str","n":16,"odd":1}],[{"k":"killMp","v":8}],[{"k":"chase","c":3}]],"i":"iv_shadow","lv":58,"r":"不死","e":"wind","z":"S"},"象牙塔惡靈":{"b":0,"s":[[{"k":"ele","e":"wind","v":5}],[{"k":"parity","a":"dex","b":"str","n":16,"odd":0}],[{"k":"potion","v":10}],[{"k":"magDr","v":4}]],"i":"iv_spirit","lv":59,"r":"不死","e":"wind","z":"S"},"象牙塔巴列斯之影":{"b":0,"s":[[{"k":"parity","a":"int","b":"dex","n":12,"odd":0}],[{"k":"chase","c":4}],[{"k":"ero","v":20}],[{"k":"killMp","v":11}]],"i":"iv_baless","lv":60,"r":"惡魔","e":"wind","z":"S"},"卡魯塔":{"b":1,"s":[[{"k":"eleDr","e":"wind","v":10.2},{"k":"ele","e":"wind","v":5.1}],[{"k":"cast","sk":"龍捲風","c":1}],[{"k":"bossLow","v":10.2},{"k":"castUp","sk":"龍捲風","c":5}],[{"k":"counter","sk":"魅魔之吻","c":3},{"k":"leech","v":0.4},{"k":"castUp","sk":"龍捲風","c":8}]],"i":"iv_karuta","lv":51,"r":"靈魂","e":"wind","z":"L"},"哈汀之影":{"b":0,"s":[[{"k":"chase","c":4}],[{"k":"parity","a":"str","b":"wis","n":12,"odd":1}],[{"k":"physDr","v":5}],[{"k":"leech","v":0.6}]],"i":"iv_hatin","lv":60,"r":"法師","e":"wind","z":"S"},"象牙塔炎魔的奴隸":{"b":0,"s":[[{"k":"ele","e":"wind","v":8}],[{"k":"parity","a":"cha","b":"wis","n":16,"odd":0}],[{"k":"magDr","v":4}],[{"k":"regen","v":1.0}]],"i":"iv_flameslave","lv":59,"r":"惡魔","e":"wind","z":"L"},"象牙塔小惡魔":{"b":0,"s":[[{"k":"parity","a":"dex","b":"cha","n":12,"odd":0}],[{"k":"bite","n":5}],[{"k":"race","r":"惡魔","v":8}],[{"k":"resist","c":20}]],"i":"iv_imp","lv":60,"r":"惡魔","e":"wind","z":"S"},"象牙塔巴風特之影":{"b":0,"s":[[{"k":"parity","a":"con","b":"dex","n":12,"odd":0}],[{"k":"killHeal","v":4}],[{"k":"pet","v":7}],[{"k":"ele","e":"wind","v":6}]],"i":"iv_baphomet","lv":62,"r":"惡魔","e":"wind","z":"S"},"象牙塔翼魔":{"b":0,"s":[[{"k":"petHeal","c":5}],[{"k":"parity","a":"con","b":"str","n":12,"odd":0}],[{"k":"ele","e":"wind","v":5}],[{"k":"cheat","cd":210}]],"i":"iv_wing","lv":61,"r":"惡魔","e":"wind","z":"L"},"象牙塔炎魔之影":{"b":0,"s":[[{"k":"ele","e":"wind","v":8}],[{"k":"parity","a":"str","b":"dex","n":12,"odd":0}],[{"k":"ero","v":20}],[{"k":"killHeal","v":4}]],"i":"iv_flameshadow","lv":63,"r":"惡魔","e":"wind","z":"L"},"象牙塔惡魔之影":{"b":0,"s":[[{"k":"parity","a":"wis","b":"str","n":12,"odd":1}],[{"k":"leech","v":0.6}],[{"k":"bite","n":5}],[{"k":"race","r":"惡魔","v":7}]],"i":"iv_demonshadow","lv":63,"r":"惡魔","e":"wind","z":"L"},"惡魔":{"b":1,"s":[[{"k":"eleDr","e":"earth","v":14.0},{"k":"ele","e":"earth","v":7.0}],[{"k":"cast","sk":"火焰之舞","c":1}],[{"k":"bossDr","v":11.7},{"k":"castUp","sk":"火焰之舞","c":5}],[{"k":"counter","sk":"禁地封印","c":3},{"k":"petHeal","c":5},{"k":"castUp","sk":"火焰之舞","c":8}]],"i":"nm_034","lv":70,"r":"惡魔","e":"earth","z":"L"},"冰魔":{"b":1,"s":[[{"k":"eleDr","e":"wind","v":14.0},{"k":"race","r":"元素","v":7.0}],[{"k":"cast","sk":"冰裂術","c":1}],[{"k":"boss","v":14.0},{"k":"castUp","sk":"冰裂術","c":5}],[{"k":"counter","sk":"雷霆風暴","c":3},{"k":"petHeal","c":5},{"k":"castUp","sk":"冰裂術","c":8}]],"i":"ice_demon","lv":70,"r":"元素","e":"none","z":"S"},"冰之女王侍女":{"b":0,"s":[[{"k":"parity","a":"cha","b":"str","n":16,"odd":0}],[{"k":"vuln","t":"mg","v":5}],[{"k":"bossDr","v":3}],[{"k":"regen","v":0.5}]],"i":"ice_maid","lv":10,"r":"元素","e":"water","z":"S"},"冰之女王":{"b":1,"s":[[{"k":"eleDr","e":"water","v":15},{"k":"ele","e":"water","v":7.5}],[{"k":"cast","sk":"冰雪暴","c":1}],[{"k":"boss","v":15},{"k":"castUp","sk":"冰雪暴","c":5}],[{"k":"counter","sk":"寒冰吐息","c":3},{"k":"size","s":"S","v":7.5},{"k":"castUp","sk":"冰雪暴","c":8}]],"i":"ice_queen","lv":75,"r":"元素","e":"water","z":"S"},"死亡的司祭(思克巴)":{"b":0,"s":[[{"k":"pet","v":8}],[{"k":"parity","a":"dex","b":"wis","n":16,"odd":1}],[{"k":"mpTick","v":6}],[{"k":"nextPhys","c":4}]],"i":"death_priest_succubus","lv":52,"r":"不死","e":"none","z":"L"},"死亡的司祭(巴風特)":{"b":0,"s":[[{"k":"petHeal","c":4}],[{"k":"parity","a":"int","b":"str","n":16,"odd":0}],[{"k":"regen","v":1.0}],[{"k":"chase","c":3}]],"i":"death_priest_baphomet","lv":55,"r":"不死","e":"none","z":"L"},"混沌的司祭(飛翼)":{"b":0,"s":[[{"k":"parity","a":"cha","b":"int","n":16,"odd":0}],[{"k":"dr","v":3}],[{"k":"potion","v":14}],[{"k":"petHeal","c":4}]],"i":"chaos_priest_wing","lv":52,"r":"不死","e":"none","z":"L"},"混沌的司祭(野獸)":{"b":0,"s":[[{"k":"summon","v":7}],[{"k":"parity","a":"dex","b":"con","n":16,"odd":0}],[{"k":"killHeal","v":3}],[{"k":"echo","c":3}]],"i":"chaos_priest_beast","lv":55,"r":"不死","e":"none","z":"L"},"火焰之影親衛隊(巴風特)":{"b":0,"s":[[{"k":"parity","a":"dex","b":"wis","n":12,"odd":1}],[{"k":"lowDr","v":7}],[{"k":"killMp","v":11}],[{"k":"pet","v":6}]],"i":"flameshadow_guard_baphomet","lv":65,"r":"不死","e":"fire","z":"L"},"死亡":{"b":1,"s":[[{"k":"cheat","cd":210},{"k":"race","r":"不死","v":7.0}],[{"k":"cast","sk":"闇黑波動","c":1}],[{"k":"bossDr","v":11.7},{"k":"castUp","sk":"闇黑波動","c":5}],[{"k":"counter","sk":"衝擊之暈","c":3},{"k":"shield","v":16},{"k":"castUp","sk":"闇黑波動","c":8}]],"i":"death_boss","lv":70,"r":"不死","e":"none","z":"L"},"混沌":{"b":1,"s":[[{"k":"eleDr","e":"earth","v":14.0},{"k":"race","r":"不死","v":7.0}],[{"k":"cast","sk":"鐮刀波動","c":1}],[{"k":"boss","v":14.0},{"k":"castUp","sk":"鐮刀波動","c":5}],[{"k":"counter","sk":"毒霧","c":3},{"k":"potion","v":14},{"k":"castUp","sk":"鐮刀波動","c":8}]],"i":"chaos_boss","lv":70,"r":"不死","e":"none","z":"L"},"巨人":{"b":0,"s":[[{"k":"parity","a":"wis","b":"con","n":16,"odd":0}],[{"k":"summon","v":7}],[{"k":"physDr","v":4}],[{"k":"echo","c":3}]],"i":"giant","lv":30,"r":"巨人","e":"earth","z":"L"},"巨人戰士":{"b":0,"s":[[{"k":"parity","a":"cha","b":"dex","n":16,"odd":1}],[{"k":"shield","v":10}],[{"k":"cheat","cd":240}],[{"k":"pet","v":6}]],"i":"giant_warrior","lv":33,"r":"巨人","e":"earth","z":"L"},"巨人長老":{"b":0,"s":[[{"k":"parity","a":"cha","b":"wis","n":16,"odd":1}],[{"k":"potion","v":10}],[{"k":"recoil","v":20}],[{"k":"summon","v":6}]],"i":"giant_elder","lv":33,"r":"巨人","e":"earth","z":"L"},"古代巨人":{"b":1,"s":[[{"k":"eleDr","e":"earth","v":14.0},{"k":"ele","e":"earth","v":7.0}],[{"k":"cast","sk":"震裂術","c":1}],[{"k":"bossDr","v":11.7},{"k":"castUp","sk":"震裂術","c":5}],[{"k":"dual","a":"earth","b":"wind","v":5},{"k":"bite","n":5},{"k":"castUp","sk":"震裂術","c":8}]],"i":"giant_ancient","lv":70,"r":"巨人","e":"earth","z":"L"},"夢幻之島蘑菇":{"b":0,"s":[[{"k":"regen","v":1.0}],[{"k":"parity","a":"wis","b":"int","n":16,"odd":1}],[{"k":"summon","v":7}],[{"k":"vuln","t":"ph","v":5}]],"i":"nm_038","lv":30,"r":"蘑菇","e":"earth","z":"S"},"夢幻之島鬼火":{"b":0,"s":[[{"k":"summon","v":6}],[{"k":"parity","a":"con","b":"wis","n":16,"odd":1}],[{"k":"race","r":"鬼火","v":7}],[{"k":"lowDr","v":7}]],"i":"nm_039","lv":30,"r":"鬼火","e":"earth","z":"S"},"夢幻之島火蜥蜴":{"b":0,"s":[[{"k":"parity","a":"str","b":"wis","n":16,"odd":0}],[{"k":"summon","v":6}],[{"k":"size","s":"S","v":8}],[{"k":"bossDr","v":4}]],"i":"nm_040","lv":38,"r":"元素","e":"fire","z":"S"},"夢幻之島冰人":{"b":0,"s":[[{"k":"nextPhys","c":4}],[{"k":"parity","a":"int","b":"dex","n":16,"odd":1}],[{"k":"lowDr","v":8}],[{"k":"potion","v":12}]],"i":"nm_036","lv":38,"r":"元素","e":"water","z":"L"},"夢幻之島殺人蜂":{"b":0,"s":[[{"k":"leech","v":0.4}],[{"k":"parity","a":"dex","b":"int","n":16,"odd":1}],[{"k":"pet","v":7}],[{"k":"boss","v":5}]],"i":"nm_041","lv":38,"r":"昆蟲","e":"none","z":"S"},"夢幻之島暴走兔":{"b":0,"s":[[{"k":"chase","c":3}],[{"k":"parity","a":"str","b":"con","n":16,"odd":1}],[{"k":"bite","n":5}],[{"k":"eleDr","e":"fire","v":8}]],"i":"nm_042","lv":38,"r":"動物","e":"none","z":"S"},"夢幻之島火炎蛋":{"b":0,"s":[[{"k":"pet","v":7}],[{"k":"parity","a":"con","b":"wis","n":16,"odd":0}],[{"k":"boss","v":7}],[{"k":"bossDr","v":4}]],"i":"nm_043","lv":39,"r":"元素","e":"fire","z":"S"},"夢幻之島冰石高崙":{"b":0,"s":[[{"k":"shield","v":12}],[{"k":"parity","a":"wis","b":"dex","n":16,"odd":0}],[{"k":"physDr","v":4}],[{"k":"summon","v":8}]],"i":"nm_044","lv":39,"r":"高崙","e":"water","z":"L"},"夢幻之島閃電球":{"b":0,"s":[[{"k":"parity","a":"dex","b":"int","n":16,"odd":1}],[{"k":"bossDr","v":4}],[{"k":"regen","v":1.0}],[{"k":"summon","v":7}]],"i":"nm_023","lv":39,"r":"元素","e":"wind","z":"S"},"夢幻之島鎧甲守衛":{"b":0,"s":[[{"k":"parity","a":"wis","b":"str","n":16,"odd":1}],[{"k":"shield","v":14}],[{"k":"bite","n":5}],[{"k":"magic","v":7}]],"i":"nm_024","lv":39,"r":"元素","e":"earth","z":"L"},"夢幻之島大鬼火":{"b":0,"s":[[{"k":"parity","a":"dex","b":"wis","n":16,"odd":0}],[{"k":"eleDr","e":"earth","v":8}],[{"k":"killHeal","v":3}],[{"k":"pet","v":6}]],"i":"nm_045","lv":40,"r":"鬼火","e":"earth","z":"S"},"夢幻之島火精靈王":{"b":1,"s":[[{"k":"cheat","cd":240},{"k":"ele","e":"fire","v":4.3}],[{"k":"cast","sk":"爆炎的火球","c":1}],[{"k":"bossLow","v":8.6},{"k":"castUp","sk":"爆炎的火球","c":5}],[{"k":"dual","a":"fire","b":"water","v":5},{"k":"killHeal","v":3},{"k":"castUp","sk":"爆炎的火球","c":8}]],"i":"nm_028","lv":43,"r":"元素","e":"fire","z":"L"},"夢幻之島水精靈王":{"b":1,"s":[[{"k":"bossDr","v":4},{"k":"ele","e":"water","v":4.3}],[{"k":"cast","sk":"水柱","c":1}],[{"k":"bossDr","v":7.2},{"k":"castUp","sk":"水柱","c":5}],[{"k":"dual","a":"water","b":"fire","v":5},{"k":"pet","v":7},{"k":"castUp","sk":"水柱","c":8}]],"i":"nm_029","lv":43,"r":"元素","e":"water","z":"L"},"夢幻之島風精靈王":{"b":1,"s":[[{"k":"resist","c":15},{"k":"ele","e":"wind","v":4.3}],[{"k":"cast","sk":"龍捲風","c":1}],[{"k":"boss","v":8.6},{"k":"castUp","sk":"龍捲風","c":5}],[{"k":"dual","a":"wind","b":"earth","v":5},{"k":"size","s":"L","v":4.3},{"k":"castUp","sk":"龍捲風","c":8}]],"i":"nm_030","lv":43,"r":"元素","e":"wind","z":"L"},"夢幻之島地精靈王":{"b":1,"s":[[{"k":"eleDr","e":"earth","v":8.6},{"k":"ele","e":"earth","v":4.3}],[{"k":"cast","sk":"巨石之擊","c":1}],[{"k":"bossLow","v":8.6},{"k":"castUp","sk":"巨石之擊","c":5}],[{"k":"dual","a":"earth","b":"wind","v":5},{"k":"magDr","v":4},{"k":"castUp","sk":"巨石之擊","c":8}]],"i":"nm_031","lv":43,"r":"元素","e":"earth","z":"L"},"獨角獸":{"b":1,"s":[[{"k":"recoil","v":20},{"k":"ele","e":"earth","v":4.3}],[{"k":"boss","v":8}],[{"k":"bossDr","v":7.2}],[{"k":"dual","a":"earth","b":"wind","v":5},{"k":"size","s":"L","v":4.3}]],"i":"nm_032","lv":43,"r":"獨角獸","e":"earth","z":"L"},"夢魘":{"b":1,"s":[[{"k":"cheat","cd":240},{"k":"race","r":"惡魔","v":4.0}],[{"k":"echo","c":3}],[{"k":"bossDr","v":6.7}],[{"k":"dual","a":"fire","b":"water","v":5},{"k":"bite","n":5}]],"i":"nm_037","lv":40,"r":"惡魔","e":"none","z":"L"},"林德拜爾":{"b":1,"s":[[{"k":"recoil","v":30},{"k":"ele","e":"wind","v":9.0}],[{"k":"cast","sk":"封印禁地","c":1}],[{"k":"boss","v":18.0},{"k":"castUp","sk":"封印禁地","c":5}],[{"k":"counter","sk":"閃電風暴","c":3},{"k":"size","s":"L","v":9.0},{"k":"limit","v":5},{"k":"castUp","sk":"封印禁地","c":8}]],"i":"lindvior","lv":90,"r":"龍","e":"wind","z":"L"},"變種蛇女":{"b":0,"s":[[{"k":"parity","a":"int","b":"wis","n":16,"odd":0}],[{"k":"petHeal","c":4}],[{"k":"boss","v":8}],[{"k":"magDr","v":4}]],"i":"pride_lamia","lv":32,"r":"蛇女","e":"water","z":"L"},"變種楊果里恩":{"b":0,"s":[[{"k":"parity","a":"str","b":"cha","n":16,"odd":1}],[{"k":"shield","v":12}],[{"k":"petHeal","c":4}],[{"k":"nextPhys","c":4}]],"i":"pride_ungoliant","lv":33,"r":"蜘蛛","e":"earth","z":"L"},"梅杜莎":{"b":0,"s":[[{"k":"parity","a":"con","b":"dex","n":16,"odd":0}],[{"k":"lowDr","v":9}],[{"k":"killMp","v":8}],[{"k":"pet","v":7}]],"i":"pride_medusa","lv":36,"r":"梅杜莎","e":"none","z":"S"},"奇美拉":{"b":0,"s":[[{"k":"size","s":"S","v":8}],[{"k":"parity","a":"con","b":"str","n":16,"odd":0}],[{"k":"pet","v":5}],[{"k":"ero","v":15}]],"i":"pride_chimera","lv":39,"r":"奇美拉","e":"none","z":"S"},"扭曲的潔尼斯女王":{"b":1,"s":[[{"k":"eleDr","e":"fire","v":12.0},{"k":"race","r":"惡魔","v":6.0}],[{"k":"cast","sk":"劇毒","c":1}],[{"k":"bossDr","v":10.0},{"k":"castUp","sk":"劇毒","c":5}],[{"k":"counter","sk":"麻痺蜘蛛網","c":3},{"k":"size","s":"L","v":6.0},{"k":"castUp","sk":"劇毒","c":8}]],"i":"pride_jenis","lv":60,"r":"惡魔","e":"none","z":"L"},"魔狼":{"b":0,"s":[[{"k":"race","r":"魔狼","v":5}],[{"k":"parity","a":"wis","b":"dex","n":16,"odd":1}],[{"k":"resist","c":15}],[{"k":"shield","v":14}]],"i":"pride_wolf","lv":40,"r":"魔狼","e":"fire","z":"L"},"邪惡密密":{"b":0,"s":[[{"k":"vuln","t":"mg","v":5}],[{"k":"parity","a":"con","b":"wis","n":16,"odd":1}],[{"k":"lowDr","v":8}],[{"k":"mpTick","v":6}]],"i":"pride_mimic","lv":38,"r":"魔法生物","e":"none","z":"S"},"邪惡多眼怪":{"b":0,"s":[[{"k":"lowDr","v":10}],[{"k":"parity","a":"int","b":"cha","n":16,"odd":0}],[{"k":"mpTick","v":6}],[{"k":"summon","v":8}]],"i":"pride_beholder","lv":39,"r":"眼魔","e":"wind","z":"L"},"死亡之劍":{"b":0,"s":[[{"k":"physDr","v":4}],[{"k":"parity","a":"dex","b":"con","n":16,"odd":0}],[{"k":"regen","v":1.0}],[{"k":"petHeal","c":4}]],"i":"pride_deathsword","lv":37,"r":"魔法生物","e":"water","z":"S"},"不幸的幻象眼魔":{"b":1,"s":[[{"k":"recoil","v":25},{"k":"race","r":"眼魔","v":6.0}],[{"k":"cast","sk":"木乃伊的詛咒","c":1}],[{"k":"bossDr","v":10.0},{"k":"castUp","sk":"木乃伊的詛咒","c":5}],[{"k":"counter","sk":"幻象光線","c":3},{"k":"regen","v":1.5},{"k":"castUp","sk":"木乃伊的詛咒","c":8}]],"i":"pride_phantom_boss","lv":60,"r":"眼魔","e":"none","z":"S"},"恐怖的火炎蛋":{"b":0,"s":[[{"k":"summon","v":6}],[{"k":"parity","a":"cha","b":"dex","n":16,"odd":0}],[{"k":"ele","e":"water","v":5}],[{"k":"bossDr","v":4}]],"i":"pride_fireegg","lv":37,"r":"元素","e":"none","z":"S"},"恐怖夢魘":{"b":0,"s":[[{"k":"parity","a":"dex","b":"str","n":16,"odd":0}],[{"k":"petHeal","c":4}],[{"k":"vuln","t":"mg","v":5}],[{"k":"dr","v":3}]],"i":"pride_nightmare","lv":40,"r":"惡魔","e":"none","z":"L"},"恐怖的地獄犬":{"b":0,"s":[[{"k":"petHeal","c":4}],[{"k":"parity","a":"wis","b":"int","n":16,"odd":0}],[{"k":"race","r":"惡魔","v":6}],[{"k":"lowDr","v":7}]],"i":"pride_hellhound","lv":43,"r":"惡魔","e":"none","z":"S"},"小惡魔":{"b":0,"s":[[{"k":"parity","a":"cha","b":"dex","n":16,"odd":0}],[{"k":"petHeal","c":4}],[{"k":"nextPhys","c":4}],[{"k":"eleDr","e":"earth","v":5}]],"i":"pride_imp","lv":44,"r":"惡魔","e":"earth","z":"S"},"恐怖的伊弗利特":{"b":0,"s":[[{"k":"parity","a":"str","b":"dex","n":16,"odd":0}],[{"k":"bossDr","v":4}],[{"k":"mpTick","v":6}],[{"k":"pet","v":7}]],"i":"pride_ifrit","lv":46,"r":"惡魔","e":"fire","z":"L"},"恐怖的吸血鬼":{"b":1,"s":[[{"k":"eleDr","e":"earth","v":12.0},{"k":"ele","e":"earth","v":6.0}],[{"k":"cast","sk":"吸血鬼之吻","c":1}],[{"k":"bossDr","v":10.0},{"k":"castUp","sk":"吸血鬼之吻","c":5}],[{"k":"counter","sk":"夜魔飛襲","c":3},{"k":"leech","v":0.6},{"k":"castUp","sk":"吸血鬼之吻","c":8}]],"i":"pride_vampire_boss","lv":60,"r":"吸血鬼","e":"earth","z":"S"},"殘暴的骷髏斧兵":{"b":0,"s":[[{"k":"parity","a":"wis","b":"cha","n":16,"odd":1}],[{"k":"vuln","t":"mg","v":5}],[{"k":"killHeal","v":3}],[{"k":"magDr","v":4}]],"i":"pride_skel_axe","lv":39,"r":"不死","e":"none","z":"S"},"殘暴的食屍鬼":{"b":0,"s":[[{"k":"petHeal","c":4}],[{"k":"parity","a":"wis","b":"cha","n":16,"odd":1}],[{"k":"leech","v":0.4}],[{"k":"echo","c":3}]],"i":"pride_ghoul2","lv":42,"r":"不死","e":"none","z":"S"},"殘暴的骷髏槍兵":{"b":0,"s":[[{"k":"parity","a":"dex","b":"con","n":16,"odd":1}],[{"k":"boss","v":5}],[{"k":"leech","v":0.4}],[{"k":"physDr","v":4}]],"i":"pride_skel_spear","lv":39,"r":"不死","e":"none","z":"S"},"殘暴的史巴托":{"b":0,"s":[[{"k":"parity","a":"wis","b":"cha","n":16,"odd":0}],[{"k":"chase","c":3}],[{"k":"shield","v":16}],[{"k":"resist","c":15}]],"i":"pride_sparto","lv":42,"r":"不死","e":"none","z":"S"},"殘暴的骷髏神射手":{"b":0,"s":[[{"k":"parity","a":"cha","b":"int","n":16,"odd":1}],[{"k":"race","r":"不死","v":8}],[{"k":"leech","v":0.4}],[{"k":"bossDr","v":4}]],"i":"pride_skel_archer","lv":45,"r":"不死","e":"none","z":"S"},"殘暴的骷髏鬥士":{"b":0,"s":[[{"k":"petHeal","c":4}],[{"k":"parity","a":"cha","b":"int","n":16,"odd":0}],[{"k":"regen","v":1.0}],[{"k":"size","s":"S","v":5}]],"i":"pride_skel_fighter","lv":45,"r":"不死","e":"none","z":"S"},"死亡的殭屍王":{"b":1,"s":[[{"k":"dr","v":4},{"k":"race","r":"殭屍","v":6.2}],[{"k":"cast","sk":"邪靈之氣","c":1}],[{"k":"bossLow","v":12.4},{"k":"castUp","sk":"邪靈之氣","c":5}],[{"k":"counter","sk":"腐蝕之血","c":3},{"k":"killMp","v":11},{"k":"castUp","sk":"邪靈之氣","c":8}]],"i":"pride_zombie_king","lv":62,"r":"殭屍","e":"none","z":"L"},"幼龍":{"b":0,"s":[[{"k":"leech","v":0.4}],[{"k":"parity","a":"con","b":"cha","n":16,"odd":0}],[{"k":"magDr","v":4}],[{"k":"bite","n":5}]],"i":"pride_drake","lv":45,"r":"龍","e":"none","z":"L"},"火焰之靈魂(紅)":{"b":0,"s":[[{"k":"parity","a":"wis","b":"dex","n":16,"odd":1}],[{"k":"race","r":"不死","v":8}],[{"k":"potion","v":10}],[{"k":"eleDr","e":"earth","v":8}]],"i":"pride_flamesoul_r","lv":45,"r":"不死","e":"earth","z":"S"},"火焰之靈魂(藍)":{"b":0,"s":[[{"k":"parity","a":"con","b":"str","n":16,"odd":0}],[{"k":"ranged","v":7}],[{"k":"shield","v":16}],[{"k":"eleDr","e":"wind","v":7}]],"i":"pride_flamesoul_b","lv":46,"r":"不死","e":"none","z":"S"},"恐怖的鋼鐵高崙":{"b":0,"s":[[{"k":"potion","v":12}],[{"k":"parity","a":"dex","b":"int","n":16,"odd":1}],[{"k":"ero","v":15}],[{"k":"bite","n":5}]],"i":"pride_irongolem","lv":44,"r":"高崙","e":"none","z":"L"},"火焰之魔法師":{"b":0,"s":[[{"k":"parity","a":"dex","b":"con","n":16,"odd":0}],[{"k":"lowDr","v":9}],[{"k":"regen","v":1.0}],[{"k":"summon","v":5}]],"i":"pride_flamemage","lv":44,"r":"長老","e":"fire","z":"S"},"骨龍":{"b":0,"s":[[{"k":"parity","a":"con","b":"wis","n":16,"odd":1}],[{"k":"echo","c":3}],[{"k":"physDr","v":4}],[{"k":"shield","v":16}]],"i":"pride_bonedragon","lv":47,"r":"龍","e":"none","z":"L"},"地獄的黑豹":{"b":1,"s":[[{"k":"eleDr","e":"wind","v":13.0},{"k":"race","r":"野獸","v":6.5}],[{"k":"cast","sk":"衝擊之暈","c":1}],[{"k":"bossLow","v":13.0},{"k":"castUp","sk":"衝擊之暈","c":5}],[{"k":"counter","sk":"沉睡打擊","c":3},{"k":"potion","v":14},{"k":"castUp","sk":"衝擊之暈","c":8}]],"i":"pride_panther_boss","lv":65,"r":"野獸","e":"none","z":"L"},"受詛咒的妖魔殭屍":{"b":0,"s":[[{"k":"parity","a":"cha","b":"str","n":16,"odd":0}],[{"k":"cheat","cd":240}],[{"k":"shield","v":10}],[{"k":"petHeal","c":4}]],"i":"pride_curse_zombie","lv":42,"r":"不死","e":"earth","z":"S"},"受詛咒的艾爾摩士兵":{"b":0,"s":[[{"k":"parity","a":"cha","b":"int","n":16,"odd":1}],[{"k":"petHeal","c":4}],[{"k":"regen","v":1.0}],[{"k":"echo","c":3}]],"i":"pride_curse_soldier","lv":47,"r":"不死","e":"none","z":"S"},"受詛咒的艾爾摩法師":{"b":0,"s":[[{"k":"nextPhys","c":4}],[{"k":"parity","a":"con","b":"wis","n":16,"odd":0}],[{"k":"killHeal","v":3}],[{"k":"dr","v":3}]],"i":"pride_curse_mage","lv":45,"r":"不死","e":"earth","z":"S"},"受詛咒的艾爾摩將軍":{"b":0,"s":[[{"k":"recoil","v":20}],[{"k":"parity","a":"str","b":"dex","n":16,"odd":1}],[{"k":"potion","v":14}],[{"k":"summon","v":7}]],"i":"pride_curse_general","lv":50,"r":"不死","e":"none","z":"S"},"不死的木乃伊王":{"b":1,"s":[[{"k":"eleDr","e":"earth","v":13.0},{"k":"race","r":"殭屍","v":6.5}],[{"k":"cast","sk":"巨石爆裂","c":1}],[{"k":"boss","v":13.0},{"k":"castUp","sk":"巨石爆裂","c":5}],[{"k":"counter","sk":"地面障礙","c":3},{"k":"potion","v":12},{"k":"castUp","sk":"巨石爆裂","c":8}]],"i":"pride_mummy_king","lv":65,"r":"殭屍","e":"none","z":"L"},"暗黑萊肯":{"b":0,"s":[[{"k":"race","r":"狼人","v":7}],[{"k":"parity","a":"int","b":"con","n":16,"odd":1}],[{"k":"summon","v":8}],[{"k":"magDr","v":4}]],"i":"pride_dark_lycan","lv":44,"r":"狼人","e":"wind","z":"S"},"冷酷冰原老虎":{"b":0,"s":[[{"k":"magic","v":5}],[{"k":"parity","a":"dex","b":"cha","n":16,"odd":1}],[{"k":"summon","v":8}],[{"k":"eleDr","e":"wind","v":6}]],"i":"pride_ice_tiger","lv":48,"r":"野獸","e":"none","z":"L"},"火焰烈炎獸":{"b":0,"s":[[{"k":"boss","v":8}],[{"k":"parity","a":"wis","b":"con","n":16,"odd":1}],[{"k":"magDr","v":4}],[{"k":"killHeal","v":3}]],"i":"pride_flame_beast","lv":46,"r":"惡魔","e":"fire","z":"L"},"火焰阿西塔基奧":{"b":0,"s":[[{"k":"parity","a":"int","b":"dex","n":16,"odd":1}],[{"k":"pet","v":7}],[{"k":"chase","c":3}],[{"k":"bossDr","v":4}]],"i":"pride_flame_atki","lv":51,"r":"阿西塔基奧","e":"fire","z":"L"},"冷酷的艾莉絲":{"b":1,"s":[[{"k":"dr","v":4},{"k":"race","r":"惡魔","v":6.5}],[{"k":"cast","sk":"集體衝暈","c":1}],[{"k":"bossDr","v":10.8},{"k":"castUp","sk":"集體衝暈","c":5}],[{"k":"counter","sk":"水氣爆裂","c":3},{"k":"regen","v":1.5},{"k":"castUp","sk":"集體衝暈","c":8}]],"i":"pride_iris_boss","lv":65,"r":"惡魔","e":"none","z":"L"},"暗黑黑騎士":{"b":0,"s":[[{"k":"parity","a":"cha","b":"dex","n":16,"odd":1}],[{"k":"echo","c":3}],[{"k":"resist","c":15}],[{"k":"leech","v":0.4}]],"i":"pride_dark_blackknight","lv":45,"r":"黑騎士","e":"none","z":"S"},"暗黑火焰戰士":{"b":0,"s":[[{"k":"summon","v":5}],[{"k":"parity","a":"wis","b":"str","n":16,"odd":1}],[{"k":"ero","v":15}],[{"k":"size","s":"S","v":7}]],"i":"pride_dark_flamewarrior","lv":50,"r":"亞人","e":"fire","z":"S"},"暗黑火焰弓箭手":{"b":0,"s":[[{"k":"parity","a":"str","b":"con","n":16,"odd":0}],[{"k":"mpTick","v":6}],[{"k":"cheat","cd":240}],[{"k":"petHeal","c":4}]],"i":"pride_dark_flamearcher","lv":48,"r":"亞人","e":"none","z":"S"},"暗黑思克巴女皇":{"b":0,"s":[[{"k":"parity","a":"str","b":"wis","n":16,"odd":1}],[{"k":"magic","v":5}],[{"k":"eleDr","e":"water","v":5}],[{"k":"killMp","v":8}]],"i":"pride_dark_succubus_queen","lv":53,"r":"思克巴","e":"none","z":"S"},"闇黑的騎士范德":{"b":1,"s":[[{"k":"lowDr","v":8},{"k":"race","r":"亞人","v":7.5}],[{"k":"cast","sk":"單刀斬","c":1}],[{"k":"boss","v":15.0},{"k":"castUp","sk":"單刀斬","c":5}],[{"k":"counter","sk":"雙刀斬","c":3},{"k":"size","s":"L","v":7.5},{"k":"castUp","sk":"單刀斬","c":8}]],"i":"pride_vander_boss","lv":75,"r":"亞人","e":"none","z":"L"},"傲慢的潔尼斯女王":{"b":0,"s":[[{"k":"parity","a":"con","b":"dex","n":16,"odd":1}],[{"k":"recoil","v":20}],[{"k":"killHeal","v":3}],[{"k":"bite","n":5}]],"i":"pride_proud_jenis","lv":53,"r":"惡魔","e":"none","z":"L"},"小幻象眼魔":{"b":0,"s":[[{"k":"parity","a":"wis","b":"con","n":16,"odd":0}],[{"k":"shield","v":16}],[{"k":"summon","v":5}],[{"k":"chase","c":3}]],"i":"pride_small_phantom","lv":54,"r":"眼魔","e":"none","z":"L"},"馬昆斯吸血鬼":{"b":0,"s":[[{"k":"parity","a":"int","b":"str","n":16,"odd":0}],[{"k":"bite","n":5}],[{"k":"regen","v":1.0}],[{"k":"nextPhys","c":4}]],"i":"pride_marcus_vampire","lv":56,"r":"吸血鬼","e":"earth","z":"S"},"恐怖的殭屍王":{"b":0,"s":[[{"k":"parity","a":"dex","b":"con","n":16,"odd":1}],[{"k":"petHeal","c":4}],[{"k":"shield","v":10}],[{"k":"race","r":"殭屍","v":7}]],"i":"pride_terror_zombie_king","lv":55,"r":"殭屍","e":"earth","z":"L"},"不滅的巫妖":{"b":1,"s":[[{"k":"physDr","v":5},{"k":"race","r":"巫妖","v":8.0}],[{"k":"cast","sk":"闇黑波動","c":1}],[{"k":"bossDr","v":13.3},{"k":"castUp","sk":"闇黑波動","c":5}],[{"k":"counter","sk":"靈光箭","c":3},{"k":"leech","v":0.6},{"k":"castUp","sk":"闇黑波動","c":8}]],"i":"pride_lich_boss","lv":80,"r":"巫妖","e":"none","z":"L"},"土精靈王":{"b":0,"s":[[{"k":"parity","a":"cha","b":"dex","n":12,"odd":0}],[{"k":"bite","n":5}],[{"k":"ele","e":"earth","v":8}],[{"k":"cheat","cd":210}]],"i":"pride_earth_king","lv":60,"r":"元素","e":"earth","z":"L"},"水精靈王":{"b":0,"s":[[{"k":"ele","e":"water","v":7}],[{"k":"parity","a":"str","b":"dex","n":12,"odd":1}],[{"k":"lowDr","v":7}],[{"k":"mpTick","v":8}]],"i":"pride_water_king","lv":60,"r":"元素","e":"water","z":"L"},"風精靈王":{"b":0,"s":[[{"k":"parity","a":"dex","b":"str","n":12,"odd":0}],[{"k":"recoil","v":25}],[{"k":"killMp","v":11}],[{"k":"petHeal","c":5}]],"i":"pride_wind_king","lv":60,"r":"元素","e":"wind","z":"L"},"火精靈王":{"b":0,"s":[[{"k":"resist","c":20}],[{"k":"parity","a":"cha","b":"str","n":12,"odd":1}],[{"k":"killHeal","v":4}],[{"k":"petHeal","c":5}]],"i":"pride_fire_king","lv":60,"r":"元素","e":"fire","z":"L"},"艾莉絲":{"b":0,"s":[[{"k":"shield","v":12}],[{"k":"parity","a":"int","b":"con","n":16,"odd":0}],[{"k":"summon","v":6}],[{"k":"boss","v":5}]],"i":"pride_iris_mob","lv":55,"r":"惡魔","e":"none","z":"S"},"木乃伊王":{"b":0,"s":[[{"k":"parity","a":"str","b":"wis","n":16,"odd":0}],[{"k":"petHeal","c":4}],[{"k":"mpTick","v":6}],[{"k":"race","r":"殭屍","v":7}]],"i":"pride_mummy_king_mob","lv":58,"r":"殭屍","e":"earth","z":"L"},"騎士范德":{"b":0,"s":[[{"k":"echo","c":4}],[{"k":"parity","a":"int","b":"dex","n":12,"odd":1}],[{"k":"cheat","cd":210}],[{"k":"killHeal","v":4}]],"i":"pride_vander_mob","lv":60,"r":"亞人","e":"none","z":"S"},"邪惡的鐮刀死神":{"b":1,"s":[[{"k":"cheat","cd":210},{"k":"race","r":"死神","v":8.0}],[{"k":"cast","sk":"闇黑波動","c":1}],[{"k":"boss","v":16.0},{"k":"castUp","sk":"闇黑波動","c":5}],[{"k":"counter","sk":"鐮刀波動","c":3},{"k":"size","s":"L","v":8.0},{"k":"castUp","sk":"闇黑波動","c":8}]],"i":"pride_reaper_boss","lv":80,"r":"死神","e":"none","z":"L"},"歐姆":{"b":0,"s":[[{"k":"size","s":"S","v":8}],[{"k":"parity","a":"dex","b":"wis","n":16,"odd":0}],[{"k":"physDr","v":3}],[{"k":"leech","v":0.2}]],"i":"ohm","lv":19,"r":"歐姆","e":"earth","z":"S"},"狂暴的歐姆":{"b":0,"s":[[{"k":"parity","a":"str","b":"cha","n":16,"odd":1}],[{"k":"summon","v":8}],[{"k":"ero","v":10}],[{"k":"race","r":"歐姆","v":6}]],"i":"ohm_rage","lv":21,"r":"歐姆","e":"earth","z":"S"},"狂暴的歐姆裝甲兵":{"b":0,"s":[[{"k":"parity","a":"con","b":"dex","n":16,"odd":1}],[{"k":"pet","v":6}],[{"k":"magDr","v":3}],[{"k":"size","s":"L","v":6}]],"i":"ohm_armor_rage","lv":25,"r":"歐姆","e":"water","z":"L"},"黑暗妖精殘兵(弓)":{"b":0,"s":[[{"k":"parity","a":"wis","b":"con","n":16,"odd":1}],[{"k":"physDr","v":3}],[{"k":"killHeal","v":2}],[{"k":"petHeal","c":3}]],"i":"de_remnant_bow","lv":27,"r":"黑暗妖精","e":"none","z":"S"},"黑暗妖精殘兵(劍)":{"b":0,"s":[[{"k":"parity","a":"str","b":"con","n":16,"odd":1}],[{"k":"ele","e":"fire","v":5}],[{"k":"eleDr","e":"earth","v":5}],[{"k":"regen","v":0.5}]],"i":"de_remnant_sword","lv":29,"r":"黑暗妖精","e":"none","z":"S"},"黑暗妖精殘兵(十字弓)":{"b":0,"s":[[{"k":"parity","a":"con","b":"wis","n":16,"odd":1}],[{"k":"bite","n":5}],[{"k":"boss","v":6}],[{"k":"bossDr","v":3}]],"i":"de_remnant_xbow","lv":29,"r":"黑暗妖精","e":"none","z":"S"},"黑暗妖精殘兵(法師)":{"b":0,"s":[[{"k":"parity","a":"cha","b":"con","n":16,"odd":0}],[{"k":"recoil","v":20}],[{"k":"potion","v":12}],[{"k":"bite","n":5}]],"i":"de_remnant_mage","lv":30,"r":"黑暗妖精","e":"none","z":"S"},"黑暗妖精殘兵(雙手劍)":{"b":0,"s":[[{"k":"dr","v":3}],[{"k":"parity","a":"str","b":"dex","n":16,"odd":0}],[{"k":"mpTick","v":6}],[{"k":"petHeal","c":4}]],"i":"de_remnant_2h","lv":33,"r":"黑暗妖精","e":"none","z":"S"},"墳墓守護者":{"b":0,"s":[[{"k":"parity","a":"con","b":"dex","n":16,"odd":1}],[{"k":"size","s":"L","v":7}],[{"k":"ero","v":15}],[{"k":"leech","v":0.4}]],"i":"tomb_guardian","lv":45,"r":"墳墓守護者","e":"none","z":"L"},"墳墓守護者法師":{"b":0,"s":[[{"k":"bite","n":5}],[{"k":"parity","a":"con","b":"cha","n":16,"odd":1}],[{"k":"vuln","t":"ph","v":5}],[{"k":"physDr","v":4}]],"i":"tomb_guardian_mage","lv":48,"r":"墳墓守護者","e":"fire","z":"L"},"墳墓守護者騎士":{"b":0,"s":[[{"k":"bite","n":5}],[{"k":"parity","a":"con","b":"int","n":16,"odd":1}],[{"k":"size","s":"L","v":6}],[{"k":"ero","v":15}]],"i":"tomb_guardian_knight","lv":50,"r":"墳墓守護者","e":"fire","z":"L"},"巨大墳墓守護者":{"b":0,"s":[[{"k":"parity","a":"int","b":"dex","n":16,"odd":0}],[{"k":"pet","v":6}],[{"k":"race","r":"墳墓守護者","v":7}],[{"k":"eleDr","e":"fire","v":8}]],"i":"tomb_guardian_giant","lv":56,"r":"墳墓守護者","e":"fire","z":"L"},"炎魔的分身":{"b":0,"s":[[{"k":"parity","a":"wis","b":"str","n":16,"odd":1}],[{"k":"pet","v":8}],[{"k":"chase","c":3}],[{"k":"magDr","v":4}]],"i":"flame_avatar","lv":57,"r":"惡魔","e":"none","z":"L"},"炎魔的思克巴":{"b":0,"s":[[{"k":"pet","v":8}],[{"k":"parity","a":"wis","b":"con","n":16,"odd":0}],[{"k":"race","r":"思克巴","v":7}],[{"k":"recoil","v":20}]],"i":"flame_skba","lv":37,"r":"思克巴","e":"earth","z":"S"},"炎魔的思克巴女皇":{"b":0,"s":[[{"k":"summon","v":5}],[{"k":"parity","a":"int","b":"dex","n":16,"odd":0}],[{"k":"ranged","v":7}],[{"k":"cheat","cd":240}]],"i":"flame_skba_queen","lv":41,"r":"思克巴","e":"none","z":"S"},"炎魔的小惡魔":{"b":0,"s":[[{"k":"parity","a":"con","b":"wis","n":16,"odd":0}],[{"k":"shield","v":16}],[{"k":"summon","v":7}],[{"k":"vuln","t":"mg","v":5}]],"i":"flame_imp","lv":44,"r":"惡魔","e":"earth","z":"S"},"炎魔的巴風特":{"b":0,"s":[[{"k":"parity","a":"cha","b":"int","n":16,"odd":1}],[{"k":"chase","c":3}],[{"k":"resist","c":15}],[{"k":"leech","v":0.4}]],"i":"flame_baphomet","lv":51,"r":"惡魔","e":"fire","z":"S"},"墮落的司祭(一階)":{"b":0,"s":[[{"k":"parity","a":"str","b":"int","n":16,"odd":1}],[{"k":"nextPhys","c":4}],[{"k":"killMp","v":8}],[{"k":"physDr","v":4}]],"i":"fallen_priest1","lv":51,"r":"不死","e":"water","z":"S"},"墮落的司祭(二階)":{"b":0,"s":[[{"k":"ele","e":"water","v":8}],[{"k":"parity","a":"int","b":"cha","n":16,"odd":0}],[{"k":"regen","v":1.0}],[{"k":"dr","v":3}]],"i":"fallen_priest2","lv":51,"r":"不死","e":"water","z":"S"},"墮落的司祭(三階)":{"b":0,"s":[[{"k":"petHeal","c":4}],[{"k":"parity","a":"wis","b":"str","n":16,"odd":0}],[{"k":"killMp","v":8}],[{"k":"chase","c":3}]],"i":"fallen_priest3","lv":53,"r":"不死","e":"none","z":"S"},"炎魔的巴列斯":{"b":0,"s":[[{"k":"race","r":"惡魔","v":8}],[{"k":"parity","a":"cha","b":"str","n":16,"odd":0}],[{"k":"lowDr","v":8}],[{"k":"mpTick","v":6}]],"i":"flame_baless","lv":53,"r":"惡魔","e":"earth","z":"S"},"墮落的司祭(四階)":{"b":0,"s":[[{"k":"parity","a":"cha","b":"int","n":16,"odd":0}],[{"k":"pet","v":5}],[{"k":"regen","v":1.0}],[{"k":"ranged","v":6}]],"i":"fallen_priest4","lv":54,"r":"不死","e":"water","z":"S"},"墮落的司祭(五階)":{"b":0,"s":[[{"k":"parity","a":"con","b":"int","n":16,"odd":0}],[{"k":"vuln","t":"mg","v":5}],[{"k":"killHeal","v":3}],[{"k":"cheat","cd":240}]],"i":"fallen_priest5","lv":56,"r":"不死","e":"water","z":"S"},"炎魔的惡魔":{"b":0,"s":[[{"k":"parity","a":"cha","b":"int","n":12,"odd":1}],[{"k":"dr","v":4}],[{"k":"killMp","v":11}],[{"k":"petHeal","c":5}]],"i":"flame_demon","lv":61,"r":"惡魔","e":"earth","z":"L"},"墮落":{"b":1,"s":[[{"k":"eleDr","e":"water","v":6},{"k":"ele","e":"water","v":6.8}],[{"k":"cast","sk":"闇黑波動","c":1}],[{"k":"bossDr","v":11.3},{"k":"castUp","sk":"闇黑波動","c":5}],[{"k":"counter","sk":"爆炎之擊","c":3},{"k":"killHeal","v":4},{"k":"castUp","sk":"闇黑波動","c":8}]],"i":"fallen_boss","lv":68,"r":"不死","e":"water","z":"L"},"拉斯塔巴德馴獸師":{"b":0,"s":[[{"k":"parity","a":"str","b":"wis","n":16,"odd":0}],[{"k":"eleDr","e":"fire","v":7}],[{"k":"mpTick","v":6}],[{"k":"bite","n":5}]],"i":"de_train_tamer","lv":42,"r":"拉斯塔巴德","e":"fire","z":"S"},"受詛咒的馴獸師":{"b":0,"s":[[{"k":"parity","a":"wis","b":"str","n":16,"odd":1}],[{"k":"bite","n":5}],[{"k":"size","s":"S","v":6}],[{"k":"eleDr","e":"fire","v":7}]],"i":"de_train_cursetamer","lv":43,"r":"拉斯塔巴德","e":"fire","z":"S"},"地獄束縛犬":{"b":0,"s":[[{"k":"mpTick","v":6}],[{"k":"parity","a":"cha","b":"wis","n":16,"odd":1}],[{"k":"pet","v":5}],[{"k":"size","s":"S","v":8}]],"i":"de_train_hellhound","lv":40,"r":"惡魔","e":"earth","z":"S"},"魂騎士":{"b":0,"s":[[{"k":"recoil","v":20}],[{"k":"parity","a":"con","b":"int","n":16,"odd":0}],[{"k":"regen","v":1.0}],[{"k":"petHeal","c":4}]],"i":"de_train_soulknight","lv":41,"r":"拉斯塔巴德","e":"earth","z":"S"},"拉斯塔巴德守門人":{"b":0,"s":[[{"k":"physDr","v":4}],[{"k":"parity","a":"int","b":"cha","n":16,"odd":1}],[{"k":"mpTick","v":6}],[{"k":"summon","v":5}]],"i":"de_train_gatekeeper","lv":40,"r":"黑暗妖精","e":"none","z":"S"},"地元素守護者":{"b":0,"s":[[{"k":"parity","a":"dex","b":"con","n":16,"odd":0}],[{"k":"boss","v":8}],[{"k":"ero","v":15}],[{"k":"killHeal","v":3}]],"i":"de_lab_earth","lv":42,"r":"元素","e":"earth","z":"S"},"水元素守護者":{"b":0,"s":[[{"k":"parity","a":"wis","b":"str","n":16,"odd":0}],[{"k":"pet","v":6}],[{"k":"ele","e":"water","v":7}],[{"k":"ero","v":15}]],"i":"de_lab_water","lv":42,"r":"元素","e":"water","z":"S"},"風元素守護者":{"b":0,"s":[[{"k":"parity","a":"int","b":"con","n":16,"odd":0}],[{"k":"petHeal","c":4}],[{"k":"vuln","t":"mg","v":5}],[{"k":"recoil","v":20}]],"i":"de_lab_wind","lv":42,"r":"元素","e":"wind","z":"S"},"火元素守護者":{"b":0,"s":[[{"k":"potion","v":12}],[{"k":"parity","a":"int","b":"cha","n":16,"odd":1}],[{"k":"summon","v":6}],[{"k":"nextPhys","c":4}]],"i":"de_lab_fire","lv":42,"r":"元素","e":"fire","z":"S"},"黑暗妖精法師":{"b":0,"s":[[{"k":"mpTick","v":6}],[{"k":"parity","a":"dex","b":"con","n":16,"odd":1}],[{"k":"bite","n":5}],[{"k":"nextPhys","c":4}]],"i":"de_lab_mage","lv":40,"r":"黑暗妖精","e":"none","z":"S"},"黑暗復仇者":{"b":0,"s":[[{"k":"parity","a":"int","b":"wis","n":16,"odd":1}],[{"k":"killHeal","v":3}],[{"k":"bite","n":5}],[{"k":"ele","e":"earth","v":5}]],"i":"de_necro_avenger","lv":45,"r":"拉斯塔巴德","e":"earth","z":"S"},"血色術士":{"b":0,"s":[[{"k":"parity","a":"str","b":"int","n":16,"odd":0}],[{"k":"physDr","v":4}],[{"k":"potion","v":10}],[{"k":"petHeal","c":4}]],"i":"de_necro_warlock","lv":46,"r":"拉斯塔巴德","e":"earth","z":"S"},"歐姆戰士":{"b":0,"s":[[{"k":"parity","a":"con","b":"str","n":16,"odd":1}],[{"k":"size","s":"S","v":8}],[{"k":"magDr","v":4}],[{"k":"leech","v":0.4}]],"i":"de_necro_omwarrior","lv":45,"r":"歐姆","e":"earth","z":"S"},"闇黑君王":{"b":0,"s":[[{"k":"parity","a":"int","b":"str","n":16,"odd":1}],[{"k":"cheat","cd":240}],[{"k":"shield","v":10}],[{"k":"summon","v":8}]],"i":"de_necro_darklord","lv":47,"r":"拉斯塔巴德","e":"earth","z":"S"},"血騎士":{"b":0,"s":[[{"k":"parity","a":"dex","b":"wis","n":16,"odd":1}],[{"k":"vuln","t":"mg","v":5}],[{"k":"eleDr","e":"earth","v":6}],[{"k":"leech","v":0.4}]],"i":"de_necro_bloodknight","lv":47,"r":"拉斯塔巴德","e":"earth","z":"S"},"重裝歐姆戰士":{"b":0,"s":[[{"k":"parity","a":"cha","b":"int","n":16,"odd":0}],[{"k":"potion","v":10}],[{"k":"eleDr","e":"earth","v":7}],[{"k":"bite","n":5}]],"i":"de_necro_omheavy","lv":48,"r":"歐姆","e":"earth","z":"L"},"拉斯塔巴德近衛隊":{"b":0,"s":[[{"k":"parity","a":"con","b":"dex","n":16,"odd":0}],[{"k":"vuln","t":"ph","v":5}],[{"k":"ero","v":15}],[{"k":"regen","v":1.0}]],"i":"de_elder_guard","lv":48,"r":"拉斯塔巴德","e":"none","z":"S"},"拉斯塔巴德近衛隊隊長":{"b":0,"s":[[{"k":"parity","a":"cha","b":"con","n":16,"odd":0}],[{"k":"recoil","v":20}],[{"k":"regen","v":1.0}],[{"k":"bite","n":5}]],"i":"de_elder_captain","lv":54,"r":"拉斯塔巴德","e":"fire","z":"S"},"長老隨從":{"b":0,"s":[[{"k":"pet","v":6}],[{"k":"parity","a":"con","b":"int","n":16,"odd":0}],[{"k":"boss","v":7}],[{"k":"eleDr","e":"earth","v":7}]],"i":"de_elder_follower","lv":51,"r":"拉斯塔巴德","e":"earth","z":"S"},"長老．琪娜":{"b":1,"s":[[{"k":"recoil","v":25},{"k":"race","r":"拉斯塔巴德","v":7.8}],[{"k":"cast","sk":"迴旋鞭打","c":1}],[{"k":"bossLow","v":15.6},{"k":"castUp","sk":"迴旋鞭打","c":5}],[{"k":"counter","sk":"光球．闇","c":3},{"k":"mpTick","v":8},{"k":"castUp","sk":"迴旋鞭打","c":8}]],"i":"de_elder_kina","lv":78,"r":"拉斯塔巴德","e":"none","z":"L"},"長老．安迪斯":{"b":1,"s":[[{"k":"eleDr","e":"earth","v":18.2},{"k":"race","r":"拉斯塔巴德","v":9.1}],[{"k":"cast","sk":"衝擊波動","c":1}],[{"k":"boss","v":18.2},{"k":"castUp","sk":"衝擊波動","c":5}],[{"k":"dual","a":"fire","b":"earth","v":5},{"k":"shield","v":10},{"k":"limit","v":5},{"k":"castUp","sk":"衝擊波動","c":8}]],"i":"de_elder_andis","lv":91,"r":"拉斯塔巴德","e":"none","z":"L"},"長老．巴塔斯":{"b":1,"s":[[{"k":"physDr","v":6},{"k":"race","r":"拉斯塔巴德","v":8.5}],[{"k":"cast","sk":"千刃破軍","c":1}],[{"k":"bossDr","v":14.2},{"k":"castUp","sk":"千刃破軍","c":5}],[{"k":"dual","a":"earth","b":"water","v":5},{"k":"summon","v":5},{"k":"castUp","sk":"千刃破軍","c":8}]],"i":"de_elder_batas","lv":85,"r":"拉斯塔巴德","e":"none","z":"L"},"長老．巴洛斯":{"b":1,"s":[[{"k":"physDr","v":6},{"k":"race","r":"拉斯塔巴德","v":8.8}],[{"k":"cast","sk":"闇黑波動","c":1}],[{"k":"bossLow","v":17.6},{"k":"castUp","sk":"闇黑波動","c":5}],[{"k":"counter","sk":"靈魂波動","c":3},{"k":"summon","v":6},{"k":"castUp","sk":"闇黑波動","c":8}]],"i":"de_elder_balos","lv":88,"r":"拉斯塔巴德","e":"none","z":"L"},"長老．巴陸德":{"b":1,"s":[[{"k":"eleDr","e":"fire","v":19.2},{"k":"race","r":"拉斯塔巴德","v":9.6}],[{"k":"cast","sk":"光球","c":1}],[{"k":"bossLow","v":19.2},{"k":"castUp","sk":"光球","c":5}],[{"k":"counter","sk":"靈魂波動","c":3},{"k":"size","s":"L","v":9.6},{"k":"limit","v":5},{"k":"castUp","sk":"光球","c":8}]],"i":"de_elder_balud","lv":96,"r":"拉斯塔巴德","e":"none","z":"L"},"長老．拉曼斯":{"b":1,"s":[[{"k":"eleDr","e":"fire","v":18.6},{"k":"race","r":"拉斯塔巴德","v":9.3}],[{"k":"cast","sk":"火焰爆發","c":1}],[{"k":"bossDr","v":15.5},{"k":"castUp","sk":"火焰爆發","c":5}],[{"k":"dual","a":"wind","b":"earth","v":5},{"k":"summon","v":6},{"k":"limit","v":5},{"k":"castUp","sk":"火焰爆發","c":8}]],"i":"de_elder_ramas","lv":93,"r":"拉斯塔巴德","e":"none","z":"L"},"長老．泰瑪斯":{"b":1,"s":[[{"k":"recoil","v":30},{"k":"race","r":"拉斯塔巴德","v":9.0}],[{"k":"cast","sk":"黑暗流星雨","c":1}],[{"k":"bossLow","v":18.0},{"k":"castUp","sk":"黑暗流星雨","c":5}],[{"k":"dual","a":"wind","b":"water","v":5},{"k":"summon","v":6},{"k":"limit","v":5},{"k":"castUp","sk":"黑暗流星雨","c":8}]],"i":"de_elder_taimas","lv":90,"r":"拉斯塔巴德","e":"none","z":"L"},"長老．艾迪爾":{"b":1,"s":[[{"k":"lowDr","v":10},{"k":"race","r":"拉斯塔巴德","v":8.0}],[{"k":"cast","sk":"光球．闇","c":1}],[{"k":"boss","v":16.0},{"k":"castUp","sk":"光球．闇","c":5}],[{"k":"dual","a":"water","b":"fire","v":5},{"k":"bite","n":5},{"k":"castUp","sk":"光球．闇","c":8}]],"i":"de_elder_adiel","lv":80,"r":"拉斯塔巴德","e":"none","z":"L"},"魔獸軍王巴蘭卡":{"b":1,"s":[[{"k":"recoil","v":25},{"k":"ele","e":"water","v":6.3}],[{"k":"nextPhys","c":5}],[{"k":"boss","v":12.6}],[{"k":"dual","a":"water","b":"fire","v":5},{"k":"bite","n":5}]],"i":"de_king_baranka","lv":63,"r":"拉斯塔巴德","e":"water","z":"L"},"法令軍王蕾雅":{"b":1,"s":[[{"k":"magDr","v":5},{"k":"ele","e":"earth","v":6.5}],[{"k":"cast","sk":"冰裂術","c":1}],[{"k":"boss","v":13.0},{"k":"castUp","sk":"冰裂術","c":5}],[{"k":"counter","sk":"高級治癒術","c":3},{"k":"shield","v":12},{"k":"castUp","sk":"冰裂術","c":8}]],"i":"de_king_laia","lv":65,"r":"拉斯塔巴德","e":"earth","z":"S"},"冥法軍王海露拜":{"b":1,"s":[[{"k":"eleDr","e":"earth","v":14.0},{"k":"ele","e":"earth","v":7.0}],[{"k":"cast","sk":"流星雨","c":1}],[{"k":"bossLow","v":14.0},{"k":"castUp","sk":"流星雨","c":5}],[{"k":"counter","sk":"黑暗流星雨","c":3},{"k":"summon","v":7},{"k":"castUp","sk":"流星雨","c":8}]],"i":"de_king_heruby","lv":70,"r":"拉斯塔巴德","e":"earth","z":"L"},"暗殺軍王史雷佛":{"b":1,"s":[[{"k":"eleDr","e":"fire","v":12.2},{"k":"race","r":"拉斯塔巴德","v":6.1}],[{"k":"cast","sk":"放射斬","c":1}],[{"k":"bossDr","v":10.2},{"k":"castUp","sk":"放射斬","c":5}],[{"k":"dual","a":"wind","b":"earth","v":5},{"k":"pet","v":6},{"k":"castUp","sk":"放射斬","c":8}]],"i":"de_king_slayer","lv":61,"r":"拉斯塔巴德","e":"none","z":"L"},"底比斯 曼陀羅草(白)":{"b":0,"s":[[{"k":"ero","v":10}],[{"k":"parity","a":"str","b":"dex","n":16,"odd":0}],[{"k":"potion","v":10}],[{"k":"bite","n":5}]],"i":"thebes_mandra_w","lv":23,"r":"底比斯","e":"earth","z":"S"},"底比斯 曼陀羅草":{"b":0,"s":[[{"k":"parity","a":"dex","b":"cha","n":16,"odd":0}],[{"k":"echo","c":2}],[{"k":"cheat","cd":270}],[{"k":"mpTick","v":4}]],"i":"thebes_mandra","lv":26,"r":"底比斯","e":"fire","z":"S"},"底比斯 聖甲蟲":{"b":0,"s":[[{"k":"pet","v":5}],[{"k":"parity","a":"int","b":"wis","n":16,"odd":0}],[{"k":"vuln","t":"mg","v":5}],[{"k":"cheat","cd":270}]],"i":"thebes_scarab","lv":29,"r":"底比斯","e":"earth","z":"S"},"底比斯 聖甲蟲(藍)":{"b":0,"s":[[{"k":"resist","c":15}],[{"k":"parity","a":"dex","b":"str","n":16,"odd":1}],[{"k":"killHeal","v":3}],[{"k":"petHeal","c":4}]],"i":"thebes_scarab_b","lv":32,"r":"底比斯","e":"earth","z":"S"},"底比斯 凱比斯(黑)":{"b":0,"s":[[{"k":"bite","n":5}],[{"k":"parity","a":"int","b":"dex","n":16,"odd":0}],[{"k":"nextPhys","c":4}],[{"k":"eleDr","e":"earth","v":6}]],"i":"thebes_kebis_b","lv":35,"r":"底比斯","e":"earth","z":"S"},"底比斯 凱比斯(紅)":{"b":0,"s":[[{"k":"parity","a":"wis","b":"dex","n":16,"odd":1}],[{"k":"size","s":"S","v":8}],[{"k":"cheat","cd":240}],[{"k":"shield","v":10}]],"i":"thebes_kebis_r","lv":39,"r":"底比斯","e":"earth","z":"S"},"底比斯 尖碑石奴":{"b":0,"s":[[{"k":"petHeal","c":4}],[{"k":"parity","a":"cha","b":"dex","n":16,"odd":0}],[{"k":"race","r":"底比斯","v":6}],[{"k":"resist","c":15}]],"i":"thebes_obelisk","lv":41,"r":"底比斯","e":"water","z":"L"},"底比斯 尖碑石奴(黑)":{"b":0,"s":[[{"k":"mpTick","v":6}],[{"k":"parity","a":"int","b":"con","n":16,"odd":1}],[{"k":"bite","n":5}],[{"k":"echo","c":3}]],"i":"thebes_obelisk_b","lv":44,"r":"底比斯","e":"fire","z":"L"},"底比斯 斯芬克斯":{"b":0,"s":[[{"k":"regen","v":1.0}],[{"k":"parity","a":"cha","b":"int","n":16,"odd":0}],[{"k":"pet","v":8}],[{"k":"chase","c":3}]],"i":"thebes_sphinx","lv":47,"r":"底比斯","e":"none","z":"L"},"底比斯 斯芬克斯(黑)":{"b":0,"s":[[{"k":"parity","a":"str","b":"con","n":16,"odd":0}],[{"k":"physDr","v":4}],[{"k":"killHeal","v":3}],[{"k":"pet","v":6}]],"i":"thebes_sphinx_b","lv":50,"r":"底比斯","e":"earth","z":"L"},"底比斯 尼荷斯":{"b":0,"s":[[{"k":"chase","c":3}],[{"k":"parity","a":"wis","b":"dex","n":16,"odd":1}],[{"k":"eleDr","e":"fire","v":5}],[{"k":"leech","v":0.4}]],"i":"thebes_nehos","lv":50,"r":"底比斯","e":"fire","z":"S"},"底比斯 尼荷斯(藍)":{"b":0,"s":[[{"k":"parity","a":"wis","b":"con","n":16,"odd":0}],[{"k":"killHeal","v":3}],[{"k":"summon","v":5}],[{"k":"vuln","t":"mg","v":5}]],"i":"thebes_nehos_b","lv":52,"r":"底比斯","e":"fire","z":"S"},"底比斯 巴斯":{"b":0,"s":[[{"k":"summon","v":6}],[{"k":"parity","a":"cha","b":"dex","n":16,"odd":1}],[{"k":"size","s":"S","v":5}],[{"k":"dr","v":3}]],"i":"thebes_bas","lv":58,"r":"底比斯","e":"none","z":"S"},"底比斯 巴斯(紅)":{"b":0,"s":[[{"k":"parity","a":"str","b":"int","n":12,"odd":0}],[{"k":"ele","e":"fire","v":6}],[{"k":"dr","v":4}],[{"k":"shield","v":14}]],"i":"thebes_bas_r","lv":60,"r":"底比斯","e":"none","z":"S"},"底比斯 阿努斯":{"b":0,"s":[[{"k":"parity","a":"cha","b":"str","n":16,"odd":0}],[{"k":"leech","v":0.4}],[{"k":"bite","n":5}],[{"k":"ele","e":"earth","v":8}]],"i":"thebes_anus","lv":54,"r":"底比斯","e":"none","z":"S"},"底比斯 阿努斯(黑)":{"b":0,"s":[[{"k":"potion","v":14}],[{"k":"parity","a":"wis","b":"int","n":16,"odd":1}],[{"k":"pet","v":5}],[{"k":"chase","c":3}]],"i":"thebes_anus_b","lv":56,"r":"底比斯","e":"none","z":"S"},"底比斯 賀洛斯":{"b":1,"s":[[{"k":"cheat","cd":210},{"k":"ele","e":"water","v":7.0}],[{"k":"cast","sk":"火焰放射","c":1}],[{"k":"bossDr","v":11.7},{"k":"castUp","sk":"火焰放射","c":5}],[{"k":"counter","sk":"火球","c":3},{"k":"summon","v":8},{"k":"castUp","sk":"火焰放射","c":8}]],"i":"thebes_horus","lv":70,"r":"底比斯","e":"water","z":"L"},"底比斯 阿努比斯":{"b":1,"s":[[{"k":"lowDr","v":10},{"k":"ele","e":"wind","v":7.0}],[{"k":"cast","sk":"震裂踏擊","c":1}],[{"k":"bossDr","v":11.7},{"k":"castUp","sk":"震裂踏擊","c":5}],[{"k":"counter","sk":"審判之雷","c":3},{"k":"pet","v":8},{"k":"castUp","sk":"震裂踏擊","c":8}]],"i":"thebes_anubis","lv":70,"r":"底比斯","e":"wind","z":"L"},"提卡爾艾庫阿茲特":{"b":0,"s":[[{"k":"leech","v":0.2}],[{"k":"parity","a":"str","b":"cha","n":16,"odd":0}],[{"k":"summon","v":7}],[{"k":"chase","c":2}]],"i":"tikal_azt","lv":23,"r":"提卡爾","e":"none","z":"S"},"提卡爾艾庫阿茲特(黃)":{"b":0,"s":[[{"k":"petHeal","c":3}],[{"k":"parity","a":"con","b":"str","n":16,"odd":1}],[{"k":"nextPhys","c":3}],[{"k":"cheat","cd":270}]],"i":"tikal_azt_y","lv":26,"r":"提卡爾","e":"none","z":"S"},"提卡爾艾庫尤卡(藍)":{"b":0,"s":[[{"k":"parity","a":"con","b":"dex","n":16,"odd":1}],[{"k":"race","r":"提卡爾","v":5}],[{"k":"resist","c":10}],[{"k":"regen","v":0.5}]],"i":"tikal_yuka_b","lv":29,"r":"提卡爾","e":"none","z":"S"},"提卡爾艾庫尤卡(白)":{"b":0,"s":[[{"k":"summon","v":6}],[{"k":"parity","a":"dex","b":"wis","n":16,"odd":1}],[{"k":"echo","c":3}],[{"k":"magDr","v":4}]],"i":"tikal_yuka_w","lv":32,"r":"提卡爾","e":"none","z":"S"},"提卡爾艾庫卡伊拉(藍)":{"b":0,"s":[[{"k":"parity","a":"con","b":"str","n":16,"odd":1}],[{"k":"petHeal","c":4}],[{"k":"echo","c":3}],[{"k":"resist","c":15}]],"i":"tikal_kaira_b","lv":35,"r":"提卡爾","e":"none","z":"S"},"提卡爾艾庫卡伊拉(黃)":{"b":0,"s":[[{"k":"recoil","v":20}],[{"k":"parity","a":"cha","b":"dex","n":16,"odd":0}],[{"k":"mpTick","v":6}],[{"k":"bite","n":5}]],"i":"tikal_kaira_y","lv":39,"r":"提卡爾","e":"earth","z":"S"},"提卡爾艾庫巴拉":{"b":0,"s":[[{"k":"parity","a":"con","b":"int","n":16,"odd":1}],[{"k":"bite","n":5}],[{"k":"size","s":"L","v":7}],[{"k":"physDr","v":4}]],"i":"tikal_bara","lv":41,"r":"提卡爾","e":"none","z":"L"},"提卡爾艾庫巴拉(紅)":{"b":0,"s":[[{"k":"parity","a":"cha","b":"wis","n":16,"odd":0}],[{"k":"mpTick","v":6}],[{"k":"summon","v":7}],[{"k":"race","r":"提卡爾","v":7}]],"i":"tikal_bara_r","lv":44,"r":"提卡爾","e":"none","z":"L"},"提卡爾艾庫艾托":{"b":0,"s":[[{"k":"parity","a":"cha","b":"str","n":16,"odd":1}],[{"k":"eleDr","e":"water","v":7}],[{"k":"shield","v":12}],[{"k":"summon","v":6}]],"i":"tikal_eto","lv":47,"r":"提卡爾","e":"none","z":"L"},"提卡爾艾庫艾托(枯竭)":{"b":0,"s":[[{"k":"parity","a":"wis","b":"str","n":16,"odd":0}],[{"k":"summon","v":6}],[{"k":"boss","v":6}],[{"k":"magDr","v":4}]],"i":"tikal_eto_dry","lv":50,"r":"提卡爾","e":"none","z":"L"},"提卡爾薩德泥偶":{"b":0,"s":[[{"k":"eleDr","e":"earth","v":7}],[{"k":"parity","a":"dex","b":"con","n":16,"odd":1}],[{"k":"potion","v":16}],[{"k":"petHeal","c":4}]],"i":"tikal_mud","lv":50,"r":"提卡爾","e":"none","z":"S"},"提卡爾薩德泥偶(黑)":{"b":0,"s":[[{"k":"summon","v":8}],[{"k":"parity","a":"int","b":"cha","n":16,"odd":1}],[{"k":"vuln","t":"mg","v":5}],[{"k":"lowDr","v":8}]],"i":"tikal_mud_k","lv":52,"r":"提卡爾","e":"none","z":"S"},"提卡爾薩德司卡(紫)":{"b":0,"s":[[{"k":"parity","a":"dex","b":"str","n":16,"odd":0}],[{"k":"pet","v":6}],[{"k":"chase","c":3}],[{"k":"physDr","v":4}]],"i":"tikal_ska_p","lv":54,"r":"提卡爾","e":"none","z":"S"},"提卡爾薩德司卡(紅)":{"b":0,"s":[[{"k":"parity","a":"int","b":"dex","n":16,"odd":0}],[{"k":"leech","v":0.4}],[{"k":"bite","n":5}],[{"k":"vuln","t":"wind","v":5}]],"i":"tikal_ska_r","lv":56,"r":"提卡爾","e":"none","z":"S"},"提卡爾薩德提歐(藍)":{"b":0,"s":[[{"k":"cheat","cd":240}],[{"k":"parity","a":"wis","b":"int","n":16,"odd":1}],[{"k":"potion","v":10}],[{"k":"summon","v":8}]],"i":"tikal_teo_b","lv":58,"r":"提卡爾","e":"none","z":"L"},"提卡爾薩德提歐(黃)":{"b":0,"s":[[{"k":"parity","a":"str","b":"int","n":12,"odd":0}],[{"k":"potion","v":10}],[{"k":"petHeal","c":5}],[{"k":"boss","v":8}]],"i":"tikal_teo_y","lv":60,"r":"提卡爾","e":"none","z":"L"},"提卡爾杰弗雷庫(雄)":{"b":1,"s":[[{"k":"magDr","v":5},{"k":"ele","e":"earth","v":7.0}],[{"k":"cast","sk":"雷霆風暴","c":1}],[{"k":"bossLow","v":14.0},{"k":"castUp","sk":"雷霆風暴","c":5}],[{"k":"counter","sk":"寒冰吐息","c":3},{"k":"size","s":"L","v":7.0},{"k":"castUp","sk":"雷霆風暴","c":8}]],"i":"tikal_boss_m","lv":70,"r":"提卡爾","e":"earth","z":"L"},"提卡爾杰弗雷庫(雌)":{"b":1,"s":[[{"k":"eleDr","e":"earth","v":14.0},{"k":"race","r":"提卡爾","v":7.0}],[{"k":"cast","sk":"毒氣風暴","c":1}],[{"k":"bossDr","v":11.7},{"k":"castUp","sk":"毒氣風暴","c":5}],[{"k":"counter","sk":"震裂重擊","c":3},{"k":"killHeal","v":4},{"k":"castUp","sk":"毒氣風暴","c":8}]],"i":"tikal_boss_f","lv":70,"r":"提卡爾","e":"none","z":"L"},"嗚釜":{"b":0,"s":[[{"k":"parity","a":"int","b":"con","n":12,"odd":1}],[{"k":"summon","v":7}],[{"k":"boss","v":7}],[{"k":"resist","c":20}]],"i":"sr_narikama","lv":65,"r":"妖怪","e":"fire","z":"S"},"鎌鼬":{"b":0,"s":[[{"k":"parity","a":"str","b":"cha","n":12,"odd":1}],[{"k":"magic","v":5}],[{"k":"dr","v":4}],[{"k":"killMp","v":11}]],"i":"sr_kamaitachi","lv":65,"r":"妖怪","e":"wind","z":"S"},"轆轤首":{"b":0,"s":[[{"k":"shield","v":12}],[{"k":"parity","a":"dex","b":"int","n":12,"odd":1}],[{"k":"pet","v":5}],[{"k":"nextPhys","c":5}]],"i":"sr_rokurokubi","lv":68,"r":"妖怪","e":"fire","z":"S"},"唐傘小僧":{"b":0,"s":[[{"k":"parity","a":"con","b":"int","n":12,"odd":0}],[{"k":"bite","n":5}],[{"k":"ele","e":"water","v":8}],[{"k":"resist","c":20}]],"i":"sr_karakasa","lv":68,"r":"妖怪","e":"water","z":"S"},"牛鬼之子":{"b":0,"s":[[{"k":"bossDr","v":4}],[{"k":"parity","a":"int","b":"wis","n":16,"odd":1}],[{"k":"killHeal","v":3}],[{"k":"bite","n":5}]],"i":"sr_ushioni_child","lv":50,"r":"妖怪","e":"earth","z":"S"},"憤怒的嗚釜":{"b":0,"s":[[{"k":"parity","a":"con","b":"cha","n":12,"odd":0}],[{"k":"vuln","t":"mg","v":5}],[{"k":"bossDr","v":5}],[{"k":"leech","v":0.6}]],"i":"sr_narikama_rage","lv":70,"r":"妖怪","e":"fire","z":"S"},"鎌鼬長兄":{"b":0,"s":[[{"k":"potion","v":10}],[{"k":"parity","a":"int","b":"wis","n":12,"odd":1}],[{"k":"bite","n":5}],[{"k":"race","r":"妖怪","v":7}]],"i":"sr_kamaitachi_elder","lv":70,"r":"妖怪","e":"wind","z":"S"},"河童":{"b":0,"s":[[{"k":"ele","e":"water","v":6}],[{"k":"parity","a":"str","b":"wis","n":12,"odd":1}],[{"k":"resist","c":20}],[{"k":"killMp","v":11}]],"i":"sr_kappa","lv":70,"r":"妖怪","e":"water","z":"S"},"赤鬼":{"b":0,"s":[[{"k":"parity","a":"con","b":"int","n":12,"odd":0}],[{"k":"ero","v":20}],[{"k":"potion","v":14}],[{"k":"petHeal","c":5}]],"i":"sr_akaoni","lv":70,"r":"妖怪","e":"fire","z":"S"},"青鬼":{"b":0,"s":[[{"k":"recoil","v":25}],[{"k":"parity","a":"cha","b":"wis","n":12,"odd":1}],[{"k":"regen","v":1.5}],[{"k":"bite","n":5}]],"i":"sr_aooni","lv":70,"r":"妖怪","e":"water","z":"S"},"白面金毛九尾狐・玉藻":{"b":1,"s":[[{"k":"eleDr","e":"water","v":15.0},{"k":"ele","e":"water","v":7.5}],[{"k":"cast","sk":"妖狐之火","c":1}],[{"k":"bossDr","v":12.5},{"k":"castUp","sk":"妖狐之火","c":5}],[{"k":"dual","a":"water","b":"fire","v":5},{"k":"size","s":"L","v":7.5},{"k":"castUp","sk":"妖狐之火","c":8}]],"i":"sr_tamamo","lv":75,"r":"妖怪","e":"water","z":"L"},"白面金毛九尾狐・九尾":{"b":1,"s":[[{"k":"eleDr","e":"fire","v":15.0},{"k":"ele","e":"fire","v":7.5}],[{"k":"cast","sk":"妖狐之火","c":1}],[{"k":"bossLow","v":15.0},{"k":"castUp","sk":"妖狐之火","c":5}],[{"k":"dual","a":"fire","b":"water","v":5},{"k":"shield","v":10},{"k":"castUp","sk":"妖狐之火","c":8}]],"i":"sr_kyuubi","lv":75,"r":"妖怪","e":"fire","z":"L"},"白面金毛九尾狐・殺生石":{"b":1,"s":[[{"k":"eleDr","e":"water","v":16.0},{"k":"race","r":"妖怪","v":8.0}],[{"k":"cast","sk":"妖狐之火","c":1}],[{"k":"bossLow","v":16.0},{"k":"castUp","sk":"妖狐之火","c":5}],[{"k":"dual","a":"wind","b":"water","v":5},{"k":"size","s":"L","v":8.0},{"k":"castUp","sk":"妖狐之火","c":8}]],"i":"sr_sessyoseki","lv":80,"r":"妖怪","e":"none","z":"L"},"鵺":{"b":0,"s":[[{"k":"parity","a":"wis","b":"int","n":12,"odd":0}],[{"k":"resist","c":20}],[{"k":"leech","v":0.6}],[{"k":"pet","v":5}]],"i":"sr_nue","lv":72,"r":"妖怪","e":"earth","z":"S"},"天狗":{"b":0,"s":[[{"k":"parity","a":"con","b":"int","n":12,"odd":0}],[{"k":"cheat","cd":210}],[{"k":"leech","v":0.6}],[{"k":"summon","v":7}]],"i":"sr_tengu","lv":72,"r":"妖怪","e":"wind","z":"S"},"阿修羅像":{"b":0,"s":[[{"k":"magic","v":6}],[{"k":"parity","a":"wis","b":"con","n":12,"odd":1}],[{"k":"magDr","v":5}],[{"k":"killMp","v":11}]],"i":"sr_asura","lv":72,"r":"妖怪","e":"none","z":"S"},"牛鬼":{"b":1,"s":[[{"k":"lowDr","v":10},{"k":"ele","e":"earth","v":9.0}],[{"k":"cast","sk":"牛鬼突進","c":1}],[{"k":"boss","v":18.0},{"k":"castUp","sk":"牛鬼突進","c":5}],[{"k":"counter","sk":"大地崩裂","c":3},{"k":"petHeal","c":6},{"k":"limit","v":5},{"k":"castUp","sk":"牛鬼突進","c":8}]],"i":"sr_ushioni","lv":90,"r":"妖怪","e":"earth","z":"L"},"巨大骷髏":{"b":1,"s":[[{"k":"recoil","v":30},{"k":"race","r":"妖怪","v":9.9}],[{"k":"cast","sk":"槌擊","c":1}],[{"k":"bossDr","v":16.5},{"k":"castUp","sk":"槌擊","c":5}],[{"k":"counter","sk":"幽魂怨念","c":3},{"k":"size","s":"L","v":9.9},{"k":"limit","v":5},{"k":"castUp","sk":"槌擊","c":8}]],"i":"sr_gashadokuro","lv":99,"r":"妖怪","e":"none","z":"L"},"遺忘之島鱷魚":{"b":0,"s":[[{"k":"parity","a":"str","b":"con","n":16,"odd":0}],[{"k":"ranged","v":6}],[{"k":"petHeal","c":3}],[{"k":"ero","v":10}]],"i":"obli_croc","lv":20,"r":"動物","e":"water","z":"S"},"遺忘之島狼人":{"b":0,"s":[[{"k":"parity","a":"dex","b":"wis","n":16,"odd":0}],[{"k":"ele","e":"wind","v":6}],[{"k":"pet","v":8}],[{"k":"eleDr","e":"wind","v":6}]],"i":"obli_werewolf","lv":34,"r":"狼人","e":"wind","z":"S"},"遺忘之島夏洛伯":{"b":0,"s":[[{"k":"killHeal","v":3}],[{"k":"parity","a":"cha","b":"wis","n":16,"odd":1}],[{"k":"pet","v":5}],[{"k":"chase","c":3}]],"i":"obli_sharlob","lv":34,"r":"蜘蛛","e":"none","z":"L"},"遺忘之島亞力安":{"b":0,"s":[[{"k":"regen","v":1.0}],[{"k":"parity","a":"int","b":"cha","n":16,"odd":0}],[{"k":"summon","v":7}],[{"k":"chase","c":3}]],"i":"obli_arian","lv":47,"r":"亞力安","e":"earth","z":"L"},"遺忘之島黑暗精靈":{"b":0,"s":[[{"k":"parity","a":"wis","b":"dex","n":16,"odd":1}],[{"k":"echo","c":3}],[{"k":"ero","v":15}],[{"k":"potion","v":10}]],"i":"obli_darkelf","lv":35,"r":"黑暗精靈","e":"earth","z":"S"},"遺忘之島歐熊":{"b":0,"s":[[{"k":"cheat","cd":240}],[{"k":"parity","a":"wis","b":"str","n":16,"odd":0}],[{"k":"bite","n":5}],[{"k":"killMp","v":8}]],"i":"obli_bear","lv":35,"r":"動物","e":"earth","z":"L"},"遺忘之島蜥蜴人":{"b":0,"s":[[{"k":"leech","v":0.2}],[{"k":"parity","a":"str","b":"wis","n":16,"odd":1}],[{"k":"summon","v":7}],[{"k":"nextPhys","c":3}]],"i":"obli_lizardman","lv":20,"r":"蜥蜴人","e":"water","z":"S"},"遺忘之島卡司特":{"b":0,"s":[[{"k":"parity","a":"str","b":"wis","n":16,"odd":0}],[{"k":"petHeal","c":4}],[{"k":"race","r":"卡司特","v":8}],[{"k":"dr","v":3}]],"i":"obli_kasta","lv":36,"r":"卡司特","e":"earth","z":"S"},"遺忘之島蛇女":{"b":0,"s":[[{"k":"magDr","v":4}],[{"k":"parity","a":"wis","b":"cha","n":16,"odd":0}],[{"k":"mpTick","v":6}],[{"k":"pet","v":7}]],"i":"obli_lamia","lv":37,"r":"蛇女","e":"water","z":"L"},"遺忘之島萊肯":{"b":0,"s":[[{"k":"regen","v":1.0}],[{"k":"parity","a":"con","b":"dex","n":16,"odd":0}],[{"k":"petHeal","c":4}],[{"k":"ele","e":"wind","v":5}]],"i":"obli_lycan","lv":37,"r":"狼人","e":"wind","z":"S"},"遺忘之島巨斧牛人":{"b":0,"s":[[{"k":"parity","a":"wis","b":"dex","n":16,"odd":1}],[{"k":"killHeal","v":3}],[{"k":"pet","v":8}],[{"k":"ele","e":"earth","v":5}]],"i":"obli_axetaurus","lv":37,"r":"牛人","e":"earth","z":"S"},"遺忘之島食人妖精":{"b":0,"s":[[{"k":"parity","a":"cha","b":"wis","n":16,"odd":1}],[{"k":"shield","v":16}],[{"k":"petHeal","c":4}],[{"k":"vuln","t":"ph","v":5}]],"i":"obli_troll","lv":37,"r":"食人妖精","e":"fire","z":"L"},"遺忘之島楊果里恩":{"b":0,"s":[[{"k":"parity","a":"int","b":"cha","n":16,"odd":0}],[{"k":"vuln","t":"earth","v":5}],[{"k":"bite","n":5}],[{"k":"cheat","cd":240}]],"i":"obli_ungoliant","lv":38,"r":"蜘蛛","e":"earth","z":"L"},"遺忘之島格利芬":{"b":0,"s":[[{"k":"vuln","t":"mg","v":5}],[{"k":"parity","a":"str","b":"cha","n":16,"odd":0}],[{"k":"pet","v":8}],[{"k":"dr","v":3}]],"i":"obli_griffon","lv":41,"r":"格利芬","e":"wind","z":"L"},"遺忘之島鏈鎚牛人":{"b":0,"s":[[{"k":"cheat","cd":240}],[{"k":"parity","a":"str","b":"con","n":16,"odd":0}],[{"k":"mpTick","v":6}],[{"k":"bite","n":5}]],"i":"obli_hammertaurus","lv":41,"r":"牛人","e":"earth","z":"S"},"遺忘之島哈維":{"b":0,"s":[[{"k":"parity","a":"dex","b":"wis","n":16,"odd":1}],[{"k":"boss","v":6}],[{"k":"eleDr","e":"wind","v":8}],[{"k":"killMp","v":8}]],"i":"obli_harpy","lv":41,"r":"哈維","e":"wind","z":"S"},"遺忘之島變形怪":{"b":0,"s":[[{"k":"bossDr","v":4}],[{"k":"parity","a":"con","b":"int","n":16,"odd":1}],[{"k":"killHeal","v":3}],[{"k":"summon","v":7}]],"i":"obli_shapeshifter","lv":42,"r":"變形怪","e":"earth","z":"S"},"遺忘之島巨大鱷魚":{"b":0,"s":[[{"k":"parity","a":"int","b":"dex","n":16,"odd":0}],[{"k":"dr","v":3}],[{"k":"pet","v":7}],[{"k":"regen","v":1.0}]],"i":"obli_bigcroc","lv":42,"r":"動物","e":"water","z":"L"},"遺忘之島卡司特王":{"b":0,"s":[[{"k":"summon","v":5}],[{"k":"parity","a":"str","b":"dex","n":16,"odd":1}],[{"k":"vuln","t":"mg","v":5}],[{"k":"physDr","v":4}]],"i":"obli_kastaking","lv":42,"r":"卡司特","e":"earth","z":"S"},"遺忘之島多羅":{"b":0,"s":[[{"k":"parity","a":"dex","b":"int","n":16,"odd":1}],[{"k":"bite","n":5}],[{"k":"size","s":"L","v":6}],[{"k":"lowDr","v":10}]],"i":"obli_doro","lv":43,"r":"多羅","e":"earth","z":"L"},"遺忘之島阿魯巴":{"b":0,"s":[[{"k":"parity","a":"dex","b":"con","n":16,"odd":1}],[{"k":"petHeal","c":4}],[{"k":"resist","c":15}],[{"k":"race","r":"巨人","v":5}]],"i":"obli_aruba","lv":45,"r":"巨人","e":"earth","z":"L"},"遺忘之島食人妖精王":{"b":0,"s":[[{"k":"bite","n":5}],[{"k":"parity","a":"con","b":"dex","n":16,"odd":0}],[{"k":"echo","c":3}],[{"k":"lowDr","v":8}]],"i":"obli_trollking","lv":45,"r":"食人妖精","e":"fire","z":"L"},"遺忘之島邪惡蜥蜴":{"b":0,"s":[[{"k":"dr","v":3}],[{"k":"parity","a":"con","b":"wis","n":16,"odd":1}],[{"k":"regen","v":1.0}],[{"k":"summon","v":6}]],"i":"obli_evillizard","lv":48,"r":"邪惡蜥蜴","e":"water","z":"L"},"遺忘之島獨眼巨人":{"b":0,"s":[[{"k":"parity","a":"str","b":"con","n":16,"odd":0}],[{"k":"vuln","t":"wind","v":5}],[{"k":"ero","v":15}],[{"k":"potion","v":14}]],"i":"obli_cyclops","lv":50,"r":"巨人","e":"wind","z":"L"},"遺忘之島飛龍":{"b":0,"s":[[{"k":"parity","a":"dex","b":"int","n":16,"odd":1}],[{"k":"vuln","t":"ph","v":5}],[{"k":"petHeal","c":4}],[{"k":"lowDr","v":7}]],"i":"obli_wyvern","lv":53,"r":"飛龍","e":"wind","z":"L"},"遺忘之島巨大牛人":{"b":1,"s":[[{"k":"eleDr","e":"earth","v":10.6},{"k":"ele","e":"earth","v":5.3}],[{"k":"cast","sk":"震裂術","c":1}],[{"k":"bossLow","v":10.6},{"k":"castUp","sk":"震裂術","c":5}],[{"k":"dual","a":"earth","b":"wind","v":5},{"k":"petHeal","c":4},{"k":"castUp","sk":"震裂術","c":8}]],"i":"obli_bigtaurus","lv":53,"r":"牛人","e":"earth","z":"L"},"地獄奴隸":{"b":0,"s":[[{"k":"parity","a":"str","b":"wis","n":16,"odd":0}],[{"k":"regen","v":1.0}],[{"k":"pet","v":7}],[{"k":"chase","c":3}]],"i":"sanct_hellslave","lv":48,"r":"異界生物","e":"earth","z":"S"},"受詛咒的黑暗妖精鬥士":{"b":0,"s":[[{"k":"summon","v":8}],[{"k":"parity","a":"con","b":"wis","n":16,"odd":1}],[{"k":"echo","c":3}],[{"k":"physDr","v":4}]],"i":"sanct_cursed_fighter","lv":46,"r":"黑暗妖精","e":"fire","z":"S"},"受詛咒的黑暗妖精法師":{"b":0,"s":[[{"k":"parity","a":"str","b":"wis","n":16,"odd":0}],[{"k":"bite","n":5}],[{"k":"magic","v":8}],[{"k":"dr","v":3}]],"i":"sanct_cursed_mage","lv":48,"r":"黑暗妖精","e":"wind","z":"S"},"受詛咒的黑暗妖精騎士":{"b":0,"s":[[{"k":"parity","a":"con","b":"str","n":16,"odd":0}],[{"k":"leech","v":0.4}],[{"k":"pet","v":8}],[{"k":"boss","v":8}]],"i":"sanct_cursed_knight","lv":50,"r":"黑暗妖精","e":"earth","z":"S"},"食腐獸":{"b":0,"s":[[{"k":"parity","a":"wis","b":"con","n":16,"odd":0}],[{"k":"ero","v":15}],[{"k":"leech","v":0.4}],[{"k":"summon","v":7}]],"i":"sanct_scavenger","lv":50,"r":"異界生物","e":"none","z":"S"},"特提斯":{"b":0,"s":[[{"k":"parity","a":"str","b":"int","n":16,"odd":0}],[{"k":"pet","v":6}],[{"k":"chase","c":3}],[{"k":"bossDr","v":4}]],"i":"sanct_tethys","lv":52,"r":"異界生物","e":"none","z":"L"},"翼龍":{"b":0,"s":[[{"k":"parity","a":"str","b":"con","n":16,"odd":0}],[{"k":"echo","c":3}],[{"k":"summon","v":6}],[{"k":"cheat","cd":240}]],"i":"sanct_wyvern","lv":54,"r":"飛龍","e":"none","z":"L"},"吉爾塔斯":{"b":1,"s":[[{"k":"eleDr","e":"fire","v":19.8},{"k":"race","r":"異界生物","v":9.9}],[{"k":"cast","sk":"沙塵暴","c":1}],[{"k":"bossLow","v":19.8},{"k":"castUp","sk":"沙塵暴","c":5}],[{"k":"counter","sk":"岩漿流星雨","c":3},{"k":"pet","v":8},{"k":"limit","v":5},{"k":"castUp","sk":"沙塵暴","c":8}]],"i":"sanct_giltas","lv":99,"r":"異界生物","e":"none","z":"L"},"真‧死亡騎士 冥皇丹特斯":{"b":1,"s":[[{"k":"recoil","v":30},{"k":"race","r":"不死","v":9.9}],[{"k":"cast","sk":"吸血鬼之吻","c":1}],[{"k":"bossDr","v":16.5},{"k":"castUp","sk":"吸血鬼之吻","c":5}],[{"k":"counter","sk":"地面震裂","c":3},{"k":"bite","n":5},{"k":"limit","v":5},{"k":"castUp","sk":"吸血鬼之吻","c":8}]],"i":"sanct_dantes","lv":99,"r":"不死","e":"none","z":"S"},"喀瑪南":{"b":0,"s":[[{"k":"parity","a":"cha","b":"str","n":16,"odd":1}],[{"k":"killMp","v":8}],[{"k":"pet","v":6}],[{"k":"boss","v":8}]],"i":"ant_kama_nan","lv":53,"r":"喀瑪","e":"fire","z":"S"},"喀瑪焰":{"b":0,"s":[[{"k":"mpTick","v":6}],[{"k":"parity","a":"wis","b":"int","n":16,"odd":0}],[{"k":"pet","v":6}],[{"k":"race","r":"喀瑪","v":6}]],"i":"ant_kama_flame","lv":53,"r":"喀瑪","e":"water","z":"S"},"大地荒龍":{"b":0,"s":[[{"k":"petHeal","c":5}],[{"k":"parity","a":"wis","b":"str","n":12,"odd":1}],[{"k":"dr","v":4}],[{"k":"size","s":"L","v":7}]],"i":"ant_earth_wild_dragon","lv":62,"r":"龍","e":"earth","z":"L"},"喀瑪焰王":{"b":1,"s":[[{"k":"eleDr","e":"water","v":12.4},{"k":"ele","e":"water","v":6.2}],[{"k":"cast","sk":"光球","c":1}],[{"k":"bossDr","v":10.3},{"k":"castUp","sk":"光球","c":5}],[{"k":"counter","sk":"地面震裂","c":3},{"k":"size","s":"L","v":6.2},{"k":"castUp","sk":"光球","c":8}]],"i":"ant_kama_flame_king","lv":62,"r":"喀瑪","e":"water","z":"L"},"喀瑪南王":{"b":1,"s":[[{"k":"eleDr","e":"fire","v":12.4},{"k":"ele","e":"fire","v":6.2}],[{"k":"cast","sk":"光球","c":1}],[{"k":"boss","v":12.4},{"k":"castUp","sk":"光球","c":5}],[{"k":"counter","sk":"地面震裂","c":3},{"k":"size","s":"L","v":8},{"k":"castUp","sk":"光球","c":8}]],"i":"ant_kama_nan_king","lv":62,"r":"喀瑪","e":"fire","z":"L"},"喀瑪王":{"b":1,"s":[[{"k":"ero","v":20},{"k":"race","r":"喀瑪","v":7.0}],[{"k":"cast","sk":"光球","c":1}],[{"k":"bossDr","v":11.7},{"k":"castUp","sk":"光球","c":5}],[{"k":"counter","sk":"地面震裂","c":3},{"k":"size","s":"L","v":7.0},{"k":"castUp","sk":"光球","c":8}]],"i":"ant_kama_king","lv":70,"r":"喀瑪","e":"none","z":"L"},"被侵蝕的安塔瑞斯":{"b":1,"s":[[{"k":"ero","v":25},{"k":"ele","e":"earth","v":8.5}],[{"k":"cast","sk":"劇毒噴吐","c":1}],[{"k":"boss","v":17.0},{"k":"castUp","sk":"劇毒噴吐","c":5}],[{"k":"counter","sk":"巨岩炮","c":3},{"k":"bossDr","v":6},{"k":"limit","v":5},{"k":"castUp","sk":"劇毒噴吐","c":8}]],"i":"ant_antharas_eroded","lv":85,"r":"龍","e":"earth","z":"L"},"破滅的深淵水靈":{"b":0,"s":[[{"k":"parity","a":"wis","b":"int","n":16,"odd":1}],[{"k":"bite","n":5}],[{"k":"vuln","t":"mg","v":5}],[{"k":"cheat","cd":240}]],"i":"cr_fafurion_m1","lv":53,"r":"喀瑪","e":"water","z":"S"},"破滅的鯊魚":{"b":0,"s":[[{"k":"leech","v":0.4}],[{"k":"parity","a":"int","b":"dex","n":16,"odd":0}],[{"k":"bite","n":5}],[{"k":"boss","v":7}]],"i":"cr_fafurion_m2","lv":53,"r":"喀瑪","e":"water","z":"S"},"破滅的水元素守護者":{"b":0,"s":[[{"k":"parity","a":"str","b":"cha","n":12,"odd":0}],[{"k":"bite","n":5}],[{"k":"resist","c":20}],[{"k":"boss","v":8}]],"i":"cr_fafurion_m3","lv":62,"r":"龍","e":"water","z":"L"},"破滅的水精靈王":{"b":1,"s":[[{"k":"bossDr","v":5},{"k":"ele","e":"water","v":6.2}],[{"k":"cast","sk":"光球","c":1}],[{"k":"bossLow","v":12.4},{"k":"castUp","sk":"光球","c":5}],[{"k":"counter","sk":"水龍漩渦","c":3},{"k":"eleDr","e":"water","v":7},{"k":"castUp","sk":"光球","c":8}]],"i":"cr_fafurion_b1","lv":62,"r":"喀瑪","e":"water","z":"L"},"破滅的水靈之主":{"b":1,"s":[[{"k":"ero","v":20},{"k":"ele","e":"water","v":6.2}],[{"k":"cast","sk":"光球","c":1}],[{"k":"boss","v":12.4},{"k":"castUp","sk":"光球","c":5}],[{"k":"counter","sk":"水龍漩渦","c":3},{"k":"size","s":"L","v":6.2},{"k":"castUp","sk":"光球","c":8}]],"i":"cr_fafurion_b2","lv":62,"r":"喀瑪","e":"water","z":"L"},"破滅的卡普":{"b":1,"s":[[{"k":"eleDr","e":"water","v":14.0},{"k":"ele","e":"water","v":7.0}],[{"k":"cast","sk":"光球","c":1}],[{"k":"bossDr","v":11.7},{"k":"castUp","sk":"光球","c":5}],[{"k":"counter","sk":"水龍漩渦","c":3},{"k":"pet","v":5},{"k":"castUp","sk":"光球","c":8}]],"i":"cr_fafurion_b3","lv":70,"r":"喀瑪","e":"water","z":"L"},"破滅的法利昂":{"b":1,"s":[[{"k":"resist","c":25},{"k":"ele","e":"water","v":8.5}],[{"k":"cast","sk":"寒冰噴吐","c":1}],[{"k":"bossDr","v":14.2},{"k":"castUp","sk":"寒冰噴吐","c":5}],[{"k":"counter","sk":"巨岩炮","c":3},{"k":"lowDr","v":7},{"k":"limit","v":5},{"k":"castUp","sk":"寒冰噴吐","c":8}]],"i":"cr_fafurion_d1","lv":85,"r":"龍","e":"water","z":"L"},"深淵的火焰戰士":{"b":0,"s":[[{"k":"parity","a":"dex","b":"int","n":16,"odd":1}],[{"k":"chase","c":3}],[{"k":"magDr","v":4}],[{"k":"regen","v":1.0}]],"i":"cr_valakas_m1","lv":53,"r":"喀瑪","e":"fire","z":"S"},"深淵的火焰弓箭手":{"b":0,"s":[[{"k":"parity","a":"cha","b":"int","n":16,"odd":1}],[{"k":"lowDr","v":8}],[{"k":"mpTick","v":6}],[{"k":"petHeal","c":4}]],"i":"cr_valakas_m2","lv":53,"r":"喀瑪","e":"fire","z":"S"},"深淵的熔岩高崙":{"b":0,"s":[[{"k":"parity","a":"dex","b":"str","n":12,"odd":0}],[{"k":"potion","v":10}],[{"k":"cheat","cd":210}],[{"k":"pet","v":7}]],"i":"cr_valakas_m3","lv":62,"r":"龍","e":"fire","z":"L"},"深淵的阿西塔基奧":{"b":1,"s":[[{"k":"eleDr","e":"fire","v":12.4},{"k":"ele","e":"fire","v":6.2}],[{"k":"cast","sk":"光球","c":1}],[{"k":"bossDr","v":10.3},{"k":"castUp","sk":"光球","c":5}],[{"k":"counter","sk":"熔岩爆裂","c":3},{"k":"potion","v":10},{"k":"castUp","sk":"光球","c":8}]],"i":"cr_valakas_b1","lv":62,"r":"喀瑪","e":"fire","z":"L"},"深淵的伊弗利特":{"b":1,"s":[[{"k":"eleDr","e":"fire","v":12.4},{"k":"ele","e":"fire","v":6.2}],[{"k":"cast","sk":"光球","c":1}],[{"k":"bossDr","v":10.3},{"k":"castUp","sk":"光球","c":5}],[{"k":"counter","sk":"熔岩爆裂","c":3},{"k":"killHeal","v":4},{"k":"castUp","sk":"光球","c":8}]],"i":"cr_valakas_b2","lv":62,"r":"喀瑪","e":"fire","z":"L"},"深淵的火靈之主":{"b":1,"s":[[{"k":"recoil","v":25},{"k":"ele","e":"fire","v":7.0}],[{"k":"cast","sk":"光球","c":1}],[{"k":"bossDr","v":11.7},{"k":"castUp","sk":"光球","c":5}],[{"k":"counter","sk":"熔岩爆裂","c":3},{"k":"killMp","v":11},{"k":"castUp","sk":"光球","c":8}]],"i":"cr_valakas_b3","lv":70,"r":"喀瑪","e":"fire","z":"L"},"深淵的巴拉卡斯":{"b":1,"s":[[{"k":"eleDr","e":"fire","v":17.0},{"k":"ele","e":"fire","v":8.5}],[{"k":"cast","sk":"烈焰噴吐","c":1}],[{"k":"bossLow","v":17.0},{"k":"castUp","sk":"烈焰噴吐","c":5}],[{"k":"counter","sk":"巨岩炮","c":3},{"k":"summon","v":6},{"k":"limit","v":5},{"k":"castUp","sk":"烈焰噴吐","c":8}]],"i":"cr_valakas_d1","lv":85,"r":"龍","e":"fire","z":"L"},"災厄的深淵風靈":{"b":0,"s":[[{"k":"parity","a":"str","b":"cha","n":16,"odd":1}],[{"k":"bite","n":5}],[{"k":"ele","e":"wind","v":7}],[{"k":"resist","c":15}]],"i":"cr_lindvior_m1","lv":53,"r":"喀瑪","e":"wind","z":"S"},"災厄的飛龍":{"b":0,"s":[[{"k":"nextPhys","c":4}],[{"k":"parity","a":"con","b":"cha","n":16,"odd":0}],[{"k":"dr","v":3}],[{"k":"potion","v":12}]],"i":"cr_lindvior_m2","lv":53,"r":"喀瑪","e":"wind","z":"S"},"災厄的翼龍":{"b":0,"s":[[{"k":"parity","a":"int","b":"wis","n":12,"odd":0}],[{"k":"leech","v":0.6}],[{"k":"physDr","v":5}],[{"k":"bite","n":5}]],"i":"cr_lindvior_m3","lv":62,"r":"龍","e":"wind","z":"L"},"災厄的風精靈王":{"b":1,"s":[[{"k":"eleDr","e":"wind","v":12.4},{"k":"ele","e":"wind","v":6.2}],[{"k":"cast","sk":"光球","c":1}],[{"k":"bossDr","v":10.3},{"k":"castUp","sk":"光球","c":5}],[{"k":"counter","sk":"真空裂刃","c":3},{"k":"size","s":"L","v":6.2},{"k":"castUp","sk":"光球","c":8}]],"i":"cr_lindvior_b1","lv":62,"r":"喀瑪","e":"wind","z":"L"},"災厄的風靈之主":{"b":1,"s":[[{"k":"resist","c":20},{"k":"ele","e":"wind","v":6.2}],[{"k":"cast","sk":"光球","c":1}],[{"k":"bossLow","v":12.4},{"k":"castUp","sk":"光球","c":5}],[{"k":"counter","sk":"真空裂刃","c":3},{"k":"regen","v":1.5},{"k":"castUp","sk":"光球","c":8}]],"i":"cr_lindvior_b2","lv":62,"r":"喀瑪","e":"wind","z":"L"},"災厄的風之牙":{"b":1,"s":[[{"k":"resist","c":20},{"k":"ele","e":"wind","v":7.0}],[{"k":"cast","sk":"光球","c":1}],[{"k":"boss","v":14.0},{"k":"castUp","sk":"光球","c":5}],[{"k":"counter","sk":"真空裂刃","c":3},{"k":"potion","v":10},{"k":"castUp","sk":"光球","c":8}]],"i":"cr_lindvior_b3","lv":70,"r":"喀瑪","e":"wind","z":"L"},"災厄的林德拜爾":{"b":1,"s":[[{"k":"eleDr","e":"wind","v":17.0},{"k":"ele","e":"wind","v":8.5}],[{"k":"cast","sk":"颶風噴吐","c":1}],[{"k":"bossLow","v":17.0},{"k":"castUp","sk":"颶風噴吐","c":5}],[{"k":"counter","sk":"巨岩炮","c":3},{"k":"summon","v":6},{"k":"limit","v":5},{"k":"castUp","sk":"颶風噴吐","c":8}]],"i":"cr_lindvior_d1","lv":85,"r":"龍","e":"wind","z":"L"},"蜥蜴":{"b":0,"s":[[{"k":"parity","a":"wis","b":"dex","n":16,"odd":1}],[{"k":"petHeal","c":4}],[{"k":"size","s":"L","v":8}],[{"k":"bossDr","v":4}]],"i":"afk_ttmi_1","lv":49,"r":"邪惡蜥蜴","e":"water","z":"L"},"森林老虎":{"b":0,"s":[[{"k":"chase","c":3}],[{"k":"parity","a":"con","b":"int","n":16,"odd":0}],[{"k":"petHeal","c":4}],[{"k":"cheat","cd":240}]],"i":"afk_ttmi_2","lv":53,"r":"動物","e":"water","z":"S"},"蜥蜴人劍士":{"b":0,"s":[[{"k":"parity","a":"dex","b":"int","n":16,"odd":0}],[{"k":"pet","v":5}],[{"k":"nextPhys","c":4}],[{"k":"eleDr","e":"water","v":5}]],"i":"afk_ttmi_3","lv":56,"r":"蜥蜴人","e":"water","z":"S"},"蜥蜴人戰士":{"b":0,"s":[[{"k":"boss","v":5}],[{"k":"parity","a":"int","b":"cha","n":16,"odd":1}],[{"k":"physDr","v":4}],[{"k":"leech","v":0.4}]],"i":"afk_ttmi_4","lv":56,"r":"蜥蜴人","e":"water","z":"S"},"蜥蜴人魔法師":{"b":0,"s":[[{"k":"echo","c":3}],[{"k":"parity","a":"str","b":"wis","n":16,"odd":0}],[{"k":"bossDr","v":4}],[{"k":"leech","v":0.4}]],"i":"afk_ttmi_5","lv":57,"r":"邪惡蜥蜴","e":"water","z":"L"},"卡爾克":{"b":1,"s":[[{"k":"recoil","v":20},{"k":"ele","e":"wind","v":5.9}],[{"k":"boss","v":8}],[{"k":"boss","v":11.8}],[{"k":"dual","a":"wind","b":"earth","v":5},{"k":"potion","v":16}]],"i":"afk_ttmi_6","lv":59,"r":"巨人","e":"wind","z":"L"},"毒殺人蜂":{"b":0,"s":[[{"k":"potion","v":10}],[{"k":"parity","a":"cha","b":"dex","n":12,"odd":1}],[{"k":"summon","v":8}],[{"k":"race","r":"昆蟲","v":5}]],"i":"afk_ttmi_7","lv":82,"r":"昆蟲","e":"none","z":"S"},"佩利克":{"b":0,"s":[[{"k":"nextPhys","c":5}],[{"k":"parity","a":"wis","b":"cha","n":12,"odd":0}],[{"k":"summon","v":5}],[{"k":"cheat","cd":210}]],"i":"afk_ttmi_8","lv":83,"r":"格利芬","e":"wind","z":"L"},"菲爾菲爾":{"b":0,"s":[[{"k":"boss","v":5}],[{"k":"parity","a":"dex","b":"int","n":12,"odd":0}],[{"k":"eleDr","e":"wind","v":7}],[{"k":"killHeal","v":4}]],"i":"afk_ttmi_9","lv":83,"r":"哈維","e":"wind","z":"S"},"泥龍(風)":{"b":0,"s":[[{"k":"shield","v":16}],[{"k":"parity","a":"con","b":"wis","n":8,"odd":0}],[{"k":"lowDr","v":9}],[{"k":"bite","n":5}]],"i":"afk_ttmi_10","lv":85,"r":"龍","e":"earth","z":"L"},"藍哈維":{"b":0,"s":[[{"k":"parity","a":"wis","b":"cha","n":8,"odd":1}],[{"k":"petHeal","c":6}],[{"k":"nextPhys","c":6}],[{"k":"physDr","v":6}]],"i":"afk_ttmi_11","lv":85,"r":"哈維","e":"wind","z":"S"},"瑪依奴":{"b":0,"s":[[{"k":"shield","v":10}],[{"k":"parity","a":"cha","b":"wis","n":8,"odd":1}],[{"k":"pet","v":6}],[{"k":"echo","c":5}]],"i":"afk_ttmi_12","lv":86,"r":"蜥蜴人","e":"water","z":"S"},"荒龍(風)":{"b":0,"s":[[{"k":"parity","a":"cha","b":"str","n":8,"odd":0}],[{"k":"ele","e":"earth","v":6}],[{"k":"recoil","v":30}],[{"k":"shield","v":10}]],"i":"afk_ttmi_13","lv":88,"r":"龍","e":"earth","z":"L"},"風龍的謝托雷":{"b":1,"s":[[{"k":"eleDr","e":"wind","v":14.8},{"k":"ele","e":"wind","v":7.4}],[{"k":"cast","sk":"火焰噴吐","c":1}],[{"k":"bossLow","v":14.8},{"k":"castUp","sk":"火焰噴吐","c":5}],[{"k":"dual","a":"wind","b":"earth","v":5},{"k":"size","s":"L","v":7.4},{"k":"castUp","sk":"火焰噴吐","c":8}]],"i":"afk_ttmi_14","lv":74,"r":"飛龍","e":"wind","z":"L"},"風龍的守護者":{"b":1,"s":[[{"k":"physDr","v":5},{"k":"race","r":"飛龍","v":8.4}],[{"k":"cast","sk":"龍捲風","c":1}],[{"k":"boss","v":16.8},{"k":"castUp","sk":"龍捲風","c":5}],[{"k":"dual","a":"wind","b":"fire","v":5},{"k":"size","s":"L","v":8.4},{"k":"castUp","sk":"龍捲風","c":8}]],"i":"afk_ttmi_15","lv":84,"r":"飛龍","e":"none","z":"L"},"瑪依奴夏門":{"b":1,"s":[[{"k":"eleDr","e":"water","v":17.8},{"k":"ele","e":"water","v":8.9}],[{"k":"cast","sk":"石化噴吐","c":1}],[{"k":"boss","v":17.8},{"k":"castUp","sk":"石化噴吐","c":5}],[{"k":"dual","a":"water","b":"fire","v":5},{"k":"pet","v":8},{"k":"castUp","sk":"石化噴吐","c":8}]],"i":"afk_ttmi_16","lv":89,"r":"邪惡蜥蜴","e":"water","z":"L"},"恐怖的林德拜爾":{"b":1,"s":[[{"k":"cheat","cd":180},{"k":"ele","e":"wind","v":9.4}],[{"k":"cast","sk":"封印禁地","c":1}],[{"k":"bossLow","v":18.8},{"k":"castUp","sk":"封印禁地","c":5}],[{"k":"counter","sk":"閃電風暴","c":3},{"k":"size","s":"L","v":9.4},{"k":"limit","v":5},{"k":"castUp","sk":"封印禁地","c":8}]],"i":"afk_ttmi_17","lv":94,"r":"龍","e":"wind","z":"L"},"地龍的莫妮亞":{"b":0,"s":[[{"k":"parity","a":"dex","b":"wis","n":8,"odd":1}],[{"k":"chase","c":5}],[{"k":"pet","v":6}],[{"k":"lowDr","v":8}]],"i":"afk_ttmi_18","lv":85,"r":"蜘蛛","e":"earth","z":"S"},"泥龍(地)":{"b":0,"s":[[{"k":"killMp","v":14}],[{"k":"parity","a":"wis","b":"con","n":8,"odd":0}],[{"k":"bossDr","v":6}],[{"k":"summon","v":7}]],"i":"afk_ttmi_19","lv":85,"r":"龍","e":"earth","z":"L"},"地龍的精英兵":{"b":0,"s":[[{"k":"mpTick","v":10}],[{"k":"parity","a":"wis","b":"cha","n":8,"odd":1}],[{"k":"cheat","cd":180}],[{"k":"bite","n":5}]],"i":"afk_ttmi_20","lv":86,"r":"巨人","e":"earth","z":"L"},"荒龍(地)":{"b":0,"s":[[{"k":"parity","a":"dex","b":"cha","n":8,"odd":0}],[{"k":"ele","e":"earth","v":8}],[{"k":"physDr","v":6}],[{"k":"regen","v":2.0}]],"i":"afk_ttmi_21","lv":88,"r":"龍","e":"earth","z":"L"},"恐怖的安塔瑞斯":{"b":1,"s":[[{"k":"magDr","v":6},{"k":"ele","e":"earth","v":9.2}],[{"k":"cast","sk":"毒氣風暴","c":1}],[{"k":"boss","v":18.4},{"k":"castUp","sk":"毒氣風暴","c":5}],[{"k":"counter","sk":"地裂術","c":3},{"k":"size","s":"L","v":9.2},{"k":"limit","v":5},{"k":"castUp","sk":"毒氣風暴","c":8}]],"i":"afk_ttmi_22","lv":92,"r":"龍","e":"earth","z":"L"},"強盜狙擊手":{"b":0,"s":[[{"k":"bossDr","v":4}],[{"k":"parity","a":"cha","b":"int","n":16,"odd":1}],[{"k":"killHeal","v":3}],[{"k":"summon","v":7}]],"i":"afk_ttmi_23","lv":40,"r":"強盜","e":"none","z":"S"},"強盜(刀)":{"b":0,"s":[[{"k":"parity","a":"cha","b":"dex","n":16,"odd":0}],[{"k":"pet","v":7}],[{"k":"echo","c":3}],[{"k":"recoil","v":20}]],"i":"afk_ttmi_24","lv":40,"r":"強盜","e":"none","z":"S"},"強盜(釘錘)":{"b":0,"s":[[{"k":"pet","v":7}],[{"k":"parity","a":"wis","b":"int","n":16,"odd":1}],[{"k":"nextPhys","c":4}],[{"k":"physDr","v":4}]],"i":"afk_ttmi_25","lv":40,"r":"強盜","e":"none","z":"S"},"強盜游擊隊長":{"b":0,"s":[[{"k":"lowDr","v":8}],[{"k":"parity","a":"str","b":"dex","n":16,"odd":0}],[{"k":"regen","v":1.0}],[{"k":"petHeal","c":4}]],"i":"afk_ttmi_26","lv":41,"r":"強盜","e":"none","z":"S"},"艾多倫":{"b":0,"s":[[{"k":"parity","a":"str","b":"int","n":16,"odd":1}],[{"k":"petHeal","c":4}],[{"k":"cheat","cd":240}],[{"k":"race","r":"巨人","v":7}]],"i":"afk_ttmi_27","lv":35,"r":"巨人","e":"earth","z":"L"},"安普":{"b":0,"s":[[{"k":"parity","a":"con","b":"int","n":16,"odd":0}],[{"k":"mpTick","v":6}],[{"k":"bite","n":5}],[{"k":"vuln","t":"wind","v":5}]],"i":"afk_ttmi_28","lv":38,"r":"安普","e":"wind","z":"S"},"深淵之花":{"b":0,"s":[[{"k":"parity","a":"str","b":"wis","n":16,"odd":0}],[{"k":"resist","c":15}],[{"k":"potion","v":10}],[{"k":"pet","v":7}]],"i":"afk_ttmi_29","lv":46,"r":"爆彈花","e":"fire","z":"S"},"深紅飛龍":{"b":0,"s":[[{"k":"shield","v":14}],[{"k":"parity","a":"cha","b":"dex","n":16,"odd":0}],[{"k":"bite","n":5}],[{"k":"chase","c":3}]],"i":"afk_ttmi_30","lv":51,"r":"飛龍","e":"wind","z":"L"},"邪惡的夏洛伯":{"b":0,"s":[[{"k":"parity","a":"str","b":"con","n":16,"odd":1}],[{"k":"eleDr","e":"earth","v":6}],[{"k":"summon","v":8}],[{"k":"shield","v":16}]],"i":"afk_ttmi_31","lv":41,"r":"蜘蛛","e":"earth","z":"L"},"優卡":{"b":0,"s":[[{"k":"parity","a":"cha","b":"dex","n":16,"odd":0}],[{"k":"bossDr","v":4}],[{"k":"mpTick","v":6}],[{"k":"pet","v":5}]],"i":"afk_ttmi_32","lv":44,"r":"提卡爾","e":"none","z":"S"},"米卡":{"b":0,"s":[[{"k":"killMp","v":8}],[{"k":"parity","a":"wis","b":"con","n":16,"odd":1}],[{"k":"pet","v":7}],[{"k":"ranged","v":8}]],"i":"afk_ttmi_33","lv":44,"r":"提卡爾","e":"none","z":"S"},"邪惡的楊果里恩":{"b":0,"s":[[{"k":"parity","a":"con","b":"cha","n":16,"odd":0}],[{"k":"killHeal","v":3}],[{"k":"pet","v":7}],[{"k":"ele","e":"earth","v":8}]],"i":"afk_ttmi_34","lv":44,"r":"蜘蛛","e":"earth","z":"L"},"卡伊拉":{"b":0,"s":[[{"k":"parity","a":"con","b":"cha","n":16,"odd":0}],[{"k":"lowDr","v":10}],[{"k":"mpTick","v":6}],[{"k":"summon","v":5}]],"i":"afk_ttmi_35","lv":46,"r":"提卡爾","e":"none","z":"S"},"布萊德":{"b":0,"s":[[{"k":"parity","a":"cha","b":"dex","n":16,"odd":1}],[{"k":"lowDr","v":8}],[{"k":"mpTick","v":6}],[{"k":"summon","v":6}]],"i":"afk_ttmi_36","lv":47,"r":"提卡爾","e":"none","z":"L"},"艾托":{"b":0,"s":[[{"k":"parity","a":"con","b":"wis","n":16,"odd":0}],[{"k":"magDr","v":4}],[{"k":"shield","v":16}],[{"k":"bite","n":5}]],"i":"afk_ttmi_37","lv":48,"r":"提卡爾","e":"none","z":"L"},"士兵的怨靈":{"b":0,"s":[[{"k":"summon","v":5}],[{"k":"parity","a":"cha","b":"int","n":16,"odd":1}],[{"k":"mpTick","v":4}],[{"k":"vuln","t":"earth","v":5}]],"i":"afk_ttmi_38","lv":12,"r":"不死","e":"earth","z":"S"},"怨靈(男)":{"b":0,"s":[[{"k":"parity","a":"cha","b":"con","n":16,"odd":1}],[{"k":"chase","c":2}],[{"k":"shield","v":10}],[{"k":"magDr","v":3}]],"i":"afk_ttmi_39","lv":13,"r":"不死","e":"earth","z":"S"},"怨靈(女)":{"b":0,"s":[[{"k":"bite","n":5}],[{"k":"parity","a":"cha","b":"int","n":16,"odd":0}],[{"k":"killMp","v":5}],[{"k":"echo","c":2}]],"i":"afk_ttmi_40","lv":15,"r":"不死","e":"earth","z":"S"},"哈蒙將軍的怨靈":{"b":1,"s":[[{"k":"physDr","v":3},{"k":"ele","e":"wind","v":2.1}],[{"k":"nextPhys","c":3}],[{"k":"bossLow","v":4.2}],[{"k":"dual","a":"wind","b":"earth","v":5},{"k":"regen","v":0.5}]],"i":"afk_ttmi_41","lv":21,"r":"不死","e":"wind","z":"S"},"亡者的監督官":{"b":1,"s":[[{"k":"eleDr","e":"earth","v":4.4},{"k":"ele","e":"earth","v":2.2}],[{"k":"size","s":"S","v":5}],[{"k":"bossDr","v":3.7}],[{"k":"dual","a":"earth","b":"wind","v":5},{"k":"leech","v":0.2}]],"i":"afk_ttmi_42","lv":22,"r":"不死","e":"earth","z":"S"},"黑騎士隊長":{"b":1,"s":[[{"k":"eleDr","e":"fire","v":4.4},{"k":"race","r":"黑騎士","v":2.2}],[{"k":"echo","c":2}],[{"k":"bossLow","v":4.4}],[{"k":"dual","a":"water","b":"fire","v":5},{"k":"mpTick","v":4}]],"i":"afk_ttmi_43","lv":22,"r":"黑騎士","e":"none","z":"S"},"怪手(高崙研究所)":{"b":0,"s":[[{"k":"parity","a":"wis","b":"str","n":12,"odd":0}],[{"k":"summon","v":8}],[{"k":"size","s":"S","v":7}],[{"k":"eleDr","e":"wind","v":6}]],"i":"afk_ttmi_44","lv":68,"r":"魔法生物","e":"wind","z":"S"},"牛人高崙":{"b":0,"s":[[{"k":"bite","n":5}],[{"k":"parity","a":"int","b":"str","n":12,"odd":1}],[{"k":"ero","v":20}],[{"k":"ele","e":"earth","v":8}]],"i":"afk_ttmi_45","lv":68,"r":"高崙","e":"earth","z":"L"},"高崙守護者(石頭)":{"b":0,"s":[[{"k":"parity","a":"int","b":"wis","n":12,"odd":0}],[{"k":"petHeal","c":5}],[{"k":"recoil","v":25}],[{"k":"chase","c":4}]],"i":"afk_ttmi_46","lv":68,"r":"高崙","e":"earth","z":"L"},"高崙守護者(紅)":{"b":0,"s":[[{"k":"parity","a":"int","b":"cha","n":12,"odd":0}],[{"k":"race","r":"高崙","v":6}],[{"k":"magDr","v":5}],[{"k":"shield","v":12}]],"i":"afk_ttmi_47","lv":68,"r":"高崙","e":"fire","z":"L"},"高崙守護者(藍)":{"b":0,"s":[[{"k":"shield","v":14}],[{"k":"parity","a":"dex","b":"str","n":12,"odd":1}],[{"k":"lowDr","v":7}],[{"k":"pet","v":6}]],"i":"afk_ttmi_48","lv":68,"r":"高崙","e":"water","z":"L"},"高崙守護者(黃)":{"b":0,"s":[[{"k":"killMp","v":11}],[{"k":"parity","a":"wis","b":"str","n":12,"odd":1}],[{"k":"bossDr","v":5}],[{"k":"pet","v":8}]],"i":"afk_ttmi_49","lv":68,"r":"高崙","e":"earth","z":"L"},"泰坦高崙":{"b":1,"s":[[{"k":"dr","v":4},{"k":"race","r":"高崙","v":7.4}],[{"k":"melee","v":7}],[{"k":"bossLow","v":14.8}],[{"k":"dual","a":"fire","b":"earth","v":5},{"k":"petHeal","c":5}]],"i":"afk_ttmi_50","lv":74,"r":"高崙","e":"none","z":"L"},"精銳 侏儒弓手":{"b":0,"s":[[{"k":"petHeal","c":4}],[{"k":"parity","a":"str","b":"dex","n":16,"odd":0}],[{"k":"vuln","t":"earth","v":5}],[{"k":"ero","v":15}]],"i":"afk_ttmi_51","lv":49,"r":"侏儒","e":"earth","z":"S"},"精銳 侏儒劍士":{"b":0,"s":[[{"k":"melee","v":8}],[{"k":"parity","a":"int","b":"wis","n":16,"odd":1}],[{"k":"dr","v":3}],[{"k":"killHeal","v":3}]],"i":"afk_ttmi_52","lv":50,"r":"侏儒","e":"earth","z":"S"},"精銳 侏儒槍兵":{"b":0,"s":[[{"k":"parity","a":"str","b":"dex","n":16,"odd":0}],[{"k":"resist","c":15}],[{"k":"shield","v":12}],[{"k":"summon","v":7}]],"i":"afk_ttmi_53","lv":50,"r":"侏儒","e":"earth","z":"S"},"精銳 侏儒斧頭兵":{"b":0,"s":[[{"k":"parity","a":"con","b":"cha","n":16,"odd":1}],[{"k":"pet","v":8}],[{"k":"ele","e":"earth","v":7}],[{"k":"dr","v":3}]],"i":"afk_ttmi_54","lv":51,"r":"侏儒","e":"earth","z":"S"},"精銳 侏儒咒術師":{"b":0,"s":[[{"k":"bite","n":5}],[{"k":"parity","a":"cha","b":"con","n":16,"odd":1}],[{"k":"boss","v":6}],[{"k":"eleDr","e":"earth","v":7}]],"i":"afk_ttmi_55","lv":52,"r":"侏儒","e":"earth","z":"S"},"精銳 侏儒將軍":{"b":0,"s":[[{"k":"parity","a":"con","b":"int","n":16,"odd":1}],[{"k":"ero","v":15}],[{"k":"regen","v":1.0}],[{"k":"bite","n":5}]],"i":"afk_ttmi_56","lv":53,"r":"侏儒","e":"earth","z":"S"},"冰之女王禁衛兵(弓)":{"b":0,"s":[[{"k":"parity","a":"wis","b":"con","n":16,"odd":0}],[{"k":"killHeal","v":3}],[{"k":"pet","v":5}],[{"k":"ele","e":"water","v":7}]],"i":"afk_ttmi_57","lv":54,"r":"元素","e":"water","z":"L"},"冰之女王禁衛兵(矛)":{"b":0,"s":[[{"k":"parity","a":"int","b":"cha","n":16,"odd":0}],[{"k":"regen","v":1.0}],[{"k":"pet","v":7}],[{"k":"chase","c":3}]],"i":"afk_ttmi_58","lv":54,"r":"元素","e":"water","z":"L"},"冷冽的 冰人":{"b":0,"s":[[{"k":"ero","v":15}],[{"k":"parity","a":"wis","b":"int","n":16,"odd":1}],[{"k":"potion","v":12}],[{"k":"petHeal","c":4}]],"i":"afk_ttmi_59","lv":54,"r":"元素","e":"water","z":"L"},"冷冽的 冰石高崙":{"b":0,"s":[[{"k":"parity","a":"cha","b":"con","n":16,"odd":0}],[{"k":"killMp","v":8}],[{"k":"resist","c":15}],[{"k":"bite","n":5}]],"i":"afk_ttmi_60","lv":54,"r":"高崙","e":"water","z":"L"},"冷冽的 毒蠍":{"b":0,"s":[[{"k":"parity","a":"wis","b":"dex","n":16,"odd":0}],[{"k":"size","s":"L","v":8}],[{"k":"dr","v":3}],[{"k":"killHeal","v":3}]],"i":"afk_ttmi_61","lv":54,"r":"毒蠍","e":"fire","z":"L"},"活鎧甲(劍)":{"b":0,"s":[[{"k":"parity","a":"int","b":"cha","n":16,"odd":1}],[{"k":"bite","n":5}],[{"k":"chase","c":3}],[{"k":"recoil","v":20}]],"i":"afk_ttmi_62","lv":51,"r":"魔法生物","e":"earth","z":"S"},"閃電球":{"b":0,"s":[[{"k":"parity","a":"con","b":"str","n":16,"odd":0}],[{"k":"mpTick","v":6}],[{"k":"pet","v":7}],[{"k":"boss","v":7}]],"i":"afk_ttmi_63","lv":52,"r":"元素","e":"wind","z":"S"},"果凍怪":{"b":0,"s":[[{"k":"parity","a":"con","b":"dex","n":16,"odd":1}],[{"k":"regen","v":1.0}],[{"k":"pet","v":8}],[{"k":"ele","e":"wind","v":7}]],"i":"afk_ttmi_64","lv":53,"r":"史萊姆","e":"wind","z":"L"},"活鎧甲(盾牌)":{"b":0,"s":[[{"k":"pet","v":7}],[{"k":"parity","a":"dex","b":"wis","n":16,"odd":0}],[{"k":"echo","c":3}],[{"k":"physDr","v":4}]],"i":"afk_ttmi_65","lv":53,"r":"魔法生物","e":"earth","z":"S"},"混沌的司祭(槍兵)":{"b":0,"s":[[{"k":"ele","e":"earth","v":5}],[{"k":"parity","a":"cha","b":"dex","n":16,"odd":1}],[{"k":"potion","v":16}],[{"k":"eleDr","e":"earth","v":6}]],"i":"afk_ttmi_66","lv":52,"r":"不死","e":"none","z":"L"},"混沌的司祭(空兵)":{"b":0,"s":[[{"k":"parity","a":"int","b":"cha","n":16,"odd":1}],[{"k":"resist","c":15}],[{"k":"regen","v":1.0}],[{"k":"pet","v":5}]],"i":"afk_ttmi_67","lv":55,"r":"不死","e":"none","z":"L"},"混沌的司祭(騎兵)":{"b":0,"s":[[{"k":"parity","a":"dex","b":"cha","n":16,"odd":1}],[{"k":"summon","v":5}],[{"k":"regen","v":1.0}],[{"k":"race","r":"不死","v":7}]],"i":"afk_ttmi_68","lv":55,"r":"不死","e":"none","z":"L"},"死亡的司祭(小惡魔)":{"b":0,"s":[[{"k":"parity","a":"dex","b":"str","n":16,"odd":0}],[{"k":"bite","n":5}],[{"k":"shield","v":16}],[{"k":"echo","c":3}]],"i":"afk_ttmi_69","lv":56,"r":"不死","e":"none","z":"L"},"死亡的司祭(巴列斯)":{"b":0,"s":[[{"k":"boss","v":5}],[{"k":"parity","a":"cha","b":"dex","n":16,"odd":1}],[{"k":"regen","v":1.0}],[{"k":"ero","v":15}]],"i":"afk_ttmi_70","lv":56,"r":"不死","e":"none","z":"L"},"死亡的司祭(惡魔)":{"b":0,"s":[[{"k":"nextPhys","c":4}],[{"k":"parity","a":"cha","b":"dex","n":16,"odd":1}],[{"k":"killHeal","v":3}],[{"k":"eleDr","e":"wind","v":7}]],"i":"afk_ttmi_71","lv":56,"r":"不死","e":"none","z":"L"},"火焰之影親衛兵(小惡魔)":{"b":0,"s":[[{"k":"summon","v":7}],[{"k":"parity","a":"cha","b":"str","n":16,"odd":0}],[{"k":"killMp","v":8}],[{"k":"magic","v":5}]],"i":"afk_ttmi_72","lv":59,"r":"不死","e":"fire","z":"L"},"火焰之影親衛兵(巴列斯)":{"b":0,"s":[[{"k":"parity","a":"con","b":"wis","n":16,"odd":1}],[{"k":"summon","v":7}],[{"k":"shield","v":16}],[{"k":"nextPhys","c":4}]],"i":"afk_ttmi_73","lv":59,"r":"不死","e":"fire","z":"L"},"火焰之影親衛兵(巴風特)":{"b":0,"s":[[{"k":"parity","a":"con","b":"int","n":16,"odd":1}],[{"k":"bossDr","v":4}],[{"k":"regen","v":1.0}],[{"k":"pet","v":7}]],"i":"afk_ttmi_74","lv":59,"r":"不死","e":"fire","z":"L"},"火焰之影親衛兵(思克巴)":{"b":0,"s":[[{"k":"petHeal","c":4}],[{"k":"parity","a":"str","b":"dex","n":16,"odd":0}],[{"k":"mpTick","v":6}],[{"k":"chase","c":3}]],"i":"afk_ttmi_75","lv":59,"r":"不死","e":"fire","z":"L"},"火焰之影親衛兵(惡魔)":{"b":0,"s":[[{"k":"pet","v":6}],[{"k":"parity","a":"str","b":"int","n":16,"odd":0}],[{"k":"leech","v":0.4}],[{"k":"chase","c":3}]],"i":"afk_ttmi_76","lv":59,"r":"不死","e":"fire","z":"L"},"火焰之影親衛兵(槍兵)":{"b":0,"s":[[{"k":"parity","a":"wis","b":"int","n":16,"odd":1}],[{"k":"resist","c":15}],[{"k":"killMp","v":8}],[{"k":"bite","n":5}]],"i":"afk_ttmi_77","lv":59,"r":"不死","e":"none","z":"L"},"火焰之影親衛兵(空兵)":{"b":0,"s":[[{"k":"bossDr","v":4}],[{"k":"parity","a":"cha","b":"wis","n":16,"odd":0}],[{"k":"killMp","v":8}],[{"k":"bite","n":5}]],"i":"afk_ttmi_78","lv":59,"r":"不死","e":"none","z":"L"},"火焰之影親衛兵(騎兵)":{"b":0,"s":[[{"k":"pet","v":7}],[{"k":"parity","a":"cha","b":"con","n":16,"odd":0}],[{"k":"mpTick","v":6}],[{"k":"nextPhys","c":4}]],"i":"afk_ttmi_79","lv":59,"r":"不死","e":"none","z":"L"},"火焰之影":{"b":1,"s":[[{"k":"eleDr","e":"wind","v":12.4},{"k":"ele","e":"wind","v":6.2}],[{"k":"cast","sk":"地獄火","c":1}],[{"k":"bossLow","v":12.4},{"k":"castUp","sk":"地獄火","c":5}],[{"k":"dual","a":"wind","b":"earth","v":5},{"k":"leech","v":0.6},{"k":"castUp","sk":"地獄火","c":8}]],"i":"afk_ttmi_80","lv":62,"r":"惡魔","e":"wind","z":"L"},"侏儒弓手":{"b":0,"s":[[{"k":"eleDr","e":"earth","v":5}],[{"k":"parity","a":"str","b":"con","n":16,"odd":0}],[{"k":"potion","v":14}],[{"k":"bite","n":5}]],"i":"afk_ttmi_81","lv":13,"r":"侏儒","e":"earth","z":"S"},"侏儒劍士":{"b":0,"s":[[{"k":"parity","a":"str","b":"con","n":16,"odd":1}],[{"k":"echo","c":2}],[{"k":"eleDr","e":"earth","v":8}],[{"k":"leech","v":0.2}]],"i":"afk_ttmi_82","lv":13,"r":"侏儒","e":"earth","z":"S"},"侏儒槍兵":{"b":0,"s":[[{"k":"parity","a":"dex","b":"con","n":16,"odd":1}],[{"k":"mpTick","v":4}],[{"k":"petHeal","c":3}],[{"k":"size","s":"S","v":7}]],"i":"afk_ttmi_83","lv":13,"r":"侏儒","e":"earth","z":"S"},"遊走的幽靈(紅)":{"b":0,"s":[[{"k":"pet","v":5}],[{"k":"parity","a":"int","b":"wis","n":16,"odd":0}],[{"k":"killMp","v":5}],[{"k":"race","r":"不死","v":8}]],"i":"afk_ttmi_84","lv":13,"r":"不死","e":"earth","z":"S"},"遊走的幽靈(綠)":{"b":0,"s":[[{"k":"ero","v":10}],[{"k":"parity","a":"wis","b":"con","n":16,"odd":0}],[{"k":"killMp","v":5}],[{"k":"summon","v":6}]],"i":"afk_ttmi_85","lv":13,"r":"不死","e":"earth","z":"S"},"侏儒咒術師":{"b":0,"s":[[{"k":"parity","a":"dex","b":"wis","n":16,"odd":0}],[{"k":"ele","e":"earth","v":8}],[{"k":"magDr","v":3}],[{"k":"regen","v":0.5}]],"i":"afk_ttmi_86","lv":14,"r":"侏儒","e":"earth","z":"S"},"妖魔槍兵":{"b":0,"s":[[{"k":"pet","v":6}],[{"k":"parity","a":"con","b":"wis","n":16,"odd":1}],[{"k":"vuln","t":"fire","v":5}],[{"k":"recoil","v":15}]],"i":"afk_ttmi_87","lv":14,"r":"妖魔","e":"fire","z":"S"},"長者":{"b":0,"s":[[{"k":"ero","v":10}],[{"k":"parity","a":"wis","b":"dex","n":16,"odd":0}],[{"k":"killMp","v":5}],[{"k":"bite","n":5}]],"i":"afk_ttmi_88","lv":15,"r":"長老","e":"none","z":"S"},"阿勒尼亞":{"b":1,"s":[[{"k":"magDr","v":3},{"k":"ele","e":"earth","v":2.6}],[{"k":"vuln","t":"earth","v":5}],[{"k":"bossDr","v":4.3}],[{"k":"dual","a":"earth","b":"wind","v":5},{"k":"bite","n":5}]],"i":"afk_ttmi_89","lv":26,"r":"蜘蛛","e":"earth","z":"L"},"叛徒 長者":{"b":0,"s":[[{"k":"race","r":"長老","v":7}],[{"k":"parity","a":"wis","b":"int","n":16,"odd":0}],[{"k":"magDr","v":3}],[{"k":"leech","v":0.2}]],"i":"afk_ttmi_90","lv":25,"r":"長老","e":"none","z":"S"},"精英黑騎士":{"b":0,"s":[[{"k":"bite","n":5}],[{"k":"parity","a":"cha","b":"dex","n":16,"odd":0}],[{"k":"physDr","v":4}],[{"k":"vuln","t":"mg","v":5}]],"i":"afk_ttmi_91","lv":33,"r":"黑騎士","e":"none","z":"S"},"邪惡的高崙":{"b":0,"s":[[{"k":"killMp","v":8}],[{"k":"parity","a":"dex","b":"str","n":16,"odd":1}],[{"k":"cheat","cd":240}],[{"k":"petHeal","c":4}]],"i":"afk_ttmi_92","lv":46,"r":"高崙","e":"fire","z":"L"},"翼魔":{"b":0,"s":[[{"k":"resist","c":15}],[{"k":"parity","a":"con","b":"str","n":16,"odd":0}],[{"k":"mpTick","v":6}],[{"k":"summon","v":8}]],"i":"afk_ttmi_93","lv":53,"r":"惡魔","e":"wind","z":"L"},"邪惡的食人妖精":{"b":0,"s":[[{"k":"pet","v":8}],[{"k":"parity","a":"int","b":"con","n":16,"odd":1}],[{"k":"ele","e":"fire","v":5}],[{"k":"ero","v":15}]],"i":"afk_ttmi_94","lv":48,"r":"食人妖精","e":"fire","z":"L"},"邪惡的食人妖精首領":{"b":0,"s":[[{"k":"petHeal","c":4}],[{"k":"parity","a":"str","b":"con","n":16,"odd":1}],[{"k":"chase","c":3}],[{"k":"magDr","v":4}]],"i":"afk_ttmi_95","lv":50,"r":"食人妖精","e":"fire","z":"L"},"邪惡的黑騎士":{"b":0,"s":[[{"k":"race","r":"黑騎士","v":7}],[{"k":"parity","a":"cha","b":"wis","n":16,"odd":0}],[{"k":"bossDr","v":4}],[{"k":"killHeal","v":3}]],"i":"afk_ttmi_96","lv":53,"r":"黑騎士","e":"none","z":"S"},"漆黑的食人妖精":{"b":0,"s":[[{"k":"leech","v":0.4}],[{"k":"parity","a":"dex","b":"int","n":16,"odd":0}],[{"k":"petHeal","c":4}],[{"k":"ele","e":"fire","v":6}]],"i":"afk_ttmi_97","lv":53,"r":"食人妖精","e":"fire","z":"L"},"漆黑的地獄犬":{"b":0,"s":[[{"k":"bossDr","v":4}],[{"k":"parity","a":"con","b":"dex","n":16,"odd":0}],[{"k":"shield","v":10}],[{"k":"pet","v":7}]],"i":"afk_ttmi_98","lv":55,"r":"惡魔","e":"none","z":"S"},"安普法師":{"b":1,"s":[[{"k":"eleDr","e":"wind","v":8.8},{"k":"race","r":"長老","v":4.4}],[{"k":"cast","sk":"極光雷電","c":1}],[{"k":"boss","v":8.8},{"k":"castUp","sk":"極光雷電","c":5}],[{"k":"dual","a":"wind","b":"fire","v":5},{"k":"petHeal","c":4},{"k":"castUp","sk":"極光雷電","c":8}]],"i":"afk_ttmi_99","lv":44,"r":"長老","e":"none","z":"S"},"漆黑的食人妖精王":{"b":0,"s":[[{"k":"parity","a":"int","b":"dex","n":16,"odd":1}],[{"k":"bite","n":5}],[{"k":"vuln","t":"fire","v":5}],[{"k":"recoil","v":20}]],"i":"afk_ttmi_100","lv":57,"r":"食人妖精","e":"fire","z":"L"},"尿尿小童":{"b":1,"s":[[{"k":"eleDr","e":"earth","v":8},{"k":"ele","e":"earth","v":5.3}],[{"k":"cast","sk":"火焰之陣","c":1}],[{"k":"boss","v":10.6},{"k":"castUp","sk":"火焰之陣","c":5}],[{"k":"dual","a":"earth","b":"wind","v":5},{"k":"echo","c":3},{"k":"castUp","sk":"火焰之陣","c":8}]],"i":"afk_ttmi_101","lv":53,"r":"惡魔","e":"earth","z":"S"},"奇美拉爾德":{"b":1,"s":[[{"k":"dr","v":3},{"k":"race","r":"奇美拉","v":5.8}],[{"k":"cast","sk":"烈毒","c":1}],[{"k":"bossDr","v":9.7},{"k":"castUp","sk":"烈毒","c":5}],[{"k":"dual","a":"water","b":"earth","v":5},{"k":"mpTick","v":6},{"k":"castUp","sk":"烈毒","c":8}]],"i":"afk_ttmi_102","lv":58,"r":"奇美拉","e":"none","z":"S"},"土之守護者":{"b":0,"s":[[{"k":"parity","a":"con","b":"dex","n":16,"odd":1}],[{"k":"bite","n":5}],[{"k":"race","r":"元素","v":6}],[{"k":"recoil","v":20}]],"i":"afk_ttmi_103","lv":57,"r":"元素","e":"earth","z":"S"},"水之守護者":{"b":0,"s":[[{"k":"parity","a":"dex","b":"con","n":16,"odd":1}],[{"k":"bite","n":5}],[{"k":"size","s":"S","v":5}],[{"k":"cheat","cd":240}]],"i":"afk_ttmi_104","lv":57,"r":"元素","e":"water","z":"S"},"火之守護者":{"b":0,"s":[[{"k":"parity","a":"cha","b":"str","n":16,"odd":1}],[{"k":"leech","v":0.4}],[{"k":"pet","v":6}],[{"k":"race","r":"元素","v":7}]],"i":"afk_ttmi_105","lv":57,"r":"元素","e":"fire","z":"S"},"風之守護者":{"b":0,"s":[[{"k":"bite","n":5}],[{"k":"parity","a":"str","b":"wis","n":16,"odd":0}],[{"k":"nextPhys","c":4}],[{"k":"physDr","v":4}]],"i":"afk_ttmi_106","lv":57,"r":"元素","e":"wind","z":"S"},"小狄高":{"b":0,"s":[[{"k":"leech","v":0.4}],[{"k":"parity","a":"str","b":"con","n":16,"odd":1}],[{"k":"pet","v":5}],[{"k":"chase","c":3}]],"i":"afk_ttmi_107","lv":58,"r":"元素","e":"water","z":"S"},"狄高":{"b":1,"s":[[{"k":"ero","v":20},{"k":"ele","e":"water","v":6.0}],[{"k":"cast","sk":"冰錐","c":1}],[{"k":"bossLow","v":12.0},{"k":"castUp","sk":"冰錐","c":5}],[{"k":"dual","a":"water","b":"fire","v":5},{"k":"size","s":"S","v":6.0},{"k":"castUp","sk":"冰錐","c":8}]],"i":"afk_ttmi_108","lv":60,"r":"元素","e":"water","z":"S"},"小安加斯":{"b":0,"s":[[{"k":"parity","a":"cha","b":"int","n":16,"odd":0}],[{"k":"petHeal","c":4}],[{"k":"vuln","t":"mg","v":5}],[{"k":"eleDr","e":"fire","v":8}]],"i":"afk_ttmi_109","lv":58,"r":"元素","e":"fire","z":"S"},"安加斯":{"b":1,"s":[[{"k":"dr","v":4},{"k":"ele","e":"fire","v":6.0}],[{"k":"cast","sk":"裂炎術","c":1}],[{"k":"bossDr","v":10.0},{"k":"castUp","sk":"裂炎術","c":5}],[{"k":"dual","a":"fire","b":"water","v":5},{"k":"petHeal","c":5},{"k":"castUp","sk":"裂炎術","c":8}]],"i":"afk_ttmi_110","lv":60,"r":"元素","e":"fire","z":"S"},"諾納":{"b":1,"s":[[{"k":"eleDr","e":"earth","v":11.8},{"k":"ele","e":"earth","v":5.9}],[{"k":"cast","sk":"地裂術","c":1}],[{"k":"boss","v":11.8},{"k":"castUp","sk":"地裂術","c":5}],[{"k":"dual","a":"earth","b":"wind","v":5},{"k":"pet","v":7},{"k":"castUp","sk":"地裂術","c":8}]],"i":"afk_ttmi_111","lv":59,"r":"元素","e":"earth","z":"S"},"小巴薩斯":{"b":0,"s":[[{"k":"parity","a":"int","b":"wis","n":16,"odd":0}],[{"k":"petHeal","c":4}],[{"k":"boss","v":7}],[{"k":"eleDr","e":"wind","v":6}]],"i":"afk_ttmi_112","lv":58,"r":"元素","e":"wind","z":"S"},"巴薩斯":{"b":1,"s":[[{"k":"eleDr","e":"wind","v":6},{"k":"ele","e":"wind","v":6.0}],[{"k":"cast","sk":"極道落雷","c":1}],[{"k":"bossLow","v":12.0},{"k":"castUp","sk":"極道落雷","c":5}],[{"k":"dual","a":"wind","b":"earth","v":5},{"k":"regen","v":1.5},{"k":"castUp","sk":"極道落雷","c":8}]],"i":"afk_ttmi_113","lv":60,"r":"元素","e":"wind","z":"S"},"炎魔":{"b":1,"s":[[{"k":"physDr","v":5},{"k":"race","r":"惡魔","v":8.0}],[{"k":"cast","sk":"地面震裂","c":1}],[{"k":"boss","v":16.0},{"k":"castUp","sk":"地面震裂","c":5}],[{"k":"dual","a":"fire","b":"water","v":5},{"k":"bite","n":5},{"k":"castUp","sk":"地面震裂","c":8}]],"i":"afk_ttmi_114","lv":80,"r":"惡魔","e":"none","z":"L"},"惡魔實驗體(黑暗安特)":{"b":0,"s":[[{"k":"parity","a":"str","b":"int","n":16,"odd":0}],[{"k":"echo","c":2}],[{"k":"dr","v":2}],[{"k":"shield","v":16}]],"i":"afk_ttmi_115","lv":28,"r":"安特","e":"none","z":"S"},"惡魔實驗體(熔岩高崙)":{"b":0,"s":[[{"k":"melee","v":8}],[{"k":"parity","a":"dex","b":"str","n":16,"odd":1}],[{"k":"eleDr","e":"fire","v":8}],[{"k":"regen","v":1.0}]],"i":"afk_ttmi_116","lv":32,"r":"高崙","e":"fire","z":"L"},"惡魔實驗體(食腐獸)":{"b":0,"s":[[{"k":"parity","a":"con","b":"wis","n":16,"odd":0}],[{"k":"race","r":"異界生物","v":8}],[{"k":"bossDr","v":4}],[{"k":"killMp","v":8}]],"i":"afk_ttmi_117","lv":32,"r":"異界生物","e":"none","z":"S"},"惡魔實驗體(魔狼)":{"b":0,"s":[[{"k":"dr","v":3}],[{"k":"parity","a":"con","b":"dex","n":16,"odd":1}],[{"k":"killHeal","v":3}],[{"k":"petHeal","c":4}]],"i":"afk_ttmi_118","lv":32,"r":"魔狼","e":"fire","z":"L"},"惡魔實驗體(史萊姆)":{"b":0,"s":[[{"k":"parity","a":"dex","b":"cha","n":16,"odd":0}],[{"k":"lowDr","v":10}],[{"k":"shield","v":12}],[{"k":"bite","n":5}]],"i":"afk_ttmi_119","lv":36,"r":"史萊姆","e":"wind","z":"L"},"惡魔實驗體(深淵之花)":{"b":0,"s":[[{"k":"parity","a":"con","b":"int","n":16,"odd":0}],[{"k":"ele","e":"fire","v":7}],[{"k":"eleDr","e":"fire","v":5}],[{"k":"potion","v":14}]],"i":"afk_ttmi_120","lv":36,"r":"爆彈花","e":"fire","z":"S"},"惡魔實驗體(提卡爾 薩德泥偶)":{"b":0,"s":[[{"k":"summon","v":5}],[{"k":"parity","a":"dex","b":"wis","n":16,"odd":1}],[{"k":"nextPhys","c":4}],[{"k":"lowDr","v":7}]],"i":"afk_ttmi_121","lv":40,"r":"提卡爾","e":"none","z":"S"},"惡魔實驗體(深淵火靈)":{"b":0,"s":[[{"k":"ero","v":15}],[{"k":"parity","a":"dex","b":"str","n":16,"odd":1}],[{"k":"shield","v":16}],[{"k":"pet","v":8}]],"i":"afk_ttmi_122","lv":44,"r":"元素","e":"fire","z":"S"},"惡魔實驗體(小惡魔)":{"b":0,"s":[[{"k":"parity","a":"str","b":"wis","n":16,"odd":0}],[{"k":"summon","v":6}],[{"k":"vuln","t":"ph","v":5}],[{"k":"dr","v":3}]],"i":"afk_ttmi_123","lv":48,"r":"惡魔","e":"earth","z":"S"},"秘密實驗室警備隊(槍兵)":{"b":0,"s":[[{"k":"parity","a":"dex","b":"wis","n":12,"odd":0}],[{"k":"killHeal","v":4}],[{"k":"pet","v":5}],[{"k":"size","s":"S","v":6}]],"i":"afk_ttmi_124","lv":60,"r":"拉斯塔巴德","e":"none","z":"S"},"秘密實驗室警備隊(空兵)":{"b":0,"s":[[{"k":"resist","c":20}],[{"k":"parity","a":"wis","b":"dex","n":12,"odd":0}],[{"k":"regen","v":1.5}],[{"k":"petHeal","c":5}]],"i":"afk_ttmi_125","lv":61,"r":"不死","e":"none","z":"L"},"秘密實驗室騎兵":{"b":0,"s":[[{"k":"race","r":"拉斯塔巴德","v":5}],[{"k":"parity","a":"con","b":"str","n":12,"odd":1}],[{"k":"magDr","v":5}],[{"k":"shield","v":10}]],"i":"afk_ttmi_126","lv":62,"r":"拉斯塔巴德","e":"earth","z":"S"},"變異海星":{"b":0,"s":[[{"k":"parity","a":"cha","b":"int","n":12,"odd":0}],[{"k":"magDr","v":5}],[{"k":"leech","v":0.6}],[{"k":"petHeal","c":5}]],"i":"afk_ttmi_127","lv":68,"r":"海星","e":"water","z":"L"},"變異蜥蜴":{"b":0,"s":[[{"k":"parity","a":"int","b":"con","n":12,"odd":0}],[{"k":"killHeal","v":4}],[{"k":"pet","v":5}],[{"k":"echo","c":4}]],"i":"afk_ttmi_128","lv":68,"r":"邪惡蜥蜴","e":"water","z":"L"},"變異觸鬚人":{"b":0,"s":[[{"k":"parity","a":"dex","b":"cha","n":12,"odd":0}],[{"k":"leech","v":0.6}],[{"k":"bossDr","v":5}],[{"k":"summon","v":6}]],"i":"afk_ttmi_129","lv":68,"r":"亞人","e":"water","z":"S"},"實驗變異怪(咆哮翼魔)":{"b":0,"s":[[{"k":"parity","a":"dex","b":"cha","n":12,"odd":0}],[{"k":"shield","v":10}],[{"k":"summon","v":7}],[{"k":"ranged","v":6}]],"i":"afk_ttmi_130","lv":72,"r":"惡魔","e":"wind","z":"L"},"實驗變異怪(水晶惡魔)":{"b":0,"s":[[{"k":"bite","n":5}],[{"k":"parity","a":"con","b":"dex","n":12,"odd":1}],[{"k":"size","s":"L","v":5}],[{"k":"cheat","cd":210}]],"i":"afk_ttmi_131","lv":72,"r":"惡魔","e":"wind","z":"L"},"實驗變異怪(蝦蟹異魔)":{"b":0,"s":[[{"k":"parity","a":"str","b":"con","n":12,"odd":0}],[{"k":"leech","v":0.6}],[{"k":"summon","v":5}],[{"k":"vuln","t":"ph","v":5}]],"i":"afk_ttmi_132","lv":72,"r":"螃蟹","e":"water","z":"S"},"可疑的魔族史勒夫":{"b":1,"s":[[{"k":"ero","v":20},{"k":"race","r":"拉斯塔巴德","v":7.2}],[{"k":"cast","sk":"放射斬","c":1}],[{"k":"bossDr","v":12.0},{"k":"castUp","sk":"放射斬","c":5}],[{"k":"dual","a":"wind","b":"earth","v":5},{"k":"summon","v":6},{"k":"castUp","sk":"放射斬","c":8}]],"i":"afk_ttmi_133","lv":72,"r":"拉斯塔巴德","e":"none","z":"L"},"變異實驗體":{"b":1,"s":[[{"k":"lowDr","v":10},{"k":"race","r":"魔族","v":8.9}],[{"k":"cast","sk":"暴走毒液","c":1}],[{"k":"bossDr","v":14.8},{"k":"castUp","sk":"暴走毒液","c":5}],[{"k":"dual","a":"water","b":"wind","v":5},{"k":"pet","v":5},{"k":"castUp","sk":"暴走毒液","c":8}]],"i":"afk_boss_mutant","lv":89,"r":"魔族","e":"none","z":"L"},"惡靈召喚物":{"b":0,"s":[[{"k":"petHeal","c":3}],[{"k":"parity","a":"str","b":"dex","n":16,"odd":0}],[{"k":"potion","v":16}],[{"k":"nextPhys","c":3}]],"i":"afk_ttmi_134","lv":27,"r":"不死","e":"earth","z":"S"},"深海殭屍":{"b":0,"s":[[{"k":"pet","v":6}],[{"k":"parity","a":"str","b":"wis","n":16,"odd":0}],[{"k":"mpTick","v":4}],[{"k":"nextPhys","c":3}]],"i":"afk_ttmi_135","lv":29,"r":"不死","e":"earth","z":"S"},"深海穴居人":{"b":0,"s":[[{"k":"vuln","t":"mg","v":5}],[{"k":"parity","a":"str","b":"con","n":16,"odd":0}],[{"k":"bossDr","v":3}],[{"k":"mpTick","v":4}]],"i":"afk_ttmi_136","lv":29,"r":"亞人","e":"water","z":"S"},"隱藏的深海穴居人":{"b":0,"s":[[{"k":"bite","n":5}],[{"k":"parity","a":"int","b":"con","n":16,"odd":0}],[{"k":"bossDr","v":3}],[{"k":"vuln","t":"ph","v":5}]],"i":"afk_ttmi_137","lv":29,"r":"亞人","e":"water","z":"S"},"深海食屍鬼":{"b":0,"s":[[{"k":"parity","a":"cha","b":"wis","n":16,"odd":0}],[{"k":"pet","v":5}],[{"k":"leech","v":0.4}],[{"k":"boss","v":7}]],"i":"afk_ttmi_138","lv":32,"r":"不死","e":"earth","z":"S"},"深海巨大鱷魚":{"b":0,"s":[[{"k":"ero","v":15}],[{"k":"parity","a":"dex","b":"con","n":16,"odd":1}],[{"k":"bite","n":5}],[{"k":"killHeal","v":3}]],"i":"afk_ttmi_139","lv":34,"r":"動物","e":"water","z":"L"},"船舶之墓殭屍(男)":{"b":0,"s":[[{"k":"nextPhys","c":4}],[{"k":"parity","a":"int","b":"wis","n":16,"odd":1}],[{"k":"killHeal","v":3}],[{"k":"cheat","cd":240}]],"i":"afk_ttmi_140","lv":34,"r":"不死","e":"earth","z":"S"},"船舶之墓殭屍(女)":{"b":0,"s":[[{"k":"parity","a":"str","b":"con","n":16,"odd":0}],[{"k":"nextPhys","c":4}],[{"k":"potion","v":12}],[{"k":"recoil","v":20}]],"i":"afk_ttmi_141","lv":36,"r":"不死","e":"earth","z":"S"},"惡靈":{"b":0,"s":[[{"k":"parity","a":"str","b":"con","n":16,"odd":1}],[{"k":"pet","v":7}],[{"k":"potion","v":14}],[{"k":"nextPhys","c":4}]],"i":"afk_ttmi_142","lv":41,"r":"不死","e":"wind","z":"S"},"隱藏的半魚人":{"b":0,"s":[[{"k":"parity","a":"dex","b":"cha","n":16,"odd":1}],[{"k":"killMp","v":8}],[{"k":"summon","v":6}],[{"k":"chase","c":3}]],"i":"afk_ttmi_143","lv":41,"r":"人魚","e":"water","z":"S"},"地底蟹人":{"b":0,"s":[[{"k":"parity","a":"str","b":"int","n":16,"odd":1}],[{"k":"shield","v":16}],[{"k":"summon","v":8}],[{"k":"boss","v":6}]],"i":"afk_ttmi_144","lv":27,"r":"螃蟹","e":"water","z":"S"},"地底巨王蟲":{"b":0,"s":[[{"k":"killMp","v":8}],[{"k":"parity","a":"cha","b":"wis","n":16,"odd":0}],[{"k":"summon","v":7}],[{"k":"echo","c":3}]],"i":"afk_ttmi_145","lv":31,"r":"昆蟲","e":"earth","z":"S"},"地底蜥蜴人":{"b":0,"s":[[{"k":"parity","a":"con","b":"wis","n":16,"odd":0}],[{"k":"regen","v":1.0}],[{"k":"pet","v":8}],[{"k":"size","s":"S","v":6}]],"i":"afk_ttmi_146","lv":32,"r":"蜥蜴人","e":"water","z":"S"},"地底蛇蠍":{"b":0,"s":[[{"k":"regen","v":1.0}],[{"k":"parity","a":"wis","b":"int","n":16,"odd":1}],[{"k":"petHeal","c":4}],[{"k":"ranged","v":8}]],"i":"afk_ttmi_147","lv":32,"r":"毒蠍","e":"fire","z":"L"},"地底魔蠍":{"b":0,"s":[[{"k":"parity","a":"int","b":"wis","n":16,"odd":0}],[{"k":"summon","v":5}],[{"k":"chase","c":3}],[{"k":"cheat","cd":240}]],"i":"afk_ttmi_148","lv":32,"r":"毒蠍","e":"fire","z":"L"},"地底多眼怪":{"b":0,"s":[[{"k":"ranged","v":7}],[{"k":"parity","a":"wis","b":"dex","n":16,"odd":1}],[{"k":"magDr","v":4}],[{"k":"leech","v":0.4}]],"i":"afk_ttmi_149","lv":36,"r":"眼魔","e":"wind","z":"L"},"地底巨王龜":{"b":0,"s":[[{"k":"parity","a":"wis","b":"int","n":16,"odd":0}],[{"k":"vuln","t":"ph","v":5}],[{"k":"eleDr","e":"water","v":6}],[{"k":"killHeal","v":3}]],"i":"afk_ttmi_150","lv":36,"r":"龍龜","e":"water","z":"L"},"地底伊萊克頓":{"b":0,"s":[[{"k":"ele","e":"water","v":7}],[{"k":"parity","a":"con","b":"wis","n":16,"odd":1}],[{"k":"recoil","v":20}],[{"k":"killHeal","v":3}]],"i":"afk_ttmi_151","lv":40,"r":"鮟鱇","e":"water","z":"L"},"騎士哈達":{"b":0,"s":[[{"k":"parity","a":"dex","b":"con","n":16,"odd":1}],[{"k":"ele","e":"earth","v":8}],[{"k":"resist","c":15}],[{"k":"potion","v":12}]],"i":"afk_ttmi_152","lv":45,"r":"拉斯塔巴德","e":"earth","z":"S"},"須曼":{"b":1,"s":[[{"k":"ero","v":20},{"k":"race","r":"惡魔","v":7.2}],[{"k":"cast","sk":"火焰之舞","c":1}],[{"k":"bossDr","v":12.0},{"k":"castUp","sk":"火焰之舞","c":5}],[{"k":"counter","sk":"燃燒的火球","c":3},{"k":"summon","v":8},{"k":"castUp","sk":"火焰之舞","c":8}]],"i":"afk_ttmi_153","lv":72,"r":"惡魔","e":"none","z":"S"},"歪曲的亞力安":{"b":0,"s":[[{"k":"pet","v":8}],[{"k":"parity","a":"wis","b":"int","n":12,"odd":1}],[{"k":"chase","c":4}],[{"k":"recoil","v":25}]],"i":"afk_ttmi_154","lv":70,"r":"亞力安","e":"earth","z":"L"},"歪曲的楊果里恩":{"b":0,"s":[[{"k":"chase","c":4}],[{"k":"parity","a":"wis","b":"dex","n":12,"odd":1}],[{"k":"summon","v":7}],[{"k":"dr","v":4}]],"i":"afk_ttmi_155","lv":70,"r":"蜘蛛","e":"earth","z":"L"},"歪曲的奇美拉":{"b":0,"s":[[{"k":"parity","a":"dex","b":"cha","n":12,"odd":1}],[{"k":"boss","v":6}],[{"k":"summon","v":7}],[{"k":"recoil","v":25}]],"i":"afk_ttmi_156","lv":71,"r":"奇美拉","e":"none","z":"S"},"歪曲的梅杜莎":{"b":0,"s":[[{"k":"petHeal","c":5}],[{"k":"parity","a":"str","b":"wis","n":12,"odd":1}],[{"k":"boss","v":5}],[{"k":"dr","v":4}]],"i":"afk_ttmi_157","lv":72,"r":"梅杜莎","e":"none","z":"S"},"歪曲的蛇女":{"b":0,"s":[[{"k":"parity","a":"con","b":"cha","n":12,"odd":0}],[{"k":"potion","v":16}],[{"k":"petHeal","c":5}],[{"k":"race","r":"蛇女","v":7}]],"i":"afk_ttmi_158","lv":72,"r":"蛇女","e":"water","z":"L"},"歪曲的吉安尼":{"b":1,"s":[[{"k":"eleDr","e":"earth","v":15.0},{"k":"race","r":"奇美拉","v":7.5}],[{"k":"cast","sk":"烈毒","c":1}],[{"k":"bossDr","v":12.5},{"k":"castUp","sk":"烈毒","c":5}],[{"k":"dual","a":"wind","b":"fire","v":5},{"k":"killMp","v":11},{"k":"castUp","sk":"烈毒","c":8}]],"i":"afk_ttmi_159","lv":75,"r":"奇美拉","e":"none","z":"S"},"鐮刀死神的監視者":{"b":1,"s":[[{"k":"eleDr","e":"earth","v":15.2},{"k":"ele","e":"earth","v":7.6}],[{"k":"nextPhys","c":5}],[{"k":"bossDr","v":12.7}],[{"k":"dual","a":"earth","b":"wind","v":5},{"k":"bite","n":5}]],"i":"afk_ttmi_160","lv":76,"r":"不死","e":"earth","z":"S"},"歪曲的潔尼斯女王":{"b":1,"s":[[{"k":"cheat","cd":210},{"k":"race","r":"惡魔","v":7.7}],[{"k":"cast","sk":"劇毒","c":1}],[{"k":"bossDr","v":12.8},{"k":"castUp","sk":"劇毒","c":5}],[{"k":"counter","sk":"麻痺蜘蛛網","c":3},{"k":"shield","v":10},{"k":"castUp","sk":"劇毒","c":8}]],"i":"afk_ttmi_161","lv":77,"r":"惡魔","e":"none","z":"L"},"不幸的密密":{"b":0,"s":[[{"k":"parity","a":"con","b":"str","n":12,"odd":1}],[{"k":"lowDr","v":10}],[{"k":"mpTick","v":8}],[{"k":"petHeal","c":5}]],"i":"afk_ttmi_162","lv":71,"r":"魔法生物","e":"none","z":"S"},"不幸的魔狼":{"b":0,"s":[[{"k":"summon","v":8}],[{"k":"parity","a":"wis","b":"dex","n":12,"odd":0}],[{"k":"boss","v":8}],[{"k":"lowDr","v":9}]],"i":"afk_ttmi_163","lv":71,"r":"魔狼","e":"fire","z":"L"},"不幸的多眼怪":{"b":0,"s":[[{"k":"parity","a":"con","b":"str","n":12,"odd":0}],[{"k":"bite","n":5}],[{"k":"echo","c":4}],[{"k":"lowDr","v":8}]],"i":"afk_ttmi_164","lv":72,"r":"眼魔","e":"wind","z":"L"},"不幸的死亡之劍":{"b":0,"s":[[{"k":"bossDr","v":5}],[{"k":"parity","a":"dex","b":"wis","n":12,"odd":1}],[{"k":"mpTick","v":8}],[{"k":"bite","n":5}]],"i":"afk_ttmi_165","lv":72,"r":"魔法生物","e":"water","z":"S"},"不幸的思克巴":{"b":0,"s":[[{"k":"cheat","cd":210}],[{"k":"parity","a":"dex","b":"con","n":12,"odd":0}],[{"k":"killMp","v":11}],[{"k":"petHeal","c":5}]],"i":"afk_ttmi_166","lv":73,"r":"思克巴","e":"earth","z":"S"},"不幸的史塔伯洛":{"b":1,"s":[[{"k":"recoil","v":25},{"k":"race","r":"眼魔","v":7.5}],[{"k":"cast","sk":"木乃伊的詛咒","c":1}],[{"k":"bossDr","v":12.5},{"k":"castUp","sk":"木乃伊的詛咒","c":5}],[{"k":"counter","sk":"幻象光線","c":3},{"k":"size","s":"L","v":7.5},{"k":"castUp","sk":"木乃伊的詛咒","c":8}]],"i":"afk_ttmi_167","lv":75,"r":"眼魔","e":"none","z":"L"},"不幸的幻象眼魔(支配)":{"b":1,"s":[[{"k":"eleDr","e":"water","v":8},{"k":"race","r":"眼魔","v":7.8}],[{"k":"cast","sk":"木乃伊的詛咒","c":1}],[{"k":"bossDr","v":13.0},{"k":"castUp","sk":"木乃伊的詛咒","c":5}],[{"k":"counter","sk":"幻象光線","c":3},{"k":"ero","v":20},{"k":"castUp","sk":"木乃伊的詛咒","c":8}]],"i":"afk_ttmi_168","lv":78,"r":"眼魔","e":"none","z":"S"},"恐怖的火炎蛋(支配)":{"b":0,"s":[[{"k":"summon","v":6}],[{"k":"parity","a":"cha","b":"wis","n":12,"odd":0}],[{"k":"melee","v":6}],[{"k":"recoil","v":25}]],"i":"afk_ttmi_169","lv":71,"r":"元素","e":"fire","z":"S"},"恐怖的地獄犬(支配)":{"b":0,"s":[[{"k":"parity","a":"str","b":"dex","n":12,"odd":0}],[{"k":"eleDr","e":"fire","v":5}],[{"k":"potion","v":12}],[{"k":"bite","n":5}]],"i":"afk_ttmi_170","lv":72,"r":"惡魔","e":"none","z":"S"},"恐怖的夢魘":{"b":0,"s":[[{"k":"parity","a":"wis","b":"dex","n":12,"odd":1}],[{"k":"physDr","v":5}],[{"k":"killHeal","v":4}],[{"k":"pet","v":6}]],"i":"afk_ttmi_171","lv":73,"r":"惡魔","e":"none","z":"L"},"恐怖的小惡魔":{"b":0,"s":[[{"k":"magDr","v":5}],[{"k":"parity","a":"wis","b":"cha","n":12,"odd":0}],[{"k":"leech","v":0.6}],[{"k":"bite","n":5}]],"i":"afk_ttmi_172","lv":73,"r":"惡魔","e":"earth","z":"S"},"恐怖的伊弗利特(支配)":{"b":0,"s":[[{"k":"summon","v":5}],[{"k":"parity","a":"int","b":"cha","n":12,"odd":0}],[{"k":"size","s":"L","v":5}],[{"k":"eleDr","e":"fire","v":6}]],"i":"afk_ttmi_173","lv":75,"r":"惡魔","e":"fire","z":"L"},"恐怖的阿卡林":{"b":1,"s":[[{"k":"eleDr","e":"fire","v":15.2},{"k":"ele","e":"fire","v":7.6}],[{"k":"cast","sk":"火之矛","c":1}],[{"k":"bossDr","v":12.7},{"k":"castUp","sk":"火之矛","c":5}],[{"k":"dual","a":"fire","b":"water","v":5},{"k":"summon","v":7},{"k":"castUp","sk":"火之矛","c":8}]],"i":"afk_ttmi_174","lv":76,"r":"惡魔","e":"fire","z":"L"},"恐怖的阿葛妮":{"b":0,"s":[[{"k":"parity","a":"int","b":"cha","n":12,"odd":0}],[{"k":"ranged","v":7}],[{"k":"magDr","v":5}],[{"k":"potion","v":10}]],"i":"afk_ttmi_175","lv":76,"r":"惡魔","e":"fire","z":"L"},"恐怖的吸血鬼(支配)":{"b":1,"s":[[{"k":"resist","c":20},{"k":"ele","e":"earth","v":7.9}],[{"k":"cast","sk":"吸血鬼之吻","c":1}],[{"k":"bossDr","v":13.2},{"k":"castUp","sk":"吸血鬼之吻","c":5}],[{"k":"counter","sk":"夜魔飛襲","c":3},{"k":"size","s":"S","v":7.9},{"k":"castUp","sk":"吸血鬼之吻","c":8}]],"i":"afk_ttmi_176","lv":79,"r":"吸血鬼","e":"earth","z":"S"},"死亡的人形殭屍":{"b":0,"s":[[{"k":"parity","a":"dex","b":"str","n":12,"odd":1}],[{"k":"boss","v":6}],[{"k":"potion","v":14}],[{"k":"dr","v":4}]],"i":"afk_ttmi_177","lv":71,"r":"不死","e":"earth","z":"S"},"死亡的魯肯":{"b":1,"s":[[{"k":"cheat","cd":210},{"k":"race","r":"不死","v":7.1}],[{"k":"nextPhys","c":5}],[{"k":"boss","v":14.2}],[{"k":"dual","a":"water","b":"wind","v":5},{"k":"size","s":"S","v":7.1}]],"i":"afk_ttmi_178","lv":71,"r":"不死","e":"none","z":"S"},"死亡的史巴托":{"b":0,"s":[[{"k":"size","s":"S","v":6}],[{"k":"parity","a":"int","b":"str","n":12,"odd":1}],[{"k":"regen","v":1.5}],[{"k":"bossDr","v":5}]],"i":"afk_ttmi_179","lv":72,"r":"不死","e":"none","z":"S"},"死亡的骷髏斧手":{"b":0,"s":[[{"k":"bossDr","v":5}],[{"k":"parity","a":"dex","b":"cha","n":12,"odd":0}],[{"k":"shield","v":14}],[{"k":"petHeal","c":5}]],"i":"afk_ttmi_180","lv":73,"r":"不死","e":"earth","z":"S"},"死亡的骷髏神射手":{"b":0,"s":[[{"k":"parity","a":"dex","b":"wis","n":12,"odd":1}],[{"k":"bite","n":5}],[{"k":"leech","v":0.6}],[{"k":"chase","c":4}]],"i":"afk_ttmi_181","lv":73,"r":"不死","e":"none","z":"S"},"死亡的骷髏近衛兵":{"b":0,"s":[[{"k":"parity","a":"dex","b":"int","n":12,"odd":1}],[{"k":"bite","n":5}],[{"k":"killHeal","v":4}],[{"k":"nextPhys","c":5}]],"i":"afk_ttmi_182","lv":73,"r":"不死","e":"earth","z":"S"},"死亡的殭屍王(支配)":{"b":1,"s":[[{"k":"dr","v":4},{"k":"race","r":"殭屍","v":8.0}],[{"k":"cast","sk":"邪靈之氣","c":1}],[{"k":"bossLow","v":16.0},{"k":"castUp","sk":"邪靈之氣","c":5}],[{"k":"counter","sk":"腐蝕之血","c":3},{"k":"leech","v":0.6},{"k":"castUp","sk":"邪靈之氣","c":8}]],"i":"afk_ttmi_183","lv":80,"r":"殭屍","e":"none","z":"L"},"地獄的靈魂":{"b":0,"s":[[{"k":"parity","a":"cha","b":"con","n":12,"odd":1}],[{"k":"bite","n":5}],[{"k":"shield","v":14}],[{"k":"race","r":"不死","v":5}]],"i":"afk_ttmi_184","lv":73,"r":"不死","e":"earth","z":"S"},"地獄的靈魂(大型)":{"b":0,"s":[[{"k":"petHeal","c":5}],[{"k":"parity","a":"wis","b":"int","n":12,"odd":0}],[{"k":"leech","v":0.6}],[{"k":"size","s":"S","v":5}]],"i":"afk_ttmi_185","lv":73,"r":"不死","e":"none","z":"S"},"地獄的巴博亞":{"b":1,"s":[[{"k":"eleDr","e":"wind","v":14.8},{"k":"race","r":"龍","v":7.4}],[{"k":"cast","sk":"寒冰噴吐","c":1}],[{"k":"bossLow","v":14.8},{"k":"castUp","sk":"寒冰噴吐","c":5}],[{"k":"dual","a":"earth","b":"fire","v":5},{"k":"dr","v":4},{"k":"limit","v":5},{"k":"castUp","sk":"寒冰噴吐","c":8}]],"i":"afk_ttmi_186","lv":74,"r":"龍","e":"none","z":"L"},"地獄的魔法師":{"b":0,"s":[[{"k":"race","r":"長老","v":6}],[{"k":"parity","a":"int","b":"dex","n":12,"odd":1}],[{"k":"ero","v":20}],[{"k":"potion","v":10}]],"i":"afk_ttmi_187","lv":74,"r":"長老","e":"fire","z":"S"},"地獄的鋼鐵高崙":{"b":0,"s":[[{"k":"parity","a":"cha","b":"wis","n":12,"odd":1}],[{"k":"killHeal","v":4}],[{"k":"ero","v":20}],[{"k":"pet","v":8}]],"i":"afk_ttmi_188","lv":75,"r":"高崙","e":"none","z":"L"},"地獄的幼龍":{"b":0,"s":[[{"k":"melee","v":6}],[{"k":"parity","a":"cha","b":"dex","n":12,"odd":0}],[{"k":"magDr","v":5}],[{"k":"killHeal","v":4}]],"i":"afk_ttmi_189","lv":77,"r":"龍","e":"none","z":"L"},"地獄的骨龍":{"b":0,"s":[[{"k":"parity","a":"cha","b":"wis","n":12,"odd":1}],[{"k":"chase","c":4}],[{"k":"resist","c":20}],[{"k":"killHeal","v":4}]],"i":"afk_ttmi_190","lv":77,"r":"龍","e":"none","z":"L"},"地獄的黑豹(支配)":{"b":1,"s":[[{"k":"eleDr","e":"fire","v":8},{"k":"race","r":"野獸","v":8.1}],[{"k":"cast","sk":"衝擊之暈","c":1}],[{"k":"boss","v":16.2},{"k":"castUp","sk":"衝擊之暈","c":5}],[{"k":"counter","sk":"沉睡打擊","c":3},{"k":"pet","v":5},{"k":"castUp","sk":"衝擊之暈","c":8}]],"i":"afk_ttmi_191","lv":81,"r":"野獸","e":"none","z":"L"},"不死的食屍鬼":{"b":0,"s":[[{"k":"summon","v":6}],[{"k":"parity","a":"str","b":"cha","n":12,"odd":1}],[{"k":"leech","v":0.6}],[{"k":"ele","e":"fire","v":7}]],"i":"afk_ttmi_192","lv":74,"r":"不死","e":"none","z":"S"},"不死的艾爾摩兵士":{"b":0,"s":[[{"k":"pet","v":7}],[{"k":"parity","a":"wis","b":"int","n":12,"odd":1}],[{"k":"leech","v":0.6}],[{"k":"nextPhys","c":5}]],"i":"afk_ttmi_193","lv":76,"r":"不死","e":"none","z":"S"},"不死的艾爾摩魔法師":{"b":0,"s":[[{"k":"parity","a":"int","b":"dex","n":12,"odd":1}],[{"k":"summon","v":6}],[{"k":"potion","v":14}],[{"k":"ele","e":"fire","v":6}]],"i":"afk_ttmi_194","lv":77,"r":"不死","e":"none","z":"S"},"不死的凱伊瑟":{"b":1,"s":[[{"k":"lowDr","v":10},{"k":"race","r":"不死","v":7.8}],[{"k":"vuln","t":"mg","v":5}],[{"k":"bossDr","v":13.0}],[{"k":"dual","a":"earth","b":"water","v":5},{"k":"potion","v":10}]],"i":"afk_ttmi_195","lv":78,"r":"不死","e":"none","z":"S"},"不死的艾爾摩將軍":{"b":0,"s":[[{"k":"parity","a":"int","b":"str","n":12,"odd":0}],[{"k":"bite","n":5}],[{"k":"shield","v":12}],[{"k":"ele","e":"wind","v":7}]],"i":"afk_ttmi_196","lv":78,"r":"不死","e":"none","z":"S"},"不死的木乃伊王(支配)":{"b":1,"s":[[{"k":"eleDr","e":"fire","v":16.4},{"k":"race","r":"殭屍","v":8.2}],[{"k":"cast","sk":"巨石爆裂","c":1}],[{"k":"boss","v":16.4},{"k":"castUp","sk":"巨石爆裂","c":5}],[{"k":"counter","sk":"地面障礙","c":3},{"k":"size","s":"L","v":8.2},{"k":"castUp","sk":"巨石爆裂","c":8}]],"i":"afk_ttmi_197","lv":82,"r":"殭屍","e":"none","z":"L"},"殘忍的萊肯":{"b":0,"s":[[{"k":"parity","a":"int","b":"wis","n":12,"odd":1}],[{"k":"vuln","t":"ph","v":5}],[{"k":"pet","v":6}],[{"k":"cheat","cd":210}]],"i":"afk_ttmi_198","lv":75,"r":"狼人","e":"wind","z":"S"},"殘忍的冰原老虎":{"b":0,"s":[[{"k":"parity","a":"str","b":"con","n":12,"odd":0}],[{"k":"echo","c":4}],[{"k":"petHeal","c":5}],[{"k":"magDr","v":5}]],"i":"afk_ttmi_199","lv":76,"r":"野獸","e":"none","z":"L"},"殘忍的烈炎獸":{"b":0,"s":[[{"k":"magic","v":6}],[{"k":"parity","a":"con","b":"str","n":12,"odd":0}],[{"k":"eleDr","e":"fire","v":8}],[{"k":"shield","v":14}]],"i":"afk_ttmi_200","lv":77,"r":"惡魔","e":"fire","z":"L"},"殘忍的康恩德":{"b":1,"s":[[{"k":"resist","c":20},{"k":"race","r":"野獸","v":7.8}],[{"k":"echo","c":4}],[{"k":"bossDr","v":13.0}],[{"k":"dual","a":"water","b":"wind","v":5},{"k":"bite","n":5}]],"i":"afk_ttmi_201","lv":78,"r":"野獸","e":"none","z":"L"},"殘忍的阿西塔基奧":{"b":0,"s":[[{"k":"parity","a":"cha","b":"con","n":12,"odd":0}],[{"k":"regen","v":1.5}],[{"k":"summon","v":5}],[{"k":"chase","c":4}]],"i":"afk_ttmi_202","lv":78,"r":"阿西塔基奧","e":"fire","z":"L"},"殘忍的艾莉絲":{"b":1,"s":[[{"k":"eleDr","e":"earth","v":16.6},{"k":"race","r":"惡魔","v":8.3}],[{"k":"cast","sk":"集體衝暈","c":1}],[{"k":"bossDr","v":13.8},{"k":"castUp","sk":"集體衝暈","c":5}],[{"k":"counter","sk":"水氣爆裂","c":3},{"k":"size","s":"L","v":8.3},{"k":"castUp","sk":"集體衝暈","c":8}]],"i":"afk_ttmi_203","lv":83,"r":"惡魔","e":"none","z":"L"},"黑暗的火焰弓箭手":{"b":0,"s":[[{"k":"chase","c":4}],[{"k":"parity","a":"int","b":"con","n":12,"odd":0}],[{"k":"eleDr","e":"water","v":6}],[{"k":"potion","v":16}]],"i":"afk_ttmi_204","lv":77,"r":"亞人","e":"none","z":"S"},"黑暗的火焰戰士":{"b":0,"s":[[{"k":"parity","a":"dex","b":"str","n":12,"odd":1}],[{"k":"potion","v":12}],[{"k":"physDr","v":5}],[{"k":"petHeal","c":5}]],"i":"afk_ttmi_205","lv":77,"r":"亞人","e":"fire","z":"S"},"黑暗的黑騎士":{"b":0,"s":[[{"k":"pet","v":8}],[{"k":"parity","a":"str","b":"wis","n":12,"odd":1}],[{"k":"dr","v":4}],[{"k":"ele","e":"earth","v":5}]],"i":"afk_ttmi_206","lv":78,"r":"黑騎士","e":"none","z":"S"},"黑暗的思克巴女皇":{"b":0,"s":[[{"k":"vuln","t":"ph","v":5}],[{"k":"parity","a":"int","b":"wis","n":12,"odd":0}],[{"k":"dr","v":4}],[{"k":"regen","v":1.5}]],"i":"afk_ttmi_207","lv":79,"r":"思克巴","e":"none","z":"S"},"黑暗的潔西":{"b":1,"s":[[{"k":"dr","v":4},{"k":"race","r":"思克巴","v":7.9}],[{"k":"cast","sk":"吸血鬼之吻","c":1}],[{"k":"bossDr","v":13.2},{"k":"castUp","sk":"吸血鬼之吻","c":5}],[{"k":"dual","a":"wind","b":"fire","v":5},{"k":"summon","v":5},{"k":"castUp","sk":"吸血鬼之吻","c":8}]],"i":"afk_ttmi_208","lv":79,"r":"思克巴","e":"none","z":"S"},"黑暗的騎士范德":{"b":1,"s":[[{"k":"cheat","cd":210},{"k":"race","r":"亞人","v":8.3}],[{"k":"cast","sk":"單刀斬","c":1}],[{"k":"bossDr","v":13.8},{"k":"castUp","sk":"單刀斬","c":5}],[{"k":"counter","sk":"雙刀斬","c":3},{"k":"size","s":"L","v":8.3},{"k":"castUp","sk":"單刀斬","c":8}]],"i":"afk_ttmi_209","lv":83,"r":"亞人","e":"none","z":"L"},"不滅的骷髏弓箭手":{"b":0,"s":[[{"k":"parity","a":"con","b":"cha","n":12,"odd":1}],[{"k":"bite","n":5}],[{"k":"regen","v":1.5}],[{"k":"race","r":"不死","v":8}]],"i":"afk_ttmi_210","lv":79,"r":"不死","e":"none","z":"S"},"不滅的骷髏戰士":{"b":0,"s":[[{"k":"race","r":"不死","v":8}],[{"k":"parity","a":"con","b":"str","n":12,"odd":1}],[{"k":"killHeal","v":4}],[{"k":"magDr","v":5}]],"i":"afk_ttmi_211","lv":80,"r":"不死","e":"earth","z":"S"},"不滅的骷髏近衛兵":{"b":0,"s":[[{"k":"parity","a":"con","b":"str","n":12,"odd":1}],[{"k":"resist","c":20}],[{"k":"killHeal","v":4}],[{"k":"summon","v":5}]],"i":"afk_ttmi_212","lv":81,"r":"不死","e":"earth","z":"S"},"不滅的拉庫卡":{"b":1,"s":[[{"k":"eleDr","e":"water","v":16.6},{"k":"race","r":"不死","v":8.3}],[{"k":"ele","e":"wind","v":7}],[{"k":"bossLow","v":16.6}],[{"k":"dual","a":"fire","b":"water","v":5},{"k":"size","s":"S","v":8.3}]],"i":"afk_ttmi_213","lv":83,"r":"不死","e":"none","z":"S"},"不滅的骷髏騎士":{"b":0,"s":[[{"k":"parity","a":"wis","b":"str","n":12,"odd":1}],[{"k":"echo","c":4}],[{"k":"eleDr","e":"fire","v":5}],[{"k":"mpTick","v":8}]],"i":"afk_ttmi_214","lv":83,"r":"黑騎士","e":"none","z":"S"},"不滅的巫妖(支配)":{"b":1,"s":[[{"k":"eleDr","e":"earth","v":16.8},{"k":"race","r":"巫妖","v":8.4}],[{"k":"cast","sk":"闇黑波動","c":1}],[{"k":"bossDr","v":14.0},{"k":"castUp","sk":"闇黑波動","c":5}],[{"k":"counter","sk":"靈光箭","c":3},{"k":"summon","v":7},{"k":"castUp","sk":"闇黑波動","c":8}]],"i":"afk_ttmi_215","lv":84,"r":"巫妖","e":"none","z":"L"},"傲慢的阿西塔基奧":{"b":0,"s":[[{"k":"mpTick","v":8}],[{"k":"parity","a":"con","b":"int","n":12,"odd":1}],[{"k":"summon","v":6}],[{"k":"ele","e":"fire","v":6}]],"i":"afk_ttmi_216","lv":82,"r":"阿西塔基奧","e":"fire","z":"L"},"傲慢的思克巴女皇":{"b":0,"s":[[{"k":"parity","a":"int","b":"wis","n":12,"odd":1}],[{"k":"bite","n":5}],[{"k":"nextPhys","c":5}],[{"k":"ero","v":20}]],"i":"afk_ttmi_217","lv":83,"r":"思克巴","e":"none","z":"S"},"傲慢的利維坦":{"b":0,"s":[[{"k":"parity","a":"cha","b":"wis","n":12,"odd":0}],[{"k":"petHeal","c":5}],[{"k":"ero","v":20}],[{"k":"chase","c":4}]],"i":"afk_ttmi_218","lv":84,"r":"龍","e":"none","z":"L"},"傲慢的奧馬爾":{"b":1,"s":[[{"k":"physDr","v":5},{"k":"race","r":"亞人","v":8.4}],[{"k":"cast","sk":"單刀斬","c":1}],[{"k":"bossDr","v":14.0},{"k":"castUp","sk":"單刀斬","c":5}],[{"k":"counter","sk":"雙刀斬","c":3},{"k":"potion","v":16},{"k":"castUp","sk":"單刀斬","c":8}]],"i":"afk_ttmi_219","lv":84,"r":"亞人","e":"none","z":"L"},"傲慢的烏格奴斯":{"b":1,"s":[[{"k":"eleDr","e":"water","v":16.8},{"k":"race","r":"巫妖","v":8.4}],[{"k":"cast","sk":"闇黑波動","c":1}],[{"k":"boss","v":16.8},{"k":"castUp","sk":"闇黑波動","c":5}],[{"k":"counter","sk":"靈光箭","c":3},{"k":"bite","n":5},{"k":"castUp","sk":"闇黑波動","c":8}]],"i":"afk_ttmi_220","lv":84,"r":"巫妖","e":"none","z":"L"},"傲慢的阿斯摩太":{"b":0,"s":[[{"k":"vuln","t":"mg","v":5}],[{"k":"parity","a":"dex","b":"str","n":12,"odd":1}],[{"k":"recoil","v":25}],[{"k":"killHeal","v":4}]],"i":"afk_ttmi_221","lv":84,"r":"思克巴","e":"none","z":"S"},"潔尼斯女王":{"b":0,"s":[[{"k":"killMp","v":11}],[{"k":"parity","a":"dex","b":"cha","n":12,"odd":0}],[{"k":"petHeal","c":5}],[{"k":"size","s":"L","v":8}]],"i":"afk_ttmi_222","lv":83,"r":"惡魔","e":"none","z":"L"},"幻象眼魔":{"b":0,"s":[[{"k":"parity","a":"int","b":"con","n":12,"odd":0}],[{"k":"mpTick","v":8}],[{"k":"petHeal","c":5}],[{"k":"ele","e":"earth","v":6}]],"i":"afk_ttmi_223","lv":84,"r":"眼魔","e":"none","z":"S"},"吸血鬼":{"b":0,"s":[[{"k":"ele","e":"earth","v":5}],[{"k":"parity","a":"cha","b":"int","n":8,"odd":0}],[{"k":"regen","v":2.0}],[{"k":"cheat","cd":180}]],"i":"afk_ttmi_224","lv":85,"r":"吸血鬼","e":"earth","z":"S"},"殭屍王":{"b":0,"s":[[{"k":"petHeal","c":6}],[{"k":"parity","a":"str","b":"con","n":8,"odd":1}],[{"k":"killHeal","v":5}],[{"k":"boss","v":8}]],"i":"afk_ttmi_225","lv":86,"r":"殭屍","e":"none","z":"L"},"黑豹":{"b":0,"s":[[{"k":"parity","a":"dex","b":"cha","n":8,"odd":0}],[{"k":"nextPhys","c":6}],[{"k":"bite","n":5}],[{"k":"bossDr","v":6}]],"i":"afk_ttmi_226","lv":86,"r":"野獸","e":"none","z":"L"},"木乃伊王(支配)":{"b":0,"s":[[{"k":"echo","c":5}],[{"k":"parity","a":"str","b":"int","n":8,"odd":0}],[{"k":"mpTick","v":10}],[{"k":"recoil","v":30}]],"i":"afk_ttmi_227","lv":87,"r":"殭屍","e":"none","z":"L"},"艾莉絲(支配)":{"b":0,"s":[[{"k":"pet","v":8}],[{"k":"parity","a":"con","b":"wis","n":8,"odd":0}],[{"k":"ele","e":"water","v":6}],[{"k":"eleDr","e":"wind","v":5}]],"i":"afk_ttmi_228","lv":87,"r":"惡魔","e":"none","z":"L"},"騎士范德(支配)":{"b":0,"s":[[{"k":"parity","a":"dex","b":"int","n":8,"odd":0}],[{"k":"vuln","t":"ph","v":5}],[{"k":"eleDr","e":"earth","v":6}],[{"k":"shield","v":16}]],"i":"afk_ttmi_229","lv":88,"r":"亞人","e":"none","z":"L"},"巫妖":{"b":0,"s":[[{"k":"summon","v":5}],[{"k":"parity","a":"cha","b":"con","n":8,"odd":0}],[{"k":"shield","v":16}],[{"k":"race","r":"巫妖","v":7}]],"i":"afk_ttmi_230","lv":89,"r":"巫妖","e":"none","z":"L"},"烏格奴斯":{"b":0,"s":[[{"k":"pet","v":5}],[{"k":"parity","a":"int","b":"cha","n":8,"odd":0}],[{"k":"killHeal","v":5}],[{"k":"boss","v":8}]],"i":"afk_ttmi_231","lv":89,"r":"巫妖","e":"none","z":"L"},"邪惡的鐮刀死神(支配)":{"b":1,"s":[[{"k":"resist","c":25},{"k":"race","r":"死神","v":8.9}],[{"k":"cast","sk":"闇黑波動","c":1}],[{"k":"boss","v":17.8},{"k":"castUp","sk":"闇黑波動","c":5}],[{"k":"counter","sk":"鐮刀波動","c":3},{"k":"leech","v":0.8},{"k":"castUp","sk":"闇黑波動","c":8}]],"i":"afk_ttmi_232","lv":89,"r":"死神","e":"none","z":"L"},"反王肯恩":{"b":1,"s":[[{"k":"eleDr","e":"water","v":15.0},{"k":"race","r":"人形","v":7.5}],[{"k":"cast","sk":"劍氣斬","c":1}],[{"k":"bossDr","v":12.5},{"k":"castUp","sk":"劍氣斬","c":5}],[{"k":"dual","a":"fire","b":"water","v":5},{"k":"potion","v":10},{"k":"castUp","sk":"劍氣斬","c":8}]],"i":"afk_boss_kenrauhel","lv":75,"r":"人形","e":"none","z":"S"},"賽尼斯(首領)":{"b":1,"s":[[{"k":"eleDr","e":"fire","v":14.4},{"k":"race","r":"人形","v":7.2}],[{"k":"cast","sk":"流星雨","c":1}],[{"k":"bossDr","v":12.0},{"k":"castUp","sk":"流星雨","c":5}],[{"k":"counter","sk":"冰雪颶風","c":3},{"k":"bite","n":5},{"k":"castUp","sk":"流星雨","c":8}]],"i":"afk_boss_cerenis","lv":72,"r":"人形","e":"none","z":"S"},"幽靈船的海賊骷髏":{"b":0,"s":[[{"k":"parity","a":"cha","b":"con","n":12,"odd":1}],[{"k":"size","s":"M","v":6}],[{"k":"shield","v":14}],[{"k":"ero","v":20}]],"i":"afk_gs_skel","lv":65,"r":"不死","e":"water","z":"M"},"幽靈船的骷髏刀手":{"b":0,"s":[[{"k":"pet","v":6}],[{"k":"parity","a":"cha","b":"dex","n":12,"odd":0}],[{"k":"killHeal","v":4}],[{"k":"nextPhys","c":5}]],"i":"afk_gs_blade","lv":65,"r":"不死","e":"water","z":"M"},"船舶之墓的溺死者":{"b":0,"s":[[{"k":"summon","v":5}],[{"k":"parity","a":"dex","b":"cha","n":12,"odd":0}],[{"k":"leech","v":0.6}],[{"k":"ele","e":"water","v":6}]],"i":"afk_gs_zombie","lv":65,"r":"不死","e":"water","z":"M"},"邪惡的罪犯":{"b":0,"s":[[{"k":"parity","a":"wis","b":"dex","n":16,"odd":0}],[{"k":"ele","e":"wind","v":5}],[{"k":"dr","v":2}],[{"k":"regen","v":0.5}]],"i":"afk_nzm_r_evil","lv":28,"r":"強盜","e":"wind","z":"S"},"殘忍的罪犯":{"b":0,"s":[[{"k":"parity","a":"wis","b":"str","n":16,"odd":0}],[{"k":"lowDr","v":10}],[{"k":"potion","v":14}],[{"k":"summon","v":5}]],"i":"afk_nzm_r_cruel","lv":28,"r":"強盜","e":"wind","z":"S"},"暴力的罪犯":{"b":0,"s":[[{"k":"parity","a":"wis","b":"dex","n":16,"odd":0}],[{"k":"potion","v":16}],[{"k":"pet","v":8}],[{"k":"boss","v":8}]],"i":"afk_nzm_r_violent","lv":40,"r":"強盜","e":"wind","z":"S"},"飢餓的罪犯":{"b":0,"s":[[{"k":"parity","a":"str","b":"cha","n":16,"odd":0}],[{"k":"vuln","t":"earth","v":5}],[{"k":"mpTick","v":4}],[{"k":"dr","v":2}]],"i":"afk_nzm_r_hungry","lv":16,"r":"不死","e":"earth","z":"S"},"瘋狂仙人掌":{"b":0,"s":[[{"k":"killMp","v":5}],[{"k":"parity","a":"con","b":"int","n":16,"odd":1}],[{"k":"petHeal","c":3}],[{"k":"vuln","t":"mg","v":5}]],"i":"afk_nzm_p_cactus","lv":26,"r":"底比斯","e":"earth","z":"S"},"孢子人":{"b":0,"s":[[{"k":"petHeal","c":4}],[{"k":"parity","a":"wis","b":"dex","n":16,"odd":1}],[{"k":"boss","v":7}],[{"k":"resist","c":15}]],"i":"afk_nzm_p_spore","lv":30,"r":"蘑菇","e":"earth","z":"S"},"仙人掌狗":{"b":0,"s":[[{"k":"nextPhys","c":3}],[{"k":"parity","a":"dex","b":"str","n":16,"odd":1}],[{"k":"pet","v":6}],[{"k":"resist","c":10}]],"i":"afk_nzm_p_cactusdog","lv":6,"r":"動物","e":"earth","z":"S"},"甲蟲":{"b":0,"s":[[{"k":"parity","a":"dex","b":"cha","n":16,"odd":1}],[{"k":"echo","c":2}],[{"k":"physDr","v":3}],[{"k":"shield","v":12}]],"i":"afk_nzm_p_beetle","lv":29,"r":"底比斯","e":"earth","z":"S"},"毒蟲":{"b":0,"s":[[{"k":"echo","c":3}],[{"k":"parity","a":"dex","b":"int","n":16,"odd":1}],[{"k":"bossDr","v":4}],[{"k":"regen","v":1.0}]],"i":"afk_nzm_p_bug","lv":32,"r":"毒蠍","e":"earth","z":"L"},"翼蜘蛛":{"b":0,"s":[[{"k":"parity","a":"cha","b":"int","n":16,"odd":0}],[{"k":"magDr","v":4}],[{"k":"regen","v":1.0}],[{"k":"petHeal","c":4}]],"i":"afk_nzm_p_wingspider","lv":32,"r":"毒蠍","e":"earth","z":"L"},"鷹獅":{"b":0,"s":[[{"k":"vuln","t":"earth","v":5}],[{"k":"parity","a":"con","b":"cha","n":16,"odd":0}],[{"k":"bite","n":5}],[{"k":"ero","v":15}]],"i":"afk_nzm_p_hippogriff","lv":31,"r":"格利芬","e":"earth","z":"L"},"沙漠蜥蜴":{"b":0,"s":[[{"k":"parity","a":"dex","b":"str","n":16,"odd":0}],[{"k":"cheat","cd":240}],[{"k":"mpTick","v":6}],[{"k":"bite","n":5}]],"i":"afk_nzm_p_desertlizard","lv":36,"r":"邪惡蜥蜴","e":"earth","z":"L"},"沙鰭":{"b":0,"s":[[{"k":"shield","v":12}],[{"k":"parity","a":"con","b":"cha","n":16,"odd":0}],[{"k":"petHeal","c":4}],[{"k":"echo","c":3}]],"i":"afk_nzm_p_sandfin","lv":53,"r":"喀瑪","e":"earth","z":"S"},"劍齒虎":{"b":0,"s":[[{"k":"regen","v":1.0}],[{"k":"parity","a":"cha","b":"int","n":16,"odd":0}],[{"k":"bite","n":5}],[{"k":"chase","c":3}]],"i":"afk_nzm_p_sabertooth","lv":53,"r":"動物","e":"earth","z":"S"},"藍舌":{"b":0,"s":[[{"k":"potion","v":16}],[{"k":"parity","a":"con","b":"dex","n":16,"odd":1}],[{"k":"petHeal","c":4}],[{"k":"boss","v":8}]],"i":"afk_nzm_p_bluetongue","lv":48,"r":"邪惡蜥蜴","e":"earth","z":"L"},"岩石戰士":{"b":0,"s":[[{"k":"parity","a":"dex","b":"cha","n":12,"odd":0}],[{"k":"leech","v":0.6}],[{"k":"physDr","v":5}],[{"k":"bite","n":5}]],"i":"afk_nzm_p_rockwar","lv":68,"r":"高崙","e":"earth","z":"L"},"沙人":{"b":0,"s":[[{"k":"parity","a":"con","b":"str","n":16,"odd":1}],[{"k":"resist","c":15}],[{"k":"shield","v":16}],[{"k":"petHeal","c":4}]],"i":"afk_nzm_p_sandman","lv":41,"r":"底比斯","e":"earth","z":"L"},"岩石野獸":{"b":0,"s":[[{"k":"killHeal","v":3}],[{"k":"parity","a":"wis","b":"int","n":16,"odd":1}],[{"k":"magDr","v":4}],[{"k":"petHeal","c":4}]],"i":"afk_nzm_p_rockbeast","lv":50,"r":"高崙","e":"earth","z":"L"},"盜賊團戰士":{"b":0,"s":[[{"k":"parity","a":"con","b":"dex","n":16,"odd":0}],[{"k":"potion","v":14}],[{"k":"bite","n":5}],[{"k":"ele","e":"earth","v":6}]],"i":"afk_nzm_p_thief_war","lv":40,"r":"強盜","e":"earth","z":"S"},"盜賊團魔法師":{"b":0,"s":[[{"k":"parity","a":"wis","b":"cha","n":16,"odd":0}],[{"k":"vuln","t":"ph","v":5}],[{"k":"physDr","v":4}],[{"k":"regen","v":1.0}]],"i":"afk_nzm_p_thief_mage","lv":44,"r":"長老","e":"earth","z":"S"},"盜賊團弓手":{"b":0,"s":[[{"k":"leech","v":0.4}],[{"k":"parity","a":"str","b":"int","n":16,"odd":1}],[{"k":"pet","v":6}],[{"k":"melee","v":5}]],"i":"afk_nzm_p_thief_bow","lv":40,"r":"強盜","e":"earth","z":"S"},"佩特拉大地魔像":{"b":0,"s":[[{"k":"summon","v":6}],[{"k":"parity","a":"cha","b":"int","n":12,"odd":1}],[{"k":"dr","v":4}],[{"k":"chase","c":4}]],"i":"afk_nzm_p_earthgolem","lv":68,"r":"高崙","e":"earth","z":"L"},"佩特拉魔像":{"b":0,"s":[[{"k":"shield","v":12}],[{"k":"parity","a":"dex","b":"cha","n":12,"odd":1}],[{"k":"cheat","cd":210}],[{"k":"bite","n":5}]],"i":"afk_nzm_p_golem","lv":68,"r":"高崙","e":"earth","z":"L"},"佩特拉守護者":{"b":0,"s":[[{"k":"parity","a":"cha","b":"str","n":12,"odd":0}],[{"k":"regen","v":1.5}],[{"k":"bossDr","v":5}],[{"k":"pet","v":8}]],"i":"afk_nzm_p_guardian","lv":68,"r":"高崙","e":"earth","z":"L"}};

}catch(e){try{console.error("[pack] afk-tagcard-data.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
