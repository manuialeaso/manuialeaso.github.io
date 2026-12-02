var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* ============================================================================
 * afk-rift2.js — 時空裂痕重做（玩家 2026-10-29 晚，設計稿 docs/runes-design.md 第三版）
 *
 * 一、時間改用遊戲時間（所有模式）：原本用電腦時鐘，分頁在背景補跑時一整批都算「現在」，
 *     怪物等級、頭目比例、傷害倍率會一口氣跳上去。現在每一下都換算成「開場後經過幾下遊戲時間」。
 * 二、席琳三模式（席琳／瘋狂席琳／夢域鏡席琳）的新規則：
 *   ‧一趟最長 80 分鐘；撐滿 80 分鐘＝完全通關，自動結算。（11-18 Ping：改成 60 分鐘、難度 ×1.35、第 25／45 分鐘四龍降臨，見 TUNE；GD 照舊用 TUNE_GD）
 *   ‧2026-11-04（玩家）：出怪時間軸（等級 60 分到最高、四大龍 60 分起）、怪物攻擊力曲線（TUNE.dmgCurve）、時空侵蝕（同一隻頭目 180 秒沒倒，暴走再 +15%、每 10 秒再 +15%，抑制劑消不掉）、
 *     裂痕裡小怪代價／王的死亡詛咒／屍爆每秒最多一次（__afkRiftOnce）。
 *   ‧難度目標：撐到 60／70／80 分鐘，大約要曲線 60／70／80 的裝備（遺物 +10＋原版遺骸＋之魂／遺物 +15＋夢域遺骸／昇華支配 +2）。
 *     做法：20 分鐘後怪物 HP 隨時間成長；頭目出場 60 秒還沒倒就「時空暴走」，每秒對全隊造成真實傷害（越拖越重）；
 *           60 分鐘起全場每秒扣最大 HP（第二道壓力牆）。數字在 TUNE，用模擬工具對齊。
 *   ‧不吃任何掉寶加倍（兔腳、隊伍人數、席琳世界 ×3／×5…）；怪物專屬掉落表的遺物 ×10（0.0001% → 0.001%）。
 *     會變身的頭目只有最後一階會掉東西（核心原本就是這樣），所以整條只判定一次。
 *   ‧哀石系列：一般怪 1%、60 等以下頭目 10%、60 等以上頭目 25%、第 60 分鐘起頭目必掉；頭目另有 0.001% 掉該模式的失去光芒的符文石。
 *   ‧結算（取代原本的潘朵拉抽獎）：
 *       席琳：失去光芒的符文石（階段一）
 *       瘋狂：0～12 分階段一；12～76 分階段二；76 分以上或完全通關階段三
 *       夢域：0～12 分階段一；12～60 分階段二；60～76 分階段三；76 分以上或完全通關瘴骸·破材料（隨機一種）
 *       （玩家 2026-11-06）撐過 12 分鐘另給隨機遺物：瘋狂 +5、夢域 +10；每個角色每天最多 5 件（兩模式合計），超過改給階段一。
 *       夢域鏡模式的時空裂痕要一轉以上才能進入。
 *   ‧完全通關另給：瘴氣魔石 100／骸骨魔石 50／破空石 10。
 * 2026-11-03：席琳三模式的裂痕裡，場上有頭目時自動鎖定最早出場（暴走計時最久）的頭目（包 getTarget；原本變身頭目每一階都鎖在同一格，
 *   另一隻同時在場的頭目只吃到濺射、暴走一直疊 → 團滅）。暴走抑制劑（afk-riftsupply）用 calm() 把暴走層數歸零。
 * ========================================================================== */
(function () {
  'use strict';var __pi=__P.e(11081);try{
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'rift2', name: '時空裂痕重做（席琳三模式）', group: '遊戲玩法',
    desc: '時空裂痕改用遊戲時間；席琳三模式一趟 60 分鐘、越後面越難（頭目 60 秒沒倒會暴走、第 25／45 分鐘四龍降臨、50 分鐘起全場扣血），掉哀石系列與失去光芒的符文石，撐滿 60 分鐘給瘴骸·破材料' });
  var ON = !T || T.enabled('rift2');
  var RD = W.__afkRuneData;
  if (typeof W.enterRift !== 'function' || typeof W.spawnRiftMob !== 'function' || !RD) { console.warn('[AFK-rift2] 找不到時空裂痕，略過'); return; }
  var S = function () {var __pi=__P.e(10995);try{ return typeof state !== 'undefined' ? state : {}; }finally{__P.x(__pi)}};
  // ── 變身鏈後段不單獨進裂痕池（2026-11-03 fixD，修 bug；不跟 rift2 開關）──
  //   核心 _TRANSFORM_STAGE_IDS（js/05）在核心載入時就算好，外掛後來加的變身階段（afk-corrupt 的 cr_*_d2～d7、安塔瑞斯 s4～s7…）不在裡面
  //   → 最終階（例：深淵的時空巴拉卡斯）會直接在裂痕出場。這裡把所有 transformTo 的目標補進去；
  //   名字含四大龍的變身鏈：第一階補進 RIFT_DRAGONS（30 分鐘後才入池、場上最多 1 隻），整條的名字補進 RIFT_DRAGON_NAMES（任何一階在場都算「有龍」）。
  var DRAGON_RE = /安塔瑞斯|法利昂|巴拉卡斯|林德拜爾/;
  var fixStages = function () {var __pi=__P.e(11000);try{
    try {
      if (typeof DB === 'undefined' || !DB.mobs) return;
      var g = function (n) {var __pi=__P.e(10996);try{ try { return (0, eval)('typeof ' + n + ' !== "undefined" ? ' + n + ' : null'); } catch (e) { return null; } }finally{__P.x(__pi)}};
      var set = g('_TRANSFORM_STAGE_IDS'), ids = g('RIFT_DRAGONS'), names = g('RIFT_DRAGON_NAMES');
      var tgt = {};
      Object.keys(DB.mobs).forEach(function (id) {var __pi=__P.e(10997);try{ var t = DB.mobs[id] && DB.mobs[id].transformTo; if (t) tgt[t] = 1; }finally{__P.x(__pi)}});
      if (set && set.add) Object.keys(tgt).forEach(function (id) { set.add(id); });
      if (!ids || !names) return;
      Object.keys(DB.mobs).forEach(function (id) {var __pi=__P.e(10999);try{
        var m = DB.mobs[id]; if (!m || tgt[id] || !m.transformTo) return;
        var chain = [], cur = id, guard = 0;
        while (cur && DB.mobs[cur] && guard++ < 20) { chain.push(DB.mobs[cur].n); cur = DB.mobs[cur].transformTo; }
        if (!chain.some(function (n) { return DRAGON_RE.test(n || ''); })) return;
        if (ids.indexOf(id) < 0) ids.push(id);
        chain.forEach(function (n) {var __pi=__P.e(10998);try{ if (n && names.indexOf(n) < 0) names.push(n); }finally{__P.x(__pi)}});
      }finally{__P.x(__pi)}});
    } catch (e) { console.warn('[AFK-rift2] stages', e); }
  }finally{__P.x(__pi)}};
  fixStages(); W.addEventListener('load', fixStages);
  var P = function () {var __pi=__P.e(11001);try{ return (typeof player !== 'undefined' && player && player.cls) ? player : null; }finally{__P.x(__pi)}};
  // ── 副本／專屬頭目不進席琳三模式的裂痕池（玩家 2026-11-04：例 異界祭壇的半身／真‧吉爾塔斯）──
  //   判準（一條規則，不列名單）：頭目必須出現在至少一張「一般狩獵地圖」的出怪表裡才可以進池。
  //   一般狩獵地圖＝地圖選單的 野外／地監／傲慢之塔／海賊島／時空裂痕領域 分類＋風木地監（城堡）＋象牙塔隱藏區域＋遺忘之島，
  //   但去掉：外掛自建地圖（afk_*，副本／事件／任務）、支配者傲慢之塔（dom_tower*）、純頭目房、軍王之室與祭壇（KING_ROOMS）、
  //   四龍副本（ANTHARAS_AREA_BOSS）、不能離線掛機的地圖（__afkNoOfflineMaps）、攻城區、新兵修練場、夢幻之島。
  //   只靠程式叫出來、不在任何出怪表的頭目（任務、世界事件、地區頭目、最終決戰）自然也被排除。
  //   例外：核心的四大龍（安塔瑞斯／法利昂／巴拉卡斯／林德拜爾）本來就是裂痕設計的一部分，照舊 lvFull 分鐘後入池。
  var CORE_DRAGONS = ['antaras', 'fafurion', 'valakas', 'lindvior'];
  var banCache = null;
  var g0 = function (n) {var __pi=__P.e(11002);try{ try { return (0, eval)('typeof ' + n + ' !== "undefined" ? ' + n + ' : null'); } catch (e) { return null; } }finally{__P.x(__pi)}};
  var openMap = function (id, cat) {var __pi=__P.e(11003);try{
    if (!id || /^afk_|^dom_tower|^town_/.test(id) || id === 'rift_battle' || id === 'training' || id === 'dream_island') return false;
    var PB = g0('PURE_BOSS_MAPS') || [], KR = g0('KING_ROOMS') || {}, AA = g0('ANTHARAS_AREA_BOSS') || {};
    if (PB.indexOf(id) >= 0 || KR[id] || AA[id] || (W.__afkNoOfflineMaps || []).indexOf(id) >= 0) return false;
    try { if (typeof isSiegeArea === 'function' && isSiegeArea(id)) return false; } catch (e) {}
    return !!cat[id];
  }finally{__P.x(__pi)}};
  var riftBan = function () {var __pi=__P.e(11007);try{
    if (banCache) return banCache;
    var ban = {}, ok = {}, cat = {};
    try {
      var MC = g0('MAP_CATEGORIES') || {};
      ['wild', 'dungeon', 'tower', 'pirate_island', 'rift'].forEach(function (c) {var __pi=__P.e(11004);try{ (MC[c] || []).forEach(function (m) { if (m && m.v) cat[m.v] = 1; }); }finally{__P.x(__pi)}});
      (g0('CASTLE_EXTRA') || []).forEach(function (id) { cat[id] = 1; });
      var HP = g0('HIDDEN_AREA_PARENT') || {}; Object.keys(HP).forEach(function (k) { cat[HP[k]] = 1; });
      cat.oblivion_island = 1;
      Object.keys(DB.maps || {}).forEach(function (mid) {var __pi=__P.e(11005);try{ if (openMap(mid, cat)) (DB.maps[mid] || []).forEach(function (id) { ok[id] = 1; }); }finally{__P.x(__pi)}});
      Object.keys(DB.mobs).forEach(function (id) {var __pi=__P.e(11006);try{ var m = DB.mobs[id]; if (m && m.boss && !ok[id] && CORE_DRAGONS.indexOf(id) < 0) ban[id] = 1; }finally{__P.x(__pi)}});
    } catch (e) { console.warn('[AFK-rift2] ban', e); }
    if (document.readyState === 'complete') banCache = ban;   // 外掛的地圖與頭目都載完才固定下來
    return ban;
  }finally{__P.x(__pi)}};
  var esc = function (s) {var __pi=__P.e(11009);try{ return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {var __pi=__P.e(11008);try{ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }finally{__P.x(__pi)}}); }finally{__P.x(__pi)}};

  // GD之子的期待照舊用 80 分鐘制的曲線（11-18 席琳三模式改 60 分鐘制，GD 不動）
  var TUNE_GD = {
    hpFrom: 20, hpRate: { sherine: 0.035, mad: 0.0525, dream: 0.0525 },   // 20 分鐘起怪物 HP ×e^(rate×(分鐘−20))；席琳模式 0.067 → 0.035（玩家 2026-10-29：王族＋7 名轉生傭兵、冥皇套 +15 要能撐滿 80 分鐘；實測原本 63～65 分被頭目暴走團滅）
    hpBase: { sherine: 1, mad: 1, dream: 0.15 },   // 各模式怪物 HP 的基本倍率（夢域鏡本身已經 ×50，用這個把三模式拉到同一條難度線）
    enrageSec: 60, enrageMulti: 90, enragePct: 0.05, enrageStep: 0.05, enrageEvery: 10,   // 頭目 60 秒沒倒：每秒全隊最大 HP 5%，每 10 秒再 +5%
    wallFrom: 60, wallBase: 0.004, wallStep: 0.0025,   // 60 分鐘起全場每秒扣 0.4% 最大 HP，每分鐘再 +0.25%
    clearMin: 80,
    // 出怪時間軸（2026-11-03 23:39）：核心是開場 30 分鐘怪物等級就到上限 100、20 分鐘起一半機率出頭目、30 分鐘起出四大龍。
    //   席琳三模式改成：等級上限 lvFull 分鐘才到 100（四大龍同時才入池），bossHalf 分鐘起一半機率出頭目；之前每 5 分鐘一隻頭目。
    lvFull: 60, bossHalf: 20,
    // 怪物攻擊力（核心 riftDamageMult：30 分起每分鐘 +20%，70 分 ×9、100 分 ×15）。席琳三模式改成分段直線：
    //   [分鐘, 倍率]——開場 ×0.2、63 分 ×0.5、70 分 ×12、74 分 ×30、80 分 ×40（之間直線；80 分以後照最後一段的斜率繼續）
    //   2026-11-04（玩家）：60→67 分的爬升整段往後挪 3 分鐘（原本 60 ×0.5、67 ×12）；74／80 不動 → 每一分鐘都不比原本高
    dmgCurve: [[0, 0.2], [63, 0.5], [70, 12], [74, 30], [80, 40]],
    // 暴走：lateFrom 分鐘以後，每 10 秒的增量改成 enrageStepLate
    enrageLateFrom: 0, enrageStepLate: 0.05,
    // 時空侵蝕（2026-11-04）：同一隻頭目出場滿 erodeFrom 秒還沒倒，暴走再加 erodeStep，之後每 10 秒再加一次；暴走抑制劑消不掉這一段
    erodeFrom: 180, erodeStep: 0.15
  };
  // 11-18（Ping 10:58）：一趟壓縮成 60 分鐘、難度 ×1.35——時間點 ×0.75；通關那一刻的怪物 HP、攻擊、全場扣血都是舊版的 1.35 倍；
  //   四大龍在第 25、45 分鐘各出場一輪（四條依序，一次一條）當難度牆，45 分鐘起也照常進出怪池。
  var TUNE = W.__afkRift2Tune = W.__afkRift2Tune || {
    hpFrom: 15, hpRate: { sherine: 0.0533, mad: 0.0767, dream: 0.0767 },   // 15 分鐘起 HP ×e^(rate×(分鐘−15))；60 分鐘時＝舊版 80 分鐘 ×1.35（席琳 ×11.0、瘋狂／夢域 ×31.5）
    hpBase: { sherine: 1, mad: 1, dream: 0.15 },
    enrageSec: 60, enrageMulti: 90, enragePct: 0.05, enrageStep: 0.05, enrageEvery: 10,
    wallFrom: 50, wallBase: 0.004, wallStep: 0.003,   // 11-30 Ping：50 分鐘起全場每秒扣 0.4% 最大 HP，每分鐘再 +0.3%（60 分鐘 3.4%；原本 45 分鐘起 0.54%＋0.45%／分、60 分鐘 7.3%）
    clearMin: 60,
    lvFull: 45, bossHalf: 15,
    dmgCurve: [[0, 0.27], [40, 0.6], [47, 0.675], [50, 2], [52, 4], [55, 8], [58, 15], [60, 25]],   // 12-01 Ping：45–47 分不高於舊版、後段再放緩（11-30 版 45 分 ×1、60 分 ×30）
    enrageCap: 0.5,   // 12-01 Ping：暴走每秒扣血最多 50%（侵蝕另計）
    allyHitCap: 0.35, reviveInv: 30,   // 12-01 Ping：裂痕中頭目單次打傭兵最多扣最大 HP 35%；復活卷軸滿血復活＋3 秒（30 tick）無敵
    enrageLateFrom: 0, enrageStepLate: 0.05,
    erodeFrom: 180, erodeStep: 0.15,
    dragonWaves: [25, 45]   // 四大龍難度牆
  };
  var DROP = { mob: 0.01, bossLow: 0.10, bossHigh: 0.25, bossFrom: 35, box: 0.00001, relicX: 10,
    legend: 0.01, legendPct: 0.15, legendId: 'afk_rune_po_l' };   // 玩家 2026-10-29：席琳模式前 15% 時間（80 分的前 12 分）每次擊殺 1% 掉傳說符文「破」，給新手用；一趟最多一顆
  var SEG = { mad: [[9, 'box1'], [55, 'box2'], [1e9, 'box3']], dream: [[9, 'box1'], [35, 'box2'], [55, 'box3'], [1e9, 'fate']] };   // 11-18 Ping：60 分鐘制
  // 撐過 RELIC.min 分鐘另給隨機遺物（玩家 2026-11-06）：每個角色每天最多 RELIC.day 件，瘋狂與夢域鏡合計
  var RELIC = { min: 9, day: 3, lv: { mad: 5, dream: 10 } };   // 11-18 Ping：門檻 9 分、每天 3 件
  // 未滿 12 分鐘（撤離或戰死）改給隨機遺物（玩家 2026-11-06 15:17）：瘋狂 +0、夢域 +5；每個角色每天 3 件，跟上面的 5 件分開算；超過照舊給階段一
  var EARLY = { day: 3, lv: { mad: 0, dream: 0 } };   // 11-18 Ping：夢域也改 +0
  // ── GD之子的期待（Ping 11-12 12:00／12:24，設計稿 docs/gd-rift-design.md）──
  //   沒有進場條件；開場就是 60 分鐘的曲線、之後一直往上；只出頭目；吃次元裂縫規則；保底不生效；沒有時間限制、沒有結算。
  var GD = W.__afkGdTune = W.__afkGdTune || {
    from: 60,                      // 曲線從第幾分鐘開始
    lvStart: 40, lvPerMin: 2.5, lvSpan: 10,   // 頭目等級：40 級起（Ping 11-12 17:30），每分鐘 +2.5 級，取 [L, L+10]（Ping 11-12 17:13：打 10 分鐘還沒出王 → 原本 1 級起、每分鐘 +1.5 太慢）
    dropX: 10, rollN: 2,           // 掉落率 ×10；遺物、符文石每隻頭目判定 2 次
    p5: 0.01, p10: 0.000001,       // 掉到遺物的當下：1% 是 +5、0.0001% 是 +10
    s2: 0.00005, s3: 0.000001, dim: 0.0000001,   // 2★ 符文石 0.005%、3★ 0.0001%、次元符文石 0.00001%（每隻頭目）
    resEvery: 5, resStep: 50,      // 五抗每 5 分鐘 −50，沒有下限
    healFrom: 10, healEvery: 10, healStep: 0.1, healMax: 0.8,   // 治療降低（吸血不受影響）
    dmgFrom: 20, dmgEvery: 20, dmgStep: 0.1, dmgMax: 0.8         // 傷害降低
  };
  var gdOn = function () {var __pi=__P.e(11010);try{ return !!(ON && S().riftRun && S()._r2Mode === 'gd' && mapState && mapState.current === 'rift_battle'); }finally{__P.x(__pi)}};
  // 能進次元裂縫的角色（跟次元裂縫同一條件）：GD 套次元裂縫規則、掉落 ×10；其他角色維持正常難度與掉落率（Ping 11-12 17:13）
  var gdElite = function () {var __pi=__P.e(11011);try{ try { var D = W.__afkDimRift, p = P(); return !!(D && D.canOpen && p && D.canOpen(p) === ''); } catch (e) { return false; } }finally{__P.x(__pi)}};
  var gdStep = function (m, from, every, step, max) {var __pi=__P.e(11012);try{ return m < from ? 0 : Math.min(max, step * (1 + Math.floor((m - from) / every))); }finally{__P.x(__pi)}};
  var relicDay = function () {var __pi=__P.e(11013);try{ return Math.floor((Date.now() + 8 * 3600000) / 86400000); }finally{__P.x(__pi)}};
  var relicUsed = function (p) {var __pi=__P.e(11014);try{ var r = p && p.afkRift2RelicDay; return r && r.d === relicDay() ? (Number(r.n) || 0) : 0; }finally{__P.x(__pi)}};
  var earlyUsed = function (p) {var __pi=__P.e(11015);try{ var r = p && p.afkRift2EarlyDay; return r && r.d === relicDay() ? (Number(r.n) || 0) : 0; }finally{__P.x(__pi)}};
  var segTxt = function (mode) {var __pi=__P.e(11017);try{
    var sg = SEG[mode]; if (!sg) return '失去光芒的符文石（階段一）';
    var nm = { box1: '失去光芒的符文石（階段一）', box2: '失去光芒的符文石（階段二）', box3: '失去光芒的符文石（階段三）', fate: '瘴骸·破材料（隨機一種）' };
    var out = [], from = 0;
    sg.forEach(function (x, i) {var __pi=__P.e(11016);try{ out.push((i === sg.length - 1 ? from + ' 分以上或完全通關' : from + '～' + x[0] + ' 分') + '：' + nm[x[1]]); from = x[0]; }finally{__P.x(__pi)}});
    var lv = RELIC.lv[mode];
    var ev = EARLY.lv[mode];
    return out.join('；') + (ev != null ? '；未滿 ' + RELIC.min + ' 分鐘（撤離或戰死）改給隨機遺物 +' + ev + '（飾品、王者遺物、次元遺物等不會出現；每個角色每天最多 ' + EARLY.day + ' 件，瘋狂與夢域鏡合計；超過照舊給階段一）' : '') + (lv ? '；撐過 ' + RELIC.min + ' 分鐘另給隨機遺物 +' + lv + '（飾品、王者遺物、次元遺物等不會出現；每個角色每天最多 ' + RELIC.day + ' 件，瘋狂與夢域鏡合計；超過改給失去光芒的符文石（階段一））' : '');
  }finally{__P.x(__pi)}};
  // 裂痕裡每秒最多一次（玩家 2026-11-03 23:39）：小怪死亡代價、王的死亡詛咒、屍爆…同一秒好幾隻倒下只算一次。席琳三模式的裂痕才作用；其他地方一律放行。
  var onceAt = {};
  W.__afkRiftOnce = function (key) {var __pi=__P.e(11018);try{
    if (!rule()) return true;
    var t = S().ticks || 0, last = onceAt[key];
    if (last != null && t >= last && t - last < 10) return false;
    onceAt[key] = t; return true;
  }finally{__P.x(__pi)}};

  // ── 模式與時間 ──
  var modeNow = function () {var __pi=__P.e(11019);try{ var p = P(); if (!p || p.classicMode) return 'plain'; if (p.sherineMad && p.sherineDream) return 'dream'; if (p.sherineMad) return 'mad'; if (p.sherineWorld) return 'sherine'; return 'plain'; }finally{__P.x(__pi)}};
  var inRift = function () {var __pi=__P.e(11020);try{ return !!(S().riftRun && !S().dreamStar && mapState && mapState.current === 'rift_battle'); }finally{__P.x(__pi)}};   // 暗夢星迴不套用（2026-10-31：原本 HP ×0.15、時空暴走也套進去）
  var rule = function () {var __pi=__P.e(11021);try{ return ON && inRift() && S()._r2Mode && S()._r2Mode !== 'plain'; }finally{__P.x(__pi)}};
  var minutes = function () {var __pi=__P.e(11022);try{ var s = S(); return s._r2Start == null ? 0 : Math.max(0, ((s.ticks || 0) - s._r2Start) / 600); }finally{__P.x(__pi)}};
  var sync = function () {var __pi=__P.e(11023);try{
    var s = S(); if (!s.riftRun || s._r2Start == null) return;
    var now = Date.now();
    s.riftStartMs = now - ((s.ticks || 0) - s._r2Start) * 100;
    if (s._r2BossDue != null) s.riftBossDue = now + (s._r2BossDue - (s.ticks || 0)) * 100;
  }finally{__P.x(__pi)}};
  var oEnter = W.enterRift;
  W.enterRift = function () {var __pi=__P.e(11024);try{
    try {
      var p0 = P();
      if (ON && p0 && !S().dreamStar && modeNow() === 'dream' && !(Number(p0.rebirth) >= 1)) {   // 暗夢星迴也走 enterRift，不擋
        logSys('<span class="text-rose-300">夢域鏡的時空裂痕要一轉以上才能進入。</span>'); return;
      }
    } catch (e) {}
    var r = oEnter.apply(this, arguments);
    afterEnter(false);
    return r;
  }finally{__P.x(__pi)}};
  var afterEnter = function (gd) {var __pi=__P.e(11025);try{
    var s = S();
    if (s.riftRun) { s._riftRunKey = s.riftStartMs; s._r2Start = s.ticks || 0; s._r2BossDue = s._r2Start + 3000; s._r2World = modeNow(); s._r2Mode = gd ? 'gd' : modeNow(); s._r2Clear = false; s._r2Wall = 0; s._r2DwN = 0; s._r2Dq = null; s._r2Legend = false; s._r2GdRes = 0; s._r2GdElite = !!(gd && gdElite()); sync();
      if (gd) { try { logSys('<span class="font-bold" style="color:#f0abfc;">🌀 GD之子的期待：裂痕從第 ' + GD.from + ' 分鐘的強度開始，而且不會停下來。只會出現頭目；撐得越久，掉落越好。</span>'); } catch (e) {} try { if (typeof recomputeStats === 'function') recomputeStats(); } catch (e) {} } }
  }finally{__P.x(__pi)}};
  // GD之子的期待的入口：沒有進場條件、不用龜裂之核；上一趟的獎勵還沒領也能進（離場時原封不動放回去）
  W.afkGdEnter = function () {var __pi=__P.e(11026);try{
    if (!ON) return;
    var p = P(), s = S(); if (!p || s.riftRun) return;
    if (typeof mercenaryRoleBattleBlocked === 'function' && mercenaryRoleBattleBlocked('rift_battle')) return;
    var st = p.statuses || {};
    if (st.stone > 0 || st.paralyze > 0 || st.freeze > 0 || st.stun > 0 || st.sleep > 0) { logSys('你目前無法行動（石化／麻痺／冰凍／暈眩），無法進入時空裂痕。'); return; }
    var keep = { ms: p.riftRewardMs, info: p.afkRift2Reward || null };
    try { keep.rank = JSON.stringify([p.riftRank || null, p.riftRankSherine || null]); } catch (e) {}
    p._gdKeep = keep;
    s.riftRun = true; s.riftStartMs = Date.now(); s.riftBossDue = Date.now() + 300000;
    enterRiftMap();
    afterEnter(true);
    try { saveGame(); } catch (e) {}
  }finally{__P.x(__pi)}};
  var oSpawn = W.spawnRiftMob;
  // 核心抽一隻、抽到副本專屬頭目就重抽（拒絕取樣＝在允許的頭目裡一樣平均）
  var pickOk = function (boss, minLv, maxLv, ks) {var __pi=__P.e(11027);try{
    var ban = riftBan();
    for (var k = 0; k < 40; k++) { var id = pickRiftMob(boss, minLv, maxLv, ks); if (!id) return null; if (!ban[id]) return id; }
    return null;
  }finally{__P.x(__pi)}};
  // 四大龍難度牆（11-18 Ping）：第 25、45 分鐘各來一輪，四條龍依序出場（場上一次一條，前一條倒下才換下一條）
  var DRAGON_NM = { antaras: '安塔瑞斯', fafurion: '法利昂', lindvior: '林德拜爾', valakas: '巴拉卡斯' };
  var dragonAlive = function () {var __pi=__P.e(11029);try{
    var names = g0('RIFT_DRAGON_NAMES') || [];
    return (mapState.mobs || []).some(function (x) {var __pi=__P.e(11028);try{ return x && !x._dead && x.curHp > 0 && (CORE_DRAGONS.indexOf(x.mobId || x.id) >= 0 || names.indexOf(x.n) >= 0 || /安塔瑞斯|法利昂|巴拉卡斯|林德拜爾/.test(x.n || '')); }finally{__P.x(__pi)}});
  }finally{__P.x(__pi)}};
  var dragonWall = function (idx, m) {var __pi=__P.e(11030);try{
    var s = S(), W2 = TUNE.dragonWaves || [];
    var n = Number(s._r2DwN) || 0;
    if (n < W2.length && m >= W2[n]) {
      s._r2DwN = n + 1;
      s._r2Dq = CORE_DRAGONS.filter(function (id) { return DB.mobs[id]; }).sort(function () { return Math.random() - 0.5; });
      try { logC('<span class="font-bold" style="color:#fb7185;">【四龍降臨】</span>第 ' + W2[n] + ' 分鐘，時空裂開了一道更深的口子——四大龍要一條接一條地來了。'); } catch (e) {}
    }
    if (!s._r2Dq || !s._r2Dq.length || dragonAlive()) return false;
    var id = s._r2Dq.shift(), base = DB.mobs[id]; if (!base) return false;
    mapState.mobs[idx] = Object.assign({}, base, { mobId: id, curHp: base.hp, uid: uid(), _born: ++_mobBornSeq, _magCd: {}, justHit: false, st: newMobStatus() });
    applySherineBuff(idx);
    if (mapState.mobs[idx].hard) initHardSkin(mapState.mobs[idx]);
    applySherineGrace(idx);
    if (typeof vfxBossEntrance === 'function') { try { vfxBossEntrance(mapState.mobs[idx]); } catch (e) {} }
    if (!s.ff && typeof renderMobs === 'function') renderMobs();
    return true;
  }finally{__P.x(__pi)}};
  // 席琳三模式的出怪（照核心 spawnRiftMob，只換時間軸；暗夢星迴不經過這裡——rule() 已排除）
  var spawnMine = function (idx) {var __pi=__P.e(11031);try{
    var s = S(), t = s.ticks || 0, m = minutes(), gd = s._r2Mode === 'gd';
    var ks = gd ? (m + GD.from) * 60 * (30 / TUNE_GD.lvFull) : m * 60 * (30 / TUNE.lvFull);   // 換算成核心時間軸的秒數：lvFull 分鐘 ↔ 核心的 30 分鐘
    var inc = Math.floor(ks / 30), minLv = Math.min(40, 1 + inc), maxLv = Math.min(100, 40 + inc);
    if (gd) { var L = Math.min(100, Math.floor(GD.lvStart + GD.lvPerMin * m)); minLv = Math.max(1, Math.min(L, 100 - GD.lvSpan)); maxLv = Math.min(200, L + GD.lvSpan); }
    if (!gd && dragonWall(idx, m)) return;
    var isBoss;
    if (gd) isBoss = true;   // GD之子的期待：只出頭目
    else if (m >= TUNE.bossHalf) isBoss = Math.random() < 0.5;
    else if (s._r2BossDue != null && t >= s._r2BossDue) { isBoss = true; s._r2BossDue = t + 3000; }
    else isBoss = false;
    var id = pickOk(isBoss, minLv, maxLv, ks) || (gd ? (pickOk(true, 1, maxLv + 20, ks) || pickOk(true, 1, 999, ks)) : pickOk(!isBoss, minLv, maxLv, ks));
    if (!id) return;
    var base = DB.mobs[id];
    mapState.mobs[idx] = Object.assign({}, base, { mobId: id, curHp: base.hp, uid: uid(), _born: ++_mobBornSeq, _magCd: {}, justHit: false, st: newMobStatus() });
    applySherineBuff(idx);
    if (mapState.mobs[idx].hard) initHardSkin(mapState.mobs[idx]);
    applySherineGrace(idx);
    if (base.boss && typeof vfxBossEntrance === 'function') { try { vfxBossEntrance(mapState.mobs[idx]); } catch (e) {} }
    if (!s.ff && typeof renderMobs === 'function') renderMobs();
  }finally{__P.x(__pi)}};
  // 怪物攻擊力（席琳三模式）：TUNE.dmgCurve 分段直線，取代核心「30 分起每分鐘 +20%」
  var dmgMult = function (m, gd) {var __pi=__P.e(11032);try{
    var c = (gd ? TUNE_GD : TUNE).dmgCurve || []; if (!c.length) return 1;
    if (m <= c[0][0]) return c[0][1];
    for (var i = 1; i < c.length; i++) if (m <= c[i][0]) { var a = c[i - 1], b = c[i]; return a[1] + (b[1] - a[1]) * (m - a[0]) / (b[0] - a[0]); }
    var y = c[c.length - 2], z = c[c.length - 1]; return z[1] + (z[1] - y[1]) / (z[0] - y[0]) * (m - z[0]);
  }finally{__P.x(__pi)}};
  if (typeof W.riftDamageMult === 'function') {
    var oRDM = W.riftDamageMult;
    W.riftDamageMult = function () {var __pi=__P.e(11033);try{ try { if (rule()) { var g = S()._r2Mode === 'gd'; return dmgMult(minutes() + (g ? GD.from : 0), g); } } catch (e) {} return oRDM.apply(this, arguments); }finally{__P.x(__pi)}};
    try { (0, eval)('riftDamageMult = window.riftDamageMult'); } catch (e) {}
  }
  W.spawnRiftMob = function (idx) {var __pi=__P.e(11034);try{
    sync();
    try { if (rule() && typeof pickRiftMob === 'function') { spawnMine(idx); sync(); return; } } catch (e) { console.warn('[AFK-rift2] spawn', e); }
    var s = S(), due0 = s.riftBossDue;
    var r = oSpawn.apply(this, arguments);
    if (s.riftBossDue !== due0 && s._r2Start != null) s._r2BossDue = (s.ticks || 0) + Math.round((s.riftBossDue - Date.now()) / 100);
    return r;
  }finally{__P.x(__pi)}};
  // 停留時間也用遊戲時間（riftEndRun 讀 Date.now()−riftStartMs）
  var oEnd = W.riftEndRun;
  W.riftEndRun = function () {var __pi=__P.e(11035);try{
    var s = S(), p = P();
    if (!s.riftRun) return oEnd.apply(this, arguments);
    sync();
    var info = { mode: s.dreamStar ? 'plain' : (s._r2Mode || 'plain'), min: minutes(), clear: !!s._r2Clear };   // 暗夢星迴沒有裂痕獎勵
    var r = oEnd.apply(this, arguments);
    try { if (ON && p && info.mode !== 'plain' && info.mode !== 'gd') p.afkRift2Reward = info; } catch (e) {}
    if (info.mode === 'gd') {   // GD之子的期待：沒有結算；記最久紀錄
      try { if (p) { var kp = p._gdKeep || {}; p.riftRewardMs = kp.ms != null ? kp.ms : null; p.afkRift2Reward = kp.info || null; if (kp.rank) { try { var rk = JSON.parse(kp.rank); p.riftRank = rk[0] || undefined; p.riftRankSherine = rk[1] || undefined; } catch (e2) {} } delete p._gdKeep; var best = Number(p.afkGdBest) || 0; if (info.min > best) p.afkGdBest = Math.floor(info.min * 10) / 10; logSys('<span class="font-bold" style="color:#f0abfc;">🌀 GD之子的期待：撐了 ' + Math.floor(info.min) + ' 分鐘' + (info.min > best ? '（新紀錄）' : '（最久 ' + Math.floor(best) + ' 分鐘）') + '。這個難度沒有結算獎勵。</span>'); } } catch (e) {}
      s._r2Mode = null; try { if (typeof recomputeStats === 'function') recomputeStats(); } catch (e) {}
    }
    s._r2Start = null; s._r2BossDue = null;
    try { if (p) delete p.afkRiftLive; } catch (e) {}
    return r;
  }finally{__P.x(__pi)}};

  // ── 斷線保底結算（Ping 11-18 10:26 選方案一）──
  //   裂痕裡每次存檔都把「撐了幾分鐘、模式、有沒有完全通關」記進 player.afkRiftLive；
  //   頁面被關掉、手機背景清掉、斷線，下次開遊戲時照記錄的時間自動結算（跟撤離一樣：照樣記排名、發獎勵、60 分鐘任務也算）。
  //   暗夢星迴（試煉頭目）不是比時間的，斷線就只清掉記錄。裂痕裡每 60 秒多存一次檔，最多少算一分鐘。
  var liveOf = function () {var __pi=__P.e(11036);try{
    var s = S(); if (!s.riftRun || s.dreamStar) return null;
    sync();
    return { v: 1, mode: s._r2Mode || 'plain', min: minutes(), clear: !!s._r2Clear, ms: Math.max(0, Date.now() - (s.riftStartMs || Date.now())), t: Date.now() };
  }finally{__P.x(__pi)}};
  if (typeof W.saveGame === 'function' && !W.saveGame.__afkRiftLive) {
    var oSave = W.saveGame;
    W.saveGame = function () {var __pi=__P.e(11037);try{
      try { var p = P(), lv = liveOf(); if (p && lv) p.afkRiftLive = lv; } catch (e) {}   // 清掉只在正常離開（riftEndRun）或斷線結算時
      return oSave.apply(this, arguments);
    }finally{__P.x(__pi)}};
    W.saveGame.__afkRiftLive = true;
    try { (0, eval)('saveGame = window.saveGame'); } catch (e) {}
  }
  setInterval(function () {var __pi=__P.e(11038);try{ try { if (S().riftRun && !S().dreamStar && typeof W.saveGame === 'function') W.saveGame(); } catch (e) {} }finally{__P.x(__pi)}}, 60000);
  var resume = function () {var __pi=__P.e(11039);try{
    var p = P(), s = S(); if (!p || !p.afkRiftLive || s.riftRun) return;
    var lv = p.afkRiftLive; delete p.afkRiftLive;
    if (!lv || typeof lv !== 'object' || !(lv.min >= 0)) return;
    try {
      // 把那一趟擺回去再走一次正常的離開流程（排名、獎勵、劇情任務都照算）
      s.riftRun = true; s.dreamStar = false;
      s.riftStartMs = Date.now() - Math.max(0, Number(lv.min) * 60000);
      s._r2Start = (s.ticks || 0) - Math.round(Number(lv.min) * 600);
      s._r2Mode = lv.mode || 'plain'; s._r2Clear = !!lv.clear; s._riftRunKey = s.riftStartMs;
      W.riftEndRun();
      if (typeof logSys === 'function') logSys('<span class="font-bold" style="color:#c4b5fd;">🌀 上次在時空裂痕裡斷線了（撐了 ' + Math.floor(lv.min) + ' 分鐘），已經照斷線前的時間結算。請到時空裂痕入口「領取獎勵」。</span>');
      try { setMapSelectors('town_rift'); changeMap(true); } catch (e) {}
      if (typeof W.saveGame === 'function') W.saveGame();
    } catch (e) { console.warn('[AFK-rift2] resume', e); s.riftRun = false; s._r2Start = null; }
  }finally{__P.x(__pi)}};
  if (typeof W.loadGame === 'function') {
    var oLoadR = W.loadGame;
    W.loadGame = function () {var __pi=__P.e(11040);try{ var r = oLoadR.apply(this, arguments); setTimeout(resume, 1500); return r; }finally{__P.x(__pi)}};
    try { (0, eval)('loadGame = window.loadGame'); } catch (e) {}
  }
  W.addEventListener('load', function () { setTimeout(resume, 4000); });
  W.__afkRiftResume = resume;

  // ── 難度 ──
  var hpMult = function (mode, m, gd) {var __pi=__P.e(11041);try{ var TT = gd ? TUNE_GD : TUNE, rate = (TT.hpRate || {})[mode] || 0, base = (TT.hpBase || {})[mode] || 1; return base * (m > TT.hpFrom ? Math.exp(rate * (m - TT.hpFrom)) : 1); }finally{__P.x(__pi)}};
  var members = function () {var __pi=__P.e(11043);try{ var out = []; if (!player.dead) out.push(player); GiranPartyView.combatAllies().forEach(function (x) {var __pi=__P.e(11042);try{ if (x && !x._downed && (x.curHp || 0) > 0) out.push(x); }finally{__P.x(__pi)}}); return out; }finally{__P.x(__pi)}};
  // ── 12-01 Ping：傭兵在裂痕裡的存活 ──
  var allyInv = function (a) {var __pi=__P.e(11044);try{ return !!(a && a._r2Inv && (S().ticks || 0) < a._r2Inv); }finally{__P.x(__pi)}};
  W.__afkRiftAllyInv = allyInv;
  // 無敵期間任何來源都扣不了 HP（侵蝕扣血、鮮血皇帝、擊殺反噬等都直接改 curHp，不走受傷流程）；時間到自動拆掉
  var shield = function (a) {var __pi=__P.e(11046);try{
    var v = a.curHp;
    try {
      Object.defineProperty(a, 'curHp', { configurable: true, enumerable: true,
        get: function () { return v; },
        set: function (n) {var __pi=__P.e(11045);try{
          if (allyInv(a)) { if (n < v) return; v = n; return; }
          delete a.curHp; a.curHp = n;
        }finally{__P.x(__pi)}} });
    } catch (e) {}
  }finally{__P.x(__pi)}};
  var guardAlly = function () {var __pi=__P.e(11050);try{
    var R = W.AFK_RELIC_RUNTIME;
    if (R && typeof R.incoming === 'function' && !R.incoming.__r2Ally) {
      var oInc = R.incoming;
      R.incoming = function (actor, amount, attacker) {var __pi=__P.e(11047);try{
        var d = oInc.apply(this, arguments);
        try {
          if (actor && actor !== player && actor._allyName != null && inRift()) {
            if (allyInv(actor)) d = 0;
            else if (attacker && attacker.boss && TUNE.allyHitCap) d = Math.min(d, Math.max(1, Math.floor((actor.mhp || 1) * TUNE.allyHitCap)));
            var st = actor._incoming || null; if (st && st.pending) st.pending.damage = d;
          }
        } catch (e) {}
        return d;
      }finally{__P.x(__pi)}};
      R.incoming.__r2Ally = true;
    }
    if (typeof W._reviveAllyDone === 'function' && !W._reviveAllyDone.__r2Ally) {
      var oRev = W._reviveAllyDone;
      W._reviveAllyDone = function (ally, via) {var __pi=__P.e(11049);try{
        if (!inRift()) return oRev.apply(this, arguments);
        var oLog = W.logSys, r;
        if (typeof oLog === 'function') W.logSys = function (h) {var __pi=__P.e(11048);try{ return oLog.call(this, String(h).replace('（HP 50%）', '（滿血、3 秒無敵）')); }finally{__P.x(__pi)}};
        try { r = oRev.apply(this, arguments); } finally { if (typeof oLog === 'function') W.logSys = oLog; }
        if (ally && !ally._downed) { ally._r2Inv = 0; ally.curHp = ally.mhp || ally.curHp; ally._r2Inv = (S().ticks || 0) + (TUNE.reviveInv || 30); shield(ally); }
        return r;
      }finally{__P.x(__pi)}};
      W._reviveAllyDone.__r2Ally = true;
      try { (0, eval)('_reviveAllyDone = window._reviveAllyDone'); } catch (e) {}
    }
  }finally{__P.x(__pi)}};
  guardAlly(); W.addEventListener('load', function () { setTimeout(guardAlly, 3000); });
  var hurtAll = function (pct, why) {var __pi=__P.e(11052);try{
    var dead = false;
    members().forEach(function (t) {var __pi=__P.e(11051);try{
      if (dead) return;
      if (t !== player && allyInv(t)) return;
      var dmg = Math.max(1, Math.floor((t.mhp || 1) * pct));
      if (typeof W.__afkTrueCut === 'function') dmg = W.__afkTrueCut(t, dmg);   // 符文「骸」
      if (t === player) { player.hp -= dmg; if (player.hp <= 0 && typeof killPlayer === 'function') { killPlayer(); dead = true; } }
      else { t.curHp -= dmg; if (t.curHp <= 0) { t.curHp = 0; t._downed = true; t._reviveCd = 150; } }
    }finally{__P.x(__pi)}});
    return dead;
  }finally{__P.x(__pi)}};
  // 頭目暴走：出場 sec 秒（兩隻以上 90 秒）還沒倒 → 每秒全隊最大 HP enragePct，每 enrageEvery 秒再 +enrageStep。
  //   暴走抑制劑（afk-riftsupply，玩家 2026-11-03）：把「再 +」的層數歸零——從使用那一刻重新起算（x._r2.calm），仍是 enragePct 起跳。
  var liveBosses = function () {var __pi=__P.e(11054);try{ return (mapState.mobs || []).filter(function (x) {var __pi=__P.e(11053);try{ return x && x.boss && !x._dead && x.curHp > 0 && x._r2; }finally{__P.x(__pi)}}); }finally{__P.x(__pi)}};
  var enrageNow = function () {var __pi=__P.e(11056);try{
    var t = S().ticks || 0, worst = 0, who = null, stacks = 0;
    var bosses = liveBosses();
    var sec = bosses.length >= 2 ? TUNE.enrageMulti : TUNE.enrageSec;   // 玩家 2026-10-29：同時好幾隻王在場時放寬到 90 秒
    bosses.forEach(function (x) {var __pi=__P.e(11055);try{
      var age = (t - x._r2.born) / 10;
      if (age >= sec) {
        var from = Math.max(sec, x._r2.calm != null ? (x._r2.calm - x._r2.born) / 10 : 0);
        var k = Math.floor(Math.max(0, age - from) / TUNE.enrageEvery), e = TUNE.enragePct + (minutes() >= (TUNE.enrageLateFrom || 1e9) ? (TUNE.enrageStepLate || TUNE.enrageStep) : TUNE.enrageStep) * k;
        if (TUNE.enrageCap) e = Math.min(e, TUNE.enrageCap);
        if (TUNE.erodeFrom && age >= TUNE.erodeFrom) e += (TUNE.erodeStep || 0) * (1 + Math.floor((age - TUNE.erodeFrom) / TUNE.enrageEvery));
        if (e > worst) { worst = e; who = x; stacks = k; }
      }
    }finally{__P.x(__pi)}});
    return { pct: worst, who: who, stacks: stacks };
  }finally{__P.x(__pi)}};
  var calm = function () {var __pi=__P.e(11057);try{
    if (!rule()) return 0;
    var t = S().ticks || 0, n = 0;
    liveBosses().forEach(function (x) { x._r2.calm = t; n++; });
    lastLog.enrage = null;
    return n;
  }finally{__P.x(__pi)}};
  var logC = function (h) {var __pi=__P.e(11058);try{ try { if (!S().ff) logCombat(h, 'enemy'); } catch (e) {} }finally{__P.x(__pi)}};
  var lastLog = {};
  var step = function () {var __pi=__P.e(11060);try{
    var s = S(); if (!rule()) return;
    var m = minutes(), mode = s._r2Mode, t = s.ticks || 0, gd = mode === 'gd';
    if (gd) { mode = s._r2World && s._r2World !== 'plain' ? s._r2World : 'sherine'; m += GD.from; }   // GD：曲線從 60 分鐘起、沒有通關
    // 五抗每 5 分鐘 −50（GD）：階段變了就重算面板
    if (gd) { var rs = Math.floor((m - GD.from) / GD.resEvery); if (rs !== s._r2GdRes) { s._r2GdRes = rs; try { if (typeof recomputeStats === 'function') recomputeStats(); } catch (e) {} if (rs > 0) logC('<span class="font-bold" style="color:#f0abfc;">【時空腐蝕】</span>五屬性抗性 −' + (rs * GD.resStep) + '。'); } }
    // 撐滿 80 分鐘：完全通關
    if (!gd && m >= TUNE.clearMin) {
      s._r2Clear = true;
      try { logSys('<span class="font-bold" style="color:#fde68a;">🌀 你在時空裂痕撐滿了 ' + TUNE.clearMin + ' 分鐘——裂痕在你面前閉合（完全通關）。</span>'); } catch (e) {}
      try { W.riftEndRun(); setMapSelectors('town_rift'); changeMap(true); saveGame(); } catch (e) { console.warn('[AFK-rift2] clear', e); }
      return;
    }
    // 新出場的怪：HP 隨時間成長（含變身後的下一階）
    var k = hpMult(mode, m, gd);
    (mapState.mobs || []).forEach(function (x) {var __pi=__P.e(11059);try{
      if (!x || x._r2 || x._dead) return;
      x._r2 = { born: t };
      if (k !== 1) { x.hp = Math.max(1, Math.floor(x.hp * k)); x.curHp = Math.max(1, Math.floor((x.curHp || x.hp) * k)); if (x.curHp > x.hp) x.curHp = x.hp; }
    }finally{__P.x(__pi)}});
    if (t % 10) return;
    // 頭目暴走
    var en = enrageNow(), worst = en.pct, who = en.who;
    if (worst > 0) {
      if (lastLog.enrage !== who) { lastLog.enrage = who; logC('<span class="font-bold" style="color:#f472b6;">【時空暴走】</span>' + esc(who.n) + ' 拖得太久，扭曲的時空開始撕裂全隊（每秒最大 HP ' + Math.round(worst * 100) + '%，越拖越重）。'); }
      if (hurtAll(worst, '時空暴走')) return;
    }
    // 60 分鐘起：全場壓力牆
    var TW = gd ? TUNE_GD : TUNE;
    if (m >= TW.wallFrom) {
      var w = TW.wallBase + TW.wallStep * Math.floor(m - TW.wallFrom);
      if (s._r2Wall !== Math.floor(m)) { s._r2Wall = Math.floor(m); logC('<span class="font-bold" style="color:#c084fc;">【裂痕崩塌】</span>時空正在崩落，全隊每秒失去最大 HP ' + (Math.round(w * 1000) / 10) + '%。'); }
      if (hurtAll(w, '裂痕崩塌')) return;
    }
  }finally{__P.x(__pi)}};
  if (typeof W.tick === 'function') {
    var oTick = W.tick;
    W.tick = function () {var __pi=__P.e(11061);try{
      sync();
      var r = oTick.apply(this, arguments);
      try { step(); } catch (e) { console.warn('[AFK-rift2] tick', e); }
      return r;
    }finally{__P.x(__pi)}};
  }

  // ── 目標（玩家 2026-11-03 回報「深淵的時空巴拉卡斯打不動」）──
  //   核心 getTarget 只在目前目標死掉時才換人，而會變身的頭目（安塔瑞斯七階…）每一階都在同一格、目標一直鎖著它；
  //   同時在場的另一隻頭目（例：直接出場的深淵的時空巴拉卡斯）就只吃得到濺射與持續傷害，加上夢域頭目每秒回 0.1%，幾乎不掉血，
  //   但牠的暴走計時一直在走（變身的那隻每一階重新計時）→ 時空暴走越疊越高、團滅。
  //   修正：席琳三模式的裂痕裡，場上有頭目時一律鎖定「最早出場（暴走計時最久）」的那隻頭目。
  var oldestBoss = function () {var __pi=__P.e(11063);try{ var b = null; liveBosses().forEach(function (x) {var __pi=__P.e(11062);try{ if (!b || x._r2.born < b._r2.born) b = x; }finally{__P.x(__pi)}}); return b; }finally{__P.x(__pi)}};
  if (typeof W.getTarget === 'function') {
    var oGT = W.getTarget;
    W.getTarget = function () {var __pi=__P.e(11064);try{
      var t = oGT.apply(this, arguments);
      try {
        if (rule()) {
          var f = oldestBoss();
          if (f && f !== t) { var i = mapState.mobs.indexOf(f); if (i >= 0) { mapState.targetIdx = i; if (!S().ff && typeof renderMobs === 'function') renderMobs(); return f; } }
        }
      } catch (e) {}
      return t;
    }finally{__P.x(__pi)}};
    try { (0, eval)('getTarget = window.getTarget'); } catch (e) {}
  }

  // ── 掉落 ──
  W.__afkRiftDrop = function (itemId, pct, mob) {var __pi=__P.e(11065);try{
    if (!rule()) return null;
    var d = DB.items[itemId], gd = S()._r2Mode === 'gd', x = gd && S()._r2GdElite ? GD.dropX : 1;   // GD之子的期待：能進次元裂縫的角色再 ×10（Ping 11-12 17:13；其他角色維持正常掉落率）
    var q = (d && d.relic ? pct * DROP.relicX : pct) * x;
    if (gd && d && d.relic) {   // GD：遺物每隻頭目判定 2 次；掉到的當下判定 +5／+10
      for (var i = 0; i < GD.rollN; i++) if (Math.random() < q / 100) gdRelic(itemId, mob);
      return 0;
    }
    return q;   // 不吃任何加倍；遺物 ×10
  }finally{__P.x(__pi)}};
  ['partyDropRate', '__afkRelicDropMult'].forEach(function (fn) {var __pi=__P.e(11067);try{
    if (typeof W[fn] !== 'function') return;
    var o = W[fn];
    W[fn] = function (x) {var __pi=__P.e(11066);try{ if (rule()) return fn === 'partyDropRate' ? x : 1; return o.apply(this, arguments); }finally{__P.x(__pi)}};
  }finally{__P.x(__pi)}});
  // GD：掉到遺物的當下判定強化值
  var gdRelic = function (itemId, mob) {var __pi=__P.e(11068);try{
    var R = W.__afkRelicPlus, r = Math.random(), n = r < GD.p10 ? 10 : (r < GD.p10 + GD.p5 ? 5 : 0), id = itemId;
    try { if (DB.items[itemId] && DB.items[itemId].type === 'acc') n = 0; } catch (e) {}   // 11-20 Ping：飾品不吃裂痕給的強化值
    if (n && R && R.makeId) {
      try { var d = DB.items[itemId]; n = Math.min(n, d && d.type === 'acc' ? 10 : 15); var fx = null;
        if (n >= R.fxAt(itemId)) { var ds = R.donorsFor(itemId); fx = ds.length ? ds[Math.floor(Math.random() * ds.length)] : null; }
        var nid = R.makeId(itemId, n, fx); if (R.ensure(nid)) { R.remember && R.remember(nid); id = nid; } } catch (e) { id = itemId; }
    }
    gainItem(id, 1, true, true);
    try { logSys('<span class="text-amber-300 font-bold">✦ 極稀有！' + esc(mob && mob.n || '頭目') + ' 留下了 ' + DB.items[id].n + '。</span>'); } catch (e) {}
  }finally{__P.x(__pi)}};
  // GD：隨機一顆可以升星的符文，指定星數
  var gdRune = function (star) {var __pi=__P.e(11070);try{
    var pool = (RD.list || []).filter(function (r) {var __pi=__P.e(11069);try{ return RD.starOk(r) && DB.items[RD.starId(r.id, star)]; }finally{__P.x(__pi)}});
    if (!pool.length) return null;
    return RD.starId(pool[Math.floor(Math.random() * pool.length)].id, star);
  }finally{__P.x(__pi)}};
  if (typeof W.killMob === 'function') {
    var oKill = W.killMob;
    W.killMob = function (idx) {var __pi=__P.e(11073);try{
      var m = mapState.mobs ? mapState.mobs[idx] : null, on = rule(), mode = S()._r2Mode, mm = minutes(), gd = mode === 'gd';
      if (gd) { mode = S()._r2World && S()._r2World !== 'plain' ? S()._r2World : 'sherine'; mm += GD.from; }
      var r = oKill.apply(this, arguments);
      try {
        if (on && m && m._dead && !m._r2Paid) {
          m._r2Paid = true;
          var dust = RD.DUST[mode], lv = m.lv || 0;
          var rate = !m.boss ? DROP.mob : (mm >= DROP.bossFrom ? 1 : (lv >= 60 ? DROP.bossHigh : DROP.bossLow));
          if (dust && Math.random() < rate) gainItem(dust, 1, true, true);
          var stage = { sherine: 1, mad: 2, dream: 3 }[mode];
          var S0 = S();
          if (!gd && mode === 'sherine' && mm < TUNE.clearMin * DROP.legendPct && !S0._r2Legend && DB.items[DROP.legendId] && Math.random() < DROP.legend) {
            S0._r2Legend = true; gainItem(DROP.legendId, 1, true, true);
            try { logSys('<span class="text-amber-300 font-bold">✦ 傳說！' + esc(m.n) + ' 的殘影裡掉出了 ' + DB.items[DROP.legendId].n + '。</span>'); } catch (e) {}
          }
          for (var bi = 0; bi < (gd ? GD.rollN : 1); bi++)   // GD：符文石箱每隻頭目判定 2 次、機率 ×10
            if (m.boss && stage && Math.random() < DROP.box * (gd && S()._r2GdElite ? GD.dropX : 1)) { gainItem(RD.BOX[stage], 1, true, true); try { logSys('<span class="text-amber-300 font-bold">✦ 極稀有！' + esc(m.n) + ' 留下了 ' + DB.items[RD.BOX[stage]].n + '。</span>'); } catch (e) {} }
          if (gd && m.boss) {   // GD：2★／3★ 符文石、次元符文石
            var gx = [[GD.s2, function () { return gdRune(2); }], [GD.s3, function () { return gdRune(3); }], [GD.dim, function () {var __pi=__P.e(11071);try{ return DB.items.afk_rune_dim ? 'afk_rune_dim' : null; }finally{__P.x(__pi)}}]];
            gx.forEach(function (g) {var __pi=__P.e(11072);try{ if (Math.random() < g[0]) { var gid = g[1](); if (gid && DB.items[gid]) { gainItem(gid, 1, true, true); try { logSys('<span class="font-bold" style="color:#f0abfc;">✦ 傳說！' + esc(m.n) + ' 的殘影裡掉出了 ' + DB.items[gid].n + '。</span>'); } catch (e) {} } } }finally{__P.x(__pi)}});
          }
        }
      } catch (e) { console.warn('[AFK-rift2] drop', e); }
      return r;
    }finally{__P.x(__pi)}};
  }

  // ── 結算 ──
  var randomRelic = function (lv) {var __pi=__P.e(11075);try{
    var R = W.__afkRelicPlus; if (!R) return null;
    var pool = Object.keys(DB.items).filter(function (id) {var __pi=__P.e(11074);try{ var d = DB.items[id]; return d && !/~/.test(id) && !d.noRiftRelic && (!d.bossRelicKey || d.relicFill) && d.type !== 'acc' && R.kindOk && R.kindOk(d); }finally{__P.x(__pi)}});   /* 11-20 Ping：飾品不在裂痕結算獎勵裡 */   // 11-19 Ping：補齊遺物 150 件也進結算池   // 只抽原版遺物：王者遺物（bossRelicKey）與之後新做的遺物（noRiftRelic）不放進結算（Ping 11-15）
    if (!pool.length) return null;
    var base = pool[Math.floor(Math.random() * pool.length)], d = DB.items[base];
    var n = Math.min(lv, d.type === 'acc' ? 10 : 15), fx = null;
    if (n >= R.fxAt(base)) { var ds = R.donorsFor(base); fx = ds.length ? ds[Math.floor(Math.random() * ds.length)] : null; }
    var id = R.makeId(base, n, fx); if (!R.ensure(id)) return null; R.remember(id);
    return id;
  }finally{__P.x(__pi)}};
  var giveFate = function () {var __pi=__P.e(11076);try{ var k = ['sherine', 'mad', 'dream'][Math.floor(Math.random() * 3)], c = RD.CLEAR[k]; gainItem(c[0], c[1], true, true); return DB.items[c[0]].n + ' ×' + c[1]; }finally{__P.x(__pi)}};
  var reward = function (info) {var __pi=__P.e(11078);try{
    var got = [], add = function (id, n) {var __pi=__P.e(11077);try{ if (!id || !DB.items[id]) return; gainItem(id, n || 1, true, true); got.push('<span class="' + (DB.items[id].c || '') + '">' + DB.items[id].n + '</span>' + ((n || 1) > 1 ? ' ×' + n : '')); }finally{__P.x(__pi)}};
    var m = info.min, mode = info.mode, kind = 'box1';
    if (mode === 'mad' || mode === 'dream') { var seg = SEG[mode], k = info.clear ? 1e9 - 1 : m; for (var i = 0; i < seg.length; i++) if (k < seg[i][0]) { kind = seg[i][1]; break; } }
    var early = EARLY.lv[mode] != null && !info.clear && m < RELIC.min, pe = P(), eid = null;
    if (early && pe && earlyUsed(pe) < EARLY.day) { eid = randomRelic(EARLY.lv[mode]); if (eid) pe.afkRift2EarlyDay = { d: relicDay(), n: earlyUsed(pe) + 1 }; }
    if (eid) add(eid);
    else if (kind === 'fate') got.push(giveFate());
    else add(RD.BOX[Number(kind.slice(3))]);
    if (RELIC.lv[mode] && (info.clear || m >= RELIC.min)) {
      var p = P();
      if (p && relicUsed(p) < RELIC.day) {
        var rid = randomRelic(RELIC.lv[mode]);
        if (rid) { add(rid); p.afkRift2RelicDay = { d: relicDay(), n: relicUsed(p) + 1 }; }
      } else add(RD.BOX[1]);
    }
    if (info.clear && RD.CLEAR[mode]) add(RD.CLEAR[mode][0], RD.CLEAR[mode][1]);
    return got;
  }finally{__P.x(__pi)}};
  if (typeof W.claimRiftReward === 'function') {
    var oClaim = W.claimRiftReward;
    W.claimRiftReward = function () {var __pi=__P.e(11079);try{
      var p = P(), info = p && p.afkRift2Reward;
      if (!ON || !info || p.riftRewardMs == null) return oClaim.apply(this, arguments);
      var got = reward(info);
      p.riftRewardMs = null; p.afkRift2Reward = null;
      var MN = { sherine: '席琳', mad: '瘋狂席琳', dream: '夢域鏡席琳' };
      try { logSys('<span class="text-amber-300 font-bold">🎁 時空裂痕獎勵（' + MN[info.mode] + '模式，停留 ' + Math.floor(info.min) + ' 分' + (info.clear ? '，完全通關' : '') + '）：</span>' + (got.length ? got.join('、') : '這次什麼也沒有凝聚出來') + '。'); } catch (e) {}
      try { saveGame(); } catch (e) {}
      var c = document.getElementById('interaction-content'); if (c && typeof W.renderRiftEntrance === 'function') { c.innerHTML = ''; W.renderRiftEntrance(c); }
      try { updateUI(); } catch (e) {}
    }finally{__P.x(__pi)}};
  }
  if (typeof W.renderRiftEntrance === 'function') {
    var oRender = W.renderRiftEntrance;
    W.renderRiftEntrance = function (container) {var __pi=__P.e(11080);try{
      var r = oRender.apply(this, arguments);
      try {
        if (!ON || !container) return r;
        var mode = modeNow(); if (mode === 'plain') return r;
        var MN = { sherine: '席琳', mad: '瘋狂席琳', dream: '夢域鏡席琳' };
        var rw = segTxt(mode);
        var cl = RD.CLEAR[mode];
        var div = document.createElement('div');
        div.className = 'bg-slate-900/70 border border-violet-700 rounded-lg p-3 text-sm leading-relaxed text-slate-200';
        div.innerHTML = '<div class="font-bold text-violet-300 mb-1">目前：' + MN[mode] + '模式</div>'
          + '<div class="text-xs text-slate-400">規則、難度、掉落與結算請看 <a href="javascript:void(0)" class="underline text-sky-300" onclick="window.AFK_WIKI_API&&AFK_WIKI_API.goto({tab:\'rift\'})">📚 小百科「時空裂痕」</a></div>';   // 11-22 Ping：規則與掉落不寫在入口，統一放小百科
        (container.firstElementChild || container).appendChild(div);
      } catch (e) {}
      return r;
    }finally{__P.x(__pi)}};
  }
  W.__afkRift2 = { segTxt: segTxt, RELIC: RELIC, relicUsed: relicUsed, EARLY: EARLY, earlyUsed: earlyUsed, TUNE: TUNE, DROP: DROP, SEG: SEG, minutes: minutes, modeNow: modeNow, rule: rule, reward: reward, hpMult: hpMult, dmgMult: dmgMult, fixStages: fixStages, riftBan: riftBan, enrage: enrageNow, calm: calm, oldestBoss: oldestBoss };
  console.log('[AFK-rift2] 已啟用：時空裂痕改用遊戲時間' + (ON ? '＋席琳三模式新規則' : ''));
}finally{__P.x(__pi)}})();
