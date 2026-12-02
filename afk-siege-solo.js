var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* ============================================================================
 * afk-siege-solo.js — 單人攻城／單人守城「一夫萬敵」（只開給測試裝置；Ping 12-01 提出，未上線）
 *
 * 一個人（傭兵這場不出戰）上場。兩種玩法：
 * 【攻城】城外打進城
 *   1 箭陣突進：城牆上的妖精箭陣齊射（扣最大 HP 的百分比、無視減傷）＋重硬直；擊倒 30 名守軍。
 *   2 破門：城門要打壞（城門不還手），箭陣照射，旁邊有守軍；守軍法師施放「相消術」。
 *   3 守門將：一對一，守門將每 4 秒重擊＋重硬直；城牆上殘存的弓手照樣放箭（間隔較長）。
 *   4 車輪戰：守城精英一個接一個上，撐過 10 名＝攻城成功。
 * 【守城】守住自己的城門
 *   1 城門防衛：敵軍不斷衝門，活著的敵人每秒削城門耐久；你的箭塔每 3 秒射全場；擋下 40 名。
 *   2 衝車：攻城衝車每 2 秒重撞城門，要在城門倒下前打爛它。
 *   3 敵軍將領：一對一，將領重擊＋重硬直。
 *   4 車輪戰：敵軍精英一個接一個上，撐過 10 名＝守城成功。城門耐久歸零＝失守。
 * 壓力（兩種玩法共用）：
 *   ‧受到的治療 −50%（藥水、治療魔法、技能回血都算）；治癒藥水每秒最多喝一次，藥效分 1 秒慢慢回（一口氣喝幾罐、回復量加成照算）；
 *     吸血、自然回復、遺物回血加起來每秒最多回最大 HP 20%。
 *   ‧壓力會自動調整：你的 HP 長時間高於 40% 就越打越痛，低於 22% 就放緩，讓 HP 壓在 30% 上下，
 *     要靠符文石、卡牌特效、一口氣多喝幾罐、加強喝水回復量撐過去。
 *   ‧相消術：消掉加速、勇水、藍水、慎水、精靈餅乾等增益、封住魔法 2 秒，並且 3 秒內不能喝治癒藥水；
 *     身上有「魔法屏障」時改成擋掉這一次相消術（屏障消失）。
 * 重硬直與「霸體」：被箭陣打中僵直 0.6 秒、被重擊打中 1.2 秒（攻擊、施法延後）；
 *   每次重硬直累積 25 點，滿 100 進入「霸體」3 秒，這段時間不會再被打斷。
 *   12-01 Ping「僵直看不出來」：被打僵直的瞬間角色往後退半格、身上閃白，頭上冒「僵直！」和暈眩星星；
 *   進入霸體時身上金色外框、頭上顯示「霸體」3 秒。
 * 獎勵：攻城成功每週一次，守城戰獎勵的一半。守城版目前是練習，沒有獎勵（每週守城戰另有自己的獎勵）。
 * ========================================================================== */
(function () {
  'use strict';var __pi=__P.e(18308);try{
  var W = window, MAP = 'afk_siege_solo';
  if (W.__afkSiegeSolo) return;
  var P = function () {var __pi=__P.e(18198);try{ return (typeof player !== 'undefined' && player && player.cls) ? player : null; }finally{__P.x(__pi)}};
  var S = function () {var __pi=__P.e(18199);try{ return (typeof state !== 'undefined' && state) ? state : {}; }finally{__P.x(__pi)}};
  var tk = function () { return S().ticks || 0; };
  var tester = function () { return true; };   // 12-02 Ping：正式推出給所有玩家（一律一個人上場）
  var CFG = {
    volleyEvery: 30, volleyEveryDuel: 45, volleyPct: 0.04, volleyStagger: 6,
    cancelEvery: 120, cancelSilence: 20, potSeal: 30,
    heavyStagger: 12, poisePer: 25, poiseImmune: 30,
    guardGoal: 30, defGoal: 40, guardSlots: 3, generalK: 1.2,
    ttkGuard: 4, ttkGate: 45, ttkGeneral: 35, ttkElite: 26, ttkRam: 30,
    guardHitPct: 0.025, eliteHitPct: 0.05, heavyEvery: 40, heavyPct: 0.08,
    wheelFrom: 0.8, wheelStep: 0.12, wheelGoal: 10, wheelGap: 20,
    healCut: 0.5, hpTarget: 0.30, hpHigh: 0.36, hpLow: 0.24, healCapTick: 0.02, drain0: 0.002, dmUp: 1.12, dmDown: 0.85, dmMin: 0.05, dmMax: 60, burstMax: 2.5, potGap: 10, burstFloor: 0.2,
    gateMax: 1000, gateHitPerSec: 2, ramHit: 35, ramEvery: 20, towerEvery: 30, towerPct: 0.18,
    // ── 士氣戰（12-01 Ping 定案；跟原本四關流程並存，進場自己選）──
    mCap: 18000,                         // 最長 30 分鐘（tick）
    mDef0: 30, mDefWin: 80, mDefEvery: 100,   // 守城：開場 30，每撐 10 秒 +1（倒下時不漲），到 80 守住
    mAtk0: 100, mAtkEvery: 300, mKill: 2, mArch: 5,   // 攻城：對方開場 100，每 30 秒 −1、殺一人 −2、殺一名箭陣妖精 −5，打到 0 攻下
    mOpenAtk: 5, mOpenDef: 30, mOpenT: 150,   // 攻城打倒 5 人／守城打倒 30 人 → 開門 15 秒衝進去（衝出去）砍箭陣
    mGateDown: 150, mGateUp: 350, mGateHit: 0.7, mDownT: 50,   // 守城城門：你倒下時每 15 秒 −1%、站著時每 35 秒 +1%（12-01 Ping：只要沒倒下就不該打到城門）
    mCancelEvery: 80,   // 士氣戰：敵方法師每 8 秒對你施放一次相消術（12-01 Ping：要一直被相消術）
    mTtkAtk: 30, mTtkDef: 8,   // 倒下 5 秒原地爬起；守軍目標擊倒時間（秒）
    // ── 士氣戰難度（12-02 Ping：跟守城戰一樣會動態調整，有上下限，可強可弱）──
    //   等級（帳號共用，攻城、守城分開）：贏 +1、輸 −1（中途離開不算），Lv −3～+5。
    //   每 +1 級：守軍 HP +30%、傷害 +5%；每 −1 級：守軍 HP −15%、傷害 −8%。
    //   場內即時調整也有上下限：守軍 HP 在開場的 0.4～4 倍之間；持續壓制最多 ×20。
    lvMin: -3, lvMax: 5, lvHpUp: 0.3, lvHpDown: 0.15, lvDmgUp: 0.05, lvDmgDown: 0.08, gHpLo: 0.4, gHpHi: 4, dmMaxMor: 20
  };
  var LVKEY = 'afk_siege_solo_lv_v1';
  var lvGet = function (mode) {var __pi=__P.e(18200);try{ try { var o = JSON.parse(localStorage.getItem(LVKEY) || '{}'); var v = Number(o[mode]) || 0; return Math.max(CFG.lvMin, Math.min(CFG.lvMax, Math.round(v))); } catch (e) { return 0; } }finally{__P.x(__pi)}};
  var lvSet = function (mode, v) {var __pi=__P.e(18201);try{ try { var o = JSON.parse(localStorage.getItem(LVKEY) || '{}'); o[mode] = Math.max(CFG.lvMin, Math.min(CFG.lvMax, v)); localStorage.setItem(LVKEY, JSON.stringify(o)); } catch (e) {} }finally{__P.x(__pi)}};
  var lvMul = function (lv) {var __pi=__P.e(18202);try{ return lv >= 0 ? { h: 1 + CFG.lvHpUp * lv, d: 1 + CFG.lvDmgUp * lv } : { h: 1 + CFG.lvHpDown * lv, d: 1 + CFG.lvDmgDown * lv }; }finally{__P.x(__pi)}};
  var lvName = function (mode) {var __pi=__P.e(18203);try{ return (mode === 'def' ? '守城' : '攻城') + '難度 Lv ' + lvGet(mode) + '（' + CFG.lvMin + '～' + CFG.lvMax + '）'; }finally{__P.x(__pi)}};
  var ttkG = function () {var __pi=__P.e(18204);try{ return run && run.mor ? (run.mode === 'def' ? CFG.mTtkDef : CFG.mTtkAtk) : CFG.ttkGuard; }finally{__P.x(__pi)}};
  var STAGE = { atk: ['箭陣突進', '破門', '守門將', '車輪戰'], def: ['城門防衛', '衝車', '敵軍將領', '車輪戰'] };
  DB.maps[MAP] = [];
  W.__afkNoOfflineMaps = (W.__afkNoOfflineMaps || []).concat([MAP]);
  // 自由模式地形：用肯特城外的真實地圖（城牆、城門、柵欄、旗幟，跟原版攻城戰同一塊地）。
  //   地形表是第一次進戰場時才建的；這支檔案比地形表先載入，所以等它出現再掛上。
  var ssAreas = null;
  var ssTerrain = function (mode) {var __pi=__P.e(18205);try{
    try { if (ssAreas) { var a = ssAreas.siege_v2_kent_outer || ssAreas.kent_outer || ssAreas.afk_siege2_def; if (a) ssAreas[MAP] = a; } } catch (e) {}
  }finally{__P.x(__pi)}};
  (function hookAtlas(n) {var __pi=__P.e(18207);try{
    var TA = W.GiranTerrainAtlas;
    if (TA && typeof TA.expand === 'function') {
      if (TA.__ssHook) return;
      var oExpand = TA.expand; TA.__ssHook = true;
      TA.expand = function () {var __pi=__P.e(18206);try{ var r = oExpand.apply(this, arguments); try { ssAreas = r && r.areas; ssTerrain(run ? run.mode : 'atk'); } catch (e) {} return r; }finally{__P.x(__pi)}};
      return;
    }
    if (n < 300) setTimeout(function () { hookAtlas(n + 1); }, 200);   // 12-02 效能：25 毫秒輪詢改 0.2 秒
  }finally{__P.x(__pi)}})(0);
  try { if (typeof SANCTUARY_MAP_NAMES !== 'undefined') SANCTUARY_MAP_NAMES[MAP] = '一夫萬敵・攻城外門'; } catch (e) {}
  try { if (typeof MAP_DESC !== 'undefined') MAP_DESC[MAP] = '一個人攻城或守城：頂著箭陣與相消術，擊敗守門將或敵軍將領，再撐過車輪戰。'; } catch (e) {}
  var BG = { atk: 'assets/area/siege-v2/肯特城門HD.png', def: 'assets/area/siege-v2/肯特城內HD.png' };

  var run = null;
  var log = function (h) {var __pi=__P.e(18208);try{ try { if (!S().ff && typeof logSys === 'function') logSys('<span style="color:#fca5a5">' + h + '</span>'); } catch (e) {} }finally{__P.x(__pi)}};
  var clog = function (h) {var __pi=__P.e(18209);try{ try { if (!S().ff && typeof logCombat === 'function') logCombat(h, 'enemy'); } catch (e) {} }finally{__P.x(__pi)}};

  var panel = function () {var __pi=__P.e(18210);try{
    var p = P(), d = (p && p.d) || {};
    return { lv: p.lv || 1, hp: p.mhp || 1000, hit: Math.max(Number(d.meleeHit) || 0, Number(d.rangedHit) || 0) };
  }finally{__P.x(__pi)}};
  var STRIP = ['trollPlayer', 'scale', 'mag', 'mag2', 'mag3', 'mag4', 'mag5', 'regenFix', 'onHitPoison', 'magicMelee', 'doubleDestroy', 'wild', 'drops', 'drop', 'card', 'cards'];
  var mk = function (tpl, o) {var __pi=__P.e(18211);try{
    var b = DB.mobs[tpl] || DB.mobs.troll_knight, m = JSON.parse(JSON.stringify(b));
    STRIP.forEach(function (k) { delete m[k]; });
    m.exp = 0; m.goldMin = 0; m.goldMax = 0; m.noGold = true; m.regenHp = 0; m.noCharm = true; m.beh = '主動'; m.boss = false;
    Object.assign(m, o || {}); m.curHp = m.hp; m._ss = true; m._ssBornT = tk(); m._ssHp0 = m.hp;
    // 自由模式的人物圖照原本的怪物名找（名字前面加了「攻城軍・」會找不到圖，變成問號）
    try { if (!m._giranArt && b.n && typeof ANIM_MANIFEST !== 'undefined' && ANIM_MANIFEST['assets/anim/' + b.n]) m._giranArt = b.n; } catch (e) {}
    return m;
  }finally{__P.x(__pi)}};
  var place = function (idx, m) {var __pi=__P.e(18212);try{
    var seq = 0; try { seq = (0, eval)('++_mobBornSeq'); } catch (e) {}
    Object.assign(m, { uid: uid(), _born: seq, _bornMs: Date.now(), _magCd: {}, justHit: false, st: newMobStatus() });
    // 自由模式：照肯特城門的站位冒出來（攻城＝堵在門前、城門就在門口；守城＝從南邊空地衝上來）
    try {
      var SC = W.__afkSiegeCrowd;
      if (SC && SC.spawnCell && W.GiranCombat && GiranCombat.field && run) {
        var c = m._ssKind === 'gate' ? (SC.gateCell ? SC.gateCell() : [33151, 32807]) : SC.spawnCell(run.mode);
        m._giranSpawn = { cell: c, home: c };
      }
    } catch (e) {}
    mapState.mobs[idx] = m; return m;
  }finally{__P.x(__pi)}};
  var FODDER = ['de_gate_soldier', 'de_gate_spear', 'de_gate_patrol', 'de_gate_xbow', 'de_gate_apprentice'];
  var fodder = function () {var __pi=__P.e(18213);try{
    var pn = run.pn, k = 1 + 0.02 * run.kills;
    var tpl = FODDER[Math.floor(Math.random() * FODDER.length)];
    var hit = Math.max(1, Math.round(pn.hp * CFG.guardHitPct * k * run.pm * (run.lvD || 1)));
    return mk(tpl, { n: (run.mode === 'def' ? '攻城軍・' : '') + ((DB.mobs[tpl] || {}).n || '守軍'), lv: pn.lv, hp: Math.max(50, Math.round(run.gHp * k)), dmg: [1, Math.max(1, Math.round(hit * 0.4))], db: hit,
      hit: Math.round(pn.hit + pn.lv * 2), ac: 0, er: 0, mr: 0, atkSpd: 1.6, _ssKind: 'guard', _ssMage: tpl === 'de_gate_apprentice' });
  }finally{__P.x(__pi)}};
  var gate = function () {var __pi=__P.e(18214);try{
    return mk(DB.mobs.siege_gate ? 'siege_gate' : 'troll_knight', { n: '城門', lv: run.pn.lv, hp: Math.max(100, Math.round(run.gHp * CFG.ttkGate / CFG.ttkGuard * 20)), dmg: [0, 0], db: 0, hit: 0, ac: 0, er: 0, mr: 0,
      atkSpd: 99, beh: '被動', _ssKind: 'gate', noMove: true });
  }finally{__P.x(__pi)}};
  var ram = function () {var __pi=__P.e(18215);try{
    return mk(DB.mobs.siege_gate ? 'siege_gate' : 'troll_knight', { n: '攻城衝車', lv: run.pn.lv, hp: Math.max(100, Math.round(run.gHp * CFG.ttkRam / CFG.ttkGuard * 20)), dmg: [0, 0], db: 0, hit: 0, ac: 0, er: 0, mr: 0,
      atkSpd: 99, beh: '被動', _ssKind: 'ram', noMove: true });
  }finally{__P.x(__pi)}};
  var CLS = ['knight', 'royal', 'elf', 'mage', 'dark', 'dragon', 'illusion', 'warrior'];
  var CLS_N = { knight: '騎士', royal: '王族', elf: '妖精', mage: '法師', dark: '黑暗妖精', dragon: '龍騎士', illusion: '幻術士', warrior: '戰士' };
  var elite = function (k, name, kind, cls) {var __pi=__P.e(18216);try{
    var pn = panel(); cls = cls || CLS[Math.floor(Math.random() * CLS.length)];
    var e = Math.max(1, Math.round(pn.hp * CFG.eliteHitPct * k * run.pm * (run.lvD || 1)));
    var ttk = kind === 'general' ? CFG.ttkGeneral : CFG.ttkElite;
    return mk('troll_' + cls, { n: name || ((run.mode === 'def' ? '攻城精英・' : '守城精英・') + CLS_N[cls]), lv: pn.lv, hp: Math.max(100, Math.round(run.gHp * ttk / CFG.ttkGuard * k * run.eAdj * (run.eCal ? 1 : 20))),
      dmg: [1, Math.max(1, Math.round(e * 0.4))], db: e, hit: Math.round(pn.hit + pn.lv * 3), ac: 0,
      er: 0, mr: 0, dr: 0, atkSpd: 1.2, _ssKind: kind || 'elite', _ssK: k, _ssBig: !run.eCal, boss: kind === 'general' });
  }finally{__P.x(__pi)}};

  // ── 重硬直與不動（攻城、守城用；一般地圖的頭目重擊在檔案最下面）──
  var poise = { v: 0, until: 0 };
  var stagger = function (t) {var __pi=__P.e(18217);try{
    var s = S(), p = P(); if (!p || p.dead) return false;
    if (poise.until > tk()) return false;
    s.pDmgTick = (Number(s.pDmgTick) || 0) - t;
    s.pOffDmgTick = (Number(s.pOffDmgTick) || 0) - t;
    if (p.cds) p.cds.atkSk = Math.max(0, Number(p.cds.atkSk) || 0) + t;
    if (run) run.staggers++;
    poise.v += CFG.poisePer;
    var imm = false;
    if (poise.v >= 100) { poise.v = 0; poise.until = tk() + CFG.poiseImmune; imm = true; if (run) run.immunes++; log('【霸體】撐住了！3 秒內不會再被打斷。'); }
    stunFx(t, imm);
    return true;
  }finally{__P.x(__pi)}};
  // ── 僵直、霸體的畫面（自由模式的戰場上才有；快轉時不畫）──
  var fxCss = function () {var __pi=__P.e(18218);try{
    if (document.getElementById('afk-ss-stun-css')) return;
    var st = document.createElement('style'); st.id = 'afk-ss-stun-css';
    st.textContent = '.ss-stun{position:absolute;left:0;top:0;z-index:70;pointer-events:none;text-align:center;width:80px;font:900 15px/1.1 sans-serif;color:#fff;text-shadow:0 0 3px #000,0 0 6px #ef4444,1px 1px 0 #000}'
      + '.ss-stun .st{display:block;font-size:13px;color:#fde047;letter-spacing:6px;animation:ssStar .5s linear infinite}'
      + '.ss-stun.poise{color:#fde68a;font-size:16px;text-shadow:0 0 3px #000,0 0 8px #f59e0b,1px 1px 0 #000}'
      + '@keyframes ssStar{0%{transform:translateX(-4px)}50%{transform:translateX(4px)}100%{transform:translateX(-4px)}}'
      + '#player-morph-sprite.ss-poise{filter:drop-shadow(0 0 2px #facc15) drop-shadow(0 0 4px #f59e0b) drop-shadow(0 0 7px #fbbf24) !important}'
      + '#player-morph-sprite.ss-flash{filter:brightness(3) saturate(0) !important}';
    document.head.appendChild(st);
  }finally{__P.x(__pi)}};
  var fxLabels = [], fxRaf = 0, knock = null;
  // 往後退半格：自己逐格改 margin（遊戲把 Element.animate 關掉了，不能用）
  var knockStep = function (t) {var __pi=__P.e(18219);try{
    if (!knock) return;
    var el = document.getElementById('player-morph-sprite'), k = (t - knock.t0) / knock.ms;
    if (!el || k >= 1) { if (el) { el.style.marginLeft = ''; el.style.marginBottom = ''; } knock = null; return; }
    var a = k < 0.2 ? k / 0.2 : k < 0.75 ? 1 : 1 - (k - 0.75) / 0.25;
    el.style.marginLeft = (knock.dx * a).toFixed(1) + 'px'; el.style.marginBottom = (knock.dy * a).toFixed(1) + 'px';
  }finally{__P.x(__pi)}};
  var fxTrack = function () {var __pi=__P.e(18220);try{
    fxRaf = 0;
    var f = W.GiranCombat && GiranCombat.field, L = f && f.point && f.point(P()), t = performance.now();
    knockStep(t);
    for (var i = fxLabels.length - 1; i >= 0; i--) {
      var o = fxLabels[i];
      if (t >= o.end || !L) { o.el.remove(); fxLabels.splice(i, 1); continue; }
      try { var q = f.terrain.project(L.fx != null ? L.fx : L.x, L.fy != null ? L.fy : L.y); o.el.style.translate = Math.round(q[0] - 40) + 'px ' + Math.round(q[1] - o.up) + 'px'; } catch (e) {}
    }
    if (fxLabels.length || knock) fxRaf = setTimeout(fxTrack, 33);   // 只在特效期間跑；不用 rAF（省電模式下 rAF 會被壓到每秒一兩次）
  }finally{__P.x(__pi)}};
  var fxLabel = function (html, cls, ms, up) {var __pi=__P.e(18221);try{
    var bv = document.getElementById('battle-view'); if (!bv) return;
    fxLabels.forEach(function (o) { if (o.cls === cls) o.end = 0; });   // 同一種只留最新的
    var el = document.createElement('div'); el.className = 'ss-stun ' + cls; el.innerHTML = html; bv.appendChild(el);
    fxLabels.push({ el: el, cls: cls, end: performance.now() + ms, up: up });
    if (!fxRaf) fxRaf = setTimeout(fxTrack, 0);
  }finally{__P.x(__pi)}};
  var poiseTimer = 0;
  var stunFx = function (t, imm) {var __pi=__P.e(18224);try{
    try {
      if (S().ff || !run) return;
      var f = W.GiranCombat && GiranCombat.field, el = document.getElementById('player-morph-sprite');
      if (!f || !el) return;
      fxCss();
      var ms = t * 100, dir = run.mode === 'def' ? -1 : 1;   // 攻城：箭從城牆（北邊）來 → 往南退；守城反過來
      // 往後退半格（等角地圖半格＝右 12、下 6 像素）再站回來
      knock = { t0: performance.now(), ms: ms + 150, dx: 12 * dir, dy: -6 * dir };
      // 閃白
      el.classList.add('ss-flash'); setTimeout(function () {var __pi=__P.e(18222);try{ try { el.classList.remove('ss-flash'); } catch (e) {} }finally{__P.x(__pi)}}, 220);
      fxLabel('僵直！<span class="st">★★★</span>', 'stun', ms + 150, 150);
      if (imm) {
        el.classList.add('ss-poise'); clearTimeout(poiseTimer);
        poiseTimer = setTimeout(function () {var __pi=__P.e(18223);try{ try { el.classList.remove('ss-poise'); } catch (e) {} }finally{__P.x(__pi)}}, CFG.poiseImmune * 100);
        fxLabel('霸體', 'poise', CFG.poiseImmune * 100, 178);
      }
    } catch (e) {}
  }finally{__P.x(__pi)}};
  var flash = function (c) {var __pi=__P.e(18225);try{ try { if (S().ff) return; var bv = document.getElementById('battle-view'); if (bv && bv.animate) bv.animate([{ boxShadow: 'inset 0 0 60px ' + c }, { boxShadow: 'inset 0 0 0 transparent' }], { duration: 350 }); } catch (e) {} }finally{__P.x(__pi)}};
  var hurt = function (pct, tag, color, st) {var __pi=__P.e(18226);try{
    var p = P(); if (!p || p.dead) return 0;
    if (p.hp < (p.mhp || 1) * CFG.burstFloor) pct *= 0.4;   // 快倒的時候箭雨、重擊打輕一點（還是會痛）
    var dmg = Math.max(1, Math.floor((p.mhp || 1) * pct * Math.min(CFG.burstMax, run.pm) * (run.lvD || 1)));
    p.hp -= dmg; run.taken += dmg;
    var s = st ? stagger(st) : false; flash(color);
    if (p.hp <= 0 && typeof killPlayer === 'function') killPlayer();
    return { dmg: dmg, st: s };
  }finally{__P.x(__pi)}};
  var volley = function () {var __pi=__P.e(18227);try{
    var vm = 1; try { if (W.__afkSiegeCrowd && W.__afkSiegeCrowd.volleyMult) vm = W.__afkSiegeCrowd.volleyMult(); } catch (e) {}   // 自由模式：箭陣人越少箭雨越輕
    var r = hurt(CFG.volleyPct * vm, 'volley', 'rgba(250,204,21,.55)', CFG.volleyStagger); if (!r) return;
    run.volleys++;
    if (run.volleys % 5 === 1) clog('<span class="text-amber-300 font-bold">' + (run.mode === 'def' ? '【攻城弩】' : '【妖精箭陣】') + '</span>箭雨落下，你受到 ' + r.dmg + ' 點傷害' + (r.st ? '，動作被打斷' : '') + '。');
  }finally{__P.x(__pi)}};
  var heavy = function (m) {var __pi=__P.e(18228);try{
    var r = hurt(CFG.heavyPct * (m._ssK || 1), 'heavy', 'rgba(239,68,68,.55)', CFG.heavyStagger); if (!r) return;
    run.heavies++;
    if (run.heavies % 3 === 1) clog('<span class="text-red-400 font-bold">【重擊】</span>' + m.n + ' 一記重擊打在你身上：' + r.dmg + ' 點' + (r.st ? '，被打得踉蹌' : '') + '。');
  }finally{__P.x(__pi)}};
  // ── 相消術 ──
  var BUFFS = ['haste', 'brave', 'blue', 'cautious', 'elfcookie', 'wafer', 'holyWalk', 'bloodlust'];
  var BARRIER = ['sk_counter_barrier', 'counterBarrier', 'counter_barrier'];
  var cancel = function () {var __pi=__P.e(18229);try{
    var p = P(); if (!p || p.dead || !p.buffs) return;
    run.cancels++;
    try { if (!S().ff && W.__afkSiegeCrowd && W.__afkSiegeCrowd.spellAtPlayer) W.__afkSiegeCrowd.spellAtPlayer('cancel'); } catch (e) {}
    var bk = BARRIER.find(function (k) { return (p.buffs[k] || 0) > 0; });
    if (bk) { p.buffs[bk] = 0; run.blocked++; try { recomputeStats(); } catch (e) {} clog('<span class="font-bold" style="color:#c4b5fd">【相消術】</span>被你的魔法屏障擋下了（屏障消失）。'); return; }
    var gone = BUFFS.filter(function (k) { return (p.buffs[k] || 0) > 0; });
    gone.forEach(function (k) { p.buffs[k] = 0; });
    try { if (p.statuses) p.statuses.magicseal = Math.max(p.statuses.magicseal || 0, CFG.cancelSilence); } catch (e) {}
    run.potSealUntil = tk() + CFG.potSeal;
    try { recomputeStats(); } catch (e) {}
    flash('rgba(167,139,250,.6)');
    clog('<span class="font-bold" style="color:#c4b5fd">【相消術】</span>敵方法師解除了你身上的增益' + (gone.length ? '（' + gone.length + ' 種）' : '') + '，封住魔法 2 秒，3 秒內不能喝治癒藥水。');
  }finally{__P.x(__pi)}};
  // ── 治療 −50%、藥水封鎖 ──
  var HEAL_POT = function (id) {var __pi=__P.e(18230);try{ return !!id && (id.indexOf('potion_heal') >= 0 || id === 'potion_strong' || id === 'potion_ult'); }finally{__P.x(__pi)}};
  if (typeof W.useItem === 'function') {
    var oUse = W.useItem;
    W.useItem = function (u) {var __pi=__P.e(18231);try{
      var p = P();
      if (!run || !p || mapState.current !== MAP) return oUse.apply(this, arguments);
      var it = (p.inv || []).find(function (x) { return x && x.uid === u; });
      if (!it || !HEAL_POT(it.id)) return oUse.apply(this, arguments);
      if (run.potSealUntil > tk() || tk() - (run.lastPot || -99) < CFG.potGap) return false;
      run.lastPot = tk();
      var h0 = p.hp, r = oUse.apply(this, arguments);
      try { var g = p.hp - h0; if (g > 0) { var cut = Math.floor(g * CFG.healCut); p.hp = h0; run.healCut += cut; run.hot += g - cut; run.hotStep = run.hot / 10; } run.pots++; } catch (e) {}   // 箭雨中藥效分 1 秒慢慢回
      return r;
    }finally{__P.x(__pi)}};
    try { (0, eval)('useItem = window.useItem'); } catch (e) {}
  }
  var CC = W.LineageClassCombat;
  if (CC && typeof CC.event === 'function') {
    var oEv = CC.event;
    CC.event = function (name, c) {var __pi=__P.e(18232);try{
      if (run && name === 'beforeHeal' && c && mapState.current === MAP) { var who = c.recipient || c.target || c.actor; if (who === P() && c.amount > 0) { var cut = c.amount * CFG.healCut; c.amount -= cut; run.healCut += cut; } }
      return oEv.apply(this, arguments);
    }finally{__P.x(__pi)}};
  }
  if (W.AFK_RELIC_RUNTIME && W.AFK_RELIC_RUNTIME.api && typeof W.AFK_RELIC_RUNTIME.api.heal === 'function') {
    var RA = W.AFK_RELIC_RUNTIME.api, oHeal = RA.heal;
    RA.heal = function (target, amount) {var __pi=__P.e(18233);try{ if (run && target === P() && amount > 0 && mapState.current === MAP) { arguments[1] = amount * (1 - CFG.healCut); run.healCut += amount * CFG.healCut; } return oHeal.apply(this, arguments); }finally{__P.x(__pi)}};
  }

  // ── 傭兵這場不出戰（每週守城戰的單人版也用這個）──
  var bench = function () {var __pi=__P.e(18235);try{ var p = P(); if (!p) return; (p.allies || []).forEach(function (a) {var __pi=__P.e(18234);try{ if (!a || a._ssBench) return; a._ssBench = 1; a._downed = true; a.curHp = 0; a._reviveCd = 99999; }finally{__P.x(__pi)}}); }finally{__P.x(__pi)}};
  // 12-02 Ping：場上不要出現被收起來的傭兵（躺著的屍體、點到會跳隊伍介面）——士氣戰進行中，收起來的傭兵不算在隊伍畫面與戰場裡
  (function hidePV() {var __pi=__P.e(18239);try{
    var PV = W.GiranPartyView; if (!PV) { setTimeout(hidePV, 500); return; }
    if (PV.__ssHide) return; PV.__ssHide = 1;
    var on = function () { return !!(run && run.mor); };
    var keep = function (a) { return !(a && a._ssBench); };
    ['combatAllies', 'visibleAllies'].forEach(function (k) {var __pi=__P.e(18237);try{
      var o = PV[k]; if (typeof o !== 'function') return;
      PV[k] = function () {var __pi=__P.e(18236);try{ var r = o.apply(this, arguments); return on() && Array.isArray(r) ? r.filter(keep) : r; }finally{__P.x(__pi)}};
    }finally{__P.x(__pi)}});
    var os = PV.shows; if (typeof os === 'function') PV.shows = function (who) {var __pi=__P.e(18238);try{ if (on() && who && who._ssBench) return false; return os.apply(this, arguments); }finally{__P.x(__pi)}};
  }finally{__P.x(__pi)}})();
  var unbench = function () {var __pi=__P.e(18241);try{ var p = P(); if (!p) return; (p.allies || []).forEach(function (a) {var __pi=__P.e(18240);try{ if (!a || !a._ssBench) return; a._downed = false; a.curHp = a.mhp; a._reviveCd = 0; a.statuses = {}; delete a._ssBench; }finally{__P.x(__pi)}}); }finally{__P.x(__pi)}};
  var keepBench = function () {var __pi=__P.e(18243);try{ var p = P(); if (!p) return; (p.allies || []).forEach(function (a) {var __pi=__P.e(18242);try{ if (a && a._ssBench && !a._downed) { a._downed = true; a.curHp = 0; a._reviveCd = 99999; } }finally{__P.x(__pi)}}); }finally{__P.x(__pi)}};
  if (typeof W.tryAutoReviveMercScroll === 'function') {
    var oTAR = W.tryAutoReviveMercScroll;
    W.tryAutoReviveMercScroll = function (a) {var __pi=__P.e(18244);try{ if (a && a._ssBench) return false; return oTAR.apply(this, arguments); }finally{__P.x(__pi)}};
  }

  // ── 進出地圖 ──
  var showBattle = function () {var __pi=__P.e(18245);try{
    if (S().ff) return;
    try {
      var tv = document.getElementById('town-view'), mp = tv.parentElement;
      document.getElementById('battle-view').classList.remove('hidden');
      document.getElementById('combat-log-panel').classList.remove('hidden');
      tv.classList.add('hidden'); tv.classList.remove('flex'); mp.classList.remove('flex-1', 'overflow-hidden');
    } catch (e) {}
  }finally{__P.x(__pi)}};
  var busy = function () {var __pi=__P.e(18246);try{
    var p = P(); if (!p) return '請先進入遊戲。';
    if (p.dead) return '倒下的狀態不能進場。';
    var s = S(); if (run) return '你已經在戰場上了。';
    if (s.riftRun || s.dreamStar || s.prideClimb || s.oblivion || s.antharas || s._afkFinal || s.pvpDuel) return '正在進行副本或挑戰，先結束再說。';
    if (p.siege && p.siege.active) return '攻城戰進行中。';
    try { if (W.__afkSiege2 && W.__afkSiege2.run && W.__afkSiege2.run()) return '守城戰進行中。'; } catch (e) {}
    return '';
  }finally{__P.x(__pi)}};
  var start = function (mode) {var __pi=__P.e(18247);try{
    var mor = true;   // 12-01 Ping：一律士氣戰（舊版四關已移除）
    mode = mode === 'def' ? 'def' : 'atk';
    var why = busy(); if (why) { try { alert(why); } catch (e) {} return false; }
    // 士氣戰要在自由模式（看得到戰場、能走動衝箭陣）
    if (mor && document.documentElement.dataset.playMode !== 'fusion') { try { alert('士氣戰要在「自由走動」模式玩：回首頁把遊戲模式切成自由走動，再進來選士氣戰。'); } catch (e) {} return false; }
    var p = P();
    run = { mode: mode, t0: tk(), stage: 0, stageT0: tk(), gHp: Math.max(100, (p.mhp || 1000) * 0.5), eAdj: 1, lastKillT: tk(), kills: 0, wheel: 0,
      nextVolley: tk() + 50, nextCancel: tk() + CFG.cancelEvery, nextSpawn: 0, nextTower: tk() + CFG.towerEvery, nextRam: 0, gateHp: CFG.gateMax, gateWarn: 4,
      pm: 1, dm: 1, ema: 1, hot: 0, hotStep: 0, hpSum: 0, hpN: 0, taken: 0, healCut: 0, pots: 0, potSealUntil: 0,
      volleys: 0, heavies: 0, staggers: 0, immunes: 0, cancels: 0, blocked: 0, pn: panel(), done: false,
      mor: !!mor, morale: mor ? (mode === 'def' ? CFG.mDef0 : CFG.mAtk0) : 0, morT: 0, openKills: 0, openUntil: 0, opens: 0, downUntil: 0, deaths: 0, archKills: 0, endAt: tk() + CFG.mCap };
    if (mor) { var LV = lvGet(mode), LM = lvMul(LV); run.lv = LV; run.lvD = LM.d; run.gHp *= LM.h; run.gHp0 = run.gHp; }
    if (mor) stow();
    poise.v = 0; poise.until = 0;
    bench();
    try { if (typeof closeNpcInteraction === 'function') closeNpcInteraction(); } catch (e) {}
    try { if (typeof SPECIAL_AREA_BG !== 'undefined') SPECIAL_AREA_BG[MAP] = BG[mode]; } catch (e) {}
    // 自由模式的戰場地形照地圖名稱挑主題：名稱帶「攻城／外門／內城」就是城堡地形
    try { if (typeof SANCTUARY_MAP_NAMES !== 'undefined') SANCTUARY_MAP_NAMES[MAP] = mode === 'def' ? '一夫萬敵・守城外門' : '一夫萬敵・攻城外門'; } catch (e) {}
    ssTerrain(mode);
    try { var HF = W.AFK_HUNTING_FIELDS; if (HF) HF[MAP] = { theme: 'keep', art: '肯特外門區' }; } catch (e) {}
    mapState.current = MAP;
    mapState.mobs = [null, null, null, null, null]; mapState.spawnAt = [null, null, null, null, null];
    mapState.targetIdx = -1; mapState.forceBoss = false;
    showBattle();
    try { applyAreaBackground(); } catch (e) {}
    try { recomputeStats(); if (!S().ff) { renderMobs(); syncMapSelectors(); updateUI(); } } catch (e) {}
    if (mor) { log(mode === 'def' ? '🏰 士氣守城開始：撐住！士氣每 10 秒 +1，到 ' + CFG.mDefWin + ' 就守住（倒下時不漲、城門倒了就失守）。打倒 ' + CFG.mOpenDef + ' 名攻城軍可以衝出去砍城外箭陣，每砍一名士氣 +' + CFG.mArch + '。' : '⚔ 士氣攻城開始：把守方士氣從 ' + CFG.mAtk0 + ' 打到 0。殺一人 −' + CFG.mKill + '、砍一名箭陣妖精 −' + CFG.mArch + '；每打倒 ' + CFG.mOpenAtk + ' 名守軍城門開 15 秒，衝進去砍箭陣。'); hud(); return true; }
    log(mode === 'def' ? '🏰 單人守城開始：' + STAGE.def[0] + '——擋下 ' + CFG.defGoal + ' 名攻城軍，別讓城門倒下。' : '⚔ 單人攻城開始：' + STAGE.atk[0] + '——頂著妖精箭陣擊倒 ' + CFG.guardGoal + ' 名守軍。');
    return true;
  }finally{__P.x(__pi)}};
  var REC = 'afk_siege_solo_rec', WEEK = 'afk_siege_solo_week';
  var weekOf = function () {var __pi=__P.e(18248);try{ var d = new Date(Date.now() + 8 * 3600000); var day = (d.getUTCDay() + 6) % 7; return Math.floor((d.getTime() - day * 86400000) / 604800000); }finally{__P.x(__pi)}};
  var reward = function () {var __pi=__P.e(18252);try{
    try { if (localStorage.getItem(WEEK) === String(weekOf())) { log('這週的單人攻城獎勵已經領過了。'); return; } } catch (e) {}
    var R = W.__afkSiege2 && W.__afkSiege2.CFG && W.__afkSiege2.CFG.reward; if (!R) return;
    var half = function (n) {var __pi=__P.e(18249);try{ return Math.max(1, Math.round((Number(n) || 0) / 2)); }finally{__P.x(__pi)}}, got = [];
    var give = function (id, n) {var __pi=__P.e(18250);try{ if (!DB.items[id] || !(n > 0)) return; try { gainItem(id, n, true, true); got.push(DB.items[id].n + ' ×' + n); } catch (e) {} }finally{__P.x(__pi)}};
    try { if (typeof W.pandoraAdjustSharedDiamonds === 'function') { W.pandoraAdjustSharedDiamonds(half(R.dia)); got.push('龍之鑽石 ' + half(R.dia).toLocaleString()); } } catch (e) {}
    ['earth', 'water', 'wind', 'fire'].forEach(function (e) {var __pi=__P.e(18251);try{ give('afk_contempt_' + e, half(R.contempt)); }finally{__P.x(__pi)}});
    give('afk_dark_stardust', half(R.stardust)); give('afk_bone_stone', half(R.bone)); give('afk_void_stone', half(R.void));
    var SS = W.__afkSoulStone; if (SS && SS.randomStone) { var bag = {}; for (var i = 0; i < half(R.soul); i++) { var id = SS.randomStone(); bag[id] = (bag[id] || 0) + 1; } Object.keys(bag).forEach(function (id) { give(id, bag[id]); }); }
    give('afk_mio_shard', half(R.mio));
    try { localStorage.setItem(WEEK, String(weekOf())); } catch (e) {}
    log('單人攻城的謝禮：' + got.join('、'));
  }finally{__P.x(__pi)}};
  var finish = function (why) {var __pi=__P.e(18254);try{
    if (!run) return; var r = run; run = null;
    var sec = Math.round((tk() - r.t0) / 10), N = STAGE[r.mode];
    var res = { at: Date.now(), mode: r.mode, win: why === 'win', stage: r.stage, stageN: N[r.stage], wheel: r.wheel, kills: r.kills, sec: sec, hpAvg: r.hpN ? Math.round(r.hpSum / r.hpN * 100) : null,
      pm: Math.round(r.pm * 100) / 100, dm: Math.round(r.dm * 10) / 10, volleys: r.volleys, heavies: r.heavies, staggers: r.staggers, immunes: r.immunes, cancels: r.cancels, blocked: r.blocked, pots: r.pots,
      mor: !!r.mor, morale: r.morale, deaths: r.deaths, archKills: r.archKills, opens: r.opens,
      healCut: Math.round(r.healCut), taken: r.taken, gateHp: r.mode === 'def' ? Math.round(r.gateHp / CFG.gateMax * 100) : null, why: why };
    try { var all = JSON.parse(localStorage.getItem(REC) || '[]'); all.unshift(res); localStorage.setItem(REC, JSON.stringify(all.slice(0, 20))); } catch (e) {}
    (mapState.mobs || []).forEach(function (m, i) {var __pi=__P.e(18253);try{ if (m && m._ss) mapState.mobs[i] = null; }finally{__P.x(__pi)}});
    unbench(); if (r.mor) { unstow(r); hudOff(); }
    var title = (r.mor ? '士氣' : '單人') + (r.mode === 'def' ? '守城' : '攻城');
    if (r.mor) log((r.mode === 'def' ? '🏰 ' : '⚔ ') + title + '結束：' + (why === 'win' ? (r.mode === 'def' ? '守住了！' : '攻城成功！') : why === 'gate' ? '城門被攻破了。' : why === 'time' ? '30 分鐘到了，沒能' + (r.mode === 'def' ? '撐到士氣 ' + CFG.mDefWin : '把守方士氣打到 0') + '。' : '離開了戰場。')
      + '士氣 ' + r.morale + '，擊倒 ' + r.kills + ' 人、箭陣妖精 ' + r.archKills + ' 名，倒下 ' + r.deaths + ' 次，用時 ' + Math.floor(sec / 60) + ' 分 ' + (sec % 60) + ' 秒。');
    else log((r.mode === 'def' ? '🏰 ' : '⚔ ') + title + '結束：' + (why === 'win' ? (r.mode === 'def' ? '守住了！' : '攻城成功！') : why === 'gate' ? '城門被攻破了。' : '止步於「' + N[r.stage] + '」') + (r.stage >= 3 ? '（車輪戰撐過 ' + r.wheel + ' 名）' : '') + '，用時 ' + Math.floor(sec / 60) + ' 分 ' + (sec % 60) + ' 秒。');
    if (r.mor && why !== 'leave') { var lv0 = lvGet(r.mode), lv1 = Math.max(CFG.lvMin, Math.min(CFG.lvMax, lv0 + (why === 'win' ? 1 : -1))); lvSet(r.mode, lv1); res.lv = lv0; res.lvNext = lv1;
      log((r.mode === 'def' ? '🏰 守城' : '⚔ 攻城') + '難度 Lv ' + lv0 + (lv1 === lv0 ? '（已是' + (lv0 >= CFG.lvMax ? '最高' : '最低') + '）' : ' → 下次 Lv ' + lv1) + '。'); }
    if (why === 'win' && r.mode === 'atk') reward();
    if (mapState.current === MAP) { try { setMapSelectors(typeof getLastTown === 'function' ? getLastTown() : 'town_talking'); changeMap(true); } catch (e) {} }
    try { if (typeof saveGame === 'function') saveGame(); } catch (e) {}
    W.__afkSiegeSolo.last = res;
  }finally{__P.x(__pi)}};
  var leave = function () { if (run) finish('leave'); };

  if (typeof W.killMob === 'function') {
    var oKill = W.killMob;
    W.killMob = function (i) {var __pi=__P.e(18255);try{
      var m = mapState.mobs && mapState.mobs[i];
      if (run && m && m._ss && mapState.current === MAP) {
        if (m._ssMin && tk() - m._ssBornT < m._ssMin) { m.curHp = Math.max(1, Math.round(m.hp * 0.02)); m._dead = false; return; }   // 太快打倒：撐到最短時間
        mapState.mobs[i] = null; onKill(m); try { if (!S().ff) renderMobs(); } catch (e) {} return; }
      return oKill.apply(this, arguments);
    }finally{__P.x(__pi)}};
    try { (0, eval)('killMob = window.killMob'); } catch (e) {}
  }
  if (typeof W.spawnMob === 'function') {
    var oSpawn = W.spawnMob;
    W.spawnMob = function () {var __pi=__P.e(18256);try{ if (mapState && mapState.current === MAP) return; return oSpawn.apply(this, arguments); }finally{__P.x(__pi)}};
    try { (0, eval)('spawnMob = window.spawnMob'); } catch (e) {}
  }
  var NEXT = {
    atk: ['', '：打破城門！守軍法師開始施放相消術。', '：守門將出來了，城牆上的弓手還在。', '：守城精英一個接一個上，撐過 ' + CFG.wheelGoal + ' 名。'],
    def: ['', '：攻城衝車推上來了！在城門倒下前打爛它。', '：敵軍將領親自上陣。', '：敵軍精英一個接一個上，撐過 ' + CFG.wheelGoal + ' 名。']
  };
  var next = function (st) {var __pi=__P.e(18258);try{
    run.stage = st; run.stageT0 = tk(); run.nextSpawn = tk() + 10;
    (mapState.mobs || []).forEach(function (m, i) {var __pi=__P.e(18257);try{ if (m && m._ss && (st >= 2 || m._ssKind !== 'guard')) mapState.mobs[i] = null; }finally{__P.x(__pi)}});
    log((run.mode === 'def' ? '🏰' : '⚔') + ' 第 ' + (st + 1) + ' 關「' + STAGE[run.mode][st] + '」' + NEXT[run.mode][st]);
  }finally{__P.x(__pi)}};
  var adapt = function (cur, target, act, lo, hi) {var __pi=__P.e(18259);try{ return cur * Math.max(lo, Math.min(hi, Math.sqrt(target / act))); }finally{__P.x(__pi)}};
  var onKill = function (m) {var __pi=__P.e(18260);try{
    if (!run) return;
    var t = tk(), goal = run.mode === 'def' ? CFG.defGoal : CFG.guardGoal;
    if (m._ssKind === 'guard') { var life = t - m._ssBornT; if (life <= (m._ssMin || 0) + 3) run.gHp *= 1.25; else if (life > ttkG() * 15) run.gHp *= 0.8; run.lastKillT = t; run.kills++; if (run.mor) { morKill(); return; } if (run.stage === 0 && run.kills >= goal) next(1); return; }
    if (m._ssKind === 'gate' || m._ssKind === 'ram') { run.gateSec = Math.round((t - run.stageT0) / 10); next(2); return; }
    if (m._ssKind === 'general') { var ga = Math.max(1, (t - m._ssBornT) / 10); run.eAdj = adapt(run.eAdj, CFG.ttkGeneral, ga, 0.6, 1.6); run.genSec = Math.round(ga); next(3); return; }
    if (m._ssKind === 'elite') { run.eAdj = adapt(run.eAdj, CFG.ttkElite * (m._ssK || 1), Math.max(1, (t - m._ssBornT) / 10), 0.6, 1.6); run.wheel++; run.nextSpawn = tk() + CFG.wheelGap; if (run.wheel >= CFG.wheelGoal) finish('win'); }
  }finally{__P.x(__pi)}};

  // ── 士氣戰 ──
  // 不能帶傭兵（bench）、寵物、召喚物、守衛：寵物先收回保管、結束後放回；召喚物解散
  var stow = function () {var __pi=__P.e(18262);try{
    var r = run; r.pets = [];
    try { if (typeof petsOutList === 'function' && typeof petDeployToggle === 'function') petsOutList().forEach(function (pt) {var __pi=__P.e(18261);try{ if (pt && pt.uid != null) { r.pets.push(pt.uid); petDeployToggle(pt.uid); } }finally{__P.x(__pi)}}); } catch (e) {}
    try { if (typeof summonV2DismissAll === 'function') summonV2DismissAll(true); } catch (e) {}
    try { if (P()) P().guardsV2 = []; } catch (e) {}   // 12-02 Ping：城堡護衛也不能帶（結束後由 castleGuardSync 依名冊自動補回）
  }finally{__P.x(__pi)}};
  // 城堡護衛每秒會依名冊自動補齊：士氣戰進行中擋掉，保持場上沒有護衛
  (function holdGuards() {var __pi=__P.e(18264);try{
    if (typeof W.castleGuardSync !== 'function') { setTimeout(holdGuards, 1000); return; }
    if (W.castleGuardSync.__ss) return;
    var o = W.castleGuardSync;
    var f = function () {var __pi=__P.e(18263);try{ if (run && run.mor) { try { if (P()) P().guardsV2 = []; } catch (e) {} return; } return o.apply(this, arguments); }finally{__P.x(__pi)}};
    f.__ss = 1; W.castleGuardSync = f;
    try { (0, eval)('castleGuardSync = window.castleGuardSync'); } catch (e) {}
  }finally{__P.x(__pi)}})();
  // 召喚物：士氣戰中施放召喚術不會叫出召喚物（自動施法也一樣）
  (function holdSummons() {var __pi=__P.e(18266);try{
    if (typeof W.summonV2CastFor !== 'function') { setTimeout(holdSummons, 1000); return; }
    if (W.summonV2CastFor.__ss) return;
    var o = W.summonV2CastFor, said = 0;
    var f = function (sk, silent) {var __pi=__P.e(18265);try{ if (run && run.mor) { if (!silent && Date.now() - said > 5000) { said = Date.now(); log('士氣戰不能帶召喚物。'); } return false; } return o.apply(this, arguments); }finally{__P.x(__pi)}};
    f.__ss = 1; W.summonV2CastFor = f;
    try { (0, eval)('summonV2CastFor = window.summonV2CastFor'); } catch (e) {}
  }finally{__P.x(__pi)}})();
  var unstow = function (r) {var __pi=__P.e(18267);try{ try { (r.pets || []).forEach(function (u) { petDeployToggle(u); }); } catch (e) {} }finally{__P.x(__pi)}};
  var morAdd = function (n, why) {var __pi=__P.e(18268);try{   // n：對你有利的方向（守城加自己士氣、攻城扣對方士氣都傳正數）
    var r = run; if (!r) return;
    if (r.mode === 'def') { r.morale = Math.min(CFG.mDefWin, r.morale + n); hud(); if (r.morale >= CFG.mDefWin) finish('win'); }
    else { r.morale = Math.max(0, r.morale - n); hud(); if (r.morale <= 0) finish('win'); }
  }finally{__P.x(__pi)}};
  var openGate = function () {var __pi=__P.e(18270);try{
    var r = run; r.openKills = 0; r.openUntil = tk() + CFG.mOpenT; r.opens++;
    try { if (W.__afkSiegeCrowd && W.__afkSiegeCrowd.clearFront) W.__afkSiegeCrowd.clearFront(); } catch (e) {}
    // 剩下的守軍（攻城軍）退開，讓你衝得過去（不算擊殺）；15 秒後下一波再補上
    try { (mapState.mobs || []).forEach(function (m, i) {var __pi=__P.e(18269);try{ if (m && m._ss && m._ssKind === 'guard') mapState.mobs[i] = null; }finally{__P.x(__pi)}}); if (!S().ff) renderMobs(); } catch (e) {}
    log(r.mode === 'def' ? '🏰 攻城軍的攻勢被你打退了！15 秒內衝出去砍城外的妖精箭陣（點弓手就會衝過去）。' : '⚔ 守軍的防線被你打開缺口！15 秒內衝進城門砍妖精箭陣（點弓手就會衝過去）。');
    hud();
  }finally{__P.x(__pi)}};
  var pushBack = function () {var __pi=__P.e(18271);try{
    var r = run; r.openUntil = 0;
    try { var SC = W.__afkSiegeCrowd, f = W.GiranCombat && GiranCombat.field; if (SC && SC.startCell && f && f.relocate) f.relocate(SC.startCell(r.mode)); } catch (e) {}
    log(r.mode === 'def' ? '🏰 敵軍下一波壓上來了，你退回城門口。' : '⚔ 守軍下一波 30 人補上來，把你擠回城外。');
    r.nextSpawn = tk(); hud();
  }finally{__P.x(__pi)}};
  var morKill = function () {var __pi=__P.e(18272);try{
    var r = run; r.openKills++;
    if (r.mode === 'atk') morAdd(CFG.mKill);
    if (!run) return;
    if (!(r.openUntil > tk()) && r.openKills >= (r.mode === 'def' ? CFG.mOpenDef : CFG.mOpenAtk)) openGate();
    else hud();
  }finally{__P.x(__pi)}};
  var onArch = function () {var __pi=__P.e(18273);try{ if (!run || !run.mor) return; run.archKills++; morAdd(CFG.mArch); }finally{__P.x(__pi)}};
  var down = function () {var __pi=__P.e(18274);try{
    var r = run, p = P(); if (!r || !p) return;
    p.dead = false; p.hp = 1;
    if (r.downUntil > tk()) return;
    r.downUntil = tk() + CFG.mDownT; r.deaths++;
    log(r.mode === 'def' ? '你倒下了！5 秒後原地爬起來（倒下的時候士氣不會上漲）。' : '你倒下了！5 秒後原地爬起來。');
    try { if (!S().ff) fxLabel('倒下', 'stun', CFG.mDownT * 100, 150); } catch (e) {}
  }finally{__P.x(__pi)}};
  if (typeof W.killPlayer === 'function') {
    var oKP = W.killPlayer;
    W.killPlayer = function () {var __pi=__P.e(18275);try{ if (run && run.mor && mapState.current === MAP && P()) { down(); return; } return oKP.apply(this, arguments); }finally{__P.x(__pi)}};
    try { (0, eval)('killPlayer = window.killPlayer'); } catch (e) {}
  }
  var morTick = function (t, dt, p) {var __pi=__P.e(18276);try{
    var r = run;
    if (r.downUntil > t) { var s = S(); s.pDmgTick = Math.min(Number(s.pDmgTick) || 0, -5); if (p.hp < 1) p.hp = 1; }
    else if (r.downUntil) { r.downUntil = 0; p.hp = Math.max(p.hp, Math.round((p.mhp || 1) * 0.5)); log('你爬起來了，繼續打！'); }
    if (r.mode === 'def') {
      if (!(r.downUntil > t)) { r.morT += dt; while (run && r.morT >= CFG.mDefEvery) { r.morT -= CFG.mDefEvery; morAdd(1); } }
      if (!run) return;
      // 城門：倒下時才會被打（每 15 秒 −1%），站著的時候慢慢修回來（每 35 秒 +1%）
      if (r.downUntil > t) { r.gDown = (r.gDown || 0) + dt; while (run && r.gDown >= CFG.mGateDown) { r.gDown -= CFG.mGateDown; gateDmg(CFG.gateMax * 0.01, '你倒下時攻城軍衝門'); } }
      else { r.gUp = (r.gUp || 0) + dt; while (r.gUp >= CFG.mGateUp) { r.gUp -= CFG.mGateUp; r.gateHp = Math.min(CFG.gateMax, r.gateHp + CFG.gateMax * 0.01); } }
    }
    else { r.morT += dt; while (run && r.morT >= CFG.mAtkEvery) { r.morT -= CFG.mAtkEvery; morAdd(1); } }
    if (!run) return;
    if (r.openUntil && t >= r.openUntil) pushBack();
    if (t >= r.endAt) { finish('time'); return; }
    if (t % 5 === 0) hud();
  }finally{__P.x(__pi)}};
  // 畫面上方的士氣條
  var hudEl = null;
  var hudOff = function () {var __pi=__P.e(18277);try{ try { if (hudEl) hudEl.remove(); } catch (e) {} hudEl = null; }finally{__P.x(__pi)}};
  var hud = function () {var __pi=__P.e(18278);try{
    var r = run; if (!r || !r.mor || S().ff) return;
    var bv = document.getElementById('battle-view'); if (!bv) return;
    if (!hudEl || !hudEl.isConnected) {
      hudEl = document.createElement('div'); hudEl.className = 'afk-ss-hud';
      hudEl.style.cssText = 'position:absolute;left:50%;top:48px;transform:translateX(-50%);z-index:80;pointer-events:none;min-width:260px;padding:6px 12px;border-radius:6px;background:rgba(15,23,42,.82);border:1px solid #f59e0b;color:#fde68a;font:700 13px/1.35 sans-serif;text-align:center;text-shadow:0 1px 2px #000';
      bv.appendChild(hudEl);
    }
    var t = tk(), left = Math.max(0, Math.ceil((r.endAt - t) / 10)), mm = Math.floor(left / 60), ss = left % 60;
    var goal = r.mode === 'def' ? CFG.mDefWin : 0, pct = r.mode === 'def' ? r.morale / CFG.mDefWin : r.morale / CFG.mAtk0;
    var bar = '<div style="height:7px;margin:4px 0 2px;background:#334155;border-radius:4px;overflow:hidden"><div style="height:100%;width:' + Math.round(pct * 100) + '%;background:' + (r.mode === 'def' ? '#38bdf8' : '#ef4444') + '"></div></div>';
    var need = r.mode === 'def' ? CFG.mOpenDef : CFG.mOpenAtk;
    var line2 = r.openUntil > t ? '<span style="color:#86efac">⚡ ' + (r.mode === 'def' ? '衝出去' : '衝進城門') + '砍箭陣：剩 ' + Math.ceil((r.openUntil - t) / 10) + ' 秒</span>'
      : (r.mode === 'def' ? '再擊退 ' : '再打倒 ') + Math.max(0, need - r.openKills) + ' 人可' + (r.mode === 'def' ? '衝出去' : '開城門') + '砍箭陣';
    hudEl.innerHTML = (r.mode === 'def' ? '🏰 我方士氣 ' + r.morale + ' / ' + goal : '⚔ 守方士氣 ' + r.morale) + '　⏱ ' + mm + ':' + (ss < 10 ? '0' : '') + ss + '　<span style="color:#cbd5e1;font-size:11px">Lv ' + (r.lv || 0) + '</span>'
      + (r.mode === 'def' ? '　城門 ' + Math.max(0, Math.round(r.gateHp / CFG.gateMax * 100)) + '%' : '') + (r.downUntil > t ? '　<span style="color:#fca5a5">倒下中</span>' : '') + bar + '<div style="font-size:12px;font-weight:600">' + line2 + '</div>';
  }finally{__P.x(__pi)}};

  // 12-01 Ping「模組有問題」：攻守城的守軍有時被量錯身高（量到很矮），放大 2.5 倍變成巨大馬賽克 → 太大的拉回正常大小
  var fixScale = function () {var __pi=__P.e(18280);try{
    (mapState.mobs || []).forEach(function (m) {var __pi=__P.e(18279);try{
      if (!m || !m._ss || m.uid == null) return;
      var el = document.querySelector('#battle-view .mob-target[data-uid="' + m.uid + '"]'); if (!el) return;
      var sc = parseFloat(el.style.getPropertyValue('--dm-figure-scale')) || 0, want = (m._ssKind === 'general' || m._ssKind === 'elite') ? 1.25 : 0.9;
      if (sc > want + 0.5) el.style.setProperty('--dm-figure-scale', String(want));
    }finally{__P.x(__pi)}});
  }finally{__P.x(__pi)}};
  // ── 主迴圈（跟遊戲時間走，快轉也對）──
  var lastT = 0;
  var gateDmg = function (n, why) {var __pi=__P.e(18281);try{
    run.gateHp -= n;
    var q = Math.ceil(run.gateHp / CFG.gateMax * 5);
    if (q < run.gateWarn) { run.gateWarn = q; log('🏰 城門耐久剩 ' + Math.max(0, Math.round(run.gateHp / CFG.gateMax * 100)) + '%' + (why ? '（' + why + '）' : '') + '。'); }
    if (run.gateHp <= 0) finish('gate');
  }finally{__P.x(__pi)}};
  var tick = function () {var __pi=__P.e(18293);try{
    if (!run && !(typeof mapState !== 'undefined' && mapState.current === MAP) && !(P() && (P().allies || []).some(function (a) { return a && a._ssBench; }))) return;   // 12-02 效能：不在一夫萬敵時不做事
    keepBench();
    if (!run) {
      // 戰場中途關掉遊戲／重新載入：人還在戰場地圖上但這場已經沒了 → 送回村莊
      if (mapState.current === MAP && !S().ff && P() && !(W.__afk && W.__afk.busy && W.__afk.busy())) { try { setMapSelectors(typeof getLastTown === 'function' ? getLastTown() : 'town_talking'); changeMap(true); } catch (e) {} }
      return;
    }
    var p = P(), t = tk();
    if (!p || p.dead || mapState.current !== MAP) { finish(p && p.dead ? 'dead' : 'leave'); return; }
    if (t === lastT) return; var dt = lastT ? Math.max(1, Math.min(20, t - lastT)) : 1; lastT = t;
    var ms = mapState.mobs, duel = run.stage >= 2;
    if (run.mor) { morTick(t, dt, p); if (!run) return; }
    // 回血上限：吸血、自然回復、遺物回血等加起來，每 0.1 秒最多回最大 HP 2%（多的砍掉；藥水另外慢慢回）
    if (run.lastHp != null && p.hp > run.lastHp) { var cap = (p.mhp || 1) * CFG.healCapTick * dt, gain = p.hp - run.lastHp; if (gain > cap) { run.healCut += gain - cap; p.hp = run.lastHp + cap; } }
    if (run.hot > 0) { var hh = Math.min(run.hot, run.hotStep * dt); run.hot -= hh; p.hp = Math.min(p.mhp, p.hp + hh); }
    // 壓力：HP 壓在 30% 上下
    var hp = Math.max(0, Math.min(1, p.hp / (p.mhp || 1)));
    run.ema = run.ema * Math.pow(0.98, dt) + hp * (1 - Math.pow(0.98, dt)); run.hpSum += hp * dt; run.hpN += dt;
    // 持續的箭雨壓制（真實傷害）：每 0.1 秒扣最大 HP 0.2%×壓力；壓力每秒依「現在的 HP」調整，讓回血和扣血在三成左右打平
    if (t - (run.pmAt || 0) >= 10) { run.pmAt = t; var e = run.ema; if (e > CFG.hpHigh) run.dm = Math.min(run.mor ? CFG.dmMaxMor : CFG.dmMax, run.dm * (e > 0.6 ? 1.2 : 1.1)); else if (e < CFG.hpLow) run.dm = Math.max(CFG.dmMin, run.dm * (e < 0.15 ? 0.75 : 0.9)); run.pm = Math.min(CFG.burstMax, Math.max(0.5, Math.sqrt(run.dm))); }
    if (hp > 0.15) { var dd = Math.floor((p.mhp || 1) * CFG.drain0 * run.dm * dt); if (dd > 0) { p.hp = Math.max(1, p.hp - dd); run.taken += dd; } }
    if (run.gHp0) run.gHp = Math.min(run.gHp0 * CFG.gHpHi, Math.max(run.gHp0 * CFG.gHpLo, run.gHp));   // 守軍 HP 即時調整的上下限
    // 每隻怪每 0.1 秒最多掉「目標擊倒時間 × 0.8」換算的血量（百分比傷害也一樣），打得再快也要打一陣子
    ms.forEach(function (m) {var __pi=__P.e(18282);try{ if (!m || !m._ss) return; var want = m._ssKind === 'guard' ? ttkG() : m._ssKind === 'gate' ? CFG.ttkGate : m._ssKind === 'ram' ? CFG.ttkRam : m._ssKind === 'general' ? CFG.ttkGeneral : CFG.ttkElite * (m._ssK || 1);
      if (!m._ssMin) m._ssMin = Math.round(want * 10 * 0.8);
      if (m.curHp > m.hp) m.curHp = m.hp; var per = m.hp / m._ssMin; if (m._ssLast != null && m._ssLast <= m.hp && m._ssLast - m.curHp > per * dt) m.curHp = Math.max(1, m._ssLast - per * dt); m._ssLast = m.curHp; }finally{__P.x(__pi)}});
    // 守門將、精英：重擊；拖太久就變弱
    ms.forEach(function (m) {var __pi=__P.e(18283);try{ if (m && m._ss && (m._ssKind === 'gate' || m._ssKind === 'ram')) { if (t - m._ssBornT > (m._ssKind === 'gate' ? CFG.ttkGate : CFG.ttkRam) * 20 && t >= (m._ssDecay || 0)) { m._ssDecay = t + 100; m.hp = Math.max(100, Math.round(m.hp * 0.7)); m.curHp = Math.min(m.curHp, m.hp); m._ssLast = m.curHp; } } }finally{__P.x(__pi)}});
    if (duel) ms.forEach(function (m) {var __pi=__P.e(18284);try{ if (m && m._ss && (m._ssKind === 'general' || m._ssKind === 'elite')) {
      var lim = (m._ssKind === 'general' ? CFG.ttkGeneral : CFG.ttkElite * (m._ssK || 1)) * 20;
      if (t - m._ssBornT > lim && t >= (m._ssDecay || 0)) { m._ssDecay = t + 100; m.hp = Math.max(100, Math.round(m.hp * 0.8)); m.curHp = Math.min(m.curHp, m.hp); m._ssLast = m.curHp; run.eAdj *= 0.85; }
      if (!m._ssHeavyAt) m._ssHeavyAt = t + CFG.heavyEvery; else if (t >= m._ssHeavyAt) { m._ssHeavyAt = t + CFG.heavyEvery; heavy(m); } } }finally{__P.x(__pi)}});
    // 城門、衝車、守門將、精英：出場 4 秒、8 秒時照你實際打掉的量校正血量，讓擊倒時間接近目標
    ms.forEach(function (m) {var __pi=__P.e(18286);try{ if (!m || !m._ss || !(m._ssKind === 'gate' || m._ssKind === 'ram' || m._ssKind === 'general' || m._ssKind === 'elite')) return;
      var age = t - m._ssBornT, want = (m._ssKind === 'gate' ? CFG.ttkGate : m._ssKind === 'ram' ? CFG.ttkRam : m._ssKind === 'general' ? CFG.ttkGeneral : CFG.ttkElite * (m._ssK || 1));
      [20, 50].forEach(function (at, i) {var __pi=__P.e(18285);try{ if (age >= at && !(m._ssCal & (1 << i))) { var lost = m.hp - m.curHp; if (lost < m.hp * 0.005 && age < 150) return; m._ssCal = (m._ssCal || 0) | (1 << i); if (!(lost > 0)) { m.hp = m.curHp = Math.max(100, Math.round(m.hp / 20)); m._ssLast = m.curHp; return; } { var nh = Math.max(100, Math.round(lost / (age / 10) * want)); if (i === 1 && (m._ssKind === 'general' || m._ssKind === 'elite')) { run.eAdj *= nh / (m._ssHp0 || m.hp) * (m._ssBig ? 20 : 1); run.eCal = true; } m.curHp = Math.max(1, nh - lost); m.hp = nh; m._ssLast = m.curHp; } } }finally{__P.x(__pi)}}); }finally{__P.x(__pi)}});
    // 箭陣（決鬥時間隔較長）
    if (t >= run.nextVolley) { run.nextVolley = t + (duel ? CFG.volleyEveryDuel : CFG.volleyEvery); volley(); }
    var mages = ms.some(function (m) { return m && m._ssMage; });
    if (t >= run.nextCancel && (run.stage >= 1 || mages || run.mor)) { run.nextCancel = t + (run.mor ? CFG.mCancelEvery : CFG.cancelEvery + (duel ? 30 : 0)); cancel(); }
    var empty = function () {var __pi=__P.e(18287);try{ for (var i = 0; i < 5; i++) if (!ms[i]) return i; return -1; }finally{__P.x(__pi)}};
    if (run.stage <= 1) {
      if (t - run.lastKillT > ttkG() * 30 && t >= (run.decayAt || 0)) {
        run.decayAt = t + ttkG() * 20; run.gHp *= 0.7;
        ms.forEach(function (m) {var __pi=__P.e(18288);try{ if (m && m._ssKind === 'guard') { m.hp = Math.max(50, Math.round(m.hp * 0.7)); m.curHp = Math.min(m.curHp, m.hp); m._ssLast = m.curHp; } }finally{__P.x(__pi)}});
      }
      if (run.stage === 1 && !run.mor && !ms.some(function (m) {var __pi=__P.e(18289);try{ return m && (m._ssKind === 'gate' || m._ssKind === 'ram'); }finally{__P.x(__pi)}})) place(0, run.mode === 'def' ? ram() : gate());
      var slots = run.stage === 0 ? CFG.guardSlots : 1, have = ms.filter(function (m) { return m && m._ssKind === 'guard'; }).length;
      if (have < slots && t >= run.nextSpawn && !(run.mor && run.openUntil > t)) { var i = empty(); if (i >= 0) { place(i, fodder()); run.nextSpawn = t + 8; } }
    } else if (run.stage === 2) {
      if (!ms.some(function (m) {var __pi=__P.e(18290);try{ return m && m._ssKind === 'general'; }finally{__P.x(__pi)}}) && t >= run.nextSpawn) { place(0, elite(CFG.generalK, run.mode === 'def' ? '敵軍將領' : '守門將', 'general', run.mode === 'def' ? 'royal' : 'knight')); run.nextSpawn = 1e15; }
    } else if (run.stage === 3) {
      if (!ms.some(function (m) { return m && m._ssKind === 'elite'; }) && t >= run.nextSpawn) {
        place(0, elite(CFG.wheelFrom + CFG.wheelStep * run.wheel, null, 'elite')); run.nextSpawn = 1e15;
        log((run.mode === 'def' ? '🏰' : '⚔') + ' 車輪戰第 ' + (run.wheel + 1) + ' 名上場。');
      }
    }
    // 守城：城門耐久、你的箭塔、衝車
    if (run && run.mode === 'def') {
      if (run.stage <= 1 && !run.mor && t - (run.gateAt || 0) >= 10) { run.gateAt = t; var atk = ms.filter(function (m) { return m && m._ssKind === 'guard'; }).length; if (atk) gateDmg(atk * (run.mor ? CFG.mGateHit : CFG.gateHitPerSec), ''); }
      if (run && run.stage === 1 && t >= run.nextRam) { run.nextRam = t + CFG.ramEvery; if (ms.some(function (m) { return m && m._ssKind === 'ram'; })) { gateDmg(CFG.ramHit, '衝車撞門'); if (run) { flash('rgba(251,146,60,.5)'); stagger(4); } } }
      if (run && run.stage <= 1 && t >= run.nextTower) {
        run.nextTower = t + CFG.towerEvery;
        ms.forEach(function (m) {var __pi=__P.e(18291);try{ if (m && m._ssKind === 'guard' && m.curHp > 0) { m.curHp -= Math.max(1, Math.floor(m.hp * CFG.towerPct)); } }finally{__P.x(__pi)}});
        ms.forEach(function (m, i) {var __pi=__P.e(18292);try{ if (m && m._ssKind === 'guard' && m.curHp <= 0) { try { W.killMob(i); } catch (e) { ms[i] = null; } } }finally{__P.x(__pi)}});
      }
    }
    if (run) run.lastHp = p.hp;
    try { if (run && !S().ff && (t % 5 === 0)) { renderMobs(); fixScale(); } } catch (e) {}
  }finally{__P.x(__pi)}};
  setInterval(function () {var __pi=__P.e(18294);try{ try { tick(); } catch (e) { console.warn('[siege-solo]', e); } }finally{__P.x(__pi)}}, 50);
  if (typeof W.tick === 'function') {
    var oT = W.tick;
    W.tick = function () {var __pi=__P.e(18295);try{ var r = oT.apply(this, arguments); try { if (S().ff) tick(); } catch (e) {} return r; }finally{__P.x(__pi)}};
  }

  // ── 一般地圖：頭目重擊也會重硬直（測試裝置先行）──
  //   頭目單次打你超過最大 HP 8% → 重硬直 0.5 秒；同樣累積不動值，滿了 3 秒不會再被打斷。
  if (W.AFK_RELIC_RUNTIME && typeof W.AFK_RELIC_RUNTIME.incoming === 'function') {
    var R = W.AFK_RELIC_RUNTIME, oInc = R.incoming;
    R.incoming = function (actor, amount, attacker) {var __pi=__P.e(18296);try{
      var d = oInc.apply(this, arguments);
      try {
        if (tester() && actor === P() && attacker && d > (actor.mhp || 1) * 0.08) {
          if (run && attacker._ss && (attacker._ssKind === 'general' || attacker._ssKind === 'elite')) stagger(CFG.heavyStagger);
          else if (!run && attacker.boss) stagger(5);
        }
      } catch (e) {}
      return d;
    }finally{__P.x(__pi)}};
  }

  // ── 入口：攻城選單（單人攻城／原本的攻城）＋時空裂痕入口 ──
  var recLine = function () {var __pi=__P.e(18300);try{
    var recs = []; try { recs = JSON.parse(localStorage.getItem(REC) || '[]'); } catch (e) {}
    var best = function (mode) {var __pi=__P.e(18298);try{ return recs.filter(function (x) { return (x.mode || 'atk') === mode; }).reduce(function (b, x) {var __pi=__P.e(18297);try{ var v = (x.win ? 1000 : 0) + x.stage * 100 + x.wheel; return v > b.v ? { v: v, x: x } : b; }finally{__P.x(__pi)}}, { v: -1, x: null }).x; }finally{__P.x(__pi)}};
    var f = function (x) {var __pi=__P.e(18299);try{ return x ? (x.win ? '成功' : '「' + x.stageN + '」') + (x.stage >= 3 ? '，車輪戰 ' + x.wheel + ' 名' : '') : '尚無'; }finally{__P.x(__pi)}};
    var claimed = false; try { claimed = localStorage.getItem(WEEK) === String(weekOf()); } catch (e) {}
    return '最佳紀錄：攻城 ' + f(best('atk')) + '／守城 ' + f(best('def')) + '。本週攻城獎勵' + (claimed ? '已領取' : '可領取') + '。';
  }finally{__P.x(__pi)}};
  // 12-01 Ping：測試帳號擁有全部城堡、又戴滿進化遺物（不會被攻城），守城戰永遠不會自己來——給測試裝置一顆強制開啟的按鈕。
  //   走正式守城戰的流程（集結→宣戰→回防），只是跳過時間表和資格；測試裝置上守城戰本來就是一個人上場。
  var forceDef = function () {var __pi=__P.e(18301);try{
    var A = W.__afkSiege2;
    if (!A || typeof A.assemble !== 'function' || typeof A.answer !== 'function') { try { alert('守城戰還沒載入，請稍後再試。'); } catch (e) {} return false; }
    var why = busy(); if (why) { try { alert(why); } catch (e) {} return false; }
    try { if (typeof closeNpcInteraction === 'function') closeNpcInteraction(); } catch (e) {}
    try { A.assemble(); return A.answer(true); } catch (e) { console.warn('[siege-solo] forceDef', e); return false; }
  }finally{__P.x(__pi)}};
  // 12-01 23:28 Ping：舊版四關移除，一律用士氣戰；「新版守城攻城戰」開關也拿掉（血盟頁只留原本的守城戰開關）
  var block = function () {var __pi=__P.e(18304);try{
    var div = document.createElement('div');
    div.className = 'mt-3 w-full afk-ss-box';
    div.innerHTML = '<div class="grid grid-cols-2 gap-2"><button class="btn py-3 text-base font-bold bg-red-950 hover:bg-red-900 border border-red-500 text-white" data-ss="matk">⚔ 單人攻城・一夫萬敵</button>'
      + '<button class="btn py-3 text-base font-bold bg-sky-950 hover:bg-sky-900 border border-sky-500 text-white" data-ss="mdef">🏰 單人守城・一夫當關</button></div>'
      + '<div class="text-xs text-slate-400 mt-1 text-left">士氣戰：限時 30 分鐘，要在自由走動模式。攻城把守方士氣打到 0；守城撐到我方士氣 80。<br>' + lvName('atk') + '、' + lvName('def') + '：贏了下次 +1 級、輸了 −1 級，每級守軍 HP 與傷害跟著變；場內也會依你的狀況即時調整。</div>'
      + '<button class="btn mt-2 w-full py-2 text-sm font-bold bg-slate-800 hover:bg-slate-700 border border-slate-500 text-slate-100" data-ss="emblem">🎨 更改我方盟徽</button>'
      + '<button class="btn mt-2 w-full py-2 text-sm font-bold bg-amber-950 hover:bg-amber-900 border border-amber-500 text-amber-100" data-ss="force">🛡 強制開啟守城戰（敵軍立刻來襲）</button>'
      + '<div class="text-xs text-slate-400 mt-1 text-left">測試版：一個人上場（傭兵不出戰）。受到的治療 −50%，敵方的箭陣與重擊會把你的 HP 壓在三成上下；相消術可以用魔法屏障擋下。'
      + '攻城成功每週一次可領守城戰一半的獎勵。' + recLine() + '</div>';
    div.querySelectorAll('button[data-ss]').forEach(function (b) {var __pi=__P.e(18303);try{ b.onclick = function () {var __pi=__P.e(18302);try{ var k = b.getAttribute('data-ss'); if (k === 'force') forceDef(); else if (k === 'emblem') { try { W.__afkSiegeCrowd.editEmblem(div); } catch (e) {} } else if (k === 'matk' || k === 'mdef') start(k === 'mdef' ? 'def' : 'atk', true); else start(k); }finally{__P.x(__pi)}}; }finally{__P.x(__pi)}});
    return div;
  }finally{__P.x(__pi)}};
  if (typeof W.openSiegeSelect === 'function') {
    var oSel = W.openSiegeSelect;
    W.openSiegeSelect = function (faction, targetEl) {var __pi=__P.e(18306);try{
      var r = oSel.apply(this, arguments);
      try {
        var el = targetEl || document.getElementById('interaction-content');
        if (tester() && el && !el.querySelector('.afk-ss-box')) {
          var host = el.querySelector('.flex.flex-col') || el;
          // 12-02 Ping：之後正式版一律一個人上場 → 原本帶隊的攻城選項收起來，只留單人攻城／守城
          Array.prototype.slice.call(host.children).forEach(function (c) {var __pi=__P.e(18305);try{ if (c && c.style && !c.classList.contains('afk-ss-box')) c.style.display = 'none'; }finally{__P.x(__pi)}});
          var ttl = document.createElement('div'); ttl.className = 'text-amber-200 font-bold text-lg'; ttl.textContent = '⚔ 攻城戰・一個人上場'; host.appendChild(ttl);
          host.appendChild(block());
        }
      } catch (e) {}
      return r;
    }finally{__P.x(__pi)}};
    try { (0, eval)('openSiegeSelect = window.openSiegeSelect'); } catch (e) {}
  }
  if (typeof W.renderRiftEntrance === 'function') {
    var oEnt = W.renderRiftEntrance;
    W.renderRiftEntrance = function (container) {var __pi=__P.e(18307);try{
      var r = oEnt.apply(this, arguments);
      try { if (tester() && container && !container.querySelector('.afk-ss-box')) container.appendChild(block()); } catch (e) {}
      return r;
    }finally{__P.x(__pi)}};
  }
  W.__afkSiegeSolo = { start: start, onArch: onArch, forceDef: forceDef, leave: leave, finish: finish, CFG: CFG, get run() { return run; }, stagger: stagger, poise: poise, bench: bench, unbench: unbench, MAP: MAP, REC: REC };
}finally{__P.x(__pi)}})();
