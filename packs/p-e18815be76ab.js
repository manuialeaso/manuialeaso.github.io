/* 合併檔（發版時自動產生，原始檔在各自的 .js）：afk-rift2.js, afk-runefx.js, afk-finaltiers.js, afk-caps.js, afk-overflow.js, afk-mech1031.js, afk-fix1031.js, art-v3/game-data.js, afk-art-v3.js, afk-batchopen.js, afk-boxkey.js, afk-lineage-skin.js, afk-returnprobe.js, afk-returnfast.js, afk-hdmobs.js, afk-allypoly.js, afk-balance1101.js, afk-autosupply.js, afk-riftsupply.js, afk-autocancel.js, afk-bufficons.js */
;try{/*@ afk-rift2.js */
/* ============================================================================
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
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'rift2', name: '時空裂痕重做（席琳三模式）', group: '遊戲玩法',
    desc: '時空裂痕改用遊戲時間；席琳三模式一趟 60 分鐘、越後面越難（頭目 60 秒沒倒會暴走、第 25／45 分鐘四龍降臨、50 分鐘起全場扣血），掉哀石系列與失去光芒的符文石，撐滿 60 分鐘給瘴骸·破材料' });
  var ON = !T || T.enabled('rift2');
  var RD = W.__afkRuneData;
  if (typeof W.enterRift !== 'function' || typeof W.spawnRiftMob !== 'function' || !RD) { console.warn('[AFK-rift2] 找不到時空裂痕，略過'); return; }
  var S = function () { return typeof state !== 'undefined' ? state : {}; };
  // ── 變身鏈後段不單獨進裂痕池（2026-11-03 fixD，修 bug；不跟 rift2 開關）──
  //   核心 _TRANSFORM_STAGE_IDS（js/05）在核心載入時就算好，外掛後來加的變身階段（afk-corrupt 的 cr_*_d2～d7、安塔瑞斯 s4～s7…）不在裡面
  //   → 最終階（例：深淵的時空巴拉卡斯）會直接在裂痕出場。這裡把所有 transformTo 的目標補進去；
  //   名字含四大龍的變身鏈：第一階補進 RIFT_DRAGONS（30 分鐘後才入池、場上最多 1 隻），整條的名字補進 RIFT_DRAGON_NAMES（任何一階在場都算「有龍」）。
  var DRAGON_RE = /安塔瑞斯|法利昂|巴拉卡斯|林德拜爾/;
  var fixStages = function () {
    try {
      if (typeof DB === 'undefined' || !DB.mobs) return;
      var g = function (n) { try { return (0, eval)('typeof ' + n + ' !== "undefined" ? ' + n + ' : null'); } catch (e) { return null; } };
      var set = g('_TRANSFORM_STAGE_IDS'), ids = g('RIFT_DRAGONS'), names = g('RIFT_DRAGON_NAMES');
      var tgt = {};
      Object.keys(DB.mobs).forEach(function (id) { var t = DB.mobs[id] && DB.mobs[id].transformTo; if (t) tgt[t] = 1; });
      if (set && set.add) Object.keys(tgt).forEach(function (id) { set.add(id); });
      if (!ids || !names) return;
      Object.keys(DB.mobs).forEach(function (id) {
        var m = DB.mobs[id]; if (!m || tgt[id] || !m.transformTo) return;
        var chain = [], cur = id, guard = 0;
        while (cur && DB.mobs[cur] && guard++ < 20) { chain.push(DB.mobs[cur].n); cur = DB.mobs[cur].transformTo; }
        if (!chain.some(function (n) { return DRAGON_RE.test(n || ''); })) return;
        if (ids.indexOf(id) < 0) ids.push(id);
        chain.forEach(function (n) { if (n && names.indexOf(n) < 0) names.push(n); });
      });
    } catch (e) { console.warn('[AFK-rift2] stages', e); }
  };
  fixStages(); W.addEventListener('load', fixStages);
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  // ── 副本／專屬頭目不進席琳三模式的裂痕池（玩家 2026-11-04：例 異界祭壇的半身／真‧吉爾塔斯）──
  //   判準（一條規則，不列名單）：頭目必須出現在至少一張「一般狩獵地圖」的出怪表裡才可以進池。
  //   一般狩獵地圖＝地圖選單的 野外／地監／傲慢之塔／海賊島／時空裂痕領域 分類＋風木地監（城堡）＋象牙塔隱藏區域＋遺忘之島，
  //   但去掉：外掛自建地圖（afk_*，副本／事件／任務）、支配者傲慢之塔（dom_tower*）、純頭目房、軍王之室與祭壇（KING_ROOMS）、
  //   四龍副本（ANTHARAS_AREA_BOSS）、不能離線掛機的地圖（__afkNoOfflineMaps）、攻城區、新兵修練場、夢幻之島。
  //   只靠程式叫出來、不在任何出怪表的頭目（任務、世界事件、地區頭目、最終決戰）自然也被排除。
  //   例外：核心的四大龍（安塔瑞斯／法利昂／巴拉卡斯／林德拜爾）本來就是裂痕設計的一部分，照舊 lvFull 分鐘後入池。
  var CORE_DRAGONS = ['antaras', 'fafurion', 'valakas', 'lindvior'];
  var banCache = null;
  var g0 = function (n) { try { return (0, eval)('typeof ' + n + ' !== "undefined" ? ' + n + ' : null'); } catch (e) { return null; } };
  var openMap = function (id, cat) {
    if (!id || /^afk_|^dom_tower|^town_/.test(id) || id === 'rift_battle' || id === 'training' || id === 'dream_island') return false;
    var PB = g0('PURE_BOSS_MAPS') || [], KR = g0('KING_ROOMS') || {}, AA = g0('ANTHARAS_AREA_BOSS') || {};
    if (PB.indexOf(id) >= 0 || KR[id] || AA[id] || (W.__afkNoOfflineMaps || []).indexOf(id) >= 0) return false;
    try { if (typeof isSiegeArea === 'function' && isSiegeArea(id)) return false; } catch (e) {}
    return !!cat[id];
  };
  var riftBan = function () {
    if (banCache) return banCache;
    var ban = {}, ok = {}, cat = {};
    try {
      var MC = g0('MAP_CATEGORIES') || {};
      ['wild', 'dungeon', 'tower', 'pirate_island', 'rift'].forEach(function (c) { (MC[c] || []).forEach(function (m) { if (m && m.v) cat[m.v] = 1; }); });
      (g0('CASTLE_EXTRA') || []).forEach(function (id) { cat[id] = 1; });
      var HP = g0('HIDDEN_AREA_PARENT') || {}; Object.keys(HP).forEach(function (k) { cat[HP[k]] = 1; });
      cat.oblivion_island = 1;
      Object.keys(DB.maps || {}).forEach(function (mid) { if (openMap(mid, cat)) (DB.maps[mid] || []).forEach(function (id) { ok[id] = 1; }); });
      Object.keys(DB.mobs).forEach(function (id) { var m = DB.mobs[id]; if (m && m.boss && !ok[id] && CORE_DRAGONS.indexOf(id) < 0) ban[id] = 1; });
    } catch (e) { console.warn('[AFK-rift2] ban', e); }
    if (document.readyState === 'complete') banCache = ban;   // 外掛的地圖與頭目都載完才固定下來
    return ban;
  };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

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
  var gdOn = function () { return !!(ON && S().riftRun && S()._r2Mode === 'gd' && mapState && mapState.current === 'rift_battle'); };
  // 能進次元裂縫的角色（跟次元裂縫同一條件）：GD 套次元裂縫規則、掉落 ×10；其他角色維持正常難度與掉落率（Ping 11-12 17:13）
  var gdElite = function () { try { var D = W.__afkDimRift, p = P(); return !!(D && D.canOpen && p && D.canOpen(p) === ''); } catch (e) { return false; } };
  var gdStep = function (m, from, every, step, max) { return m < from ? 0 : Math.min(max, step * (1 + Math.floor((m - from) / every))); };
  var relicDay = function () { return Math.floor((Date.now() + 8 * 3600000) / 86400000); };
  var relicUsed = function (p) { var r = p && p.afkRift2RelicDay; return r && r.d === relicDay() ? (Number(r.n) || 0) : 0; };
  var earlyUsed = function (p) { var r = p && p.afkRift2EarlyDay; return r && r.d === relicDay() ? (Number(r.n) || 0) : 0; };
  var segTxt = function (mode) {
    var sg = SEG[mode]; if (!sg) return '失去光芒的符文石（階段一）';
    var nm = { box1: '失去光芒的符文石（階段一）', box2: '失去光芒的符文石（階段二）', box3: '失去光芒的符文石（階段三）', fate: '瘴骸·破材料（隨機一種）' };
    var out = [], from = 0;
    sg.forEach(function (x, i) { out.push((i === sg.length - 1 ? from + ' 分以上或完全通關' : from + '～' + x[0] + ' 分') + '：' + nm[x[1]]); from = x[0]; });
    var lv = RELIC.lv[mode];
    var ev = EARLY.lv[mode];
    return out.join('；') + (ev != null ? '；未滿 ' + RELIC.min + ' 分鐘（撤離或戰死）改給隨機遺物 +' + ev + '（飾品、王者遺物、次元遺物等不會出現；每個角色每天最多 ' + EARLY.day + ' 件，瘋狂與夢域鏡合計；超過照舊給階段一）' : '') + (lv ? '；撐過 ' + RELIC.min + ' 分鐘另給隨機遺物 +' + lv + '（飾品、王者遺物、次元遺物等不會出現；每個角色每天最多 ' + RELIC.day + ' 件，瘋狂與夢域鏡合計；超過改給失去光芒的符文石（階段一））' : '');
  };
  // 裂痕裡每秒最多一次（玩家 2026-11-03 23:39）：小怪死亡代價、王的死亡詛咒、屍爆…同一秒好幾隻倒下只算一次。席琳三模式的裂痕才作用；其他地方一律放行。
  var onceAt = {};
  W.__afkRiftOnce = function (key) {
    if (!rule()) return true;
    var t = S().ticks || 0, last = onceAt[key];
    if (last != null && t >= last && t - last < 10) return false;
    onceAt[key] = t; return true;
  };

  // ── 模式與時間 ──
  var modeNow = function () { var p = P(); if (!p || p.classicMode) return 'plain'; if (p.sherineMad && p.sherineDream) return 'dream'; if (p.sherineMad) return 'mad'; if (p.sherineWorld) return 'sherine'; return 'plain'; };
  var inRift = function () { return !!(S().riftRun && !S().dreamStar && mapState && mapState.current === 'rift_battle'); };   // 暗夢星迴不套用（2026-10-31：原本 HP ×0.15、時空暴走也套進去）
  var rule = function () { return ON && inRift() && S()._r2Mode && S()._r2Mode !== 'plain'; };
  var minutes = function () { var s = S(); return s._r2Start == null ? 0 : Math.max(0, ((s.ticks || 0) - s._r2Start) / 600); };
  var sync = function () {
    var s = S(); if (!s.riftRun || s._r2Start == null) return;
    var now = Date.now();
    s.riftStartMs = now - ((s.ticks || 0) - s._r2Start) * 100;
    if (s._r2BossDue != null) s.riftBossDue = now + (s._r2BossDue - (s.ticks || 0)) * 100;
  };
  var oEnter = W.enterRift;
  W.enterRift = function () {
    try {
      var p0 = P();
      if (ON && p0 && !S().dreamStar && modeNow() === 'dream' && !(Number(p0.rebirth) >= 1)) {   // 暗夢星迴也走 enterRift，不擋
        logSys('<span class="text-rose-300">夢域鏡的時空裂痕要一轉以上才能進入。</span>'); return;
      }
    } catch (e) {}
    var r = oEnter.apply(this, arguments);
    afterEnter(false);
    return r;
  };
  var afterEnter = function (gd) {
    var s = S();
    if (s.riftRun) { s._riftRunKey = s.riftStartMs; s._r2Start = s.ticks || 0; s._r2BossDue = s._r2Start + 3000; s._r2World = modeNow(); s._r2Mode = gd ? 'gd' : modeNow(); s._r2Clear = false; s._r2Wall = 0; s._r2DwN = 0; s._r2Dq = null; s._r2Legend = false; s._r2GdRes = 0; s._r2GdElite = !!(gd && gdElite()); sync();
      if (gd) { try { logSys('<span class="font-bold" style="color:#f0abfc;">🌀 GD之子的期待：裂痕從第 ' + GD.from + ' 分鐘的強度開始，而且不會停下來。只會出現頭目；撐得越久，掉落越好。</span>'); } catch (e) {} try { if (typeof recomputeStats === 'function') recomputeStats(); } catch (e) {} } }
  };
  // GD之子的期待的入口：沒有進場條件、不用龜裂之核；上一趟的獎勵還沒領也能進（離場時原封不動放回去）
  W.afkGdEnter = function () {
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
  };
  var oSpawn = W.spawnRiftMob;
  // 核心抽一隻、抽到副本專屬頭目就重抽（拒絕取樣＝在允許的頭目裡一樣平均）
  var pickOk = function (boss, minLv, maxLv, ks) {
    var ban = riftBan();
    for (var k = 0; k < 40; k++) { var id = pickRiftMob(boss, minLv, maxLv, ks); if (!id) return null; if (!ban[id]) return id; }
    return null;
  };
  // 四大龍難度牆（11-18 Ping）：第 25、45 分鐘各來一輪，四條龍依序出場（場上一次一條，前一條倒下才換下一條）
  var DRAGON_NM = { antaras: '安塔瑞斯', fafurion: '法利昂', lindvior: '林德拜爾', valakas: '巴拉卡斯' };
  var dragonAlive = function () {
    var names = g0('RIFT_DRAGON_NAMES') || [];
    return (mapState.mobs || []).some(function (x) { return x && !x._dead && x.curHp > 0 && (CORE_DRAGONS.indexOf(x.mobId || x.id) >= 0 || names.indexOf(x.n) >= 0 || /安塔瑞斯|法利昂|巴拉卡斯|林德拜爾/.test(x.n || '')); });
  };
  var dragonWall = function (idx, m) {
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
  };
  // 席琳三模式的出怪（照核心 spawnRiftMob，只換時間軸；暗夢星迴不經過這裡——rule() 已排除）
  var spawnMine = function (idx) {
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
  };
  // 怪物攻擊力（席琳三模式）：TUNE.dmgCurve 分段直線，取代核心「30 分起每分鐘 +20%」
  var dmgMult = function (m, gd) {
    var c = (gd ? TUNE_GD : TUNE).dmgCurve || []; if (!c.length) return 1;
    if (m <= c[0][0]) return c[0][1];
    for (var i = 1; i < c.length; i++) if (m <= c[i][0]) { var a = c[i - 1], b = c[i]; return a[1] + (b[1] - a[1]) * (m - a[0]) / (b[0] - a[0]); }
    var y = c[c.length - 2], z = c[c.length - 1]; return z[1] + (z[1] - y[1]) / (z[0] - y[0]) * (m - z[0]);
  };
  if (typeof W.riftDamageMult === 'function') {
    var oRDM = W.riftDamageMult;
    W.riftDamageMult = function () { try { if (rule()) { var g = S()._r2Mode === 'gd'; return dmgMult(minutes() + (g ? GD.from : 0), g); } } catch (e) {} return oRDM.apply(this, arguments); };
    try { (0, eval)('riftDamageMult = window.riftDamageMult'); } catch (e) {}
  }
  W.spawnRiftMob = function (idx) {
    sync();
    try { if (rule() && typeof pickRiftMob === 'function') { spawnMine(idx); sync(); return; } } catch (e) { console.warn('[AFK-rift2] spawn', e); }
    var s = S(), due0 = s.riftBossDue;
    var r = oSpawn.apply(this, arguments);
    if (s.riftBossDue !== due0 && s._r2Start != null) s._r2BossDue = (s.ticks || 0) + Math.round((s.riftBossDue - Date.now()) / 100);
    return r;
  };
  // 停留時間也用遊戲時間（riftEndRun 讀 Date.now()−riftStartMs）
  var oEnd = W.riftEndRun;
  W.riftEndRun = function () {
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
  };

  // ── 斷線保底結算（Ping 11-18 10:26 選方案一）──
  //   裂痕裡每次存檔都把「撐了幾分鐘、模式、有沒有完全通關」記進 player.afkRiftLive；
  //   頁面被關掉、手機背景清掉、斷線，下次開遊戲時照記錄的時間自動結算（跟撤離一樣：照樣記排名、發獎勵、60 分鐘任務也算）。
  //   暗夢星迴（試煉頭目）不是比時間的，斷線就只清掉記錄。裂痕裡每 60 秒多存一次檔，最多少算一分鐘。
  var liveOf = function () {
    var s = S(); if (!s.riftRun || s.dreamStar) return null;
    sync();
    return { v: 1, mode: s._r2Mode || 'plain', min: minutes(), clear: !!s._r2Clear, ms: Math.max(0, Date.now() - (s.riftStartMs || Date.now())), t: Date.now() };
  };
  if (typeof W.saveGame === 'function' && !W.saveGame.__afkRiftLive) {
    var oSave = W.saveGame;
    W.saveGame = function () {
      try { var p = P(), lv = liveOf(); if (p && lv) p.afkRiftLive = lv; } catch (e) {}   // 清掉只在正常離開（riftEndRun）或斷線結算時
      return oSave.apply(this, arguments);
    };
    W.saveGame.__afkRiftLive = true;
    try { (0, eval)('saveGame = window.saveGame'); } catch (e) {}
  }
  setInterval(function () { try { if (S().riftRun && !S().dreamStar && typeof W.saveGame === 'function') W.saveGame(); } catch (e) {} }, 60000);
  var resume = function () {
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
  };
  if (typeof W.loadGame === 'function') {
    var oLoadR = W.loadGame;
    W.loadGame = function () { var r = oLoadR.apply(this, arguments); setTimeout(resume, 1500); return r; };
    try { (0, eval)('loadGame = window.loadGame'); } catch (e) {}
  }
  W.addEventListener('load', function () { setTimeout(resume, 4000); });
  W.__afkRiftResume = resume;

  // ── 難度 ──
  var hpMult = function (mode, m, gd) { var TT = gd ? TUNE_GD : TUNE, rate = (TT.hpRate || {})[mode] || 0, base = (TT.hpBase || {})[mode] || 1; return base * (m > TT.hpFrom ? Math.exp(rate * (m - TT.hpFrom)) : 1); };
  var members = function () { var out = []; if (!player.dead) out.push(player); GiranPartyView.combatAllies().forEach(function (x) { if (x && !x._downed && (x.curHp || 0) > 0) out.push(x); }); return out; };
  // ── 12-01 Ping：傭兵在裂痕裡的存活 ──
  var allyInv = function (a) { return !!(a && a._r2Inv && (S().ticks || 0) < a._r2Inv); };
  W.__afkRiftAllyInv = allyInv;
  // 無敵期間任何來源都扣不了 HP（侵蝕扣血、鮮血皇帝、擊殺反噬等都直接改 curHp，不走受傷流程）；時間到自動拆掉
  var shield = function (a) {
    var v = a.curHp;
    try {
      Object.defineProperty(a, 'curHp', { configurable: true, enumerable: true,
        get: function () { return v; },
        set: function (n) {
          if (allyInv(a)) { if (n < v) return; v = n; return; }
          delete a.curHp; a.curHp = n;
        } });
    } catch (e) {}
  };
  var guardAlly = function () {
    var R = W.AFK_RELIC_RUNTIME;
    if (R && typeof R.incoming === 'function' && !R.incoming.__r2Ally) {
      var oInc = R.incoming;
      R.incoming = function (actor, amount, attacker) {
        var d = oInc.apply(this, arguments);
        try {
          if (actor && actor !== player && actor._allyName != null && inRift()) {
            if (allyInv(actor)) d = 0;
            else if (attacker && attacker.boss && TUNE.allyHitCap) d = Math.min(d, Math.max(1, Math.floor((actor.mhp || 1) * TUNE.allyHitCap)));
            var st = actor._incoming || null; if (st && st.pending) st.pending.damage = d;
          }
        } catch (e) {}
        return d;
      };
      R.incoming.__r2Ally = true;
    }
    if (typeof W._reviveAllyDone === 'function' && !W._reviveAllyDone.__r2Ally) {
      var oRev = W._reviveAllyDone;
      W._reviveAllyDone = function (ally, via) {
        if (!inRift()) return oRev.apply(this, arguments);
        var oLog = W.logSys, r;
        if (typeof oLog === 'function') W.logSys = function (h) { return oLog.call(this, String(h).replace('（HP 50%）', '（滿血、3 秒無敵）')); };
        try { r = oRev.apply(this, arguments); } finally { if (typeof oLog === 'function') W.logSys = oLog; }
        if (ally && !ally._downed) { ally._r2Inv = 0; ally.curHp = ally.mhp || ally.curHp; ally._r2Inv = (S().ticks || 0) + (TUNE.reviveInv || 30); shield(ally); }
        return r;
      };
      W._reviveAllyDone.__r2Ally = true;
      try { (0, eval)('_reviveAllyDone = window._reviveAllyDone'); } catch (e) {}
    }
  };
  guardAlly(); W.addEventListener('load', function () { setTimeout(guardAlly, 3000); });
  var hurtAll = function (pct, why) {
    var dead = false;
    members().forEach(function (t) {
      if (dead) return;
      if (t !== player && allyInv(t)) return;
      var dmg = Math.max(1, Math.floor((t.mhp || 1) * pct));
      if (typeof W.__afkTrueCut === 'function') dmg = W.__afkTrueCut(t, dmg);   // 符文「骸」
      if (t === player) { player.hp -= dmg; if (player.hp <= 0 && typeof killPlayer === 'function') { killPlayer(); dead = true; } }
      else { t.curHp -= dmg; if (t.curHp <= 0) { t.curHp = 0; t._downed = true; t._reviveCd = 150; } }
    });
    return dead;
  };
  // 頭目暴走：出場 sec 秒（兩隻以上 90 秒）還沒倒 → 每秒全隊最大 HP enragePct，每 enrageEvery 秒再 +enrageStep。
  //   暴走抑制劑（afk-riftsupply，玩家 2026-11-03）：把「再 +」的層數歸零——從使用那一刻重新起算（x._r2.calm），仍是 enragePct 起跳。
  var liveBosses = function () { return (mapState.mobs || []).filter(function (x) { return x && x.boss && !x._dead && x.curHp > 0 && x._r2; }); };
  var enrageNow = function () {
    var t = S().ticks || 0, worst = 0, who = null, stacks = 0;
    var bosses = liveBosses();
    var sec = bosses.length >= 2 ? TUNE.enrageMulti : TUNE.enrageSec;   // 玩家 2026-10-29：同時好幾隻王在場時放寬到 90 秒
    bosses.forEach(function (x) {
      var age = (t - x._r2.born) / 10;
      if (age >= sec) {
        var from = Math.max(sec, x._r2.calm != null ? (x._r2.calm - x._r2.born) / 10 : 0);
        var k = Math.floor(Math.max(0, age - from) / TUNE.enrageEvery), e = TUNE.enragePct + (minutes() >= (TUNE.enrageLateFrom || 1e9) ? (TUNE.enrageStepLate || TUNE.enrageStep) : TUNE.enrageStep) * k;
        if (TUNE.enrageCap) e = Math.min(e, TUNE.enrageCap);
        if (TUNE.erodeFrom && age >= TUNE.erodeFrom) e += (TUNE.erodeStep || 0) * (1 + Math.floor((age - TUNE.erodeFrom) / TUNE.enrageEvery));
        if (e > worst) { worst = e; who = x; stacks = k; }
      }
    });
    return { pct: worst, who: who, stacks: stacks };
  };
  var calm = function () {
    if (!rule()) return 0;
    var t = S().ticks || 0, n = 0;
    liveBosses().forEach(function (x) { x._r2.calm = t; n++; });
    lastLog.enrage = null;
    return n;
  };
  var logC = function (h) { try { if (!S().ff) logCombat(h, 'enemy'); } catch (e) {} };
  var lastLog = {};
  var step = function () {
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
    (mapState.mobs || []).forEach(function (x) {
      if (!x || x._r2 || x._dead) return;
      x._r2 = { born: t };
      if (k !== 1) { x.hp = Math.max(1, Math.floor(x.hp * k)); x.curHp = Math.max(1, Math.floor((x.curHp || x.hp) * k)); if (x.curHp > x.hp) x.curHp = x.hp; }
    });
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
  };
  if (typeof W.tick === 'function') {
    var oTick = W.tick;
    W.tick = function () {
      sync();
      var r = oTick.apply(this, arguments);
      try { step(); } catch (e) { console.warn('[AFK-rift2] tick', e); }
      return r;
    };
  }

  // ── 目標（玩家 2026-11-03 回報「深淵的時空巴拉卡斯打不動」）──
  //   核心 getTarget 只在目前目標死掉時才換人，而會變身的頭目（安塔瑞斯七階…）每一階都在同一格、目標一直鎖著它；
  //   同時在場的另一隻頭目（例：直接出場的深淵的時空巴拉卡斯）就只吃得到濺射與持續傷害，加上夢域頭目每秒回 0.1%，幾乎不掉血，
  //   但牠的暴走計時一直在走（變身的那隻每一階重新計時）→ 時空暴走越疊越高、團滅。
  //   修正：席琳三模式的裂痕裡，場上有頭目時一律鎖定「最早出場（暴走計時最久）」的那隻頭目。
  var oldestBoss = function () { var b = null; liveBosses().forEach(function (x) { if (!b || x._r2.born < b._r2.born) b = x; }); return b; };
  if (typeof W.getTarget === 'function') {
    var oGT = W.getTarget;
    W.getTarget = function () {
      var t = oGT.apply(this, arguments);
      try {
        if (rule()) {
          var f = oldestBoss();
          if (f && f !== t) { var i = mapState.mobs.indexOf(f); if (i >= 0) { mapState.targetIdx = i; if (!S().ff && typeof renderMobs === 'function') renderMobs(); return f; } }
        }
      } catch (e) {}
      return t;
    };
    try { (0, eval)('getTarget = window.getTarget'); } catch (e) {}
  }

  // ── 掉落 ──
  W.__afkRiftDrop = function (itemId, pct, mob) {
    if (!rule()) return null;
    var d = DB.items[itemId], gd = S()._r2Mode === 'gd', x = gd && S()._r2GdElite ? GD.dropX : 1;   // GD之子的期待：能進次元裂縫的角色再 ×10（Ping 11-12 17:13；其他角色維持正常掉落率）
    var q = (d && d.relic ? pct * DROP.relicX : pct) * x;
    if (gd && d && d.relic) {   // GD：遺物每隻頭目判定 2 次；掉到的當下判定 +5／+10
      for (var i = 0; i < GD.rollN; i++) if (Math.random() < q / 100) gdRelic(itemId, mob);
      return 0;
    }
    return q;   // 不吃任何加倍；遺物 ×10
  };
  ['partyDropRate', '__afkRelicDropMult'].forEach(function (fn) {
    if (typeof W[fn] !== 'function') return;
    var o = W[fn];
    W[fn] = function (x) { if (rule()) return fn === 'partyDropRate' ? x : 1; return o.apply(this, arguments); };
  });
  // GD：掉到遺物的當下判定強化值
  var gdRelic = function (itemId, mob) {
    var R = W.__afkRelicPlus, r = Math.random(), n = r < GD.p10 ? 10 : (r < GD.p10 + GD.p5 ? 5 : 0), id = itemId;
    try { if (DB.items[itemId] && DB.items[itemId].type === 'acc') n = 0; } catch (e) {}   // 11-20 Ping：飾品不吃裂痕給的強化值
    if (n && R && R.makeId) {
      try { var d = DB.items[itemId]; n = Math.min(n, d && d.type === 'acc' ? 10 : 15); var fx = null;
        if (n >= R.fxAt(itemId)) { var ds = R.donorsFor(itemId); fx = ds.length ? ds[Math.floor(Math.random() * ds.length)] : null; }
        var nid = R.makeId(itemId, n, fx); if (R.ensure(nid)) { R.remember && R.remember(nid); id = nid; } } catch (e) { id = itemId; }
    }
    gainItem(id, 1, true, true);
    try { logSys('<span class="text-amber-300 font-bold">✦ 極稀有！' + esc(mob && mob.n || '頭目') + ' 留下了 ' + DB.items[id].n + '。</span>'); } catch (e) {}
  };
  // GD：隨機一顆可以升星的符文，指定星數
  var gdRune = function (star) {
    var pool = (RD.list || []).filter(function (r) { return RD.starOk(r) && DB.items[RD.starId(r.id, star)]; });
    if (!pool.length) return null;
    return RD.starId(pool[Math.floor(Math.random() * pool.length)].id, star);
  };
  if (typeof W.killMob === 'function') {
    var oKill = W.killMob;
    W.killMob = function (idx) {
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
            var gx = [[GD.s2, function () { return gdRune(2); }], [GD.s3, function () { return gdRune(3); }], [GD.dim, function () { return DB.items.afk_rune_dim ? 'afk_rune_dim' : null; }]];
            gx.forEach(function (g) { if (Math.random() < g[0]) { var gid = g[1](); if (gid && DB.items[gid]) { gainItem(gid, 1, true, true); try { logSys('<span class="font-bold" style="color:#f0abfc;">✦ 傳說！' + esc(m.n) + ' 的殘影裡掉出了 ' + DB.items[gid].n + '。</span>'); } catch (e) {} } } });
          }
        }
      } catch (e) { console.warn('[AFK-rift2] drop', e); }
      return r;
    };
  }

  // ── 結算 ──
  var randomRelic = function (lv) {
    var R = W.__afkRelicPlus; if (!R) return null;
    var pool = Object.keys(DB.items).filter(function (id) { var d = DB.items[id]; return d && !/~/.test(id) && !d.noRiftRelic && (!d.bossRelicKey || d.relicFill) && d.type !== 'acc' && R.kindOk && R.kindOk(d); });   /* 11-20 Ping：飾品不在裂痕結算獎勵裡 */   // 11-19 Ping：補齊遺物 150 件也進結算池   // 只抽原版遺物：王者遺物（bossRelicKey）與之後新做的遺物（noRiftRelic）不放進結算（Ping 11-15）
    if (!pool.length) return null;
    var base = pool[Math.floor(Math.random() * pool.length)], d = DB.items[base];
    var n = Math.min(lv, d.type === 'acc' ? 10 : 15), fx = null;
    if (n >= R.fxAt(base)) { var ds = R.donorsFor(base); fx = ds.length ? ds[Math.floor(Math.random() * ds.length)] : null; }
    var id = R.makeId(base, n, fx); if (!R.ensure(id)) return null; R.remember(id);
    return id;
  };
  var giveFate = function () { var k = ['sherine', 'mad', 'dream'][Math.floor(Math.random() * 3)], c = RD.CLEAR[k]; gainItem(c[0], c[1], true, true); return DB.items[c[0]].n + ' ×' + c[1]; };
  var reward = function (info) {
    var got = [], add = function (id, n) { if (!id || !DB.items[id]) return; gainItem(id, n || 1, true, true); got.push('<span class="' + (DB.items[id].c || '') + '">' + DB.items[id].n + '</span>' + ((n || 1) > 1 ? ' ×' + n : '')); };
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
  };
  if (typeof W.claimRiftReward === 'function') {
    var oClaim = W.claimRiftReward;
    W.claimRiftReward = function () {
      var p = P(), info = p && p.afkRift2Reward;
      if (!ON || !info || p.riftRewardMs == null) return oClaim.apply(this, arguments);
      var got = reward(info);
      p.riftRewardMs = null; p.afkRift2Reward = null;
      var MN = { sherine: '席琳', mad: '瘋狂席琳', dream: '夢域鏡席琳' };
      try { logSys('<span class="text-amber-300 font-bold">🎁 時空裂痕獎勵（' + MN[info.mode] + '模式，停留 ' + Math.floor(info.min) + ' 分' + (info.clear ? '，完全通關' : '') + '）：</span>' + (got.length ? got.join('、') : '這次什麼也沒有凝聚出來') + '。'); } catch (e) {}
      try { saveGame(); } catch (e) {}
      var c = document.getElementById('interaction-content'); if (c && typeof W.renderRiftEntrance === 'function') { c.innerHTML = ''; W.renderRiftEntrance(c); }
      try { updateUI(); } catch (e) {}
    };
  }
  if (typeof W.renderRiftEntrance === 'function') {
    var oRender = W.renderRiftEntrance;
    W.renderRiftEntrance = function (container) {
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
    };
  }
  W.__afkRift2 = { segTxt: segTxt, RELIC: RELIC, relicUsed: relicUsed, EARLY: EARLY, earlyUsed: earlyUsed, TUNE: TUNE, DROP: DROP, SEG: SEG, minutes: minutes, modeNow: modeNow, rule: rule, reward: reward, hpMult: hpMult, dmgMult: dmgMult, fixStages: fixStages, riftBan: riftBan, enrage: enrageNow, calm: calm, oldestBoss: oldestBoss };
  console.log('[AFK-rift2] 已啟用：時空裂痕改用遊戲時間' + (ON ? '＋席琳三模式新規則' : ''));
})();

}catch(e){try{console.error("[pack] afk-rift2.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-runefx.js */
/* ============================================================================
 * afk-runefx.js — 符文石與符文之語的效果（玩家 2026-10-29 晚，設計稿 docs/runes-design.md 第三版）
 *
 * 算法：
 *   ‧主手武器、8 件防具、戒指／耳環／項鍊、腰帶的孔裡的符文都算；副手、背包不算。
 *   ‧同名符文全身最多算 2 顆。
 *   ‧符文之語照孔的順序比對：武器相鄰兩孔或三孔；防具同一件的 1→2 孔；三符文之語成立時裡面的兩符文之語不另外算；
 *     同名符文之語全身最多 2 次。
 * 目前生效的：
 *   補助：穗（材料 +15%）、豐（金幣 +25%、經驗 +10%）、尋（遺物 +25%）、拾（夢域材料 +25%）——時空裂痕裡不算
 *   藥水：泉（回復 +25%）、瞬（每次 25% 不進冷卻）、逆（不受死亡藥水）、飲（三罐）；甘露、湧泉、解咒、聖域
 *   減傷：盾、罩、淨（怪物的屬性魔法）、骸（真實傷害）；壁壘、無垢
 *   寵物：鬃（寵物能力 +15%）、契（繼承 30% → 40／50%）
 *   套裝：夢、魘、魂（跟之魂疊加）、冥；夢魘、冥契、永夢、席琳的眷顧
 *   攻擊：雷（魔法二次傷害）、濺（濺射 A）、破、斬；碎陣（濺射 B）、天崩（濺射 C）、雷裂、雷霆審判、弒王、獵夢、屠龍、冥河
 * 2026-10-30 21:46 做好：裂（符文二次傷害可以爆擊）、牙（寵物多學技能）、八顆職業符文與指定技能（傷害格／冷卻格）、獸王、同心、專精、覺醒、極意、王道
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  var RD = W.__afkRuneData;
  if (!RD) return;
  var on = function () { return !T || T.enabled('runes'); };
  var S = function () { return typeof state !== 'undefined' ? state : {}; };
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var KEY = {}; RD.list.forEach(function (r) { KEY[r.ch] = r; });
  var LINE_ARMOR = ['armor', 'helm', 'cloak', 'gloves', 'boots', 'shin', 'tshirt', 'shield'];
  var ARMOR = ['armor', 'shield', 'helm', 'cloak', 'gloves', 'boots', 'shin', 'tshirt'], ACC = ['ring1', 'ring2', 'ring3', 'ring4', 'ear1', 'ear2', 'amulet', 'belt'];
  var runeOf = function (id) { return id ? RD.byId[id] : null; };
  var matchSeq = function (ids, seq) {
    if (ids.length !== seq.length) return false;
    for (var i = 0; i < seq.length; i++) { var r = runeOf(ids[i]); if (!r) return false; if (seq[i] === '職' ? r.cat !== 'class' : r.ch !== seq[i]) return false; }
    return true;
  };
  // 一件裝備上成立的符文之語
  var wordsOn = function (socks, where) {
    var out = [], s = socks || [];
    out.st = [];   // 11-12 次元模式：每個符文之語的星數＝組成它的符文裡最低的星
    out.sd = [];   // 11-21：只算「次元 X之符文」的星（一般升星的算 0）——沒開次元模式時用這個
    var lo = function (ids) { var m = 99; ids.forEach(function (id) { var r = runeOf(id); m = Math.min(m, r ? (Number(r.star) || 0) : 0); }); return m === 99 ? 0 : m; };
    var loD = function (ids) { var m = 99; ids.forEach(function (id) { var r = runeOf(id); m = Math.min(m, r && r.dim ? (Number(r.star) || 0) : 0); }); return m === 99 ? 0 : m; };
    if (where === 'weapon') {
      var used = {};
      if (s.length >= 3) RD.WORDS.forEach(function (w) { if (w.where === 'weapon' && w.seq.length === 3 && matchSeq(s.slice(0, 3), w.seq)) { out.push(w); out.st.push(lo(s.slice(0, 3))); out.sd.push(loD(s.slice(0, 3))); used[0] = used[1] = used[2] = true; } });
      [[0, 1], [1, 2]].forEach(function (pr) {
        if (used[pr[0]] && used[pr[1]]) return;
        RD.WORDS.forEach(function (w) { if (w.where === 'weapon' && w.seq.length === 2 && s.length > pr[1] && matchSeq([s[pr[0]], s[pr[1]]], w.seq)) { out.push(w); out.st.push(lo([s[pr[0]], s[pr[1]]])); out.sd.push(loD([s[pr[0]], s[pr[1]]])); } });
      });
    } else if (where === 'armor') {
      RD.WORDS.forEach(function (w) { if (w.where === 'armor' && s.length >= 2 && matchSeq([s[0], s[1]], w.seq)) { out.push(w); out.st.push(lo([s[0], s[1]])); out.sd.push(loD([s[0], s[1]])); } });
    }
    return out;
  };
  var wordsOf = function (it) {
    var d = it && DB.items[it.id], kd = W.__afkRunes && W.__afkRunes.kindOf ? W.__afkRunes.kindOf(d) : null;
    return kd === 'weapon' || kd === 'armor' ? wordsOn(it.sockets, kd) : [];
  };
  // 一個角色身上的符文（每下快取）
  var cache = typeof WeakMap === 'function' ? new WeakMap() : null, ver = 0;
  var bump = function () { ver++; };
  var stateOf = function (a) {
    if (!a || !a.eq || !on()) return { n: {}, w: {}, wk: {}, cls: null, ss: {}, sm: {} };
    var t = S().ticks || 0, c = cache && cache.get(a);
    if (c && c.t === t && c.v === ver) return c;
    var n = {}, w = {}, cls = null, ss = {}, sm = {};
    var add = function (id) { var r = runeOf(id); if (!r) return; if (r.cat === 'class') { if (!cls) cls = r; return; } var k = r.nk || r.ch, lim = r.unique ? 1 : 2; if ((n[k] || 0) >= lim) return; n[k] = (n[k] || 0) + 1; var st = Number(r.star) || 0; ss[k] = (ss[k] || 0) + st; sm[k] = Math.max(sm[k] || 0, st); };   // 傳說符文全身只算 1 顆；ss＝算進去的符文星數合計、sm＝最高星（升星，2026-10-30）
    var dim = !!a.afkRuneDim, wk = {}, STARK = starK(a);   // 次元模式（次元符文石，每個角色各自開）：符文之語每星 +10%（同名取最高）
    var addW = function (list) { list.forEach(function (x, i) { w[x.id] = Math.min(2, (w[x.id] || 0) + 1); var stv = dim ? ((list.st && list.st[i]) || 0) : ((list.sd && list.sd[i]) || 0); if (stv) wk[x.id] = Math.max(wk[x.id] || 1, 1 + STARK * Math.min(STARMAX, stv)); }); };
    var wp = a.eq.wpn; if (wp && Array.isArray(wp.sockets)) { wp.sockets.forEach(add); addW(wordsOn(wp.sockets, 'weapon')); }
    ARMOR.forEach(function (k) { var it = a.eq[k]; if (it && Array.isArray(it.sockets)) { it.sockets.forEach(add); addW(wordsOn(it.sockets, 'armor')); } });
    ACC.forEach(function (k) { var it = a.eq[k]; if (it && Array.isArray(it.sockets)) it.sockets.forEach(add); });
    // 三符文連線（防具、飾品）：依固定順序把孔排成一列，連續三孔照順序就成立；同名連線全身算一次
    var line = function (slots) { var out = []; slots.forEach(function (k) { var it = a.eq[k]; if (it && Array.isArray(it.sockets)) it.sockets.forEach(function (x) { out.push(x || null); }); }); return out; };
    [['armorline', line(LINE_ARMOR)], ['accline', line(ACC)]].forEach(function (pr) {
      var arr = pr[1]; if (arr.length < 3) return;
      RD.WORDS.forEach(function (wd) { if (wd.where !== pr[0] || w[wd.id]) return; for (var i = 0; i + 3 <= arr.length; i++) if (matchSeq(arr.slice(i, i + 3), wd.seq)) { w[wd.id] = 1; { var m3 = 99; arr.slice(i, i + 3).forEach(function (id) { var r = runeOf(id); m3 = Math.min(m3, r && (dim || r.dim) ? (Number(r.star) || 0) : 0); }); if (m3 > 0 && m3 < 99) wk[wd.id] = 1 + STARK * Math.min(STARMAX, m3); } break; } });
    });
    c = { t: t, v: ver, n: n, w: w, wk: wk, cls: cls, ss: ss, sm: sm };
    if (cache) cache.set(a, c);
    return c;
  };
  // 12-01 Ping：跨件符文之語要看得到——哪幾件裝備組成了哪個連線
  var SLOT_N = { armor: '盔甲', helm: '頭盔', cloak: '斗篷', gloves: '手套', boots: '長靴', shin: '脛甲', tshirt: 'T恤', shield: '盾（臂甲）',
    ring1: '戒指 1', ring2: '戒指 2', ring3: '戒指 3', ring4: '戒指 4', ear1: '耳環 1', ear2: '耳環 2', amulet: '項鍊', belt: '腰帶' };
  var lineWords = function (a) {
    var out = []; if (!a || !a.eq || !on()) return out;
    [['armorline', LINE_ARMOR], ['accline', ACC]].forEach(function (pr) {
      var arr = [], own = [];
      pr[1].forEach(function (k) { var it = a.eq[k]; if (it && Array.isArray(it.sockets)) it.sockets.forEach(function (x) { arr.push(x || null); own.push(k); }); });
      RD.WORDS.forEach(function (wd) {
        if (wd.where !== pr[0]) return;
        for (var i = 0; i + 3 <= arr.length; i++) if (matchSeq(arr.slice(i, i + 3), wd.seq)) {
          var sl = []; own.slice(i, i + 3).forEach(function (k) { if (sl.indexOf(k) < 0) sl.push(k); });
          out.push({ w: wd, slots: sl, names: sl.map(function (k) { return SLOT_N[k] || k; }) }); break;
        }
      });
    });
    return out;
  };
  var N = function (a, ch) { return stateOf(a).n[ch] || 0; };
  var Wd = function (a, id) { return stateOf(a).w[id] || 0; };
  var STARK = 0.10, STARMAX = 3;   // 每星 +10%；★4、★5 還沒開放
  // Ping 11-21 11:57：次元符文之語升級 ★1／★2／★3 → 每星 +13%／+16%／+20%（每個角色各自、永久）
  var DIM_LV_K = [0.10, 0.13, 0.16, 0.20];
  function starK(a) { var d = a && a.afkRuneDim, lv = d ? Math.max(0, Math.min(3, Number(d.lv) || 0)) : 0; return DIM_LV_K[lv]; }
  var WK = function (a, id) { return stateOf(a).wk[id] || 1; };   // 符文之語的星級倍數（沒開次元模式＝1）
  var WM = function (a, id, m) { return Math.min(2, 1 + (m - 1) * WK(a, id)); };   // 倍率類：增加的部分照比例放大，最多 ×2
  var WL = function (a, id, m) { return Math.max(0, 1 - (1 - m) * WK(a, id)); };   // 減少類倍率（×0.95 這種）
  var SS = function (a, ch) { return stateOf(a).ss[ch] || 0; };   // 星數合計（每顆各算自己的星）
  var SM = function (a, ch) { return stateOf(a).sm[ch] || 0; };   // 最高星（只算一顆的效果用）
  var BY = function (arr, a, ch) { return arr[Math.min(3, SM(a, ch))]; };
  var inRift = function () { return !!(W.__afkRift2 && W.__afkRift2.rule && W.__afkRift2.rule()); };
  var floor = Math.floor;

  // ── 減傷 ──
  (W.__afkTakenMods = W.__afkTakenMods || []).push(function (ent, mob, kind) {
    if (!ent || !ent.eq) return 1;
    var m = 1;
    var vj = 0.04 * Wd(ent, 'vajra') * WK(ent, 'vajra');
    if (kind === 'magic') { m *= 1 - 0.06 * N(ent, '罩') - 0.03 * SS(ent, '罩') - 0.03 * Wd(ent, 'bulwark') * WK(ent, 'bulwark') - vj; m *= 1 - 0.08 * N(ent, '淨') - 0.03 * SS(ent, '淨') - 0.05 * Wd(ent, 'pure') * WK(ent, 'pure'); }   // 2026-10-31：金剛在魔法只算一次（原本扣兩次）
    else m *= 1 - 0.06 * N(ent, '盾') - 0.03 * SS(ent, '盾') - 0.03 * Wd(ent, 'bulwark') * WK(ent, 'bulwark') - vj;
    if (Wd(ent, 'soulreturn')) m *= WL(ent, 'soulreturn', 0.95);
    if (N(ent, '冥')) m *= 1 - (0.05 + 0.01 * SM(ent, '冥'));
    if (Wd(ent, 'grace')) m *= WL(ent, 'grace', 0.95);
    return Math.max(0.05, m);
  });
  // 真實傷害（時空裂痕暴走／崩塌、最終頭目的百分比傷害…）由各處呼叫
  W.__afkTrueCut = function (ent, dmg) { if (!ent || !ent.eq || !(dmg > 0)) return dmg; var m = 1 - 0.10 * N(ent, '骸') - 0.03 * SS(ent, '骸') - 0.05 * Wd(ent, 'pure') * WK(ent, 'pure') - 0.08 * Wd(ent, 'adamant') * WK(ent, 'adamant'); return Math.max(1, floor(dmg * Math.max(0.5, m))); };
  W.__afkRuneImmune = function (t, k) { if (!t || !t.eq) return false; if (k === 'pot') return N(t, '逆') > 0; if (k === 'heal') return Wd(t, 'uncurse') > 0; return false; };
  W.__afkRuneHalfHeal = function (t) { return Math.min(1, (Wd(t, 'sanct') > 0 ? Math.min(1, 0.5 + 0.25 * WK(t, 'sanct')) : 0.5) + 0.05 * SS(t, '逆')); };   // 逆每顆星：減少治療的效果再 −5%

  // ── 寵物 ──
  W.__afkPetInheritRate = function (r0) { var p = P(); return r0 + 0.10 * (p ? N(p, '契') : 0) + 0.03 * (p ? SS(p, '契') : 0) + 0.05 * (p ? Wd(p, 'menagerie') * WK(p, 'menagerie') : 0); };
  if (typeof W.petDerive === 'function') {
    var oDerive = W.petDerive;
    W.petDerive = function () {
      var d = oDerive.apply(this, arguments);
      try {
        var p = P(), k = p ? 0.15 * N(p, '鬃') + 0.03 * SS(p, '鬃') + 0.15 * Wd(p, 'menagerie') * WK(p, 'menagerie') : 0;
        if (k > 0 && d) { d.dice = Math.max(1, Math.round((Number(d.dice) || 1) * (1 + k))); var s = d._afkInherit || {}; ['hit', 'flat', 'skillFlat', 'dr', 'er', 'mr'].forEach(function (f) { var own = (Number(d[f]) || 0) - (Number(s[f === 'flat' ? 'dmg' : f === 'skillFlat' ? 'mdmg' : f]) || 0); d[f] = (Number(d[f]) || 0) + floor(own * k); }); }
      } catch (e) {}
      return d;
    };
  }

  // 鬃／百獸：寵物 HP 上限也 +15%（2026-10-31：原本只加命中、傷害、減傷、迴避、魔防；基本攻擊骰在上面一起加）
  if (typeof W.petMhpEff === 'function') {
    var oPetHp = W.petMhpEff;
    W.petMhpEff = function (pt) {
      var v = oPetHp.apply(this, arguments);
      try { var p = P(), k = p ? 0.15 * N(p, '鬃') + 0.03 * SS(p, '鬃') + 0.15 * Wd(p, 'menagerie') * WK(p, 'menagerie') : 0; if (k > 0) v = Math.floor(v * (1 + k)); } catch (e) {}
      return v;
    };
    try { (0, eval)('petMhpEff = window.petMhpEff'); } catch (e) {}
  }

  // ── 套裝 ──
  W.__afkRuneSetCut = function (p) { return N(p, '魂') > 0 ? 1 : 0; };
  if (typeof W.recomputeStats === 'function') {
    var oRe = W.recomputeStats;
    W.recomputeStats = function () {
      bump();
      var r = oRe.apply(this, arguments);
      try {
        var p = P(); if (!p) return r;
        var fx = p._sdreamFx; if (!fx) return r;
        var boost = BY([0.2, 0.25, 0.30, 0.40], p, '夢') * Math.min(1, N(p, '夢')) + 0.1 * Math.min(1, Wd(p, 'nightmare')) * WK(p, 'nightmare') + 0.15 * Math.min(1, Wd(p, 'eternal')) * WK(p, 'eternal');
        if (boost > 0) {
          Object.keys(fx.out).forEach(function (k) { fx.out[k] = 1 + (fx.out[k] - 1) * (1 + boost); });
          fx.taken = 1 - (1 - fx.taken) * (1 + boost);
          fx.leech = fx.leech * (1 + boost);
        }
        var lm = 1; if (N(p, '冥')) lm *= BY([1.5, 1.6, 1.7, 2.0], p, '冥'); if (Wd(p, 'pact')) lm *= WM(p, 'pact', 1.3); if (Wd(p, 'soulreturn')) lm *= WM(p, 'soulreturn', 1.3); if (Wd(p, 'grace')) lm *= 2;   // 2026-10-31：席琳的眷顧照設計「吸血 ×2」疊乘（原本取 max，跟冥 ★3 不疊）
        fx.leech *= lm;
        // 魘：夢域套裝的能力加成（固定數值）×1.5
        if (N(p, '魘') && W.__afkSherineDream) {
          var SD = W.__afkSherineDream, tiers = SD.dreamTiers(p), d = p.d, ym = BY([0.5, 0.6, 0.7, 0.8], p, '魘');
          Object.keys(tiers).forEach(function (g) { (tiers[g] || []).forEach(function (t) { var e = SD.DREAM[g] && SD.DREAM[g][t]; if (e && e.s) Object.keys(e.s).forEach(function (k) { d[k] = (Number(d[k]) || 0) + e.s[k] * ym; }); }); });
        }
      } catch (e) { console.warn('[AFK-runefx] recompute', e); }
      return r;
    };
  }

  // ── 攻擊 ──
  var DRAGON = /安塔瑞斯|法利昂|巴拉卡斯|林德拜爾/;
  var C = W.AFK_CARD_COMBAT, extra = false, poCd = new WeakMap(), PO_CD = 30;
  if (C && typeof C.damage === 'function') {
    var oDmg = C.damage;
    C.damage = function (actor, target, amount, opt) {
      if (actor && actor.eq && target && amount > 0 && !extra) {
        var mult = 1;
        if (target.boss) mult *= 1 + BY([0.15, 0.18, 0.21, 0.25], actor, '斬') * Math.min(1, N(actor, '斬')) + (N(actor, '斬') && SM(actor, '斬') >= 3 && target.curHp < (target.hp || 0) * 0.5 ? 0.05 : 0) + 0.10 * Math.min(1, Wd(actor, 'regicide')) * WK(actor, 'regicide');
        if (target._dream && Wd(actor, 'dreamhunt')) mult *= WM(actor, 'dreamhunt', 1.15);
        if (DRAGON.test(String(target.n || '')) && Wd(actor, 'dragonslay')) mult *= WM(actor, 'dragonslay', 1.25);
        var add = N(actor, '破') ? BY([0.2, 0.25, 0.30, 0.35], actor, '破') * (Number(target.dr) || 0) : 0;
        if (N(actor, '破') && SM(actor, '破') >= 3) mult *= 1.05;   // 破 ★3：傷害 +5%
        if (cast && cast.actor === actor) {   // 職業符文的指定技能（傷害格）施放中：專精 +30%、王道 +50%＋無視 20% 減傷、職業符文 ★3 +20%
          if (Wd(actor, 'mastery')) mult *= WM(actor, 'mastery', 1.3);
          if (Wd(actor, 'kingsway')) { mult *= WM(actor, 'kingsway', 1.5); add += 0.2 * WK(actor, 'kingsway') * (Number(target.dr) || 0); }
          if (cast.star >= 3) mult *= 1.2;
        }
        var bal = RD.BAL || {}; Object.keys(bal).forEach(function (k) { var c = N(actor, k); if (c && bal[k]) mult *= Math.max(0, 1 + bal[k] / 100 * c); });   // 平衡點數：每點 ±1%
        if (mult !== 1 || add) amount = floor(amount * mult + add);
      }
      var v = oDmg.call(this, actor, target, amount, opt);
      try {
        // 傳說「破」：吸收 MP＝面板的近距離／遠距離／魔法傷害 ×100%（看這一擊的種類），冷卻 3 秒
        if (v > 0 && actor && actor.eq && opt && !opt.second && (N(actor, 'po_l') || W.__afkPoForce)) {
          var kd = opt.kind === 'ranged' ? 'rangedDmg' : opt.kind === 'magic' ? 'magicDmg' : (opt.kind === 'melee' || opt.kind === 'phys') ? 'meleeDmg' : null, t0 = S().ticks || 0;
          if (kd && !(t0 < (poCd.get(actor) || -1e9))) {
            var gain = Math.max(0, floor(Number(actor.d && actor.d[kd]) || 0)), mx = Number(actor.mmp) || 0;
            if (gain > 0 && mx > 0) { poCd.set(actor, t0 + PO_CD); actor.mp = Math.min(mx, (Number(actor.mp) || 0) + gain); }
          }
        }
        // 二次傷害：雷（魔法命中）、極意（指定技能）——沒有「裂」不會爆擊；有裂照魔法爆擊率／爆擊傷害算（2026-10-30 21:46）
        var zen = !!(cast && cast.actor === actor && Wd(actor, 'zenith'));
        if (!extra && v > 0 && actor && actor.eq && opt && target && target.curHp > 0 && ((opt.kind === 'magic' && N(actor, '雷')) || zen)) {
          var ch = zen ? Math.min(1, 0.35 * WK(actor, 'zenith')) : Math.max(Wd(actor, 'thunder') ? Math.min(1, 0.35 * WK(actor, 'thunder')) : 0, BY([0.20, 0.25, 0.30, 0.30], actor, '雷'));
          if (Math.random() < ch) {
            extra = true;
            var amt = floor(v * (Wd(actor, 'judgment') ? 1 : SM(actor, '雷') >= 3 ? 0.6 : 0.5));
            if (N(actor, '裂')) {
              var cr = Math.min(80, (Number(actor.d && actor.d.magicCrit) || 0) + (SM(actor, '裂') >= 3 ? 10 : 0));
              if (Math.random() * 100 < cr) amt = floor(amt * (1 + ((Number(actor.d && actor.d.magicCritDmg) || 0) + 10 * SM(actor, '裂')) / 100));
            }
            var v2 = 0; try { v2 = oDmg.call(this, actor, target, amt, { kind: opt.kind || 'magic', second: true }); } finally { extra = false; }
            if (v2 > 0) { target.curHp -= v2; if (target.curHp <= 0) { var i = (mapState.mobs || []).indexOf(target); if (i >= 0) try { killMob(i); } catch (e) {} } }
          }
        }
      } catch (e) {}
      return v;
    };
  }
  // 濺射 A／B／C（afk-caps 的 W.__afkSplashRule）
  W.__afkSplashRule = function (actor, rc, base) {
    var b = base(actor, rc);
    if (rc >= 80) { if (b && Wd(actor, 'skyfall')) b.keep = true; return b; }
    if (Wd(actor, 'shatter')) return { pct: Math.min(1, 0.35 * WK(actor, 'shatter')), keep: false };
    if (N(actor, '濺')) return { pct: BY([0.20, 0.25, 0.30, 0.35], actor, '濺'), keep: false, deduct: SM(actor, '濺') >= 3 ? 0.5 : 1 };
    return b;
  };
  // 冥河：擊殺時回復 3% 最大 HP（全隊有這個符文之語的人）
  if (typeof W.killMob === 'function') {
    var oKill = W.killMob;
    W.killMob = function (idx) {
      var p = P(), m = mapState.mobs ? mapState.mobs[idx] : null, alive = !!(m && !m._dead);
      var g0 = p ? Number(p.gold) || 0 : 0, rift = inRift();
      var r = oKill.apply(this, arguments);
      try {
        if (alive && m && m._dead && p) {
          [p].concat(GiranPartyView.combatAllies(p)).forEach(function (a) { if (a && Wd(a, 'styx')) { var sx = 0.03 * WK(a, 'styx'); if (a === p) p.hp = Math.min(p.mhp, p.hp + floor(p.mhp * sx)); else if (!a._downed) a.curHp = Math.min(a.mhp, (a.curHp || 0) + floor(a.mhp * sx)); } });
          if (!rift) { var gk = 0.25 * N(p, '豐') + 0.05 * SS(p, '豐') + 0.10 * Wd(p, 'harvest') * WK(p, 'harvest'); var dg = (Number(p.gold) || 0) - g0; if (gk && dg > 0) p.gold += floor(dg * gk); }
        }
      } catch (e) {}
      return r;
    };
  }
  if (typeof W.__afkTtmiExpMult === 'function') {
    var oExp = W.__afkTtmiExpMult;
    W.__afkTtmiExpMult = function (p) { var v = oExp.apply(this, arguments); try { if (p && !inRift()) v *= 1 + 0.10 * N(p, '豐') + 0.05 * SS(p, '豐') + 0.10 * Wd(p, 'gleaner') * WK(p, 'gleaner'); } catch (e) {} return v; };
  }
  // 掉落：擊殺期間拿到的材料／遺物，依符文多給（期望值 +15%／+25%；時空裂痕裡不算）
  var DREAM_MATS = { afk_dream_dust: 1, afk_reverie_incense: 1, afk_dres_shard: 1, rem_soul: 1 };
  var isMat = function (d, id) { return d && !d.relic && (d.type === 'etc' || d.type === 'mat' || /^mat_/.test(id)) && !RD.byId[id] && !d.eff; };
  if (typeof W.gainItem === 'function') {
    var oGain = W.gainItem, depth = 0;
    W.gainItem = function (id, qty) {
      var r = oGain.apply(this, arguments);
      try {
        if (depth || inRift() || !(typeof _lootMobInfo !== 'undefined' && _lootMobInfo)) return r;
        var p = P(), d = DB.items[id]; if (!p || !d) return r;
        var k = 0;
        if (DREAM_MATS[id]) k = 0.25 * N(p, '拾') + 0.05 * SS(p, '拾') + 0.20 * Wd(p, 'gleaner') * WK(p, 'gleaner');
        else if (d.relic) k = 0.25 * N(p, '尋') + 0.05 * SS(p, '尋') + 0.10 * Wd(p, 'harvest') * WK(p, 'harvest');
        else if (isMat(d, id)) k = 0.15 * N(p, '穗') + 0.05 * SS(p, '穗') + 0.10 * Wd(p, 'harvest') * WK(p, 'harvest');
        if (k > 0) { var q = Number(qty) || 1, more = floor(q * k) + (Math.random() < (q * k) % 1 ? 1 : 0); if (more > 0) { depth++; try { oGain.call(this, id, more, true, true); } finally { depth--; } } }
      } catch (e) {}
      return r;
    };
  }
  // ── 藥水（玩家自己喝的治癒藥水）──
  var HEAL_POT = function (id) { return !!id && (id.indexOf('potion_heal') >= 0 || id === 'potion_strong' || id === 'potion_ult'); };
  if (typeof W.useItem === 'function') {
    var oUse = W.useItem;
    W.useItem = function (u) {
      var p = P(), it = p && (p.inv || []).find(function (x) { return x && x.uid === u; });
      if (!it || !HEAL_POT(it.id) || !on() || (p.cds && p.cds.pot > 0)) return oUse.apply(this, arguments);
      var id = it.id, h0 = p.hp, c0 = (p.inv || []).filter(function (x) { return x.id === id; }).reduce(function (n, x) { return n + (x.cnt || 1); }, 0);
      var r = oUse.apply(this, arguments);
      try {
        var gain = p.hp - h0, used = c0 - (p.inv || []).filter(function (x) { return x.id === id; }).reduce(function (n, x) { return n + (x.cnt || 1); }, 0);
        if (used > 0 && gain > 0) {
          var mult = 1 + 0.25 * N(p, '泉') + 0.05 * SS(p, '泉') + 0.25 * Wd(p, 'lifespring') * WK(p, 'lifespring');
          if (N(p, '飲')) {   // 一次喝三罐：再扣 2 瓶（甘露只再扣 1 瓶），回復 ×3；升星：★1 5%／★2 10% 喝四罐、★3 15% 喝五罐＋1% 喝十罐
            var drink = 3, ys = SM(p, '飲'), rr = Math.random();
            if (ys >= 3) drink = rr < 0.01 ? 10 : rr < 0.16 ? 5 : 3; else if (ys === 2) drink = rr < 0.10 ? 4 : 3; else if (ys === 1) drink = rr < 0.05 ? 4 : 3;
            var haveMore = c0 - used, nec = Wd(p, 'nectar') ? 1 : 0;
            while (drink > 3 && haveMore < drink - 1 - nec) drink--;   // 瓶子不夠就少喝
            var more = drink - 1 - nec;
            if (haveMore >= more && W.__afkNpcKit) { W.__afkNpcKit.take(id, more); mult *= drink; if (drink > 3) try { if (typeof logCombat === 'function' && !S().ff) logCombat('<span class="text-emerald-300 font-bold">【飲】</span>一口氣喝了 ' + drink + ' 罐！', 'player'); } catch (e) {} }
          }
          if (mult > 1) p.hp = Math.min(p.mhp, h0 + floor(gain * mult));
          if (Wd(p, 'phoenix')) p.hp = Math.min(p.mhp, p.hp + floor(p.mhp * 0.03 * WK(p, 'phoenix')));
        }
        if (used > 0 && p.cds && p.cds.pot > 0) { var skip = 0.25 * N(p, '瞬') + 0.05 * SS(p, '瞬') + 0.2 * Math.min(1, Wd(p, 'spring')) * WK(p, 'spring'); if (skip > 0 && Math.random() < skip) p.cds.pot = 0; }
      } catch (e) {}
      return r;
    };
  }
  // ── 職業符文（2026-10-30 21:46）：指定技能（傷害格／冷卻格，記在 p.afkRuneSkill）──
  //   增益技能：到期就自動重放（常駐），MP 照扣（★1 −30%、★2 −60%、★3 不扣，而且也套用到全部傭兵）
  //   攻擊技能：每 8 秒自動施放一次（★1 7 秒、★2 6 秒、★3 5 秒＋傷害 +20%），MP 照扣、不吃掉自動攻擊技能的冷卻
  //   職業不符（例：騎士的「誓」鑲在法師身上）沒有效果。傭兵也會用（2026-10-30 22:21，見 allyClassTick）。
  var classRune = function (p) { var c = stateOf(p).cls; return c && c.cls === p.cls ? c : null; };
  var skillsOf = function (p) { var r = p.afkRuneSkill; if (!r || typeof r !== 'object') r = p.afkRuneSkill = { main: '', cd: '' }; return r; };
  var cast = null, CLS_IV = [80, 70, 60, 50];
  var support = function (sk) { try { return typeof isSupportSkill === 'function' ? !!isSupportSkill(sk) : sk.type === 'buff'; } catch (e) { return false; } };
  var inTown = function () { var m = (typeof mapState !== 'undefined' && mapState.current) || ''; return /^town_/.test(m); };
  var castAs = function (p, skId, star) {
    var snap = p.cds && p.cds.atkSk !== undefined ? p.cds.atkSk : undefined, r = false;
    cast = { actor: p, sk: skId, star: star };
    // 11-20 玩家回報：自動攻擊技能（例：屠宰者）的施法間隔幾乎一直在跑，職業符文到點時被 atkSk 擋下＝指定技能（例：驚悚死神）放不出來。
    //   符文施放本來就不吃也不佔自動攻擊技能的冷卻 → 施放當下暫時歸零，放完還原。
    if (snap !== undefined && p.cds) p.cds.atkSk = 0;
    try { r = (typeof castSkill === 'function') ? castSkill(skId) : false; }
    finally { cast = null; if (snap !== undefined && p.cds) p.cds.atkSk = snap; }
    return r;
  };
  var classTick = function () {
    var p = P(); if (!p || p.dead || !on() || p.classicMode) return;
    var c = classRune(p); if (!c) return;
    var sel = skillsOf(p), skId = sel.main, sk = skId && DB.skills[skId];
    if (!sk || (p.skills || []).indexOf(skId) < 0) return;
    if (p.statuses && (p.statuses.silence > 0 || p.statuses.magicseal > 0 || p.statuses.stun > 0 || p.statuses.freeze > 0 || p.statuses.sleep > 0 || p.statuses.stone > 0 || p.statuses.paralyze > 0)) return;
    var star = Number(c.star) || 0, t = S().ticks || 0;   // 職業符文全身只算一顆，星數看那一顆
    if (support(sk)) {
      if (!((p.buffs || {})[skId] > 5)) {
        var mp0 = p.mp, ok = castAs(p, skId, star);
        if (ok && p.mp < mp0) { var back = star >= 3 ? 1 : star === 2 ? 0.6 : star === 1 ? 0.3 : 0; if (back) p.mp = Math.min(p.mmp || p.mp, p.mp + Math.floor((mp0 - p.mp) * back)); }
      }
      if (star >= 3 && t % 10 === 0 && (p.buffs || {})[skId] > 0) GiranPartyView.combatAllies(p).forEach(function (a) { if (!a || a._downed) return; a.buffs = a.buffs || {}; var had = (a.buffs[skId] || 0) > 0; a.buffs[skId] = Math.max(a.buffs[skId] || 0, p.buffs[skId]); if (!had) try { if (typeof _allyLevelRecompute === 'function') _allyLevelRecompute(a); } catch (e) {} });
      return;
    }
    if (inTown() || !(typeof getTarget === 'function' && getTarget())) return;
    if (!p._afkClsAt) p._afkClsAt = t;
    if (t - p._afkClsAt < CLS_IV[Math.min(3, star)]) return;
    if (castAs(p, skId, star) !== false) p._afkClsAt = t;   // 沒放出去（目標已有同狀態、MP 不足…）下一輪再試，不白等一整個間隔
  };
  // 傭兵的職業符文（玩家 2026-10-30 22:21）：傭兵自己存檔裡指定的技能（他那一格在佐爾頓設定的 afkRuneSkill）
  //   增益：到期自動重放（MP 照扣，★1 −30%、★2 −60%、★3 不扣）；攻擊：每 8／7／6／5 秒自動施放（MP 照扣）
  var allyClassTick = function () {
    var p = P(); if (!p || p.dead) return;
    var t = S().ticks || 0;
    GiranPartyView.combatAllies(p).forEach(function (a) {
      if (!a || a._downed || !(a.curHp > 0)) return;
      var c = classRune(a); if (!c) return;
      var sel = a.afkRuneSkill || {}, skId = sel.main, sk = skId && DB.skills[skId];
      if (!sk || (a.skills || []).indexOf(skId) < 0) return;
      var st = a.statuses || {};
      if (st.silence > 0 || st.magicseal > 0 || st.stun > 0 || st.freeze > 0 || st.sleep > 0 || st.stone > 0 || st.paralyze > 0) return;
      var star = Number(c.star) || 0, base = 0;
      try { base = a.d && a.d.getMpCost ? a.d.getMpCost(sk.mp || 0, sk.tier) : (sk.mp || 0); } catch (e) { base = sk.mp || 0; }
      if (support(sk)) {
        a.buffs = a.buffs || {};
        if ((a.buffs[skId] || 0) > 5) return;
        var cost = Math.ceil(base * (star >= 3 ? 0 : star === 2 ? 0.4 : star === 1 ? 0.7 : 1));
        if ((a.mp || 0) < cost) return;
        a.mp -= cost; a.buffs[skId] = Number(sk.dur) || 600;
        try { if (typeof _allyLevelRecompute === 'function') _allyLevelRecompute(a); } catch (e) {}
        return;
      }
      if (inTown() || !(typeof getTarget === 'function' && getTarget())) return;
      if (!a._afkClsAt) a._afkClsAt = t;
      if (t - a._afkClsAt < CLS_IV[Math.min(3, star)]) return;
      if (sk.fixedStatus) {   // 護衛毀滅／恐懼無助／驚悚死神：走傭兵的控制技（自己扣 MP、目標已有狀態就不放）
        var okF = false; cast = { actor: a, sk: skId, star: star };
        try { okF = typeof allyCastFixedStatus === 'function' && allyCastFixedStatus(a, sk); } catch (e) {} finally { cast = null; }
        if (okF) a._afkClsAt = t;
        return;
      }
      if ((a.mp || 0) < base) return;
      a._afkClsAt = t; a.mp -= base;
      cast = { actor: a, sk: skId, star: star };
      try {
        if (sk.dmgType === 'physical' && typeof allyCastPhysicalSkill === 'function') allyCastPhysicalSkill(a, sk);
        else if (sk.dmgDice && typeof allyCastMagic === 'function') allyCastMagic(a, sk);
        else if (typeof allyCastNonDamage === 'function') allyCastNonDamage(a, sk);
      } catch (e) {} finally { cast = null; }
    });
  };
  // 指定技能（傷害格）不論怎麼放（手動、自動攻擊技能、職業符文自動施放）都吃專精／王道／極意／職業符文 ★3（2026-10-31：原本只有職業符文自動施放才吃）
  var designated = function (a, skId) { var sel = a === P() ? skillsOf(a) : (a.afkRuneSkill || {}); return !!(skId && sel.main === skId); };
  var starOf = function (a) { var c = classRune(a); return c ? Number(c.star) || 0 : 0; };
  ['castSkill', 'manualCast'].forEach(function (fn) {
    var o = W[fn]; if (typeof o !== 'function') return;
    W[fn] = function (skId) {
      var p = P(); if (cast || !p || !designated(p, skId)) return o.apply(this, arguments);
      cast = { actor: p, sk: skId, star: starOf(p) };
      try { return o.apply(this, arguments); } finally { cast = null; }
    };
    try { (0, eval)(fn + ' = window.' + fn); } catch (e) {}
  });
  ['allyCastPhysicalSkill', 'allyCastMagic'].forEach(function (fn) {
    var o = W[fn]; if (typeof o !== 'function') return;
    W[fn] = function (a, sk) {
      var id = null; try { if (a && sk && a.afkRuneSkill && a.afkRuneSkill.main && DB.skills[a.afkRuneSkill.main] === sk) id = a.afkRuneSkill.main; } catch (e) {}
      if (cast || !id) return o.apply(this, arguments);
      cast = { actor: a, sk: id, star: starOf(a) };
      try { return o.apply(this, arguments); } finally { cast = null; }
    };
    try { (0, eval)(fn + ' = window.' + fn); } catch (e) {}
  });
  // 覺醒：指定技能（冷卻格）施放後冷卻 −30%
  var awakenAfter = function (skId) {
    var p = P(); if (!p || !Wd(p, 'awaken')) return;
    var sel = skillsOf(p); if (!sel.cd || sel.cd !== skId) return;
    if (p.manualCd && p.manualCd[skId] > 0) p.manualCd[skId] = Math.ceil(p.manualCd[skId] * 0.7);
    try { var auto = document.getElementById('sel-atk-skill'); if (auto && auto.value === skId && p.cds && p.cds.atkSk > 0) p.cds.atkSk = Math.ceil(p.cds.atkSk * 0.7); } catch (e) {}
  };
  ['castSkill', 'manualCast'].forEach(function (fn) {
    var o = W[fn]; if (typeof o !== 'function') return;
    W[fn] = function (skId) { var r = o.apply(this, arguments); try { if (r !== false) awakenAfter(skId); } catch (e) {} return r; };
  });
  if (typeof W.tick === 'function') {
    var oTickC = W.tick;
    W.tick = function () { var t0 = S().ticks, r = oTickC.apply(this, arguments); if (S().ticks !== t0 && !S().ff) { try { classTick(); } catch (e) {} try { allyClassTick(); } catch (e) {} } return r; };
  }

  // ── 牙（寵物多學技能）、牙的星數與獸王（觸發率）、同心（寵物受到的傷害 −30%）──
  var PET_POOL = null;
  var petPool = function () {
    if (PET_POOL) return PET_POOL; PET_POOL = [];
    try { Object.keys(PET_BOOK).forEach(function (f) { (PET_BOOK[f].sk || []).forEach(function (sk) { if (sk && sk.kind === 'magic' && (sk.d || sk.dmg)) PET_POOL.push({ form: f, sk: sk }); }); }); } catch (e) {}
    return PET_POOL;
  };
  var hash = function (str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  var extraSkills = function (pet, n) {
    var pool = petPool().filter(function (x) { return x.form !== pet.form; }); if (!pool.length || n <= 0) return [];
    var out = [], h = hash(String(pet.uid || pet.form));
    for (var i = 0; i < n && i < pool.length; i++) { var k = (h + i * 7919) % pool.length; if (out.indexOf(pool[k].sk) >= 0) k = (k + 1) % pool.length; out.push(pool[k].sk); }
    return out;
  };
  if (typeof W.petCastSkill === 'function') {
    var oPCS = W.petCastSkill;
    var petCast = function (pet, d, target) {
      var p = P(), n = p ? N(p, '牙') : 0, def = (typeof PET_BOOK !== 'undefined') ? PET_BOOK[pet.form] : null;
      if (!n || !def || !Array.isArray(def.sk)) return oPCS.apply(this, arguments);
      var orig = def.sk; def.sk = orig.concat(extraSkills(pet, n));
      try { return oPCS.apply(this, arguments); } finally { def.sk = orig; }
    };
    W.petCastSkill = function (pet, d, target) {
      var r = petCast.apply(this, arguments);
      try {
        var p = P(), more = p ? 0.03 * SS(p, '牙') + 0.30 * Math.min(1, Wd(p, 'beastking')) * WK(p, 'beastking') : 0;
        if (r && more > 0 && Math.random() < more && target && target.curHp > 0) petCast.apply(this, arguments);
      } catch (e) {}
      return r;
    };
    try { petCastSkill = W.petCastSkill; } catch (e) {}
  }
  ['enemyAttackPet', 'applyMobMagicToPet'].forEach(function (fn) {
    var o = W[fn]; if (typeof o !== 'function') return;
    W[fn] = function () {
      var p = P(), pet = arguments[fn === 'enemyAttackPet' ? 1 : 2], h0 = pet ? Number(pet.hp) || 0 : 0;
      var r = o.apply(this, arguments);
      try { if (pet && p && Wd(p, 'bond') && pet.hp > 0 && pet.hp < h0) pet.hp += Math.floor((h0 - pet.hp) * Math.min(1, 0.3 * WK(p, 'bond'))); } catch (e) {}
      return r;
    };
  });

  // 能力的狀態：列出全身成立的符文之語（單件、跨件都列）
  var escH = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var wordById = {}; RD.WORDS.forEach(function (x) { wordById[x.id] = x; });
  if (typeof W.renderStatusEffects === 'function') {
    var oRSE = W.renderStatusEffects;
    W.renderStatusEffects = function () {
      var r = oRSE.apply(this, arguments);
      try {
        if (S().ff) return r;
        var p = P(), el = W.__afkBuffTextTarget || document.getElementById('dt-buffs');
        if (!p || !el || !on()) return r;
        var old = el.querySelector('.afk-rw-status'); if (old) old.remove();
        var st = stateOf(p), ids = Object.keys(st.w || {}).filter(function (id) { return wordById[id]; });
        if (!ids.length) return r;
        var cross = {}; lineWords(p).forEach(function (x) { cross[x.w.id] = x.names.join('→'); });
        var rows = ids.map(function (id) {
          var wd = wordById[id], n = st.w[id];
          return '<div><span class="text-amber-300 font-bold">「' + escH(wd.n) + '」</span>' + (n > 1 ? '<span class="text-amber-200">×' + n + '</span>' : '')
            + (cross[id] ? '<span class="text-slate-400">（跨件：' + escH(cross[id]) + '）</span>' : '')
            + ' <span class="text-slate-300 text-xs">' + escH(wd.d) + '</span></div>';
        }).join('');
        var box = document.createElement('div'); box.className = 'mt-2 border-t border-slate-700 pt-1 afk-rw-status';
        box.innerHTML = '<div class="font-bold text-violet-300">符文之語</div>' + rows;
        el.appendChild(box);
      } catch (e) {}
      return r;
    };
    try { (0, eval)('renderStatusEffects = window.renderStatusEffects'); } catch (e) {}
  }
  W.__afkRuneFx = { lineWords: lineWords, SLOT_N: SLOT_N, WK: WK, STARK: STARK, DIM_LV_K: DIM_LV_K, starK: starK, bump: bump, stateOf: stateOf, wordsOf: wordsOf, wordsOn: wordsOn, N: N, Wd: Wd, SS: SS, SM: SM, classRune: classRune, skillsOf: skillsOf, classTick: classTick, allyClassTick: allyClassTick, extraSkills: extraSkills, castAs: castAs };
})();

}catch(e){try{console.error("[pack] afk-runefx.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-finaltiers.js */
/* ============================================================================
 * afk-finaltiers.js — 終焉三階層（玩家 2026-10-29 晚）
 *
 *   第一階層「席琳夢境」：原本的最終決戰（每個角色一次）。打贏才開放第二階層。
 *   第二階層「席琳幻影」：HP、傷害 ×1.25（使徒同比例；2026-11-04 起席琳本人 HP 再 ×0.70＝×0.875），可以重複挑戰直到打贏；打贏後才開放第三階層，不能再回頭打第二階層。
 *   第三階層「席琳伴身」：HP、傷害 ×1.30（11-07 由 ×1.5625 調到曲線 85），只能挑戰一次（進場就算用掉）。
 *     入場資格（玩家 2026-10-30 19:09）：統一伺服器（七座城都是你的）＋隊伍裡每個角色（你與每名傭兵的來源存檔）的特殊收藏全滿。
 *   時間封印（10 分鐘）、凝視、死亡之潮照舊。
 *   第一次打贏的獎勵（暫定，可再調）：第二階層＝失去光芒的符文石（階段三）1；第三階層＝解命石 1。
 * 紀錄：player.afkFinalTier = { t2: 'win'|'lose'|null, t3: 'win'|'lose'|null, pending: 'tier2'|'tier3'|null }
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'finaltiers', name: '終焉三階層', group: '遊戲玩法',
    desc: '打贏最終決戰（席琳夢境）後開放第二階層「席琳幻影」（HP ×0.875、傷害 ×1.25，可重複挑戰到贏）與第三階層「席琳伴身」（HP ×1.3、傷害 ×1.45，只能挑戰一次）' });
  if (T && !T.enabled('finaltiers')) return;
  var FB = W.__afkFinalBoss;
  if (!FB || typeof FB.startMode !== 'function') { console.warn('[AFK-finaltiers] 找不到最終決戰，略過'); return; }
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var S = function () { return typeof state !== 'undefined' ? state : {}; };
  var sys = function (h) { try { logSys(h); } catch (e) {} };
  var rec = function (p) { p = p || P(); if (!p) return {}; if (!p.afkFinalTier || typeof p.afkFinalTier !== 'object') p.afkFinalTier = { t2: null, t3: null, pending: null }; return p.afkFinalTier; };
  var REWARD = { tier2: ['afk_runebox_3', 1], tier3: ['afk_fate_unlock', 1] };
  // 強度說明：第二階層的席琳 HP 另外 ×0.70（2026-11-04），HP 與傷害倍率不同時分開寫
  var powTxt = function (md) { var t = FB.TIER[md], hp = Math.round(t.k * (t.hpK || 1) * 1000) / 1000, dk = t.dk || t.k; return hp === dk ? 'HP 與傷害 ×' + dk : 'HP ×' + hp + '、傷害 ×' + dk; };
  // 玩家 2026-10-29：先做好、先不開放（獎勵留到做旅人時一起討論）。開放時把 API.OPEN 改成 true。
  var API = { OPEN: true };   // 玩家 2026-11-07 23:37：開放第二、三階層
  var can = function (t) {
    var p = P(); if (!p) return '請先進入遊戲。';
    if (!API.OPEN) return '尚未開放';
    if (!FB.dreamOn()) return '需在席琳夢域鏡中';
    if (!FB.won(p)) return '要先打贏第一階層「席琳夢境」';
    var r = rec(p);
    if (t === 2) { if (r.t2 === 'win') return '已經打贏了'; if (W.__afkHunter && !W.__afkHunter.isS(p)) return '要先成為 S 級冒險者（冒險者公會）'; return ''; }   // 魔物獵人模式（玩家 2026-10-30）：第二階層要 S 級
    if (r.t2 !== 'win') return '要先打贏第二階層「席琳幻影」';
    if (r.t3) return r.t3 === 'win' ? '已經打贏了' : '已經挑戰過了（只有一次）';
    return tier3Gate(p);
  };
  // 第三階層入場資格（玩家 2026-10-30 19:09）：統一伺服器（七座城都是你的）＋隊伍裡每個角色的特殊收藏全滿
  // 玩家 11-11：終焉第三階層強制以聖衣變身；沒有能穿的聖衣不能進入
  var clothRows = function (p) {
    var A = W.AFK_CARD_ASCENSION; if (!A || typeof A.listOwned !== 'function') return [];
    var st = (p && p.cardAscension && p.cardAscension.clothStars) || {};
    return (A.listOwned(p) || []).filter(function (r) { return r && r.tier === 'samsara' && (!A.canUseForm || A.canUseForm(r.form, p)); })
      .sort(function (a, b) { return (Number(st[b.id]) || 0) - (Number(st[a.id]) || 0); });
  };
  var forceCloth = function (p) {
    var A = W.AFK_CARD_ASCENSION; if (!A) return false;
    var cur = A.active && A.active(p); if (cur && cur.tier === 'samsara') return true;
    var r = clothRows(p)[0]; if (!r) return false;
    var f = A.resolve ? A.resolve(r.form, p) : r.form; if (!f) return false;
    p.poly = f; p.buffs = p.buffs || {}; p.buffs.poly = Math.max(Number(p.buffs.poly) || 0, 360000);
    sys('<span class="font-bold" style="color:#fde68a">聖衣回應了死亡之海的呼喚——你換上了「' + r.n + '」。</span>');
    try { calcStats(); } catch (e) {}
    return true;
  };
  var tier3Gate = function (p) {
    if (!clothRows(p).length) return '終焉第三階層要穿上聖衣才能進入（你沒有可以穿的聖衣）';
    var CG = W.__afkCastleGuards;
    var held = 0; try { held = CG && CG.held ? CG.held().length : 0; } catch (e) {}
    if (!(CG && CG.unified && CG.unified())) return '要先統一伺服器（七座城都是你的，目前 ' + held + ' 座）';
    var SC = W.__afkSpecialCollection; if (!SC || !SC.full) return '';
    if (!SC.full(p)) return '你的特殊收藏還沒滿';
    var miss = (p.allies || []).filter(Boolean).filter(function (a) {
      var src = null; try { src = typeof _roleReadSavePlayer === 'function' ? _roleReadSavePlayer(a._slot) : null; } catch (e) {}
      return !src || !SC.full(src);
    });
    if (miss.length) return '協力·' + miss.map(function (a) { return a._allyName || ('存檔 ' + a._slot); }).join('、') + ' 的特殊收藏還沒滿';
    return '';
  };
  W.afkFinalTierEnter = function (t) {
    var why = can(t); if (why) { sys('<span class="text-amber-300">' + why + '。</span>'); return; }
    if (S().antharas || S().riftRun || S().prideClimb || S()._afkFinal) { sys('<span class="text-amber-300">你正身在其他副本之中。</span>'); return; }
    var md = t === 2 ? 'tier2' : 'tier3', nm = FB.TIER[md].n;
    var go = function () {
      var r = rec(); r.pending = md;
      if (md === 'tier3') { if (!forceCloth(P())) { r.pending = null; sys('<span class="text-amber-300">沒有可以穿的聖衣，無法進入終焉第三階層。</span>'); return; } r.t3 = 'lose'; }   // 進場就算用掉；強制聖衣變身
      FB.startMode(md, '<span class="afk-lore">殷海薩的神諭：「這次她只剩……不，她變強了。」</span><span class="font-bold" style="color:#c084fc;">你再次沉入死亡之海——這一次，迎接你的是「' + nm + '」。</span>' + (md === 'tier3' ? '<span class="afk-lore">夢的底層好像少了一半。</span>' : '') + '<span class="text-amber-200">' + powTxt(md) + '；時間封印照舊。</span>');
      if (md === 'tier3') { S()._afkTruthMid = false; if (hasLens(P())) say(TRUTH.open); }
    };
    var msg = '⚠ 終焉第' + (t === 2 ? '二' : '三') + '階層：' + nm + '\n\n席琳的' + powTxt(md) + '（使徒的 HP 與傷害 ×' + FB.TIER[md].k + '），時間封印、凝視、死亡之潮照舊。\n'
      + (t === 3 ? '只能挑戰一次——進場就算用掉，倒下、回村或中途重新整理都算失敗。\n進場時強制以聖衣變身（沒有變身就自動穿上星數最高的那件）。\n' : '可以重複挑戰，直到打贏為止；打贏後不能再回頭打這一層。\n')
      + '第一次打贏：' + DB.items[REWARD[md][0]].n + ' ×' + REWARD[md][1] + '。\n\n確定要進入嗎？';
    if (W.AFK_UI && AFK_UI.confirm) AFK_UI.confirm({ title: '終焉階層', message: msg, okText: '沉入死亡之海', cancelText: '再準備一下', danger: t === 3, onOk: go });
    else if (confirm(msg)) go();
  };
  // ── 真相對話（story-design 第四節；Ping 11-04：只有帶著「無光的鏡片」才看得到，不加入場門檻；11-18「故事 開始修復」補上）──
  var LENS = 'afk_dq_lens';
  var hasLens = function (p) { try { return typeof questCountId === 'function' && questCountId(LENS) > 0; } catch (e) { return false; } };
  var nar = function (t) { return '<span class="afk-lore" style="color:#cbd5e1">' + t + '</span>'; };
  var who = function (n, t, c) { return '<span class="font-bold" style="color:' + c + '">' + n + '：</span><span class="afk-lore">「' + t + '」</span>'; };
  var SH = function (t) { return who('席琳', t, '#7dd3fc'); }, YOU = function (t) { return who('你', t, '#fde68a'); };
  var TRUTH = {
    open: [nar('水是溫的。沉沒神殿只剩下一半：左邊的石柱、左邊的階梯、左邊的穹頂。另一半像被刀切過，切口外是一片金色的空無。'),
      who('殷海薩的神諭', '她只剩一半了。斬下去，第二次諸神之戰就不會開始。', '#fde047'),
      SH('……你又來了。這一次，你看見我的樣子了嗎？'), SH('別看我的傷口。看你頭上。'),
      nar('水面上懸著一隻金色的眼睛。每一次沉進死亡之海，你都以為那是月亮。')],
    mid: [SH('……好安靜。好久沒有這麼安靜了。'), SH('這裡不是死亡之海。這是我的夢，是我剩下的那一半還能做的夢。'),
      SH('每一次「討伐」，你都是被送進來的。她打開了鏡子，要你替她把我從夢裡抹掉。'), YOU('她是誰？'), SH('我的母親，殷海薩。'),
      SH('她說可以讓我回家。我跟著天使走上拜溫的塔，走到半路，看見神界的門裡映著別的天空——不是我們的天空。'),
      SH('我回頭的時候，她已經握住了我的另一半：我的水、我的名字、我的臉。'),
      SH('現在她穿著我的臉在你們的世界放火。那些「恩賜」是光，你被灼傷過，你知道的。'),
      SH('我在夢裡死去，就再也醒不來。到那時候，世上只剩下一個席琳，就是她。'), YOU('她到底想要什麼？'),
      SH('天空。所有的天空。為了鑿穿它，她會把世界之樹吸乾。')],
    end: [nar('神殿的切口裂開，金色的光像潮水一樣倒灌下來。遠處傳來一聲悶響，像是樹根被拔起。'),
      SH('縫隙開了。回去吧，生者。這一次，別再相信從天上傳下來的聲音。')]
  };
  var say = function (rows) { rows.forEach(function (h, i) { setTimeout(function () { sys(h); }, i * 600); }); };
  var truthSeen = function (p) { if (p) { p.afkTruth = p.afkTruth || Date.now(); try { saveGame(); } catch (e) {} } };
  // 已經沒辦法再進第三階層、或是織星者：在「監視之眼」交付時直接看（之魂代替鏡片）
  W.__afkTruthTalk = function (p) {
    p = p || P(); if (!p || p.afkTruth) return;
    say([nar('之魂在你胸口發燙。水面上那隻金色的眼睛——你一直以為是月亮的那隻——碎了。')].concat(TRUTH.mid, TRUTH.end)); truthSeen(p);
  };
  W.__afkTruthLens = { has: hasLens, TRUTH: TRUTH };
  var finish = function (md, result, why) {
    var p = P(), r = rec(p), nm = FB.TIER[md].n;
    r.pending = null;
    if (md === 'tier2') { if (result === 'win') r.t2 = 'win'; else if (r.t2 !== 'win') r.t2 = 'lose'; }
    if (md === 'tier3') r.t3 = result === 'win' ? 'win' : 'lose';
    if (md === 'tier3' && result === 'win' && hasLens(p)) { say(TRUTH.end); truthSeen(p); }
    if (result === 'win') {
      var rw = REWARD[md]; if (rw && DB.items[rw[0]]) gainItem(rw[0], rw[1], true, true);
      sys('<span class="font-bold" style="color:#fde047;">🏆 終焉階層「' + nm + '」通關！</span>' + (rw ? '<span class="text-amber-200">得到 ' + DB.items[rw[0]].n + ' ×' + rw[1] + '。</span>' : '') + (md === 'tier2' ? '<span class="text-fuchsia-200">第三階層「席琳伴身」已經開放（只能挑戰一次）。</span>' : ''));
    } else {
      sys('<span class="font-bold text-slate-200">「' + nm + '」把你推回了水面（' + (why || '挑戰失敗') + '）。</span>' + (md === 'tier2' ? '<span class="text-slate-300">可以再挑戰。</span>' : '<span class="text-slate-300">第三階層的機會用掉了。</span>'));
    }
  };
  // 中途重新整理：掛著的挑戰算失敗
  var oTick = W.tick;
  if (typeof oTick === 'function') W.tick = function () { var r = oTick.apply(this, arguments); try { var p = P(), t = p && p.afkFinalTier; if (t && t.pending && !S()._afkFinal) finish(t.pending, 'lose', '中途離開'); } catch (e) {}
    // 真相對話中段：第三階層、帶著鏡片、席琳 HP 降到一半時（一場只播一次）
    try { var s = S(); if (s._afkFinal && s._afkFinalMode === 'tier3' && !s._afkTruthMid && (s.ticks || 0) % 5 === 0) { var b = (mapState.mobs || []).filter(function (m) { return m && m._afkFinal && !m._dead; })[0]; if (b && b.curHp <= b.hp * 0.5 && hasLens(P())) { s._afkTruthMid = true; say([nar('懷裡的無光的鏡片映出那隻眼睛，鏡面一黑，眼睛碎了。')].concat(TRUTH.mid)); } } } catch (e) {}
    return r; };
  // Ping 11-12：終焉階層卡片改放在「死亡女神 席琳」NPC（afk-finalboss 的 __afkGoddessCards）
  {
    (W.__afkGoddessCards = W.__afkGoddessCards || []).push(function (box) {
      var r;
      try {
        // 11-27 Ping：沒打贏第一階層時卡片整張消失，玩家看不出為什麼沒有第二、三階層 → 改成照樣顯示，按鈕寫原因
        var p = P(); if (!p || !API.OPEN) return r;
        var rr = rec(p);
        var row = function (t) {
          var md = t === 2 ? 'tier2' : 'tier3', why = can(t), ok = !why, res = t === 2 ? rr.t2 : rr.t3;
          return '<button type="button" class="btn py-3 text-base font-bold ' + (ok ? 'bg-fuchsia-950 hover:bg-fuchsia-900 border-fuchsia-500' : 'bg-slate-700 border-slate-600 opacity-60 cursor-not-allowed') + '" ' + (ok ? '' : 'disabled') + ' onclick="afkFinalTierEnter(' + t + ')">'
            + (ok ? '🌑 終焉第' + (t === 2 ? '二' : '三') + '階層：' + FB.TIER[md].n + '（' + powTxt(md) + '）' : '終焉第' + (t === 2 ? '二' : '三') + '階層：' + why) + (res === 'win' ? '（已通關）' : '') + '</button>';
        };
        box.insertAdjacentHTML('beforeend', '<div class="bg-slate-950/80 border border-fuchsia-700 rounded p-3 text-sm leading-relaxed"><div class="font-bold mb-1 text-fuchsia-300">🌑 終焉階層</div>'
          + '<div class="text-slate-200 text-xs">第一階層「席琳夢境」就是最終決戰。打贏後開放第二階層「席琳幻影」（' + powTxt('tier2') + '，可重複挑戰到贏），再開放第三階層「席琳伴身」（' + powTxt('tier3') + '，只能挑戰一次）。打贏一層後不能回頭打前一層。第三階層的入場資格：統一伺服器（七座城都是你的），而且隊伍裡每個角色的特殊收藏都要全滿。</div></div>'
          + row(2) + row(3));
      } catch (e) {}
      return r;
    });
  }
  W.__afkFinalTiers = Object.assign(API, { can: can, finish: finish, rec: rec, REWARD: REWARD, tier3Gate: tier3Gate, clothRows: clothRows, forceCloth: forceCloth });
  console.log('[AFK-finaltiers] 已啟用：終焉三階層');
})();

}catch(e){try{console.error("[pack] afk-finaltiers.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-caps.js */
/* ============================================================================
 * afk-caps.js — 副手武器的能力也算進去＋爆擊率／迴避率上限 80%（玩家 2026-10-27）
 *
 * ① 副手武器：轉生後任何武器都能雙持，但核心的副手只當「第二攻擊來源」，
 *    只算祝福／遠古／屬性詞綴，武器本身的固定加成（近距離傷害、命中、爆擊率…）完全沒算 → 玩家看到「有裝備沒效果」。
 *    轉生角色的副手武器，比照主手把這些固定加成也算進去：
 *      近／遠距離傷害與命中（依武器是近戰或遠程）、隨等級成長的傷害／命中、魔法傷害、額外傷害、額外魔法點數、
 *      HP／MP 上限、HP／MP 自然恢復、傷害減免、魔防、近距離爆擊率、近距離爆擊傷害、遠距離爆擊率
 *    不算：強化值的固定加成（副手揮擊自己用自己的強化值）、攻擊速度、遺物的觸發特效。
 *    沒轉生的戰士（迅猛雙斧）維持原版規則。
 * ② 上限：近距離／遠距離／魔法爆擊率最高 80%（重算能力值的最後一步夾住）；
 *    迴避率最高 80%（核心補丁 patchEvadeCap：玩家、傭兵、寵物的迴避判定與面板顯示）。
 * 排在所有包 recomputeStats 的外掛之後（最外層），其他外掛加完的爆擊率也會被夾住。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  var CAP = 80;
  if (T && T.register) T.register({ id: 'statcap', name: '能力上限', desc: '爆擊率、迴避率、命中率最高 80%（敵人永遠有 20% 閃開）；爆擊傷害最多 +500%；HP／MP 消耗最多減半；百分比減傷合計最多 75%（之後才扣最終減傷）；爆擊率堆滿 80% 時，物理爆擊把 50% 傷害濺射給其他敵人（從主目標扣掉）', group: '遊戲玩法' });
  var capOn = !T || T.enabled('statcap');
  W.__afkCritCap = capOn ? CAP : null; W.__afkEvadeCap = capOn ? CAP : null;
  // 2026-10-29 玩家：命中率也最多 80%（判定值 15：2～15＋19 擦傷＋20 重擊＝16/20；核心補丁 66），頭目永遠有 20% 閃開；
  //   爆擊傷害最多 +500%；HP／MP 消耗減免最多 50%；爆擊率堆到 80% 以上時，物理爆擊把該擊傷害的 50% 濺射給其他敵人（從主目標扣掉）
  var CRIT_DMG_CAP = 500, COST_FLOOR = 0.5, SPLASH = 0.5;
  W.__afkHitHv = capOn ? 15 : null;
  if (T && T.register) T.register({ id: 'offhandstats', name: '副手武器能力計入', desc: '轉生後雙持的副手武器，固定加成（傷害、命中、爆擊率…）比照主手算進能力', group: '遊戲玩法' });
  var on = function () { return !T || T.enabled('offhandstats'); };
  var num = function (v) { return Number(v) || 0; };
  function addOffhand(p) {
    var o = p.eq && p.eq.offwpn, d = p.d; if (!o || !d) return;
    var w = DB.items[o.id]; if (!w || w.type !== 'wpn') return;
    var r = !!w.ranged;
    if (r) { d.rangedDmg += num(w.dmgBonus); d.rangedHit += num(w.hit); } else { d.meleeDmg += num(w.dmgBonus); d.meleeHit += num(w.hit); }
    if (w.lvDmgDiv) { var lb = Math.floor((p.lv || 1) / w.lvDmgDiv); if (r) d.rangedDmg += lb; else d.meleeDmg += lb; }
    if (w.lvHitDiv) { var lh = Math.floor((p.lv || 1) / w.lvHitDiv); if (r) d.rangedHit += lh; else d.meleeHit += lh; }
    d.magicDmg += num(w.mdmg); d.extraDmg += num(w.extraDmg); d.extraMp += num(w.extraMp);
    d.mpR += num(w.mpR); d.hpR += num(w.hpR); d.dr += num(w.dr); d.mr += num(w.mr);
    d.meleeCrit += num(w.mcrit); d.meleeCritDmg += num(w.mcritDmg); d.rangedCrit += num(w.rcrit);
    // 最大 HP／MP 改在核心「夾 HP 之前」的掛點加（下方 __afkMaxAdd），否則每次重算 HP 會先被夾到沒有副手加成的上限（2026-10-29 22:19）
  }
  function offhandMax(p) {
    var o = p && p.eq && p.eq.offwpn; if (!o) return;
    var w = DB.items[o.id]; if (!w || w.type !== 'wpn') return;
    if (w.mhp) p.mhp = (Number(p.mhp) || 0) + num(w.mhp);
    if (w.mmp) p.mmp = (Number(p.mmp) || 0) + num(w.mmp);
  }
  function clamp(p) {
    var d = p && p.d; if (!d || !capOn) return;
    p._rawCrit = { melee: num(d.meleeCrit), ranged: num(d.rangedCrit), magic: num(d.magicCrit) };
    ['meleeCrit', 'rangedCrit', 'magicCrit'].forEach(function (k) { if (num(d[k]) > CAP) d[k] = CAP; });
    ['meleeCritDmg', 'rangedCritDmg', 'magicCritDmg'].forEach(function (k) { if (num(d[k]) > CRIT_DMG_CAP) d[k] = CRIT_DMG_CAP; });
    if (typeof d.getMpCost === 'function' && !d.getMpCost._afkCap) {   // MP 消耗最少是原本的一半
      var g = d.getMpCost; d.getMpCost = function (mp) { var c = g.apply(this, arguments); return (mp > 0) ? Math.max(Number(c) || 0, Math.ceil(mp * COST_FLOOR)) : c; }; d.getMpCost._afkCap = true;
    }
  }
  // HP 消耗最少是原本的一半
  if (capOn && typeof W.effHpCost === 'function') {
    var oHp = W.effHpCost;
    W.effHpCost = function (sk) { var c = oHp.apply(this, arguments); var base = (sk && sk.hpCost) || 0; return base > 0 ? Math.max(Number(c) || 0, Math.ceil(base * COST_FLOOR)) : c; };
  }
  // 爆擊溢出：爆擊率（加總前）已到 80% 以上 → 物理爆擊把該擊傷害的 50% 濺射給場上其他敵人（每隻各 50%）。
  //   2026-10-29 晚（玩家）：濺射的部分要從主目標扣掉——有濺到其他敵人時，主目標只吃剩下的 50%；場上沒有別的敵人就不扣。
  //   W.__afkSplashRule(actor, 爆擊率) 可以改規則（符文用）：回傳 { pct: 濺射比例, keep: true＝主目標不扣 }，回傳 null＝不濺射。
  var splashing = false;
  var baseRule = function (actor, rc) { return rc >= CAP ? { pct: SPLASH, keep: false } : null; };
  var splash = function (actor, target, v, opt) {
    var cr = actor && actor._afkCrit; if (!cr || cr.t !== target) return 0;
    actor._afkCrit = null;
    var raw = actor._rawCrit || {}, kind = opt && opt.kind, rc = Number(kind === 'ranged' ? raw.ranged : raw.melee) || 0;
    if (!(v > 0) || typeof mapState === 'undefined') return 0;
    var rule = null; try { rule = typeof W.__afkSplashRule === 'function' ? W.__afkSplashRule(actor, rc, baseRule) : baseRule(actor, rc); } catch (e) { rule = baseRule(actor, rc); }
    if (!rule || !(rule.pct > 0)) return 0;
    var amt = Math.floor(v * rule.pct); if (!(amt > 0)) return 0;
    var hits = 0;
    splashing = true;
    try {
      (mapState.mobs || []).forEach(function (m, i) {
        if (!m || m === target || m._dead || !(m.curHp > 0)) return;
        hits++;
        m.curHp -= amt;
        if (m.curHp <= 0) { try { killMob(i); } catch (e) {} }
      });
    } finally { splashing = false; }
    return hits && !rule.keep ? Math.floor(amt * (rule.deduct != null ? rule.deduct : 1)) : 0;   // deduct：主目標扣多少（濺 ★3＝一半）
  };
  var C = W.AFK_CARD_COMBAT;
  if (capOn && C && typeof C.damage === 'function') {
    var oDmg = C.damage;
    C.damage = function (actor, target, amount, opt) {
      var v = oDmg.apply(this, arguments);
      try { if (!splashing && actor && actor._afkCrit && opt && (opt.kind === 'melee' || opt.kind === 'ranged' || opt.kind === 'phys')) { var cut = splash(actor, target, v, opt); if (cut > 0) v = Math.max(0, v - cut); } } catch (e) {}
      return v;
    };
  }
  W.AFK_SPLASH = { CAP: CAP, PCT: SPLASH, baseRule: baseRule };
  if (typeof W.recomputeStats === 'function') {
    var o = W.recomputeStats;
    W.recomputeStats = function () {
      var r = o.apply(this, arguments);
      try {
        var p = (typeof player !== 'undefined') ? player : null;
        if (p && p.d) {
          if (on() && p.rebirth > 0 && p.eq && p.eq.offwpn) addOffhand(p);
          clamp(p);
        }
      } catch (e) { console.warn('[AFK-caps]', e); }
      return r;
    };
  }
  if (W.__afkMaxAdd && W.__afkMaxAdd.add) W.__afkMaxAdd.add(function (p) {
    try { if (p && p === ((typeof player !== 'undefined') ? player : null) && on() && p.rebirth > 0) offhandMax(p); } catch (e) {}
  });
  // 11-11 21:39：_afkCrit 記的是「剛爆擊的那隻怪」本身，不能進存檔——怪身上若又指回角色（例如夢域頭目的疼痛的歡愉），
  //   整份存檔會變成循環參照、保存失敗（遠征「存檔失敗，已暫停」）。存檔前先拿掉、存完放回去。
  if (typeof W.saveStateJson === 'function') {
    var oSSJ = W.saveStateJson;
    W.saveStateJson = function () {
      var held = [];
      try { var pp = (typeof player !== 'undefined') ? player : null; [pp].concat((pp && pp.allies) || []).forEach(function (x) { if (x && Object.prototype.hasOwnProperty.call(x, '_afkCrit')) { held.push([x, x._afkCrit]); delete x._afkCrit; } }); } catch (e) {}
      try {
        try { return oSSJ.apply(this, arguments); }
        catch (err) {
          if (!/circular/i.test(String(err && err.message))) throw err;
          // 保險：別的地方又掛了循環參照 → 這一次改用「遇到正在展開的物件就略過」的方式存，不要讓存檔整個失敗
          try { console.warn('[AFK-caps] 存檔遇到循環參照，略過循環的欄位', err.message); } catch (e) {}
          var js = JSON.stringify, self = this, args = arguments;
          JSON.stringify = function (v, rep, sp) {
            var stack = [];
            return js.call(JSON, v, function (k, val) {
              if (typeof rep === 'function') val = rep.call(this, k, val);
              if (val && typeof val === 'object') { while (stack.length && stack[stack.length - 1] !== this) stack.pop(); if (stack.indexOf(val) >= 0) return undefined; stack.push(val); }
              return val;
            }, sp);
          };
          try { return oSSJ.apply(self, args); } finally { JSON.stringify = js; }
        }
      } finally { held.forEach(function (h) { try { h[0]._afkCrit = h[1]; } catch (e) {} }); }
    };
    try { (0, eval)('saveStateJson = window.saveStateJson'); } catch (e) {}
  }
  W.AFK_CAPS = { cap: CAP, addOffhand: addOffhand, offhandMax: offhandMax, clamp: clamp };
})();

}catch(e){try{console.error("[pack] afk-caps.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-overflow.js */
/* ============================================================================
 * afk-overflow.js — 命中／迴避溢出（玩家 2026-11-03 21:57；開關 overflow，掛在夢域鏡模式底下；經典模式不套用）
 *
 * 能力上限（afk-caps，跟著夢域鏡模式）：命中判定值最多 15（＝80%）、迴避率最多 80%（迴避 200）。
 * 超過上限的部分不再白費：
 *   ‧命中溢出：你與傭兵打怪時，判定值（等級＋命中（近／遠距離＋額外）−怪等級＋怪的防禦）超過 15 的部分，
 *     每 50 點 → 每次打中多 5 點真實傷害（加在這一擊最後，不吃怪的減傷），沒有上限。
 *     溢出＝max(0, 判定值 − 15)；加傷＝floor(溢出 ÷ 50) × 5。
 *     「每次打中」：一般攻擊、連擊、反擊、居合、副手、魔擊等物理結算（AFK_CARD_COMBAT.damage 的 kind＝melee／ranged／phys），
 *     穿透的副目標（inherited）不算；魔法、持續傷害不算。
 *   ‧迴避溢出：你與傭兵的迴避（面板 ER，不含泰坦子彈的臨時迴避）超過 200 的部分，每 50 點 → 最終減傷 +5（最後才扣的固定減傷），沒有上限。
 *     走 AFK_CARD_COMBAT.finalDR（afk-arts 受傷掛點最後扣；同聖衣、吉爾塔斯的最終減傷）。
 * 面板：能力分頁「迴避率」旁多兩列「命中溢出」（對目前目標）與「迴避溢出」。小百科「戰鬥」分頁有說明。
 * 要排在 afk-caps、afk-card-combat、afk-giltas 之後（包最外層）。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'overflow', name: '命中／迴避溢出', group: '遊戲玩法', parent: 'dreamhell', seal: true,
    desc: '命中超過上限的部分每 50 點，每次打中多 5 點真實傷害；迴避超過上限（迴避率 80%）的部分每 50 點，最終減傷 +5' });
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var on = function () { var p = P(); return !!(p && !p.classicMode && !W.__afkTestNoOverflow && (!T || T.enabled('overflow')) && W.__afkHitHv); };   // __afkTestNoOverflow：只給測試用
  var STEP = 50, GAIN = 5;
  var num = function (v) { return Number(v) || 0; };
  var member = function (a) { var p = P(); if (!p || !a) return false; if (a === p) return true; return (p.allies || []).indexOf(a) >= 0; };
  var rangedOf = function (a) { var e = a && a.eq && a.eq.wpn, d = e && DB.items[e.id]; return !!(d && (d.isBow || d.ranged)); };
  // 面板命中：近／遠距離命中＋額外命中（面板上那個數字）
  var panelHit = function (a, ranged) { var d = a && a.d; if (!d) return 0; if (ranged == null) ranged = rangedOf(a); return num(ranged ? d.rangedHit : d.meleeHit) + num(d.extraHit); };
  var rawHit = function (a, t, ranged) {
    if (!a || !t) return 0;
    var p = P(), h = panelHit(a, ranged), st = a.statuses;
    if (a === p) h += num(a._skillHitBonus);
    if (st) { if (st.weaken > 0) h -= 2; if (st.disease > 0) h -= 4; if (st.blind > 0) h -= 6; }
    var ac = 0; try { ac = typeof mobEffAC === 'function' ? mobEffAC(t, a === p ? undefined : a) : num(t.ac); } catch (e) { ac = num(t.ac); }
    return num(a.lv || 1) + h - num(t.lv) + ac;
  };
  var hitOver = function (a, t, ranged) { var cap = W.__afkHitHv; if (!cap) return 0; return Math.max(0, Math.floor(rawHit(a, t, ranged) - cap)); };
  var hitBonus = function (a, t, ranged) { return Math.floor(hitOver(a, t, ranged) / STEP) * GAIN; };
  var ER_CAP = function () { var c = W.__afkEvadeCap; if (!c) return 0; return c <= 50 ? c : 50 + (c - 50) * 5; };   // effResistPct 反推：80% ＝ 迴避 200
  var erOver = function (a) { var c = ER_CAP(); if (!c || !a || !a.d) return 0; return Math.max(0, Math.floor(num(a.d.er) - c)); };
  var erBonus = function (a) { return Math.floor(erOver(a) / STEP) * GAIN; };
  var PHYS = { melee: 1, ranged: 1, phys: 1 };

  var hooked = false;
  var hook = function () {
    var C = W.AFK_CARD_COMBAT; if (!C || hooked) return;
    hooked = true;
    if (typeof C.damage === 'function') {
      var oD = C.damage;
      C.damage = function (actor, target, amount, opt) {
        var v = oD.apply(this, arguments);
        try {
          if (v > 0 && opt && PHYS[opt.kind] && !opt.inherited && target && target !== P() && target.curHp != null && on() && member(actor)) {
            var b = hitBonus(actor, target, opt.kind === 'ranged' ? true : (opt.kind === 'melee' ? false : null));
            if (b > 0) v = Number(v) + b;
          }
        } catch (e) {}
        return v;
      };
    }
    if (typeof C.finalDR === 'function') {
      var oF = C.finalDR;
      C.finalDR = function (actor) {
        var v = num(oF.apply(this, arguments));
        try { if (on() && member(actor)) v += erBonus(actor); } catch (e) {}
        return v;
      };
    }
  };
  hook();

  // ── 能力面板 ──
  var curTarget = function () { try { var t = mapState.mobs[mapState.targetIdx]; return t && !t._dead ? t : null; } catch (e) { return null; } };
  var row = function (id, label, anchorRow, before) {
    var el = document.getElementById(id); if (el) return el;
    if (!anchorRow || !anchorRow.parentNode) return null;
    var div = document.createElement('div'); div.id = id + '-row';
    div.innerHTML = '<span>' + label + '</span><strong id="' + id + '">0</strong>';
    anchorRow.parentNode.insertBefore(div, before ? anchorRow : anchorRow.nextSibling);
    return document.getElementById(id);
  };
  var paint = function () {
    var p = P(), erEl = document.getElementById('dt-er'); if (!erEl) return;
    var erRow = erEl.parentNode, show = !!(p && on());
    var h = row('afk-ovf-hit', '命中溢出', erRow, true), e = row('afk-ovf-er', '迴避溢出', erRow, false);
    [h, e].forEach(function (x) { if (x && x.parentNode) x.parentNode.style.display = show ? '' : 'none'; });
    if (!show) return;
    var t = curTarget(), ranged = rangedOf(p);
    var ho = t ? hitOver(p, t, ranged) : Math.max(0, Math.floor(num(p.lv) + panelHit(p, ranged) - num(p.lv) - W.__afkHitHv));
    var hb = Math.floor(ho / STEP) * GAIN;
    var ht = '+' + hb + ' 真實傷害', htit = (t ? '對目前目標（' + t.n + '）' : '對同等級、防禦 0 的怪') + '：命中超過上限 ' + ho + ' 點；每 50 點，每次打中多 5 點真實傷害';
    if (h && h.textContent !== ht) h.textContent = ht;
    if (h && h.parentNode.title !== htit) h.parentNode.title = htit;
    var eo = erOver(p), eb = Math.floor(eo / STEP) * GAIN, et = '+' + eb + ' 最終減傷', etit = '迴避超過 ' + ER_CAP() + '（迴避率 80%）的部分 ' + eo + ' 點；每 50 點，最終減傷 +5';
    if (e && e.textContent !== et) e.textContent = et;
    if (e && e.parentNode.title !== etit) e.parentNode.title = etit;
  };
  // 面板：異常狀態抵抗（玩家 2026-11-03 22:55；全身裝備的通用抵抗相加，最高 100%，跟遊戲判定同一套算法）
  var abnPct = function (p) {
    var pct = 0;
    try { (typeof WEIGHT_COUNT_SLOTS !== 'undefined' ? WEIGHT_COUNT_SLOTS : []).forEach(function (k) { var e = p.eq && p.eq[k]; var dd = e && DB.items[e.id]; if (dd && dd.abnormalResist) pct += Number(dd.abnormalResist) || 0; }); } catch (e) {}
    pct = Math.min(100, pct);
    try { if (typeof W.__afkDimPanelF === 'function') pct = Math.floor(pct * W.__afkDimPanelF(p)); } catch (e) {}   // 次元裂縫的面板壓制
    return pct;
  };
  var tit0 = '冰凍、暈眩、麻痺、睡眠、緩速、中毒、燒傷、弱化等負面狀態都有機會抵抗；全身裝備相加，最高 100%（個別狀態的抵抗另外加上去）';
  var paintAbn = function () {
    var tit = tit0;
    var p = P(), erEl = document.getElementById('dt-er'); if (!p || !erEl) return;
    var a = row('afk-abn-res', '異常狀態抵抗', erEl.parentNode, false); if (!a) return;
    // 11-29：雕刻（afk-carve）有異常抵抗加成時由它寫總和；這裡也寫的話兩邊每次輪流改成不同的值，畫面每秒被改十幾次
    var cv = 0; try { var cf = W.__afkCarve && typeof W.__afkCarve.fx === 'function' ? W.__afkCarve.fx(p) : null; cv = cf && cf.abn > 0 ? cf.abn : 0; } catch (e) {}
    if (cv > 0) { if (a.parentNode.title !== tit0) a.parentNode.title = tit0; return; }
    var t = abnPct(p) + '%';
    if (a.textContent !== t) a.textContent = t;

    if (a.parentNode.title !== tit) a.parentNode.title = tit;
  };
  if (typeof W._updateUIImpl === 'function') {
    var oU = W._updateUIImpl;
    W._updateUIImpl = function () { var r = oU.apply(this, arguments); try { paint(); } catch (e) {} try { paintAbn(); } catch (e) {} return r; };
    try { (0, eval)('_updateUIImpl = window._updateUIImpl'); } catch (e) {}
  }
  W.__afkOverflow = { on: on, rawHit: rawHit, hitOver: hitOver, hitBonus: hitBonus, erOver: erOver, erBonus: erBonus, panelHit: panelHit, ER_CAP: ER_CAP, STEP: STEP, GAIN: GAIN, paint: paint, abnPct: abnPct, paintAbn: paintAbn };
})();

}catch(e){try{console.error("[pack] afk-overflow.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-mech1031.js */
/* ============================================================================
 * afk-mech1031.js — 戰鬥機制調整（玩家 2026-10-31 01:56；02:50 改數值並歸入隱藏規則）
 *   開關：併入「隱藏規則」hiddenbonus（afk-toggles 的 MERGED 表）；經典模式不套用。隱藏規則，不寫進小百科。
 *
 *   一、深蝕：王身上的中毒或出血疊到 5 層，持續 20 秒後發動——之後每 5 秒，王的火、水、風、地抗性
 *       與魔防各 −5，最多各 −100（魔防最低到 0）。層數掉到 5 層以下就暫停（已扣的保留到王倒下），重新疊到 5 層再從 20 秒算起。
 *   二、戰士左右手都拿鈍器：造成的暈眩時間 ×1.5。
 *   三、妖精拿弓：幻影箭——每一發遠距離攻擊（每一支箭）10% 機率再射出一支幻影箭，對場上所有敵人造成這一發 30% 的傷害；
 *       這一發打的是王時改成 5% 機率、15% 傷害（04:46 調整）。
 *   四、王暈眩破綻：王被暈住時發動，10 秒內 AC +50、受到的物理傷害 +50%、被爆擊時爆擊傷害再 +50%（加在攻擊者的爆擊傷害上）。
 *       發動後冷卻 45 秒，冷卻中被暈住就只是單純不能動。
 *   五、轉生騎士衝擊之暈（場上只有一隻怪）：那隻怪 AC +50、破壞盔甲 5 秒；5 秒內牠在暈眩中受到的傷害 +20%
 *       （本體在 afk-knight-shock.js，共用這裡的 AC 減益 W.__afkAcDebuff 與 _afkKsVuln 標記）
 *   六、暈眩弱化（玩家 2026-11-02 23:58）：怪物每被暈住一次疊 1 層，最多 5 層；每層 AC +5（更容易被命中）、魔防 −5（最低到 0）、
 *       火水風地無五種屬性抗性各 −10。最後一次被暈住後 10 秒內沒有再被暈，所有層數一起消失。王、一般怪都算；可以和王暈眩破綻疊加。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'mech1031', name: '戰鬥機制調整', group: '隱藏規則', seal: true, desc: '（內容不公開）' });
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var S = function () { return (typeof state !== 'undefined' && state) ? state : {}; };
  var tk = function () { return Number(S().ticks) || 0; };
  var on = function () { if (W.__afkTestNoMech) return false; try { return (!T || T.enabled('mech1031')) && !!(P() && !P().classicMode); } catch (e) { return false; } };
  var mobs = function () { return (typeof mapState !== 'undefined' && mapState && mapState.mobs) || []; };
  var live = function (m) { return !!(m && !m._dead && m.curHp > 0); };
  var clog = function (h) { try { if (!S().ff && typeof logCombat === 'function') logCombat(h, 'magic'); } catch (e) {} };
  var nm = function (m) { try { return '<span class="' + getMobColor(m.lv) + '">' + m.n + '</span>'; } catch (e) { return m.n; } };
  var tag = function (t, c) { return '<span class="font-bold" style="color:' + c + '">【' + t + '】</span>'; };
  var item = function (inst) { return inst && typeof DB !== 'undefined' ? DB.items[inst.id] : null; };
  var tags = function (inst) { try { return inst && typeof getWeaponTags === 'function' ? getWeaponTags(inst.id) : []; } catch (e) { return []; } };
  var PHYS = { melee: 1, ranged: 1, phys: 1 };

  // ── AC 減益（同一隻怪可同時有多個來源，各自計時）──
  var acDebuff = function (m, key, amt, ticks) {
    if (!m) return;
    var b = m._afkAcDb || (m._afkAcDb = {}), cur = b[key];
    if (cur) { cur.until = Math.max(cur.until, tk() + ticks); return; }
    b[key] = { amt: amt, until: tk() + ticks };
    m.ac = (Number(m.ac) || 0) + amt;
  };
  var acStep = function (m) {
    var b = m && m._afkAcDb; if (!b) return;
    Object.keys(b).forEach(function (k) { if (tk() > b[k].until) { m.ac = (Number(m.ac) || 0) - b[k].amt; delete b[k]; } });
  };
  W.__afkAcDebuff = acDebuff;

  // ── 一、深蝕 ──
  var DS = { stacks: 5, wait: 200, iv: 50, step: 5, max: 100 }, RES4 = ['resFire', 'resWater', 'resWind', 'resEarth'];
  var full = function (m) {
    var st = m.st || {};
    if (m.bleeds && m.bleeds.length >= DS.stacks) return true;
    if ((st.poison || 0) > 0 && (st.poisonStacks || 0) >= DS.stacks) return true;
    return false;
  };
  var deepStep = function (m, t) {
    if (!m.boss) return;
    if (!full(m)) { m._afkDsFull = 0; return; }
    if (!m._afkDsFull) { m._afkDsFull = t; return; }
    if (t - m._afkDsFull < DS.wait) return;
    var cut = m._afkDsCut || 0; if (cut >= DS.max) return;
    if (m._afkDsNext && t < m._afkDsNext) return;
    m._afkDsNext = t + DS.iv;
    var add = Math.min(DS.step, DS.max - cut);
    RES4.forEach(function (k) { m[k] = (Number(m[k]) || 0) - add; });
    var mr = Number(m.mr) || 0, mrCut = Math.min(add, Math.max(0, mr)); m.mr = mr - mrCut;
    m._afkDsCut = cut + add; m._afkDsMr = (m._afkDsMr || 0) + mrCut;
    if (cut === 0) clog(tag('深蝕', '#a3e635') + '毒血滲進 ' + nm(m) + ' 的骨髓，抗性與魔防開始崩解。');
  };

  // ── 二、戰士雙鈍器：暈眩 ×1.5 ──
  var BLUNT = /鈍器/;
  var dualBlunt = function (a) {
    if (!a || a.cls !== 'warrior' || !a.eq || !a.eq.wpn || !a.eq.offwpn) return false;
    return tags(a.eq.wpn).some(function (x) { return BLUNT.test(x); }) && tags(a.eq.offwpn).some(function (x) { return BLUNT.test(x); });
  };
  var lastHit = function (m) { var h = m && m._afkHitBy; return h && tk() - h.t <= 1 ? h.a : null; };
  var stunScale = function (list) {   // list＝[[怪, tick 前的暈眩]]；這一拍新上的暈眩（比自然遞減多）且最後打它的是雙鈍器戰士 → ×1.5
    for (var k = 0; k < list.length; k++) {
      var a = list[k][0], s0 = list[k][1], s1 = a.st ? (a.st.stun || 0) : 0;
      if (s1 > Math.max(0, s0 - 1) && live(a) && !(W.__afkHalted && W.__afkHalted(a)) && dualBlunt(lastHit(a))) a.st.stun = Math.round(s1 * 1.5);
    }
  };

  // ── 三、妖精拿弓：幻影箭 ──
  var PH = { chance: 0.10, pct: 0.30, bossChance: 0.05, bossPct: 0.15 };   // 2026-10-31 04:46：30%／50%、王 15%／35% → 10%／30%、王 5%／15%
  var bowElf = function (a) { var d = a && a.cls === 'elf' && a.eq && item(a.eq.wpn); return !!(d && (d.isBow || (tags(a.eq.wpn) || []).indexOf('弓') >= 0)); };
  var phantomLog = new WeakMap();

  // ── 四、王暈眩破綻 ──
  var BR = { dur: 100, cd: 450, ac: 50, phys: 1.5, critAdd: 50 };
  var breached = function (m) { return !!(m && m._afkBreachUntil && tk() <= m._afkBreachUntil); };
  var breachStep = function (m, t) {
    if (!m.boss) return;
    var stun = !!(m.st && m.st.stun > 0) || !!(W.__afkHalted && W.__afkHalted(m));
    if (!stun || breached(m) || t < (m._afkBreachCd || 0)) return;
    m._afkBreachUntil = t + BR.dur; m._afkBreachCd = t + BR.cd;
    acDebuff(m, 'breach', BR.ac, BR.dur);
    clog(tag('破綻', '#fbbf24') + nm(m) + ' 被暈住，露出了破綻！');
  };
  // 被爆擊時爆擊傷害 +50%：物理看這一下有沒有爆擊；魔法無從得知單下是否爆擊 → 照攻擊者魔法爆擊率換算成期望值
  var critBoost = function (actor, target, kind, c) {
    var d = (actor && actor.d) || {}, add = BR.critAdd / 100;
    if (PHYS[kind]) {
      if (!(c && c.t === target && c.at === tk())) return 1;
      var cd = Math.max(0, Number(kind === 'ranged' ? d.rangedCritDmg : d.meleeCritDmg) || 0) / 100;
      return (1 + cd + add) / (1 + cd);
    }
    if (kind === 'magic') {
      var m = 1 + Math.max(0, Number(d.magicCritDmg) || 0) / 100, p = Math.min(0.8, Math.max(0, Number(d.magicCrit) || 0) / 100);
      return (1 + p * (m + add - 1)) / (1 + p * (m - 1));
    }
    return 1;
  };

  // ── 六、暈眩弱化 ──
  var SW = { max: 5, ac: 5, mr: 5, res: 10, dur: 100 }, RES5 = ['resFire', 'resWater', 'resWind', 'resEarth', 'resNone'];
  var swAdd = function (m) {
    var w = m._afkStunWk || (m._afkStunWk = { n: 0, until: 0, mr: 0 });
    w.until = tk() + SW.dur;
    if (w.n >= SW.max) return;
    w.n++;
    m.ac = (Number(m.ac) || 0) + SW.ac;
    var mr = Number(m.mr) || 0, cut = Math.min(SW.mr, Math.max(0, mr)); m.mr = mr - cut; w.mr += cut;
    RES5.forEach(function (k) { m[k] = (Number(m[k]) || 0) - SW.res; });
  };
  var swStep = function (m) {
    var w = m && m._afkStunWk; if (!w || !w.n || tk() <= w.until) return;
    m.ac = (Number(m.ac) || 0) - SW.ac * w.n;
    m.mr = (Number(m.mr) || 0) + w.mr;
    RES5.forEach(function (k) { m[k] = (Number(m[k]) || 0) + SW.res * w.n; });
    m._afkStunWk = null;
  };
  var swScan = function (list) {
    for (var k = 0; k < list.length; k++) {
      var a = list[k][0], s0 = list[k][1], s1 = a.st ? (a.st.stun || 0) : 0;
      if (s1 > Math.max(0, s0 - 1) && live(a)) swAdd(a);
    }
  };

  // ── 傷害掛點（排在其他卡片／符文倍率之外）──
  var C = W.AFK_CARD_COMBAT, inner = false;
  var reflected = function (o) { return !!(o && (o.reflection || o.redirected || o.origin === 'reflection' || o.origin === 'self' || o.origin === 'redirect')); };
  var phantom = function (self, actor, target, v) {
    var boss = !!target.boss, ch = boss ? PH.bossChance : PH.chance;
    if (!(Math.random() < ch)) return;
    var amt = Math.floor(v * (boss ? PH.bossPct : PH.pct) * (typeof W.__afkRapidPhantom === 'function' ? W.__afkRapidPhantom() : 1) * (typeof W.__afkPhantomDecay === 'function' ? W.__afkPhantomDecay(actor) : 1)); if (!(amt > 0)) return;   // 平衡 C：1 秒內連發遞減（afk-balance1102）   // 隱藏規則：連射觸發的 −50%
    var ms = mobs(), hit = 0;
    if (W.giranArea) { var near = W.giranArea(actor, ms, 'magic'); ms = ms.map(function (m) { return near.indexOf(m) >= 0 || m === target ? m : null; }); }   // 11-27：自由走動只波及主目標周圍 3×3（保留索引給 killMob）
    inner = true;
    try {
      for (var i = 0; i < ms.length; i++) {
        var m = ms[i]; if (!live(m)) continue;
        var v2 = 0; try { v2 = Math.floor(oDmg.call(self, actor, m, amt, { kind: 'ranged', second: true }) || 0); } catch (e) {}
        if (!(v2 > 0)) continue;
        if (m === target) { m._afkPhantomPend = (m._afkPhantomPend || 0) + v2; hit++; continue; }   // 主目標：交給外層一起扣（避免在外層扣血前就倒下）
        m.curHp -= v2; hit++;
        if (m.curHp <= 0 && typeof killMob === 'function') { var idx = ms.indexOf(m); if (idx >= 0) try { killMob(idx); } catch (e) {} }
      }
    } finally { inner = false; }
    var lt = phantomLog.get(actor) || -1e9;
    if (hit && tk() - lt >= 50) { phantomLog.set(actor, tk()); clog(tag('幻影箭', '#67e8f9') + (actor === P() ? '你' : (actor._allyName || '妖精')) + ' 的箭影一分為眾，掃過 ' + hit + ' 個敵人。'); }
  };
  if (C && typeof C.damage === 'function') {
    var oDmg = C.damage;
    C.damage = function (actor, target, amount, opt) {
      var crit0 = actor && actor._afkCrit;
      var v = oDmg.apply(this, arguments);
      try { if (!inner && v > 0 && opt && opt.kind === 'ranged' && typeof W.__afkTripleArrowMult === 'function') { var tm = W.__afkTripleArrowMult(actor, opt); if (tm < 1) v = Math.max(1, Math.floor(v * tm)); } } catch (e) {}   // 平衡 C：夢域鏡三重矢遞減（afk-balance1102）
      try {
        if (!on() || inner || !(v > 0) || !actor || !actor.cls || !target || reflected(opt)) return v;
        var kind = opt && opt.kind;
        var hb = { a: actor, t: tk() };   // 不可列舉：a 是整個角色物件，存進存檔會讓存檔暴增（2026-11-01）
        var hd = Object.getOwnPropertyDescriptor(target, '_afkHitBy');
        if (hd && !hd.enumerable) target._afkHitBy = hb;
        else { if (hd) { try { delete target._afkHitBy; } catch (e) {} } Object.defineProperty(target, '_afkHitBy', { value: hb, writable: true, configurable: true, enumerable: false }); }
        if (kind === 'dot') return v;
        if (breached(target)) {
          if (PHYS[kind]) v *= BR.phys;
          v *= critBoost(actor, target, kind, crit0);
        }
        if (target._afkKsVuln && tk() <= target._afkKsVuln && target.st && target.st.stun > 0) v *= 1.2;   // 騎士單體衝暈：暈眩中受到的傷害 +20%（5 秒）
        v = Math.floor(v);
        if (kind === 'ranged' && !(opt && opt.second) && bowElf(actor)) {
          phantom(this, actor, target, v);
          if (target._afkPhantomPend) { v += target._afkPhantomPend; target._afkPhantomPend = 0; }
        }
      } catch (e) {}
      return v;
    };
  }

  // ── 每個 tick：深蝕、破綻、AC 減益到期、雙鈍器延長暈眩 ──
  var snap = [];
  if (typeof W.tick === 'function') {
    var oTick = W.tick;
    W.tick = function () {
      var t0 = tk(), ms = mobs();
      snap.length = 0;
      if (on()) for (var i = 0; i < ms.length; i++) { var m = ms[i]; if (m && m.st) snap.push([m, m.st.stun || 0]); }
      var r = oTick.apply(this, arguments);
      try {
        var t = tk(); if (t === t0) return r;
        ms = mobs();
        for (var j = 0; j < ms.length; j++) { var x = ms[j]; if (x) { acStep(x); swStep(x); } }
        if (!on()) return r;
        stunScale(snap);
        swScan(snap);
        for (var n = 0; n < ms.length; n++) { var b = ms[n]; if (!live(b)) continue; deepStep(b, t); breachStep(b, t); }
      } catch (e) {}
      return r;
    };
  }

  W.__afkMech1031 = { on: on, full: full, dualBlunt: dualBlunt, bowElf: bowElf, breached: breached, critBoost: critBoost, DS: DS, BR: BR, PH: PH,
    SW: SW, _swAdd: swAdd, _swStep: swStep, _deep: deepStep, _breach: breachStep, _stunScale: stunScale, _acStep: acStep, _inner: function (v) { inner = !!v; } };
})();

}catch(e){try{console.error("[pack] afk-mech1031.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-fix1031.js */
/* ============================================================================
 * afk-fix1031.js — 實測回報修正（玩家 2026-10-31 02:50；外掛開關 fix1031，預設開）
 *
 *   一、裝備函式容錯：equipItem 收到「物品 id 字串」或還沒建立資料的 +N 遺物衍生 id（例：xxx~r15）時，
 *       原本直接讀不到資料而出錯（Cannot read properties of undefined (reading 'type')）。
 *       現在：字串 → 找背包裡同 id 的那件；衍生 id 先補建資料；還是找不到就提示、不出錯。
 *   二、換地圖提示：抵達野外／地監／副本時，戰鬥日誌多一行「抵達 ○○」，看得出已經離開村莊。
 *   三、遺物收集冊：+N、昇華、詞綴重洗後的遺物（id 帶 ~ 的衍生物品）也登錄成原本那件遺物；
 *       開收集冊前先把背包、身上、倉庫的遺物補登錄（任何方式拿到的都算）。
 *   四、無法裝備的原因（2026-10-31 03:43）：有等級限制的裝備（亞丁古物的 Lv.45 巴拉卡斯的魅惑等 40 件）原本只寫「無法裝備」，
 *       現在背包標籤、物品視窗、按鈕都寫出「Lv.45 才能裝備（目前 Lv.36）」，物品效果也列出限制等級（核心補丁 77 呼叫這裡）。
 *   五、暗夢星迴（2026-10-31 04:24：花 1000 顆龜裂之核進去，23 秒就離開，領取獎勵是空的）：
 *       ‧暗夢星迴本來就沒有停留獎勵（只有擊倒夢境者的投影才有掉落）；離開時改寫清楚，不再叫你去入口「領取獎勵」。
 *       ‧在暗夢星迴裡換地圖、換地區、撤離，先跳確認視窗（離開沒有獎勵），避免誤觸。
 *       ‧2026-10-31 12:53：按確認自己離開，退還 200 顆龜裂之核；打輸（倒下、15 分鐘自爆）不退。
 *   六、血盟盟主遺失（2026-10-31 11:11：「此模式沒有創立血盟的王族，無法攻城」）：血盟記的盟主身分碼對不到任何存檔裡的王族
 *       （創盟的王族被刪除或覆蓋、從備份匯入成新身分…；換發身分證只會換「還找得到的」舊碼，所以救不回來）時，
 *       由目前登入、同模式的王族接任盟主，並在系統訊息說明。血盟名稱、城堡、成員貢獻都不變。
 *   八、職業專屬武器（2026-10-31 12:53）：龍騎士、幻術士「不能用匕首／矛」的通則，遇到 req 明確列出該職業的武器（潘朵拉神劍）以 req 為準。
 *   十一、傭兵試煉交付（2026-11-20）：隊長背包原本就有的試煉道具也算傭兵的（見檔尾）。
 *   九、傲慢之塔攀登狀態殘留（2026-10-31 14:11）：被強制換圖帶離塔後攀登旗標還留著，之後在別的地圖打倒任何頭目（區域霸主…）
 *       就被傳進傲慢之塔；現在人不在塔的樓層時一律清掉攀登旗標。
 *   七、精通之證沒掉的提示（2026-10-31 11:30）：精通任務是每個角色各自的——打倒精通頭目（飛龍）卻沒拿到精通之證時，
 *       系統訊息說明原因：還沒向威頓村的漢接任務、身上已經有一枚（含上鎖的）、已經完成精通、等級未滿 50、經典模式不開放。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'fix1031', name: '修正：遺物裝備、換地圖提示、遺物收集冊', group: '系統與其他', seal: true,
    desc: '+N 遺物用指令裝備不再出錯；抵達戰鬥地圖時戰鬥日誌提示；+N／昇華遺物也算進遺物收集冊，開冊時補登錄' });
  var on = function () { return !T || T.enabled('fix1031'); };
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var rebind = function (name, fn) { W[name] = fn; try { (0, eval)(name + ' = window.' + name); } catch (e) {} };
  var baseId = function (id) { return String(id || '').split('~')[0]; };

  // ── 一、裝備函式容錯 ──
  var resolveItem = function (it) {
    var p = P(); if (!p) return it;
    if (typeof it === 'string') {
      var id = it;
      it = (p.inv || []).find(function (x) { return x && x.id === id; }) || null;
      if (!it) return null;
    }
    if (it && it.id && !DB.items[it.id] && String(it.id).indexOf('~') >= 0) {
      try { if (W.__afkRelicData && W.__afkRelicData.ensure) W.__afkRelicData.ensure(it.id); } catch (e) {}
    }
    return it;
  };
  if (typeof W.equipItem === 'function') {
    var oEquip = W.equipItem;
    rebind('equipItem', function (item) {
      if (!on()) return oEquip.apply(this, arguments);
      var it = resolveItem(item);
      if (!it || !it.id || !DB.items[it.id]) {
        try { logSys('<span class="text-amber-300">找不到這件物品（' + String((item && item.id) || item || '') + '），無法裝備。</span>'); } catch (e) {}
        return;
      }
      var args = Array.prototype.slice.call(arguments); args[0] = it;
      return oEquip.apply(this, args);
    });
  }

  // ── 八、職業專屬武器的 req 優先（2026-10-31 12:53：潘朵拉神劍 req 寫了龍騎士，卻被「龍騎士不能用匕首」擋掉）──
  //    龍騎士、幻術士的「不能用匕首／矛」是通則；武器的 req 明確列出這個職業時，以 req 為準。
  [['dragonEquipOk', 'dragon'], ['illusionEquipOk', 'illusion']].forEach(function (x) {
    var o = W[x[0]]; if (typeof o !== 'function') return;
    rebind(x[0], function (d, id) {
      if (on() && d && d.type === 'wpn' && typeof d.req === 'string' && d.req !== 'all' && d.req.split(',').indexOf(x[1]) >= 0) return true;
      return o.apply(this, arguments);
    });
  });

  // ── 九、傲慢之塔攀登狀態殘留（2026-10-31 14:11：在地圖掛機、打贏區域霸主後，自己跑去爬傲慢之塔）──
  //    原因：攀登旗標 state.prideClimb 只有「主動換地圖、在塔裡倒下」才會清掉；被其他流程用強制換圖帶離塔（傳送、副本結束、
  //    回城等 changeMap(true)）時旗標留著 → 之後在任何地圖打倒任何頭目（區域霸主、地圖王）都被當成「打倒樓梯」，
  //    直接傳進傲慢之塔下一層；離線結算也會照殘留的旗標把你送回塔裡。
  //    修正：人不在傲慢之塔的樓層（pride_f…）時，攀登旗標一律清掉（排名挑戰照原本先記錄樓層），打倒頭目也不會往上爬。
  var inPrideFloor = function () { try { return /^pride_f\d+/.test(String(mapState.current || '')); } catch (e) { return false; } };
  var clearStaleClimb = function (why) {
    try {
      if (!state.prideClimb || inPrideFloor()) return false;
      if (state.prideRanked && typeof prideRecord === 'function') { try { prideRecord(state.prideFloor || 2); } catch (e) {} }
      state.prideClimb = false; state.prideRanked = false; state.prideFloor = 0; state._prideAdvance = false;
      console.info('[AFK-fix1031] 清掉殘留的傲慢之塔攀登狀態（' + why + '）');
      return true;
    } catch (e) { return false; }
  };
  if (typeof W.prideOnBossKill === 'function') {
    var oPride = W.prideOnBossKill;
    rebind('prideOnBossKill', function () {
      if (on() && clearStaleClimb('不在塔裡打倒頭目')) return;
      return oPride.apply(this, arguments);
    });
  }
  if (typeof W.changeMap === 'function') {
    var oChangeP = W.changeMap;
    rebind('changeMap', function () {
      var r = oChangeP.apply(this, arguments);
      if (on()) clearStaleClimb('換地圖');
      return r;
    });
  }

  // ── 五、暗夢星迴：離開確認 ──
  var leaveOk = false, REFUND = { id: 'mat_crack_core', n: 200 };
  var inDream = function () { try { return !!(state.dreamStar && state.riftRun); } catch (e) { return false; } };
  var askLeave = function (go) {
    var run = function () {
      var was = inDream(); leaveOk = true;
      try { go(); } finally { leaveOk = false; }
      // 2026-10-31 12:53：自己離開（按了確認）退還 200 顆龜裂之核；打輸（倒下、15 分鐘自爆）不退
      try { if (was && !inDream() && P() && !P().dead && DB.items[REFUND.id] && typeof gainItem === 'function') { gainItem(REFUND.id, REFUND.n); logSys('<span class="text-fuchsia-200">夢境退回了 ' + REFUND.n + ' 顆龜裂之核。</span>'); if (typeof saveGame === 'function') saveGame(); } } catch (e) {}
    };
    var stay = function () { try { if (typeof syncMapSelectors === 'function') syncMapSelectors(); } catch (e) {} };
    var msg = '暗夢星迴沒有停留獎勵——只有擊倒夢境者的投影才會留下掉落。\n現在自己離開，只退還 ' + REFUND.n + ' 顆龜裂之核（共花 1000 顆）。\n\n確定要離開嗎？';
    if (W.AFK_UI && AFK_UI.confirm) AFK_UI.confirm({ title: '離開暗夢星迴？', message: msg, okText: '離開', cancelText: '留下來', danger: true, onOk: run, onCancel: stay, onDismiss: stay });
    else if (W.confirm(msg)) run(); else stay();
  };
  if (typeof W.riftEvacuate === 'function') {
    var oEvac = W.riftEvacuate;
    rebind('riftEvacuate', function () {
      var self = this, args = arguments;
      if (on() && !leaveOk && inDream()) { askLeave(function () { return oEvac.apply(self, args); }); return; }
      return oEvac.apply(this, arguments);
    });
  }
  if (typeof W.riftEndRun === 'function') {
    var oEnd = W.riftEndRun;
    rebind('riftEndRun', function () {
      if (!on() || !inDream()) return oEnd.apply(this, arguments);
      var t0 = Date.now() - (Number(state.riftStartMs) || Date.now()), oLog = W.logSys, r;
      if (typeof oLog === 'function') W.logSys = function (h) { if (/你離開了時空裂痕|你自夢境中醒轉/.test(String(h))) return; return oLog.apply(this, arguments); };
      try { r = oEnd.apply(this, arguments); } finally { if (typeof oLog === 'function') W.logSys = oLog; }
      try {
        var tm = typeof fmtPrideTime === 'function' ? fmtPrideTime(Math.max(0, t0)) : '';
        logSys('<span class="font-bold" style="color:#c4b5fd;">🌀 你離開了暗夢星迴' + (tm ? '（停留 ' + tm + '）' : '') + '。星迴試煉沒有停留獎勵，只有擊倒夢境者的投影才會留下掉落。</span>');
      } catch (e) {}
      return r;
    });
  }

  // ── 二、換地圖提示 ──
  if (typeof W.changeMap === 'function') {
    var oChange = W.changeMap;
    rebind('changeMap', function (force) {
      var self = this, args = arguments;
      if (on() && !force && !leaveOk && inDream()) {
        var tgt = (document.getElementById('map-select') || {}).value;
        if (tgt && tgt !== mapState.current) { askLeave(function () { return oChange.apply(self, args); }); return; }
      }
      var before = (typeof mapState !== 'undefined' && mapState.current) || '';
      var r = oChange.apply(this, arguments);
      try {
        var cur = (typeof mapState !== 'undefined' && mapState.current) || '';
        if (on() && cur && cur !== before && !/^town_/.test(cur) && !(typeof state !== 'undefined' && state.ff) && typeof logCombat === 'function') {
          var nm = (typeof mapDisplayName === 'function' && mapDisplayName(cur)) || cur;
          logCombat('<span class="text-sky-300 font-bold">—— 抵達 ' + nm + ' ——</span>', 'system');
        }
      } catch (e) {}
      return r;
    });
  }

  // ── 三、遺物收集冊 ──
  var dexReg = function (i) {
    var p = P(); if (!p || !i || !i.id || typeof RELIC_ITEM_CAT === 'undefined') return false;
    var b = baseId(i.id); if (b === i.id || !RELIC_ITEM_CAT[b]) return false;
    if (!p.relicDex) p.relicDex = {};
    if (p.relicDex[b]) return false;
    p.relicDex[b] = true; return true;
  };
  if (typeof W.registerRelicObtained === 'function') {
    var oReg = W.registerRelicObtained;
    rebind('registerRelicObtained', function (id) {
      var r = oReg.apply(this, arguments);
      try { if (on() && dexReg({ id: id }) && typeof saveRelicDex === 'function') saveRelicDex(); } catch (e) {}
      return r;
    });
  }
  var scanDerived = function (warehouse) {
    var p = P(); if (!p) return;
    var changed = false, reg = function (i) { if (dexReg(i)) changed = true; };
    (p.inv || []).forEach(reg);
    if (p.eq) Object.keys(p.eq).forEach(function (k) { reg(p.eq[k]); });
    try { var w = warehouse || (typeof loadWarehouse === 'function' ? loadWarehouse() : null); if (w && Array.isArray(w.items)) w.items.forEach(reg); } catch (e) {}
    if (changed && typeof saveRelicDex === 'function') saveRelicDex();
  };
  if (typeof W.ensureRelicDex === 'function') {
    var oEnsure = W.ensureRelicDex;
    rebind('ensureRelicDex', function (warehouse) {
      var r = oEnsure.apply(this, arguments);
      try { if (on()) scanDerived(warehouse); } catch (e) {}
      return r;
    });
  }
  if (typeof W.openRelicBook === 'function') {
    var oOpen = W.openRelicBook;
    rebind('openRelicBook', function () {
      try { if (on() && typeof ensureRelicDex === 'function') ensureRelicDex(); } catch (e) {}
      return oOpen.apply(this, arguments);
    });
  }

  // ── 四、無法裝備的原因 ──
  var lvRange = function (d) { return d ? { min: Number(d.ttmiMinLevel) || 0, max: Number(d.ttmiMaxLevel) || 0 } : { min: 0, max: 0 }; };
  var lvText = function (r) { return (r.min ? 'Lv.' + r.min + ' 以上' : '') + (r.min && r.max ? '、' : '') + (r.max ? 'Lv.' + r.max + ' 以下' : ''); };
  W.__afkEquipReqText = function (d) { var r = lvRange(d); return (r.min || r.max) ? '限制等級：' + lvText(r) : ''; };
  W.__afkEquipWhy = function (item, short) {
    try {
      var p = P(), d = item && DB.items[item.id]; if (!p || !d) return '';
      var r = lvRange(d), lv = Number(p.lv) || 0;
      if ((r.min && lv < r.min) || (r.max && lv > r.max)) {
        if (short) return r.min && lv < r.min ? 'Lv.' + r.min + ' 才能裝備' : 'Lv.' + r.max + ' 以下才能裝備';
        return '限制等級 ' + lvText(r) + '（目前 Lv.' + lv + '）';
      }
      if (!d.reqAvatar && typeof d.req === 'string' && d.req !== 'all' && d.req.split(',').indexOf(p.cls) < 0) return '職業不符';
    } catch (e) {}
    return '';
  };

  // ── 六、血盟盟主遺失 → 目前的王族接任 ──
  var clanHeal = function (why) {
    try {
      var p = P();
      if (!on() || !p || p.cls !== 'royal' || typeof clanGetModeInfo !== 'function' || typeof clanScanRoles !== 'function' || typeof clanRoleId !== 'function') return false;
      var info = clanGetModeInfo(p); if (!info) return false;
      var mode = typeof clanModeKey === 'function' ? clanModeKey(p) : 'normal';
      try { _clanScanCache = { mode: null, at: 0, roles: null }; } catch (e) {}
      var roles = clanScanRoles(mode);
      if (roles.some(function (r) { return r.id === info.leaderId && r.player && r.player.cls === 'royal'; })) return false;   // 盟主還在
      var me = clanRoleId(p); if (!me) return false;
      var res = _clanWithLock(function (st) {
        var m = st.modes[mode]; if (!m || m.leaderId !== info.leaderId) return { commit: false, error: '血盟資料已變更' };
        m.leaderId = me; return {};
      });
      if (!res || !res.ok) return false;
      try { _clanScanCache = { mode: null, at: 0, roles: null }; } catch (e) {}
      try { logSys('<span class="text-amber-300 font-bold">血盟「' + (info.name || '') + '」原本的盟主角色已經找不到了（可能被刪除、覆蓋，或從備份匯入成新的身分），由你接任盟主。</span><span class="text-slate-300">血盟名稱、城堡與成員貢獻都不變。</span>'); } catch (e) {}
      return true;
    } catch (e) { return false; }
  };
  if (typeof W.clanCanSiege === 'function') {
    var oCan = W.clanCanSiege;
    rebind('clanCanSiege', function (p) {
      var r = oCan.apply(this, arguments);
      if (!r && (!p || p === P()) && clanHeal('siege')) r = oCan.apply(this, arguments);
      return r;
    });
  }
  if (typeof W.loadGame === 'function') {
    var oLoadC = W.loadGame;
    rebind('loadGame', function () { var r = oLoadC.apply(this, arguments); setTimeout(function () { clanHeal('load'); }, 1500); return r; });
  }

  // ── 七、精通之證沒掉的提示 ──
  if (typeof W.killMob === 'function') {
    var oKillM = W.killMob, mqTold = Object.create(null);
    rebind('killMob', function (idx) {
      var p = P(), m = (typeof mapState !== 'undefined' && mapState.mobs) ? mapState.mobs[idx] : null, check = false;
      try { check = !!(on() && p && m && !m._dead && typeof MASTERY_DATA !== 'undefined' && MASTERY_DATA[p.cls] && m.n === MASTERY_DATA[p.cls].boss); } catch (e) {}
      var had = check && (p.inv || []).some(function (i) { return i && i.id === 'item_mastery_proof'; });
      var r = oKillM.apply(this, arguments);
      try {
        if (check && !had && !(p.inv || []).some(function (i) { return i && i.id === 'item_mastery_proof'; })) {
          var why = p.classicMode ? '經典模式沒有精通任務。'
            : p.masteryQuest === 'done' ? '這個角色已經完成精通任務了（精通之證只在任務進行中掉）。'
            : (p.lv || 1) < 50 ? '精通任務要 Lv50 以上才能接。'
            : p.masteryQuest !== 'active' ? '這個角色還沒向威頓村的「漢」接下精通任務——精通任務是每個角色各自的，換角色要重新接。'
            : '';
          var key = (p.enSeed || '') + '|' + why;
          if (why && !mqTold[key]) { mqTold[key] = 1; logSys('<span class="text-amber-300">打倒了' + m.n + '，但沒有拿到精通之證：' + why + '</span>'); }
          if (!why && p.masteryQuest === 'active' && !p.classicMode && (p.lv || 1) >= 50) {
            // 任務進行中卻沒拿到（2026-10-31 11:50 玩家回報：同職業第二隻角色接了任務仍打不到）：直接補發，並把當下狀態記到主控台方便追查
            var ctx = { cls: p.cls, lv: p.lv, quest: p.masteryQuest, inv: (p.inv || []).length, mob: m.n, map: (typeof mapState !== 'undefined' && mapState.current) || '', ff: !!(typeof state !== 'undefined' && state.ff) };
            var got = null; try { got = gainItem('item_mastery_proof', 1); } catch (e) { ctx.err = String(e && e.message || e); }
            if (!(p.inv || []).some(function (i) { return i && i.id === 'item_mastery_proof'; })) { p.inv.push({ id: 'item_mastery_proof', cnt: 1, en: 0, uid: 'mq' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) }); ctx.pushed = true; }
            try { console.warn('[AFK-fix1031] 精通之證補發', ctx, got); } catch (e) {}
            logSys('<span class="text-amber-300 font-bold">✦ 你從強敵的殘骸中拾起了「精通之證」——回威頓村找漢吧。</span><span class="text-slate-400">（補發）</span>');
            try { if (typeof saveGame === 'function') saveGame(); } catch (e) {}
          }
        } else if (check && had) {
          var k2 = (p.enSeed || '') + '|had';
          if (!mqTold[k2]) { mqTold[k2] = 1; var lk = (p.inv || []).some(function (i) { return i && i.id === 'item_mastery_proof' && i.lock; }); logSys('<span class="text-amber-300">你身上已經有一枚精通之證' + (lk ? '（上鎖中，要先解鎖才能交付）' : '') + '，不會再掉第二枚；回威頓村交給漢吧。</span>'); }
        }
      } catch (e) {}
      return r;
    });
  }

  // 十一（Ping 2026-11-20 12:52）：隊長背包已經有傭兵試煉要的道具，卻不能替傭兵交付——
  //   核心只認「傭兵在隊時撿到、分配給他的那份」（mercTrialLoot），隊長原本就有的不算。
  //   改成：分配的份數和隊長背包（＋倉庫，不含上鎖）取比較多的那個；交付時照樣從隊長背包扣。
  var QC = { t: -1, l: -1, m: null };
  var wrapAllyLoot = function () {
    var o = W._allyQuestLootCount; if (typeof o !== 'function' || o.__afkBag) return;
    var f = function (ally, id) {
      var a = o.apply(this, arguments), b = 0;
      // 11-21 效能：掉落判定每刻會對每個道具問很多次 → 同一刻、背包件數沒變時沿用（原本每次都掃整個背包＋倉庫，佔遊戲運算約 7%）
      try { if (typeof questCountId === 'function') { var tk = (typeof state !== 'undefined' && state.ticks) || 0, il = (typeof player !== 'undefined' && player.inv) ? player.inv.length : 0; if (QC.t !== tk || QC.l !== il) { QC.t = tk; QC.l = il; QC.m = Object.create(null); } b = QC.m[id] != null ? QC.m[id] : (QC.m[id] = Number(questCountId(id)) || 0); } } catch (e) {}
      return Math.max(a, b);
    };
    f.__afkBag = true; W._allyQuestLootCount = f; try { (0, eval)('_allyQuestLootCount = window._allyQuestLootCount'); } catch (e) {}
  };
  wrapAllyLoot(); W.addEventListener('load', wrapAllyLoot);

  // 11-20 Ping：魔女 5/5「每 5 次共鳴放一次冰雪暴」——學了魔擊精通後共鳴改發魔擊，原本完全不計數（一轉後四個精通都有）。
  //   拿共鳴武器＋魔擊精通時，魔擊也算一次共鳴。
  var witchCount = function (who, isAlly) {
    if (!who || !who._setWitch5) return;
    who._witchResCnt = (who._witchResCnt || 0) + 1;
    if (who._witchResCnt < 5) return;
    who._witchResCnt = 0;
    var sk = DB.skills && DB.skills['sk_blizzard']; if (!sk) return;
    if (isAlly) { if (typeof allyStormTick === 'function') allyStormTick(who, sk, true); }
    else if (typeof stormBuffTick === 'function') stormBuffTick(sk, true);
  };
  var resoWpn = function (e) { try { var w = e && e.eq && e.eq.wpn; return !!(w && typeof isResonanceWeapon === 'function' && isResonanceWeapon(w.id)); } catch (e2) { return false; } };
  var wrapWitch = function () {
    var o1 = W.procMagicStrike;
    if (typeof o1 === 'function' && !o1.__afkWitch) {
      W.procMagicStrike = function (t, isSpread) { var r = o1.apply(this, arguments); try { var p = player; if (!isSpread && p && p._setWitch5 && !p.classicMode && resoWpn(p) && typeof hasMastery === 'function' && hasMastery('m_strike')) witchCount(p, false); } catch (e) {} return r; };
      W.procMagicStrike.__afkWitch = true; try { (0, eval)('procMagicStrike = window.procMagicStrike'); } catch (e) {}
    }
    var o2 = W._allyMagicStrikeHit;
    if (typeof o2 === 'function' && !o2.__afkWitch) {
      W._allyMagicStrikeHit = function (ally) { var r = o2.apply(this, arguments); try { if (ally && ally._setWitch5 && !ally.classicMode && resoWpn(ally) && typeof allyHasMastery === 'function' && allyHasMastery(ally, 'm_strike')) witchCount(ally, true); } catch (e) {} return r; };
      W._allyMagicStrikeHit.__afkWitch = true; try { (0, eval)('_allyMagicStrikeHit = window._allyMagicStrikeHit'); } catch (e) {}
    }
  };
  wrapWitch(); W.addEventListener('load', wrapWitch);

  W.__afkFix1031 = { clanHeal: clanHeal, resolveItem: resolveItem, baseId: baseId, scanDerived: scanDerived };
})();

}catch(e){try{console.error("[pack] afk-fix1031.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ art-v3/game-data.js */
window.AFK_ART_V3_DATA={"version":3,"canvas":[212,196],"ground":[106,145],"counts":{"idle":12,"walk":8,"attack":8,"skill":8,"hurt":4,"death":12},"characters":[{"id":"form-001","name":"神話・巴列斯","tier":"mythic","wing":null},{"id":"form-002","name":"神話・艾莉絲","tier":"mythic","wing":null},{"id":"form-003","name":"神話・吸血鬼","tier":"mythic","wing":null},{"id":"form-004","name":"神話・炎魔","tier":"mythic","wing":null},{"id":"form-005","name":"神話・黑暗巡守","tier":"mythic","wing":null},{"id":"form-006","name":"神話・黑暗法師","tier":"mythic","wing":null},{"id":"form-007","name":"神話・黑暗騎士","tier":"mythic","wing":null},{"id":"form-008","name":"神話・銀光巡守","tier":"mythic","wing":null},{"id":"form-009","name":"神話・銀光法師","tier":"mythic","wing":null},{"id":"form-010","name":"神話・銀光騎士","tier":"mythic","wing":null},{"id":"form-011","name":"神話・騎士范德","tier":"mythic","wing":null},{"id":"form-012","name":"神話・惡魔","tier":"mythic","wing":null},{"id":"form-013","name":"神話・黃金巡守","tier":"mythic","wing":null},{"id":"form-014","name":"神話・黃金法師","tier":"mythic","wing":null},{"id":"form-015","name":"神話・黃金騎士","tier":"mythic","wing":null},{"id":"form-016","name":"神話・白金巡守","tier":"mythic","wing":null},{"id":"form-017","name":"神話・白金法師","tier":"mythic","wing":null},{"id":"form-018","name":"神話・白金騎士","tier":"mythic","wing":null},{"id":"form-019","name":"神話・死亡","tier":"mythic","wing":null},{"id":"form-020","name":"神話・反王肯恩","tier":"mythic","wing":null},{"id":"form-021","name":"神話・烈焰的死亡騎士","tier":"mythic","wing":null},{"id":"form-022","name":"神話・莉絲安","tier":"mythic","wing":null},{"id":"form-023","name":"神話・焚焰死亡騎士","tier":"mythic","wing":null},{"id":"form-024","name":"神話・黃金死亡騎士","tier":"mythic","wing":null},{"id":"form-025","name":"神話・雷霆死亡騎士","tier":"mythic","wing":null},{"id":"form-026","name":"神話・闇黑死亡騎士","tier":"mythic","wing":null},{"id":"form-027","name":"神話・真夏納","tier":"mythic","wing":null},{"id":"form-028","name":"神話・伊詩蒂","tier":"mythic","wing":null},{"id":"form-029","name":"神話・格利特","tier":"mythic","wing":null},{"id":"form-030","name":"神話・特羅斯","tier":"mythic","wing":null},{"id":"form-031","name":"神話・喬","tier":"mythic","wing":null},{"id":"form-032","name":"神話・絲莉安","tier":"mythic","wing":null},{"id":"form-033","name":"天上・曙光聖騎","tier":"celestial","wing":null},{"id":"form-034","name":"天上・月羽神弓","tier":"celestial","wing":null},{"id":"form-035","name":"天上・熾光聖賢","tier":"celestial","wing":null},{"id":"form-036","name":"天上・天穹劍聖","tier":"celestial","wing":null},{"id":"form-037","name":"天上・雷霆天將","tier":"celestial","wing":null},{"id":"form-038","name":"天上・金輝守護","tier":"celestial","wing":null},{"id":"form-039","name":"天上・焚天戰神","tier":"celestial","wing":null},{"id":"form-040","name":"天上・夜幕天刃","tier":"celestial","wing":null},{"id":"form-041","name":"天上・天律裁決","tier":"celestial","wing":null},{"id":"form-042","name":"天上・星海魔導","tier":"celestial","wing":null},{"id":"form-043","name":"天上・雲端劍豪","tier":"celestial","wing":null},{"id":"form-044","name":"天上・天羽獵星","tier":"celestial","wing":null},{"id":"form-045","name":"天上・天影忍神","tier":"celestial","wing":null},{"id":"form-046","name":"天上・天命陰陽","tier":"celestial","wing":null},{"id":"form-047","name":"天上・曦光射手","tier":"celestial","wing":null},{"id":"form-048","name":"天上・天籟法師","tier":"celestial","wing":null},{"id":"form-049","name":"天上・天雷武士","tier":"celestial","wing":null},{"id":"form-050","name":"天上・天威大名","tier":"celestial","wing":null},{"id":"form-051","name":"天上・天弓姬武","tier":"celestial","wing":null},{"id":"form-052","name":"天上・蒼穹拳聖","tier":"celestial","wing":null},{"id":"form-053","name":"天上・天狼王","tier":"celestial","wing":null},{"id":"form-054","name":"時空・永劫騎士","tier":"spacetime","wing":null},{"id":"form-055","name":"時空・裂星獵手","tier":"spacetime","wing":null},{"id":"form-056","name":"時空・萬象先知","tier":"spacetime","wing":null},{"id":"form-057","name":"時空・虛空劍帝","tier":"spacetime","wing":null},{"id":"form-058","name":"時空・逆時雷霆","tier":"spacetime","wing":null},{"id":"form-059","name":"時空・終焉守門","tier":"spacetime","wing":null},{"id":"form-060","name":"時空・時砂暴君","tier":"spacetime","wing":null},{"id":"form-061","name":"時空・輪迴劍鬼","tier":"spacetime","wing":null},{"id":"form-062","name":"時空・次元裁判","tier":"spacetime","wing":null},{"id":"form-063","name":"時空・混沌魔尊","tier":"spacetime","wing":null},{"id":"form-064","name":"時空・時空劍豪","tier":"spacetime","wing":null},{"id":"form-065","name":"時空・星界弓神","tier":"spacetime","wing":null},{"id":"form-066","name":"時空・永夜忍皇","tier":"spacetime","wing":null},{"id":"form-067","name":"時空・時之巫女","tier":"spacetime","wing":null},{"id":"form-068","name":"白羊座聖衣","tier":"samsara","wing":"aries"},{"id":"form-069","name":"金牛座聖衣","tier":"samsara","wing":"taurus"},{"id":"form-070","name":"雙子座聖衣","tier":"samsara","wing":"gemini"},{"id":"form-071","name":"巨蟹座聖衣","tier":"samsara","wing":"cancer"},{"id":"form-072","name":"獅子座聖衣","tier":"samsara","wing":"leo"},{"id":"form-073","name":"處女座聖衣","tier":"samsara","wing":"virgo"},{"id":"form-074","name":"天秤座聖衣","tier":"samsara","wing":"libra"},{"id":"form-075","name":"天蠍座聖衣","tier":"samsara","wing":"scorpio"},{"id":"form-076","name":"射手座聖衣","tier":"samsara","wing":"sagittarius"},{"id":"form-077","name":"摩羯座聖衣","tier":"samsara","wing":"capricorn"},{"id":"form-078","name":"水瓶座聖衣","tier":"samsara","wing":"aquarius"},{"id":"form-079","name":"雙魚座聖衣","tier":"samsara","wing":"pisces"},{"id":"form-080","name":"時空・支配者吉爾塔斯","tier":"spacetime","wing":null}]};
}catch(e){try{console.error("[pack] art-v3/game-data.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-art-v3.js */
/* afk-art-v3.js — GPT新美術：變身動畫（外掛開關 art-v3，2026-10-30 起預設開，與新怪物動畫、裝備圖示光影共用）：神話、天上、時空與十二聖衣改用新繪製的三方向逐幀動畫。
 * 只換外觀，不改能力與存檔。圖檔在 art-v3/frames/<角色>-<方向>[-wing]/，已壓縮、去掉遊戲用不到的變身動作。 */
(function(W){'use strict';
  var D=W.AFK_ART_V3_DATA,T=W.AFK_TOGGLES;
  if(!D||typeof W._actorBattleForm!=='function'||typeof ANIM_MANIFEST==='undefined')return;
  if(T){T.register({id:'art-v3',name:'GPT新美術',desc:'GPT 重新繪製的美術：神話、天上、時空與十二聖衣的變身動畫，29 隻新怪物的專屬動畫，以及 837 件裝備圖示的光影修補（只換外觀，不影響能力與存檔）。',group:'遊戲介面'});   /* 玩家 2026-10-30 16:27：GPT變身檔、新怪物專屬動畫、裝備圖示光影合成一個開關，預設開（afk-gptart-icons 先登錄，這裡內容相同） */T.register({id:'art-v3-wings',name:'聖衣星座翅膀',desc:'GPT新美術的十二聖衣顯示星座翅膀（封印或在副本中不顯示）。',group:'遊戲介面',parent:'art-v3'});}
  function enabled(){return !T||T.enabled('art-v3');}
  var byName=Object.create(null),directions=['right','left','rear'];
  D.characters.forEach(function(c){
    byName[c.name]=c;byName['輪迴・'+c.name]=c;
    directions.forEach(function(dir){[false,true].forEach(function(wing){
      if(wing&&!c.wing)return;
      var folder=c.id+'-'+dir+(wing?'-wing':''),entry={};
      Object.keys(D.counts).forEach(function(a){entry[a+'_']=D.counts[a];});
      ANIM_MANIFEST['art-v3/frames/'+folder]=entry;
      if(typeof PM_CROWN_ANCHOR!=='undefined')PM_CROWN_ANCHOR['afk-v3-'+folder]=[D.ground[0],D.canvas[1]-D.ground[1]+80];
    });});
  });
  function active(actor){
    if(!enabled()||!actor)return null;
    var f=actor._setPoly||((actor.buffs&&actor.buffs.poly>0)?actor.poly:null);
    if(!f||!f.n||f.keepClassAppearance)return null;
    if(f.cardAscensionId&&T&&!T.enabled('card-ascension'))return null;
    return byName[f.n]||null;
  }
  function showWings(actor,c){
    if(!c.wing||(T&&!T.enabled('art-v3-wings')))return false;
    var f=actor._setPoly||actor.poly,A=W.AFK_CARD_ASCENSION,C=W.AFK_CARD_COMBAT;
    if(f&&f.cardAscensionId&&A&&A.sealed&&A.sealed(f.cardAscensionId,actor))return false;
    if(C&&C.inDungeon&&C.inDungeon())return false;
    return true;
  }
  var oldForm=W._actorBattleForm;
  W._actorBattleForm=function(actor,allyGroup){
    var c=active(actor);if(!c)return oldForm.apply(this,arguments);
    if(typeof W.__afkHolyClothForm==='function'){var hf=W.__afkHolyClothForm(actor,c.name);if(hf)return hf;}   /* 神聖衣（11-12 GPT 新圖）用自己的一套 */
    var s=typeof _animDirSfx==='function'?_animDirSfx(actor._faceD==null?2:actor._faceD,false):'',dir=s==='F'?'rear':s==='2'?'left':'right';
    var folder=c.id+'-'+dir+(showWings(actor,c)?'-wing':'');
    return {key:'morph:afk-v3-'+folder,domKey:'morph:afk-v3-'+c.id,base:'art-v3/frames/'+folder+'/',wpn:null};
  };
  // 讓吉爾塔斯和其他變身一樣走轉向重繪
  var oldMorph=W._actorMorphName;
  if(typeof oldMorph==='function')W._actorMorphName=function(actor){var c=active(actor);return c?c.name:oldMorph.apply(this,arguments);};
  if(typeof MORPH_ANIM_3DIR!=='undefined')D.characters.forEach(function(c){MORPH_ANIM_3DIR.add(c.name);});
  var oldThumb=W.__afkFormThumb;
  if(typeof oldThumb==='function')W.__afkFormThumb=function(name,on){
    var c=enabled()&&byName[name];if(!c)return oldThumb.apply(this,arguments);
    return '<span class="afk-v3-thumb" style="display:inline-block;width:100%;height:112px;overflow:hidden;'+(on?'':'opacity:.42;filter:grayscale(1);')+'"><img alt="" loading="lazy" width="212" height="196" style="width:212px;height:196px;max-width:none;image-rendering:pixelated;position:relative;left:50%;transform:translateX(-50%);margin-top:-36px" src="art-v3/frames/'+c.id+'-right'+(c.wing&&(!T||T.enabled('art-v3-wings'))?'-wing':'')+'/idle_0.png"></span>';
  };
  W.AFK_ART_V3={version:3,count:D.characters.length,active:active};
})(window);

}catch(e){try{console.error("[pack] afk-art-v3.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-batchopen.js */
/* ============================================================================
 * afk-batchopen.js — 禮盒、袋子一次開多個（玩家 2026-10-28：不用一直點，也不會卡）
 *
 * 物品視窗的「使用」下面多兩顆按鈕：「開 10 個」「全部開啟」。
 * 適用：會開出東西的盒子／袋子（天堂透視鏡的禮盒類、魔法娃娃的袋子／盒子、歐西里斯／庫庫爾坎寶箱）；
 *   天堂透視鏡的兌換券（例如修練者解咒卷軸 → 解除詛咒的卷軸，玩家 2026-10-29）也適用；
 *   有冷卻的封印盒、要自選的券、藥水與卷軸不適用。
 * 做法：照樣一個一個呼叫遊戲本身的「使用」，但開的期間先不重畫畫面、不存檔、不逐筆寫系統訊息，
 *   每開約 25 毫秒就讓畫面喘一口氣（玩家 2026-10-29：背包一大，固定每 100 個才讓一次會卡到當掉），可以按「停止」；開完只重畫一次、存一次，系統訊息列出這次總共拿到什麼。
 *   開到一半東西用完、或某次沒有扣到（例如寶箱沒有鑰匙），就停下來。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'batchopen', name: '禮盒一次開多個', group: '遊戲介面',
    desc: '物品視窗多「開 10 個」「全部開啟」：禮盒、袋子、寶箱一次開完，最後列出總共拿到的東西' });
  if (T && !T.enabled('batchopen')) return;
  if (typeof W.openModal !== 'function' || typeof W.useItem !== 'function') { console.warn('[AFK-batchopen] 找不到物品視窗，略過'); return; }

  var EFFS = { doll_bag: 1, doll_box_high: 1, osiris_box: 1, afk_runebox: 1, afk_matgift: 1,
    // 玩家 11-11：大部分道具都能一次用完（經驗兌換、萬能藥、補給包、戰利品袋、霸主寶箱、怪物卡、變身卡、星辰藥水、傲慢之塔傳送符解封）
    afk_pet_pack: 1, afk_paragon_potion: 1,   /* 12-04 Ping：巔峰點數藥水可以一次喝多瓶 */ expsoul: 1, panacea: 1, afk_pack: 1, afk_we_bag: 1, afk_rb_box: 1, card: 1, afk_pcard: 1, afk_star_elixir: 1, pride_unseal: 1 };   // afk_matgift：嘯龍材料禮包（afk-ttmi-items）   // afk_runebox：失去光芒的符文石（afk-runedata）
  var eligible = function (d) { return !!d && !d.noUse && ((d.ttmiAction === 'box' && !d.ttmiBoxCooldown) || d.ttmiAction === 'exchange' || !!EFFS[d.eff]); };
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var counts = function (p) { var m = {}; (p.inv || []).forEach(function (it) { if (it && it.id) m[it.id] = (m[it.id] || 0) + (it.cnt || 1); }); return m; };
  var running = false, stopReq = false, SLICE = 25;
  var now = function () { return (W.performance && performance.now) ? performance.now() : Date.now(); };
  var QUIET = ['renderTabs', 'updateUI', 'saveGame', 'logSys'];

  var run = function (uid, want) {
    var p = P(); if (!p || running) return;
    var it = p.inv.find(function (x) { return x.uid === uid; }), d = it && DB.items[it.id];
    if (!it || !eligible(d) || it.lock) return;
    if (p.dead) { try { logSys('死亡狀態無法使用道具，請先復活。'); } catch (e) {} return; }
    var id = it.id, total = Math.min(want, it.cnt || 1), done = 0;
    var before = counts(p), gold0 = Number(p.gold) || 0, saved = {}, lastMsg = '';
    running = true; stopReq = false;
    // 開啟中：物品視窗裡其他會動到這疊的按鈕（使用、販賣、全部賣出、標記廢品…）一起停用，只留「停止」與「關閉視窗」（2026-10-29 23:06 手機檢查）
    var box0 = document.getElementById('modal-actions');
    var btns = box0 ? box0.querySelectorAll('button, input') : document.querySelectorAll('[data-afk-bo]');
    btns.forEach(function (b) { if (!/關閉/.test(b.textContent || '')) b.disabled = true; });
    var label = document.querySelector('[data-afk-bo="all"]'), ten = document.querySelector('[data-afk-bo="10"]');
    if (ten && want > 10) { ten.disabled = false; ten.textContent = '停止'; ten.setAttribute('onclick', 'afkBatchOpen.stop()'); }
    var quiet = function (on) {
      QUIET.forEach(function (k) {
        if (on) { saved[k] = W[k]; W[k] = k === 'logSys' ? function (h) { lastMsg = h; } : function () {}; }
        else if (saved[k]) W[k] = saved[k];
      });
    };
    var finish = function () {
      quiet(false); running = false;
      var after = counts(p), gains = [];
      Object.keys(after).forEach(function (k) { if (k === id) return; var dv = after[k] - (before[k] || 0); if (dv > 0) gains.push([k, dv]); });
      gains.sort(function (a, b) { return b[1] - a[1]; });
      var gold = (Number(p.gold) || 0) - gold0;
      var list = gains.map(function (g) { var dd = DB.items[g[0]] || {}; return '<span class="' + (dd.c || 'text-slate-200') + '">' + esc(dd.n || g[0]) + '</span> ×' + g[1].toLocaleString(); });
      if (gold > 0) list.unshift('<span class="text-yellow-300">金幣</span> ×' + gold.toLocaleString());
      try {
        var custom = W.__afkBatchMsg && W.__afkBatchMsg[d.eff];
        if (typeof custom === 'function') { if (done > 0) logSys(custom(done) + (done < total && lastMsg ? '<span class="text-slate-400">（' + String(lastMsg).replace(/<[^>]+>/g, '') + '）</span>' : '')); else if (lastMsg) logSys(lastMsg); }
        else logSys('開啟了 <span class="' + (d.c || 'text-amber-200') + ' font-bold">' + esc(d.n) + '</span> ×' + done.toLocaleString() + '：' + (list.length ? list.join('、') : '沒有拿到東西') + '。'
          + (done < total && lastMsg ? '<span class="text-slate-400">（停在第 ' + (done + 1) + ' 個：' + String(lastMsg).replace(/<[^>]+>/g, '') + '）</span>' : ''));
      } catch (e) {}
      try { renderTabs(); } catch (e) {} try { updateUI(); } catch (e) {} try { saveGame(); } catch (e) {}
      var left = p.inv.find(function (x) { return x.uid === uid; }) || p.inv.find(function (x) { return x.id === id && !x.lock; });
      try {
        var mod = document.getElementById('item-modal'), shown = !!(mod && !mod.classList.contains('hidden'));
        if (!shown) return;   // 開到一半自己關掉了視窗 → 不再跳出來
        if (left) openModal(left, false); else closeModal();
      } catch (e) {}
    };
    var cur = null;
    var step = function () {
      quiet(true);
      var t0 = now();
      try {
        while (done < total && !stopReq) {
          if (!cur || p.inv.indexOf(cur) < 0) cur = p.inv.find(function (x) { return x.uid === uid; }) || p.inv.find(function (x) { return x.id === id && !x.lock; });
          if (!cur) { total = done; break; }
          uid = cur.uid;
          var c0 = cur.cnt || 1, ref = cur;
          W.useItem(cur.uid, false, true);
          var still = (ref.cnt || 1) >= c0 && p.inv.indexOf(ref) >= 0;
          if (still) { total = done; break; }   // 沒有扣到（缺鑰匙、條件不符）→ 停
          done++;
          if (now() - t0 >= SLICE) break;
        }
      } catch (e) { console.warn('[AFK-batchopen]', e); total = done; }
      quiet(false);
      if (stopReq) total = done;
      if (done < total) { if (label) label.textContent = '開啟中… ' + done.toLocaleString() + '／' + total.toLocaleString(); setTimeout(step, 0); }
      else finish();
    };
    step();
  };
  W.afkBatchOpen = run;
  run.stop = function () { stopReq = true; };
  run.eligible = eligible;

  var oOpen = W.openModal;
  W.openModal = function (item, isEq) {
    var r = oOpen.apply(this, arguments);
    try {
      var d = item && DB.items[item.id];
      if (!isEq && eligible(d) && !item.lock && (item.cnt || 1) > 1) {
        var box = document.getElementById('modal-actions'), use = box && box.querySelector('button[onclick^="useItem("]');
        if (use && !box.querySelector('[data-afk-bo]')) {
          var n = item.cnt || 1, vb = (d.ttmiAction === 'box' || /bag|box|gift|pack/.test(d.eff || '')) ? '開' : '使用', cls = 'btn border-sky-700 bg-sky-900 hover:bg-sky-800 text-sky-100 py-2 text-base font-bold';
          use.insertAdjacentHTML('afterend',
            '<button type="button" data-afk-bo="10" class="' + cls + '" onclick="afkBatchOpen(\'' + item.uid + '\',10)">' + vb + ' ' + Math.min(10, n) + ' 個</button>'
            + '<button type="button" data-afk-bo="all" class="' + cls + '" onclick="afkBatchOpen(\'' + item.uid + '\',' + n + ')">' + (vb === '開' ? '全部開啟' : '全部使用') + '（' + n.toLocaleString() + '）</button>');
        }
      }
    } catch (e) {}
    return r;
  };
  console.log('[AFK-batchopen] 已載入：禮盒一次開多個');
})();

}catch(e){try{console.error("[pack] afk-batchopen.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-boxkey.js */
/* ============================================================================
 * afk-boxkey.js — 歐西里斯／庫庫爾坎寶箱：碎片 100 個合成、席琳結晶也能開（玩家 2026-10-29）
 *
 *   ‧巴特爾合成「上鎖的○○初級／高級寶箱」：原本上、下碎片各 1 → 各 50（合計 100 個碎片）。
 *   ‧開箱：原本每個只能用龜裂之核 1 顆；現在也可以改用席琳結晶 50 顆（背包優先，不足扣共用倉庫）。開箱視窗多一個鑰匙選單。
 *   不改核心：改 CRAFT_RECIPES.npc_bartel 的數量、包 openOsirisBox（視窗）與 doOpenOsirisBox（席琳結晶模式時先借龜裂之核給核心流程，用完還原）。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'boxkey', name: '寶箱碎片 100 個合成、席琳結晶開箱', group: '遊戲玩法',
    desc: '歐西里斯／庫庫爾坎寶箱要上、下碎片各 50 個才能合成；開箱除了龜裂之核 1 顆，也可以用席琳結晶 50 顆' });
  if (T && !T.enabled('boxkey')) return;
  if (typeof DB === 'undefined' || !DB.items || typeof W.doOpenOsirisBox !== 'function') return;
  var HALF = 50, CRYSTAL = 'sherine_crystal', CRYSTAL_N = 50, CORE = 'mat_crack_core';
  var BOXES = ['item_osiris_box_basic', 'item_osiris_box_high', 'item_kukulkan_box_basic', 'item_kukulkan_box_high'];
  // 合成數量
  try {
    (CRAFT_RECIPES.npc_bartel || []).forEach(function (r) { if (BOXES.indexOf(r.result) >= 0) (r.req || []).forEach(function (q) { if (/_(up|down)$/.test(q.id)) q.cnt = HALF; }); });
    Object.keys(DB.items).forEach(function (id) { var d = DB.items[id]; if (/^mat_(osiris|kukulkan)_(basic|high)_(up|down)$/.test(id) && d && d.d) d.d = String(d.d).replace(/與[上下]半碎片各 1 個/, function (m) { return m.replace('各 1 個', '各 ' + HALF + ' 個'); }).replace(/由巴特爾與[上下]半碎片接合即可還原寶箱/, function (m) { return m + '（上、下各 ' + HALF + ' 個）'; }); });
    BOXES.forEach(function (id) { var d = DB.items[id]; if (d && d.d) d.d = String(d.d).replace('每開啟 1 個消耗 1 顆 龜裂之核', '每開啟 1 個消耗 1 顆 龜裂之核（或席琳結晶 ' + CRYSTAL_N + ' 顆）'); });
  } catch (e) {}
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var crystals = function () { try { return typeof questCountId === 'function' ? questCountId(CRYSTAL) : 0; } catch (e) { return 0; } };
  var cores = function () { return typeof playerCoreCount === 'function' ? playerCoreCount() : 0; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var mode = 'core';
  // 視窗：鑰匙選單＋數量
  W.openOsirisBox = function (uid) {
    var p = P(); if (!p) return;
    var item = p.inv.find(function (i) { return i.uid === uid; }); if (!item) return;
    var d = DB.items[item.id]; if (!d) return;
    var nc = cores(), ns = crystals(), cnt = item.cnt || 1;
    if (nc < 1 && ns < CRYSTAL_N) { logSys('<span class="text-red-400">開啟' + esc(d.n) + '每個需要 龜裂之核 1 顆（巴特爾用時空裂痕碎片×100 製作）或 席琳結晶 ' + CRYSTAL_N + ' 顆，兩種都不夠。</span>'); return; }
    if (mode === 'core' && nc < 1) mode = 'crystal'; if (mode === 'crystal' && ns < CRYSTAL_N) mode = 'core';
    var maxOf = function (m) { return Math.min(cnt, m === 'crystal' ? Math.floor(ns / CRYSTAL_N) : nc); };
    var modal = document.getElementById('osiris-box-modal');
    if (!modal) { modal = document.createElement('div'); modal.id = 'osiris-box-modal'; modal.className = 'hidden fixed inset-0 z-[60] flex items-center justify-center'; document.body.appendChild(modal); }
    modal.innerHTML = '<div class="absolute inset-0 bg-black/60" onclick="closeOsirisBoxModal()"></div>'
      + '<div class="panel border-amber-500 p-5 relative w-[440px] flex flex-col">'
      + '<div class="panel-header rounded-md mb-3">' + esc(d.n) + ' — 選擇鑰匙與數量</div>'
      + '<div class="text-sm text-slate-300 mb-2">持有寶箱 <span class="text-amber-300">' + cnt + '</span> 個、龜裂之核 <span class="text-amber-300">' + nc + '</span> 顆、席琳結晶 <span class="c-sherine">' + ns + '</span> 顆</div>'
      + '<select id="afk-boxkey-mode" class="w-full mb-2 px-2 py-1 rounded bg-slate-800 border border-slate-600" aria-label="用什麼開箱">'
      + '<option value="core"' + (mode === 'core' ? ' selected' : '') + (nc < 1 ? ' disabled' : '') + '>龜裂之核 1 顆／個（可開 ' + maxOf('core') + '）</option>'
      + '<option value="crystal"' + (mode === 'crystal' ? ' selected' : '') + (ns < CRYSTAL_N ? ' disabled' : '') + '>席琳結晶 ' + CRYSTAL_N + ' 顆／個（可開 ' + maxOf('crystal') + '）</option></select>'
      + '<input id="osiris-box-qty" type="number" min="1" max="' + maxOf(mode) + '" value="' + maxOf(mode) + '" class="w-full mb-3 px-2 py-1 rounded bg-slate-800 border border-slate-600 text-center text-lg">'
      + '<div class="flex gap-2"><button class="btn flex-1 bg-amber-800 hover:bg-amber-700 font-bold" onclick="confirmOsirisBox(\'' + esc(uid) + '\')">開啟</button><button class="btn flex-1" onclick="closeOsirisBoxModal()">取消</button></div></div>';
    modal.querySelector('#afk-boxkey-mode').addEventListener('change', function () { mode = this.value; var q = modal.querySelector('#osiris-box-qty'); q.max = maxOf(mode); q.value = maxOf(mode); });
    modal.classList.remove('hidden');
    try { if (!document.getElementById('item-modal').classList.contains('hidden')) closeModal(); } catch (e) {}
  };
  // 席琳結晶模式：先扣結晶、借 n 顆龜裂之核給核心流程；沒用完的龜裂之核收回、結晶退還
  var oDo = W.doOpenOsirisBox;
  W.doOpenOsirisBox = function (uid, n) {
    var p = P();
    if (!p || mode !== 'crystal') return oDo.apply(this, arguments);
    n = Math.max(1, Math.floor(Number(n) || 1));
    var item = p.inv.find(function (i) { return i.uid === uid; }); if (!item) return oDo.apply(this, arguments);
    n = Math.min(n, item.cnt || 1, Math.floor(crystals() / CRYSTAL_N));
    if (n < 1) { logSys('<span class="text-red-400">席琳結晶不夠（每個寶箱 ' + CRYSTAL_N + ' 顆）。</span>'); try { closeOsirisBoxModal(); } catch (e) {} return; }
    questConsumeId(CRYSTAL, n * CRYSTAL_N);
    var tmp = { id: CORE, uid: 'afkboxkey_' + Date.now(), cnt: n, en: 0, lock: false, junk: false, _afkBoxKeyTmp: true };
    p.inv.unshift(tmp);   // 放最前面：核心 find 會先用到借的，不會動到玩家自己的龜裂之核
    var r;
    try { r = oDo.call(this, uid, n); }
    finally {
      var left = p.inv.find(function (i) { return i._afkBoxKeyTmp; });
      if (left) { p.inv.splice(p.inv.indexOf(left), 1); if (left.cnt > 0) gainItem(CRYSTAL, left.cnt * CRYSTAL_N, true, true); }
      try { renderTabs(true); updateUI(); saveGame(); } catch (e) {}
    }
    return r;
  };
  W.__afkBoxKey = { HALF: HALF, CRYSTAL_N: CRYSTAL_N, mode: function (m) { if (m) mode = m; return mode; } };
})();

}catch(e){try{console.error("[pack] afk-boxkey.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-lineage-skin.js */
/* ==========================================================================
 * afk-lineage-skin.js — 新增系統的介面換上遊戲原生的天堂風格（玩家 2026-10-23 指定）
 *
 * 新增的面板（至幻者、卡冊、變身收集冊、奧拉奇里亞、哈瑪大師、夢域、暗夢星迴、裂痕補給、攻城）
 * 原本各自用現代網頁的藍灰配色；這裡統一改成遊戲本體的「炭灰面板＋銅邊＋金字」：
 *   面板＝--lineage-panel 漸層、銅色邊框與內陰影；標題＝暖金色、黑色字影；按鈕＝本體 .btn 的銅棕漸層。
 * 另外提供 .afk-lore（傳說引言）的排版：暖金褐色、左側銅線、細字距。
 * 純 CSS 覆寫，不改任何功能；最後載入，所以蓋得過各外掛自己注入的樣式。
 * ========================================================================== */
(function () {
  'use strict';
  if (document.getElementById('afk-lineage-skin')) return;
  var PANEL = 'linear-gradient(120deg,rgba(255,255,255,.025),transparent 28%,rgba(0,0,0,.07) 70%,rgba(255,255,255,.015)),linear-gradient(180deg,var(--lineage-panel,#302f39) 0%,#2a2933 55%,var(--lineage-panel-deep,#24232b) 100%)';
  var ROW = 'linear-gradient(180deg,#2b2830 0%,#211f26 100%)';
  var BTN = 'linear-gradient(180deg,#332c2c 0%,#211e22 55%,#17161a 100%)';
  var BTN_H = 'linear-gradient(180deg,#493a34 0%,#2c2527 58%,#1b181c 100%)';
  var BTN_ON = 'linear-gradient(180deg,#704b34 0%,#3f2c26 58%,#231b1c 100%)';
  var EDGE = '#765036', EDGE_L = '#a97a50', GOLD = '#e8c48a', INK = '#ddd8d2', SUB = '#b3aa9e';
  var css = [
    // 傳說引言
    '.afk-lore{color:#d8c08e;font-size:12.5px;line-height:1.7;letter-spacing:.04em;text-shadow:1px 1px 0 #000;border-left:2px solid #8a6040;padding:1px 0 1px 9px;margin:6px 0 9px}',
    // 至幻者／卡冊／變身收集冊／合成
    '.afk-ca-panel{background:' + PANEL + ';border:1px solid ' + EDGE + ';border-radius:.35rem;box-shadow:inset 0 0 0 1px rgba(12,10,12,.78),inset 0 1px rgba(220,177,116,.14),0 6px 12px rgba(0,0,0,.45);color:' + INK + ';margin:10px 0;border-top:1px solid ' + EDGE + '}',
    '.afk-ca-panel h3,.afk-ca-dialog h3{color:' + GOLD + ';text-shadow:1px 1px 0 #000;letter-spacing:.06em;border-bottom:1px solid #5a3b29;padding-bottom:5px}',
    '.afk-ca-panel p,.afk-ca-dialog p{color:' + SUB + '}',
    '.afk-ca-panel .afk-lore,.afk-ca-dialog .afk-lore{color:#d8c08e}',
    '.afk-ca-tier{background:' + ROW + ';border:1px solid #4e3526;border-radius:.25rem;box-shadow:inset 0 1px rgba(220,177,116,.07)}',
    '.afk-ca-tier small{color:#a39a8e}',
    '.afk-ca-overlay{background:rgba(8,6,8,.8)}',
    '.afk-ca-dialog{background:' + PANEL + ';border:2px solid ' + EDGE + ';border-radius:.35rem;color:' + INK + ';box-shadow:inset 0 0 0 1px rgba(12,10,12,.78),inset 0 1px rgba(220,177,116,.14),0 10px 26px rgba(0,0,0,.7)}',
    '.afk-ca-dialog header{border-bottom:1px solid #805839;margin-bottom:8px}.afk-ca-dialog header strong{color:' + GOLD + ';text-shadow:1px 1px 0 #000}',
    '.afk-ca-dialog header button{background:' + BTN + ';border:1px solid ' + EDGE + ';border-radius:.25rem;color:#f1ede8}',
    '.afk-ca-form span{color:#a39a8e!important}',
    '.afk-ca-search{background:#17161b!important;border:1px solid ' + EDGE + '!important;color:#ece6dc!important}',
    '#afk-poly-codex details{border-top:1px solid #3d2a20;padding:4px 0}#afk-poly-codex summary{color:' + INK + '}#afk-poly-codex summary b{color:' + GOLD + '}',
    // 奧拉奇里亞（轉生技藝）
    '.afk-arts-embed .card,#afk-arts-modal .card{background:' + ROW + '!important;border:1px solid #4e3526!important;border-radius:.25rem!important}',
    '.afk-arts-embed .card.on,#afk-arts-modal .card.on{border-color:#c29a67!important;box-shadow:0 0 8px rgba(194,154,103,.35)!important}',
    '.afk-arts-embed .card b,#afk-arts-modal .card b{color:' + GOLD + '!important;text-shadow:1px 1px 0 #000}',
    '.afk-arts-embed button,#afk-arts-modal button{background:' + BTN + '!important;border:1px solid ' + EDGE + '!important;border-radius:.25rem!important;color:#f1ede8!important}',
    '.afk-arts-embed button:hover:not([disabled]),#afk-arts-modal button:hover:not([disabled]){background:' + BTN_H + '!important;border-color:' + EDGE_L + '!important}',
    '#afk-arts-modal .box{background:' + PANEL + '!important;border:2px solid ' + EDGE + '!important;border-radius:.35rem!important;color:' + INK + '!important}',
    '#afk-arts-modal h3{color:' + GOLD + '!important}.afk-arts-embed .note,#afk-arts-modal .note{color:' + SUB + '!important}',
    // 哈瑪大師（遺物強化）
    '#rp-modal{background:rgba(8,6,8,.78)!important}',
    '.rp-box{background:' + PANEL + '!important;border:2px solid ' + EDGE + '!important;border-radius:.35rem!important;color:' + INK + '!important}',
    '.rp-embed .rp-box{background:transparent!important;border:0!important}',
    '.rp-head{background:linear-gradient(180deg,#302a29 0%,#211e22 48%,#17161b 100%)!important;border-bottom:1px solid #805839!important;color:' + GOLD + '!important;text-shadow:1px 1px 0 #000}',
    '.rp-embed .rp-head{background:transparent!important;border-bottom:1px solid #5a3b29!important}',
    '.rp-x{background:' + BTN + '!important;border:1px solid ' + EDGE + '!important;border-radius:.25rem!important;color:#f1ede8!important}',
    '.rp-rule,.rp-tools{border-bottom-color:#3d2a20!important;color:' + SUB + '!important}.rp-rule summary{color:' + GOLD + '!important}',
    '.rp-row{background:' + ROW + '!important;border:1px solid #4e3526!important;border-radius:.25rem!important}',
    '.rp-nm{color:#e9cf98!important}.rp-sub{color:#a39a8e!important}',
    '.rp-go,.rp-tools button,.rp-tools select{background:' + BTN + '!important;border:1px solid ' + EDGE + '!important;border-radius:.25rem!important;color:#f1ede8!important}',
    '.rp-go:hover:not([disabled]),.rp-tools button:hover:not([disabled]){background:' + BTN_H + '!important;border-color:' + EDGE_L + '!important}',
    '.rp-asc{background:' + BTN_ON + '!important;border-color:#c0935d!important;color:#fff3df!important}',
    // 哈瑪大師 2026-10-27 重排：工具列分成五張小卡、說明改表格（玩家：介面太突兀、說明字體要貼近遊戲）
    '.rp-head .rp-bal{display:flex;gap:6px;flex-wrap:wrap;font-size:12.5px!important;color:' + SUB + '!important;text-shadow:none}',
    '.rp-head .rp-bal span{background:#17161b;border:1px solid #4e3526;border-radius:.25rem;padding:2px 9px}',
    '.rp-head .rp-bal b{color:' + GOLD + ';font-variant-numeric:tabular-nums;margin-left:4px}',
    '.rp-tools{display:grid!important;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:8px!important;align-items:stretch!important;padding:10px 0!important;font-size:13px!important;color:' + INK + '!important}',
    '.rp-sec{background:' + ROW + ';border:1px solid #4e3526;border-radius:.25rem;box-shadow:inset 0 1px rgba(220,177,116,.07);padding:8px 10px;display:flex;flex-direction:column;gap:5px;min-width:0}',
    '.rp-sec.rp-wide{grid-column:span 2}','@media (max-width:640px){.rp-sec.rp-wide{grid-column:1/-1}}',
    '.rp-sec h4{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin:0 0 2px;padding-bottom:4px;border-bottom:1px solid #3d2a20;color:' + GOLD + ';font-size:13.5px;font-weight:700;letter-spacing:.06em;text-shadow:1px 1px 0 #000}',
    '.rp-sec h4 small{color:#a39a8e;font-size:11.5px;font-weight:400;letter-spacing:0;text-shadow:none}',
    '.rp-kv{display:flex;align-items:center;gap:8px;color:' + SUB + ';font-size:12.5px}',
    '.rp-kv b{margin-left:auto;color:#f1ede8;font-size:14px;font-variant-numeric:tabular-nums}',
    '.rp-kv em{font-style:normal;color:#8f867b;font-size:11.5px}',
    '.rp-kv select{margin-left:auto}',
    '.rp-btns{display:flex;flex-wrap:wrap;gap:6px}',
    '.rp-tools .rp-btns button{min-height:32px!important;padding:3px 12px!important;font-size:13px!important;font-weight:700;letter-spacing:.04em;display:inline-flex;align-items:center;gap:6px}',
    '.rp-tools .rp-btns button small{color:' + GOLD + ';font-weight:400;font-size:12px;font-variant-numeric:tabular-nums}',
    '.rp-tools select{min-height:30px!important;font-size:13px!important;padding:2px 8px!important}',
    '.rp-chk{display:flex;align-items:center;gap:6px;color:' + INK + ';font-size:12.5px;cursor:pointer}.rp-chk input{accent-color:#a97a50;min-width:16px;min-height:16px}',
    '.rp-chips{display:flex;flex-wrap:wrap;gap:5px}.rp-chips span{background:#17161b;border:1px solid #3d2a20;border-radius:.25rem;padding:1px 8px;font-size:12px;color:' + SUB + '}.rp-chips b{color:#f1ede8;margin-left:3px}',
    '.rp-note{margin:0;color:#8f867b;font-size:12px;line-height:1.6}',
    '.rp-doc{padding:4px 2px 2px;font-size:13px;line-height:1.75;color:' + INK + '}',
    '.rp-doc h5{margin:10px 0 5px;color:' + GOLD + ';font-size:13px;letter-spacing:.06em;text-shadow:1px 1px 0 #000}',
    '.rp-tbl{width:100%;border-collapse:collapse;font-size:12.5px;background:#17161b;border:1px solid #3d2a20}',
    '.rp-tbl th{color:' + GOLD + ';font-weight:700;text-align:left;background:#211e22;border-bottom:1px solid #4e3526;padding:4px 8px}',
    '.rp-tbl td{padding:4px 8px;border-top:1px solid #2a2520;color:' + INK + ';vertical-align:top}.rp-tbl td:first-child{color:#e9cf98;white-space:nowrap;font-variant-numeric:tabular-nums}',
    '.rp-tbl small{display:block;color:#8f867b;font-size:11.5px}',
    '.rp-fee{margin:5px 0 0;color:' + SUB + ';font-size:12.5px}',
    '.rp-dl{margin:10px 0 0;display:grid;grid-template-columns:auto 1fr;gap:6px 12px}.rp-dl dt{color:' + GOLD + ';font-weight:700;white-space:nowrap}.rp-dl dd{margin:0;color:' + SUB + '}',
    '@media (max-width:560px){.rp-dl{grid-template-columns:1fr}.rp-dl dd{margin-bottom:4px}}',
    '.rp-rule summary{font-size:13.5px;letter-spacing:.04em}',
    '.rp-nm{font-size:14.5px;letter-spacing:.02em;text-shadow:1px 1px 0 #000}',
    '.rp-go{min-width:118px;line-height:1.35}',
    // 失去光輝的碎片（哈瑪大師下方）
    '.afk-lost{margin-top:12px;background:' + PANEL + ';border:1px solid ' + EDGE + ';border-radius:.35rem;box-shadow:inset 0 0 0 1px rgba(12,10,12,.78),inset 0 1px rgba(220,177,116,.14);padding:10px 12px;color:' + INK + '}',
    '.afk-lost h3{display:flex;align-items:center;gap:8px;margin:0 0 4px;color:' + GOLD + ';font-size:14.5px;font-weight:700;letter-spacing:.06em;text-shadow:1px 1px 0 #000;border-bottom:1px solid #5a3b29;padding-bottom:5px}',
    '.afk-lost{margin:0 0 12px!important}.afk-lost.closed h3{margin:0;border-bottom:0;padding-bottom:0}.afk-lost.closed .afk-lost-body{display:none}',
    '.afk-lost-ready{font-style:normal;font-size:11.5px;font-weight:400;letter-spacing:0;color:#9bc48a;background:#17161b;border:1px solid #3d4a2e;border-radius:.25rem;padding:0 6px;text-shadow:none}',
    '.afk-lost-toggle{margin-left:auto;font-size:12px;font-weight:700;letter-spacing:.04em;padding:2px 10px;min-height:26px;border-radius:.25rem;border:1px solid ' + EDGE + ';background:' + BTN + ';color:#f1ede8;cursor:pointer;text-shadow:none}.afk-lost-toggle:hover{background:' + BTN_H + ';border-color:' + EDGE_L + '}',
    '.afk-lost-rule{margin:6px 0;color:' + SUB + ';font-size:12.5px;line-height:1.7}.afk-lost-rule b{color:#f1ede8}',
    '.afk-lost-bal{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 8px}.afk-lost-bal span{background:#17161b;border:1px solid #4e3526;border-radius:.25rem;padding:2px 9px;font-size:12.5px;color:' + SUB + '}.afk-lost-bal b{color:' + GOLD + ';margin-left:4px;font-variant-numeric:tabular-nums}.afk-lost-bal b.afk-lost-low{color:#e57f6c}',
    '.afk-lost-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:6px}',
    '.afk-lost-card{background:' + ROW + ';border:1px solid #4e3526;border-radius:.25rem;padding:6px 8px;display:flex;flex-direction:column;gap:4px}',
    '.afk-lost-card.ready{border-color:#7a5a3a}',
    '.afk-lost-nm{color:#e9cf98;font-size:13px;font-weight:700}',
    '.afk-lost-bar{height:4px;background:#17161b;border-radius:2px;overflow:hidden}.afk-lost-bar i{display:block;height:100%;background:linear-gradient(90deg,#7a5a3a,#d8b070)}',
    '.afk-lost-cnt{font-size:12px;color:' + SUB + ';display:flex;gap:6px;align-items:baseline}.afk-lost-cnt b{color:#f1ede8;font-variant-numeric:tabular-nums}.afk-lost-cnt em{margin-left:auto;font-style:normal;color:#9bc48a;font-size:11.5px}',
    '.afk-lost-btns{display:flex;gap:6px}.afk-lost-btns .btn{flex:1;min-height:30px;padding:2px 8px;font-size:12.5px;background:' + BTN + ';border:1px solid ' + EDGE + ';border-radius:.25rem;color:#f1ede8}',
    '.afk-lost-btns .btn:hover:not([disabled]){background:' + BTN_H + ';border-color:' + EDGE_L + '}.afk-lost-btns .btn[disabled]{opacity:.4;cursor:not-allowed}',
    // 席琳夢域鏡（席琳祈禱）、暗夢星迴入口
    '#afk-dream-card,#afk-ds-box>div{background:' + ROW + '!important;border:1px solid #6b3a4a!important;border-radius:.25rem!important;box-shadow:inset 0 1px rgba(244,114,182,.08)}',
    // 裂痕補給
    '.ttmi-rift-dialog{background:' + PANEL + '!important;border:2px solid ' + EDGE + '!important;border-radius:.35rem!important;color:' + INK + '!important}',
    // 攻城面板、血盟回城選單
    '#afk-castle-home{background:' + ROW + '!important;border:1px solid #4e3526!important;border-radius:.25rem!important}',
    '#afk-castle-home select{background:#17161b!important;border:1px solid ' + EDGE + '!important;color:#ece6dc!important}',
    // 變身光環：收斂發光，貼近原作較樸素的光暈
    '.afk-trans-aura{opacity:.72}.afk-trans-aura .ca-ring{box-shadow:0 0 4px var(--ca-gold),inset 0 0 6px var(--ca-shadow)!important}'
  ].join('\n');
  var st = document.createElement('style'); st.id = 'afk-lineage-skin'; st.textContent = css;
  var put = function () { (document.head || document.documentElement).appendChild(st); };
  put();
  // 其他外掛的樣式是在第一次開面板時才插入，插入後把這份移回最後面，確保優先
  try {
    var mo = new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) for (var j = 0; j < list[i].addedNodes.length; j++) {
        var n = list[i].addedNodes[j]; if (n !== st && n.nodeName === 'STYLE') { if (document.head.lastElementChild !== st) document.head.appendChild(st); return; }
      }
    });
    mo.observe(document.head, { childList: true });
  } catch (e) {}
  console.log('[AFK-lineage-skin] 已啟用：新增系統介面套用天堂原生風格');
})();

}catch(e){try{console.error("[pack] afk-lineage-skin.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-returnprobe.js */
/* ==========================================================================
 * afk-returnprobe.js — 回城卡頓偵測（玩家 2026-10-23 回報：戰鬥 5 分鐘以上回城會卡 1～2 秒）
 *
 * 只在「回城／返回據點」那一下啟動，量 3 秒就停：
 *   ‧畫面最長停頓（requestAnimationFrame 間隔）與長任務
 *   ‧這 3 秒內主要函式各花多少 JS 時間
 *   ‧記憶體（JS heap）與畫面元件數，前後對比 → 看是不是記憶體釋放（GC）
 * 停頓超過 300ms 才在主控台印一行（2026-10-27 起不再印到系統訊息），最近 5 筆存在本機（window.__afkReturnProbe.list()）。
 * 平常不做任何事，不影響效能。
 * ========================================================================== */
(function () {
  'use strict';
  var KEY = 'afk_return_probe_v1';
  var NAMES = ['changeMap', 'calcStats', 'recomputeStats', 'updateUI', '_updateUIImpl', 'renderTabs', 'renderTownNPCs', 'renderTownNPCMap',
    'saveGame', '_dpsReset', 'renderAuditTab', 'applyAreaBackground', 'setMapSelectors', 'clanScanRoles', '_clanReadState', 'tick',
    'renderMobs', '_allySpritesApply', '_playerMorphApply', 'petRosterSave', 'logSys', 'renderInventory', 'renderBattleField', 'flushTickRender'];
  var running = false;
  var heap = function () { try { return performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null; } catch (e) { return null; } };
  var load = function () { try { return JSON.parse(localStorage.getItem(KEY) || '[]') || []; } catch (e) { return []; } };
  var keep = function (r) { try { var a = load(); a.unshift(r); localStorage.setItem(KEY, JSON.stringify(a.slice(0, 5))); } catch (e) {} };
  function probe(label, fn, self, args) {
    if (running) return fn.apply(self, args);
    running = true;
    var t0 = performance.now(), h0 = heap(), d0 = document.getElementsByTagName('*').length, img0 = document.images.length;
    var times = {}, restore = [], gaps = [], longs = [], last = t0, stop = false, po = null;
    NAMES.forEach(function (n) {
      var o = window[n]; if (typeof o !== 'function') return;
      var w = function () { var s = performance.now(); try { return o.apply(this, arguments); } finally { var x = times[n] || (times[n] = [0, 0]); x[0]++; x[1] += performance.now() - s; } };
      window[n] = w; restore.push([n, o, w]);
    });
    try { po = new PerformanceObserver(function (l) { l.getEntries().forEach(function (e) { longs.push(Math.round(e.duration)); }); }); po.observe({ entryTypes: ['longtask'] }); } catch (e) { po = null; }
    var raf = function () { var n = performance.now(); gaps.push(n - last); last = n; if (!stop) requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    var r, js0 = performance.now();
    try { r = fn.apply(self, args); }
    finally {
      var js = performance.now() - js0;
      setTimeout(function () {
        stop = true; if (po) try { po.disconnect(); } catch (e) {}
        restore.forEach(function (x) { if (window[x[0]] === x[2]) window[x[0]] = x[1]; });   // 期間別人又包過就不動
        running = false;
        var maxGap = gaps.length ? Math.round(Math.max.apply(null, gaps)) : 0, h1 = heap();
        var top = Object.keys(times).map(function (k) { return [k, times[k][0], Math.round(times[k][1])]; }).filter(function (x) { return x[2] >= 5; }).sort(function (a, b) { return b[2] - a[2]; }).slice(0, 8);
        var res = { at: new Date().toISOString(), label: label, map: (typeof mapState !== 'undefined' && mapState.current) || '', js: Math.round(js), maxGap: maxGap,
          longs: longs.slice(0, 8), heap: [h0, h1], dom: [d0, document.getElementsByTagName('*').length], img: [img0, document.images.length], top: top,
          allies: (typeof player !== 'undefined' && player && player.allies || []).length, hidden: document.hidden };
        keep(res); window.__afkReturnProbe.last = res;
        if (maxGap >= 300 || res.js >= 300 || longs.some(function (x) { return x >= 300; })) {
          try {   // 玩家 2026-10-27：不用在系統訊息告訴玩家 → 只記在本機與主控台（window.__afkReturnProbe.list()）
            console.info('⏱ 回城卡頓偵測：畫面最長停頓 ' + maxGap + 'ms、指令本身 ' + res.js + 'ms'
              + (longs.length ? '、長任務 ' + longs.join('/') + 'ms' : '')
              + '、記憶體 ' + h0 + '→' + h1 + 'MB、畫面元件 ' + d0 + '→' + res.dom[1]
              + (top.length ? '；耗時：' + top.map(function (x) { return x[0] + ' ' + x[2] + 'ms×' + x[1]; }).join('、') : ''));
          } catch (e) {}
        }
      }, 3000);
    }
    return r;
  }
  ['returnToTown', 'returnToPledgeBase'].forEach(function (n) {
    var o = window[n]; if (typeof o !== 'function') return;
    window[n] = function () { return probe(n, o, this, arguments); };
  });
  window.__afkReturnProbe = { list: load, last: null, text: function () { return JSON.stringify(load()); } };
  console.log('[AFK-returnprobe] 已啟用：回城卡頓偵測');
})();

}catch(e){try{console.error("[pack] afk-returnprobe.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-returnfast.js */
/* ==========================================================================
 * afk-returnfast.js — 回城不卡（玩家 2026-10-27：回城畫面停 ~0.5 秒）
 *
 * 量測（玩家存檔、7 名傭兵）：回城的 changeMap 裡，「依最新存檔刷新全部隊員」（refreshAllAllies）
 * 佔了九成——逐名讀來源存檔重建戰力快照、結算傭兵經驗，最後當場存檔（開著存檔即時壓縮時還要壓一次）。
 * 這些都跟「畫面切到村莊」無關，卻跟換畫面擠在同一段，於是整個畫面停住。
 *
 * 做法：玩家「主動」回城／傳送進安全區時（changeMap 沒帶 force），先把村莊畫面換好、讓瀏覽器畫出來，
 * 下一個空檔再刷新隊員（內容與時機點以外完全照舊：結算後立刻存檔、刷新完重算一次能力與畫面）。
 *   ‧載入存檔、死亡復活等內部流程（force）照舊同步刷新，不改變任何既有順序。
 *   ‧排程期間如果已經離開安全區，就不刷新——等下次進安全區再一起結算（經驗留在帳上，不會遺失也不會重複）。
 *   ‧排程期間關分頁：刷新還沒做＝經驗還沒結算，存檔裡仍是未結算的帳，下次照常結算（不會重複入帳）。
 *
 * 2026-10-30 13:18（玩家：回城回村還是有點卡）：延後之後，刷新本身仍是一整塊 180～240 毫秒
 *   （7 名隊員重建 ~120、存檔 ~95、重算能力 ~65）一次跑完，畫面在進村後停一下。
 *   → 拆成好幾段、每段之間讓瀏覽器喘口氣：每名隊員各一段 → 收尾（雙重受僱檢查）＋存檔一段 → 重算能力與畫面一段。
 *   ‧一旦開始就一定跑到存檔那一段（中途離開安全區也照跑），結算過的經驗一定會存進去；中途關分頁有核心的關閉存檔兜底。
 *   ‧找不到核心的單名刷新函式時，退回原本一次跑完。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window;
  if (typeof W.changeMap !== 'function' || typeof W.refreshAllAllies !== 'function') { console.warn('[AFK-returnfast] 找不到 changeMap / refreshAllAllies，略過'); return; }
  if (W.changeMap.__afkReturnFast) return;
  var inTown = function () { try { return typeof mapState !== 'undefined' && String(mapState.current || '').indexOf('town_') === 0; } catch (e) { return false; } };
  var deferOn = 0, pending = false, st = { deferred: 0, ran: 0, skipped: 0, sliced: 0, slices: 0 };

  var oRefresh = W.refreshAllAllies;
  var next = function (fn) { try { if (typeof MessageChannel === 'function') { var mc = new MessageChannel(); mc.port1.onmessage = function () { fn(); }; mc.port2.postMessage(0); return; } } catch (e) {} setTimeout(fn, 0); };
  var canSlice = function () {
    return typeof W.refreshAllyOnce === 'function' && typeof W.mercEmploymentMap === 'function' && typeof W.mercClaimLosesTo === 'function'
      && typeof W.snapshotMercPrefs === 'function' && typeof W._settleAllyExp === 'function';
  };
  var finishUi = function () {
    try { if (player && player.allies) player.allies.forEach(function (a) { if (a) a.mp = a.mmp; }); } catch (e) {}   // 照 changeMap 安全區分支：隊員 MP 補滿
    try { if (typeof calcStats === 'function') calcStats(); } catch (e) {}
    try { if (typeof updateUI === 'function') updateUI(); } catch (e) {}
  };
  // 分段版：內容與 js/06 refreshAllAllies 相同，只是拆開跑
  var runSliced = function () {
    var slots = ((player && player.allies) || []).map(function (a) { return a && a._slot; }).filter(function (x) { return x != null; });
    if (!slots.length) { finishUi(); return; }
    var n = 0, i = 0; st.sliced++;
    var stepAlly = function () {
      if (i < slots.length) {
        try { var r = W.refreshAllyOnce(slots[i]); if (r && r.msg) logSys(r.msg); if (r && r.kind === 'refresh') n++; } catch (e) {}
        i++; st.slices++; next(stepAlly); return;
      }
      next(stepSave);
    };
    var stepSave = function () {
      try {
        var hired = W.mercEmploymentMap();
        (player.allies || []).slice().forEach(function (a) {
          if (!a || a._slot == null) return;
          var rival = hired[String(a._slot)];
          if (!rival || !W.mercClaimLosesTo(a, rival)) return;
          W.snapshotMercPrefs(a);
          var m2 = W._settleAllyExp(a, 'dismiss');
          player.allies = player.allies.filter(function (x) { return x !== a; });
          logSys('<span class="text-amber-300">' + (a._allyName || ('存檔 ' + a._slot)) + ' 已受僱於 ' + rival.employerName + '，同一個角色不能同時受僱於兩位僱主，已自動解散。</span>' + (m2 ? ' ' + m2 : ''));
        });
      } catch (e) {}
      try { saveGame(); } catch (e) {}
      st.slices++;
      next(stepUi);
    };
    var stepUi = function () {
      try { if (typeof W.syncMercenaryEmploymentRegistry === 'function') W.syncMercenaryEmploymentRegistry(true); } catch (e) {}
      try { if (n > 0) logSys('<span class="text-sky-300">已依最新存檔更新 ' + n + ' 名隊員的資料。</span>'); } catch (e) {}
      finishUi(); st.slices++; st.ran++; running = false;
    };
    running = true;
    stepAlly();
  };
  var running = false;
  var run = function () {
    pending = false;
    if (!inTown()) { st.skipped++; return; }
    if (canSlice()) { if (!running) runSliced(); return 0; }
    var n = 0;
    try { n = oRefresh.apply(W, []); } catch (e) {}
    st.ran++;
    finishUi();
    return n;
  };
  W.refreshAllAllies = function () {
    if (!deferOn) return oRefresh.apply(this, arguments);
    if (!pending) {
      pending = true; st.deferred++;
      // 先讓這一幀畫出村莊，再在下一個空檔刷新
      var go = function () { setTimeout(run, 0); };
      try { if (typeof requestAnimationFrame === 'function' && !document.hidden) requestAnimationFrame(go); else go(); } catch (e) { go(); }
    }
    return 0;
  };
  W.refreshAllAllies.__afkReturnFast = true;

  var oCM = W.changeMap;
  W.changeMap = function (force) {
    if (force) return oCM.apply(this, arguments);
    deferOn++;
    try { return oCM.apply(this, arguments); } finally { deferOn--; }
  };
  W.changeMap.__afkReturnFast = true;

  W.__afkReturnFast = { stats: function () { return Object.assign({ pending: pending, running: running }, st); }, flush: function () { if (pending) return run(); } };
  console.log('[AFK-returnfast] 已啟用：回城先換畫面，隊員刷新延到下一個空檔');
})();

/* ==========================================================================
 * 回城目的地（Ping 11-23 11:00／11:19）：
 *   ‧目前地圖所屬地區有「自己血盟的城堡」→ 回那座城堡
 *   ‧否則回該地區的村莊（就算血盟在別的地區有城堡也一樣）
 *   ‧地區沒有村莊（副本、裂縫、攀塔、攻城區…）→ 照原本規則（有城堡回城堡，否則回上一個村莊）
 *   做法：包 returnToTown，只把它第一次 setMapSelectors 的目的地換掉；其他限制（石化、裂痕、軍王之室…）照舊。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window;
  var destOf = function () {
    try {
      var cur = mapState.current; if (!cur || /^town_/.test(cur)) return null;
      // 肯特由共用回村流程依持城與當前座標決定，保留它選好的目的地。
      if (W.GiranGates?.kentField(cur)) return null;
      var key = typeof mapRegionOf === 'function' ? mapRegionOf(cur) : null; if (!key) return null;
      var reg = (typeof MAP_REGIONS !== 'undefined' ? MAP_REGIONS : []).filter(function (r) { return r && r.key === key; })[0]; if (!reg) return null;
      if (typeof siegeVictoryActive === 'function' && siegeVictoryActive()) { var cs = victoryCityCfg().castle; if (cs && (mapRegionOf(cs) === key || reg.castleCity === victoryCityCfg().key)) return cs; }   // 這個地區有自己血盟的城堡
      // 11-27 Ping：有城堡回城堡——這個地區的城堡只要是自己血盟持有（不限主城）就回那座城堡
      try { if (typeof SIEGE_CITY !== 'undefined' && typeof ownsCastle === 'function') { for (var ck in SIEGE_CITY) { var sc = SIEGE_CITY[ck]; if (sc && sc.castle && ownsCastle(sc.key || ck) && (mapRegionOf(sc.castle) === key || reg.castleCity === (sc.key || ck))) return sc.castle; } } } catch (e2) {}
      var towns = (reg.maps || []).map(function (m) { return m && m.v; }).filter(function (v) { return typeof v === 'string' && /^town_/.test(v) && !/_castle$/.test(v) && (DB.towns[v] || DB.maps[v]); });
      var last = player && player.lastTownVisited;   // 地區有好幾個村莊：上一個待過的村莊在這個地區就回那裡，否則回地區的第一個村莊
      var town = towns.indexOf(last) >= 0 ? last : towns[0];
      return town || null;
    } catch (e) { return null; }
  };
  var oRet = W.returnToTown;
  if (typeof oRet !== 'function') return;
  W.returnToTown = function () {
    var dest = destOf();
    if (!dest || typeof W.setMapSelectors !== 'function') return oRet.apply(this, arguments);
    var oSel = W.setMapSelectors, once = true;
    W.setMapSelectors = function (v) { var a = Array.prototype.slice.call(arguments); if (once) { once = false; a[0] = dest; } return oSel.apply(this, a); };
    try { return oRet.apply(this, arguments); } finally { W.setMapSelectors = oSel; }
  };
  W.__afkReturnDest = destOf;
})();

}catch(e){try{console.error("[pack] afk-returnfast.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-hdmobs.js */
/* ============================================================================
 * afk-hdmobs.js — GPT新美術：新怪物專屬動畫（寫實復古版，29 隻；玩家 2026-10-30 15:40 提供；開關併入「GPT新美術」art-v3，預設開）
 *
 *   這 29 隻原本借用現有怪物的圖（庫傑＝強盜頭目、歐林＝玩家男法師…，見 docs/gpt-art-brief.md），
 *   現在改用自己的動畫：assets/anim/<怪物名稱>/ idle_0～11、attack_0～7、skill_0～7（施法角色）、hurt_0～3、death_0～11。
 *   做法：拿掉借圖別名（MOB_ANIM_ALIAS），並把從借圖那隻複製過來的設定（影子、8 方向、武器層、技能特效、位置微調…）一起拿掉，
 *         讓核心直接去讀自己的資料夾。關掉開關＝換回借圖（不用重新整理）。
 *   壓縮：1,124 張 PNG 原本 6.0 MB → 無損重壓 5.5 MB（像素完全一樣）；檢視用 GIF、圖集與製作腳本不放進遊戲。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  // 開關：併入「GPT新美術」（art-v3，玩家 2026-10-30 16:27），由 afk-gptart-icons／afk-art-v3 登錄
  var NAMES = ['通緝犯 庫傑', '大魔法師 歐林', '黑翼賽尼斯', '失控的巴風特', '大魔法師 哈汀', '火焰之影（真身）', '闇龍 哈爾巴斯',
    '幽靈船長', '船舶之墓的溺死者', '溺死的水手', '詛咒的媒介', '魔族獵龍隊長', '魔族獵龍隊員', '篡位者的刺客頭目',
    '背誓的銀騎士 歐德', '腐化的卡司特之王', '蛛巢之母', '沉沒的海賊王 德雷克', '古魯丁的守墓人', '肯特草原的狂暴歐吉',
    '失控的實驗體「零號」', '暴走的古代高崙', '奇岩叢林的虎王', '龍之谷的古老飛龍', '熔岩之心 阿西塔基奧', '歐瑞雪原的雪怪王',
    '黃昏山脈的巨人王', '傲慢之塔的守門人', '叛亂的黑暗長老'];
  var SKILL = { '大魔法師 歐林': 1, '黑翼賽尼斯': 1, '失控的巴風特': 1, '大魔法師 哈汀': 1, '火焰之影（真身）': 1, '闇龍 哈爾巴斯': 1,
    '幽靈船長': 1, '魔族獵龍隊長': 1, '篡位者的刺客頭目': 1, '叛亂的黑暗長老': 1 };
  var SETS = ['MOB_ANIM_BAKED_SHADOW', 'MOB_SHADOW_TINT', 'MOB_ANIM_BIG', 'MOB_ANIM_SMALL', 'MOB_ANIM_SPRITE_SHADOW', 'MOB_ANIM_WEAPON_FX', 'MOB_ANIM_WEAPON_FX2', 'MOB_ANIM_8DIR'];
  var OBJS = ['MOB_ANIM_SKILL_FX', 'MOB_YLIFT', 'MOB_ANIM_DEATH_FX'];   // 音效（受擊、擊殺、攻擊）與登場特效保留借圖那隻的
  var GET = function (n) { try { return (0, eval)(n); } catch (e) { return undefined; } };   // const／let 宣告的全域不在 window 上
  var saved = null;   // 借圖時的設定，關掉開關時還原
  var dropCache = function (n) { try { var c = GET('_mobAnimCache'); if (c) delete c[n]; } catch (e) {} };
  var apply = function () {
    if (saved) return;
    var alias = GET('MOB_ANIM_ALIAS'), names = GET('MOB_ANIM_NAMES'); if (!alias || !names) return;
    saved = {};
    NAMES.forEach(function (n) {
      var s = saved[n] = { alias: alias[n], had: names.has(n), sets: [], objs: {} };
      delete alias[n]; names.add(n);
      SETS.forEach(function (k) { var o = GET(k); if (o && o.has && o.has(n)) { o.delete(n); s.sets.push(k); } });
      OBJS.forEach(function (k) { var o = GET(k); if (o && o[n] != null) { s.objs[k] = o[n]; delete o[n]; } });
      dropCache(n);
    });
  };
  var restore = function () {
    if (!saved) return;
    var alias = GET('MOB_ANIM_ALIAS'), names = GET('MOB_ANIM_NAMES');
    Object.keys(saved).forEach(function (n) {
      var s = saved[n];
      if (alias && s.alias != null) alias[n] = s.alias;
      if (names && !s.had) names.delete(n);
      s.sets.forEach(function (k) { var o = GET(k); if (o && o.add) o.add(n); });
      Object.keys(s.objs).forEach(function (k) { var o = GET(k); if (o) o[n] = s.objs[k]; });
      dropCache(n);
    });
    saved = null;
  };
  var on = function () { return !T || T.enabled('art-v3'); };
  var sync = function () { if (on()) apply(); else restore(); try { if (typeof renderMobs === 'function' && typeof state !== 'undefined' && !state.ff) renderMobs(); } catch (e) {} };
  sync();
  if (T && typeof T.set === 'function') {
    var oSet = T.set;
    T.set = function (id) { var r = oSet.apply(this, arguments); if (id === 'art-v3') sync(); return r; };
  }
  W.__afkHdMobs = { NAMES: NAMES, SKILL: SKILL, applied: function () { return !!saved; }, apply: apply, restore: restore };
})();

}catch(e){try{console.error("[pack] afk-hdmobs.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-allypoly.js */
/* ============================================================================
 * afk-allypoly.js — 隊伍與夥伴 → 技能設定：幫隊員選變身（玩家 2026-11-01 06:06「這裡可以製作控制隊友變身嗎？這樣我就可以不用切換角色」）
 *   外掛開關 allypoly，預設開。
 *
 * 每位隊員的技能設定卡片多一列「變身」：
 *   ‧「選擇」打開跟自己用變形卷軸一樣的變身選單，但列表照「那位隊員」算——他的等級、他身上的武器、
 *     他有沒有戴變形控制戒指、他的變身收集冊／鑽石卡（同一套規則，只是換成隊員的角色）。
 *   ‧選好後花一張變形卷軸：隊長背包有就用一張，沒有就照商店價自動買（跟隊員變身到期自動續買同一套，攻城折扣照算）。
 *   ‧變身會一直維持（到期自動續買卷軸，原本的機制）；同時寫回隊員自己的存檔，之後在村莊重新整理隊伍也不會掉。
 *   ‧「取消」：解除變身、不再自動續買。
 *   ‧隊員角色正在其他分頁開著時只改隊伍裡的這份（不寫回他的存檔，避免互相覆蓋）。
 * 不需要在村莊：直接改隊伍裡的隊員，HP／MP 不會被補滿。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'allypoly', name: '幫隊員選變身', group: '遊戲介面', seal: true,
    desc: '隊伍與夥伴 → 技能設定：每位隊員多一列「變身」，可以直接幫他選變身（照他的等級、武器、收集冊），不用切換角色' });
  if (T && !T.enabled('allypoly')) return;
  if (typeof W.openPolySelect !== 'function' || typeof W.confirmPolySelect !== 'function' || typeof W._allyAutoBuffChips !== 'function') { console.warn('[AFK-allypoly] 缺少變身或隊伍介面，略過'); return; }

  var TOKEN = '__afkAllyPoly';
  var target = null;   // 正在幫哪位隊員選（存檔位）
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var sys = function (h) { try { logSys(h); } catch (e) {} };
  var allyOf = function (slot) { var p = P(); return p && (p.allies || []).find(function (a) { return a && String(a._slot) === String(slot); }) || null; };
  var nameOf = function (a) { return (a && (a._allyName || a.name)) || '隊員'; };
  var polyOn = function (a) { return !!(a && a.poly && a.poly.n && a.buffs && (a.buffs.poly || 0) > 0); };

  // 隊員自己的存檔（不限村莊；角色在其他分頁開著就不寫回）
  var readSource = function (slot) {
    try {
      if (typeof _allySourceOpenElsewhere === 'function' && _allySourceOpenElsewhere(String(slot))) return null;
      var stored = _saveUnwrap(_lzGet('lineage_idle_save_' + slot));
      if (!stored || !stored.payload || (stored.signed && !stored.ok)) return null;
      var doc = JSON.parse(stored.payload), src = doc && doc.p, a = allyOf(slot);
      if (!src || !src.cls || (a && a.enSeed && src.enSeed && a.enSeed !== src.enSeed)) return null;
      src.inv = Array.isArray(src.inv) ? src.inv : []; src.eq = src.eq || {}; src.buffs = src.buffs || {};
      return { doc: doc, src: src };
    } catch (e) { return null; }
  };
  var writeSource = function (slot, ctx) {
    try { return !!_lzSet('lineage_idle_save_' + slot, _saveWrap(JSON.stringify(ctx.doc))); } catch (e) { return false; }
  };
  // 以隊員的角色身分執行（等級、裝備、戒指、收集冊都讀他的）
  var asAlly = function (a, ctx, work) {
    var who = ctx ? ctx.src : a;
    if (typeof _withAllyEquipmentContext === 'function') {
      var lead = P(), borrowed = false;
      if (lead && !who.cardDex) { who.cardDex = lead.cardDex; who.equipDex = lead.equipDex; who.miscDex = lead.miscDex; borrowed = true; }   // 收集冊是同模式共用桶（同 buildAlly）
      try { return _withAllyEquipmentContext(who, work); }
      finally { if (borrowed) { delete who.cardDex; delete who.equipDex; delete who.miscDex; } }
    }
    return work();
  };

  var rerender = function () {
    try { (0, eval)("_squadSigSkill = ''"); } catch (e) {}
    try { if (typeof renderSquadPanel === 'function') renderSquadPanel(); } catch (e) {}
  };

  // ── 技能設定卡片多一列 ──
  var CSS = '.afk-apoly{display:flex;align-items:center;gap:6px;font-size:12px;margin-top:2px;padding:3px 6px;border:1px solid #6b4e36;border-radius:4px;background:rgba(40,30,24,.45)}'
    + '.afk-apoly .lab{color:#e7b96a;font-weight:700;flex:0 0 auto}'
    + '.afk-apoly .curw{flex:1;min-width:0;overflow:hidden}.afk-apoly .cur{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#e2d6c2}'
    + '.afk-apoly .cur.none{color:#8f877d}'
    + '.afk-apoly button{flex:0 0 auto;padding:2px 7px;border-radius:4px;border:1px solid #8d6846;background:linear-gradient(180deg,#4a3828,#2a2019);color:#f1d9a6;font-weight:700;cursor:pointer}'
    + '.afk-apoly button.x{border-color:#5b4a3e;color:#bfb2a0;background:#221d1d}';
  var css = function () { if (document.getElementById('afk-apoly-css')) return; var st = document.createElement('style'); st.id = 'afk-apoly-css'; st.textContent = CSS; document.head.appendChild(st); };
  var curText = function (a) {
    if (!polyOn(a)) return '<span class="cur none">沒有變身</span>';
    var m = Math.ceil((a.buffs.poly || 0) / 60);
    return '<span class="cur"><span class="' + esc(a.poly.c || '') + '">' + esc(a.poly.n) + '</span>' + (a._mercPolyAuto ? '（自動）' : '（剩 ' + m + ' 分）') + '</span>';
  };
  var rowHtml = function (a) {
    if (!a || a._slot == null) return '';
    css();
    var s = esc(a._slot);
    return '<div class="afk-apoly" data-apoly="' + s + '"><span class="lab">變身</span><span class="curw" id="afk-apoly-cur-' + s + '">' + curText(a) + '</span>'
      + '<button type="button" onclick="__afkAllyPoly.pick(\'' + s + '\')">選擇</button>'
      + (polyOn(a) ? '<button type="button" class="x" onclick="__afkAllyPoly.cancel(\'' + s + '\')">取消</button>' : '') + '</div>';
  };
  var oChips = W._allyAutoBuffChips;
  W._allyAutoBuffChips = function (a) {
    var h = oChips.apply(this, arguments);
    try { h = rowHtml(a) + h; } catch (e) {}
    return h;
  };
  try { (0, eval)('_allyAutoBuffChips = window._allyAutoBuffChips'); } catch (e) {}
  setInterval(function () {   // 變身名稱／剩餘時間（技能分頁只在名單變動時重建，這裡另外更新）
    try {
      var p = P(); if (!p) return;
      (p.allies || []).forEach(function (a) {
        var el = a && document.getElementById('afk-apoly-cur-' + a._slot); if (!el) return;
        var html = curText(a);
        if (el._allyPolyText === html) return;
        if (el.innerHTML !== html) el.innerHTML = html;
        el._allyPolyText = html;
      });
    } catch (e) {}
  }, 2000);

  // ── 選擇：用隊員的身分打開原本的變身選單 ──
  var pick = function (slot) {
    var a = allyOf(slot);
    if (!a) return;
    if (a._downed) { sys('<span class="text-amber-300">' + esc(nameOf(a)) + ' 倒地中，先復活再變身。</span>'); return; }
    target = String(slot);
    var ctx = readSource(slot);
    try { asAlly(a, ctx, function () { W.openPolySelect(TOKEN); }); } catch (e) { console.warn('[AFK-allypoly] open', e); }
    try {
      var modal = document.getElementById('poly-modal'), h = modal && modal.querySelector('.panel-header');
      if (h) h.textContent = '幫 ' + nameOf(a) + ' 選擇變身（Lv' + (a.lv || 1) + '）';
      var back = document.getElementById('afk-card-poly-back'); if (back) back.remove();   // 那顆是改「隊長自己」的指定變身，這裡不適用
      var note = document.getElementById('afk-apoly-note');
      if (!note && modal) { note = document.createElement('div'); note.id = 'afk-apoly-note'; note.style.cssText = 'font-size:12px;color:#cdb991;margin:0 0 8px'; var anchor = h && h.nextSibling; if (h && h.parentNode) h.parentNode.insertBefore(note, anchor); }
      if (note) note.textContent = '照 ' + nameOf(a) + ' 的等級、武器、變形控制戒指與收集冊列出。花一張變形卷軸（背包沒有就照商店價自動買），之後到期自動續買。';
    } catch (e) {}
  };
  var scrollPrice = function () { var d = DB.items.scroll_poly || {}; return (typeof shopPrice === 'function') ? shopPrice(d.p || 0) : (d.p || 0); };
  var takeScroll = function () {
    var p = P(); if (!p) return false;
    var it = (p.inv || []).find(function (x) { var d = x && DB.items[x.id]; return d && d.eff === 'poly' && !x.lock && (x.cnt || 1) > 0; });
    if (it) { try { consume(it); } catch (e) { return false; } return '一張變形卷軸'; }
    var price = scrollPrice();
    if ((p.gold || 0) < price) return null;
    p.gold -= price; return price.toLocaleString() + ' 金幣（買一張變形卷軸）';
  };
  var buildState = function (name) {   // 在隊員身分下呼叫
    var base = typeof findPolyForm === 'function' ? findPolyForm(name) : null, CA = W.AFK_CARD_ASCENSION, f = null, color = base && base.color;
    var cardOn = !!(CA && typeof CA.resolve === 'function' && (!T || T.enabled('card-ascension')));
    if (cardOn) { f = CA.resolve(base ? base.form : { n: name }, player); }
    if (!f && base) {
      var bf = base.form;
      if ((player.lv || 1) < (bf.lv || 0)) return { err: '等級不夠（需 Lv' + bf.lv + '）' };
      if (bf.controlOnly && !(typeof hasPolyRing === 'function' && hasPolyRing())) return { err: '要戴變形控制戒指' };
      f = bf;
    }
    if (!f) return { err: '還不能變成「' + name + '」' };
    if (typeof polyFormMatchesEquippedWeapon === 'function' && !polyFormMatchesEquippedWeapon(f)) return { err: '目前的武器不能用這個變身' };
    var st = typeof makePolyState === 'function' ? makePolyState(JSON.parse(JSON.stringify(f)), color || f.c || 'c-card-diamond') : Object.assign({ c: color || f.c }, JSON.parse(JSON.stringify(f)));
    return { st: st };
  };
  var apply = function (name) {
    var slot = target, a = allyOf(slot); target = null;
    try { closePolyModal(); } catch (e) {}
    if (!a) return false;
    var ctx = readSource(slot), r = null;
    try { r = asAlly(a, ctx, function () { return buildState(name); }); } catch (e) { r = { err: '變身資料讀取失敗' }; }
    if (!r || r.err) { sys('<span class="text-red-300">' + esc(nameOf(a)) + '：' + esc((r && r.err) || '無法變身') + '。</span>'); return false; }
    var paid = takeScroll();
    if (!paid) { sys('<span class="text-red-300">金幣不夠買變形卷軸（需 ' + scrollPrice().toLocaleString() + '）。</span>'); return false; }
    var dur = Math.max(1, Math.floor((DB.items.scroll_poly && DB.items.scroll_poly.dur) || 1800));
    a.buffs = a.buffs || {};
    a.poly = JSON.parse(JSON.stringify(r.st)); a.buffs.poly = dur; a._mercPolyAuto = true; a._mercPolyNoGoldWarned = false; a._afkPolyPick = name;
    try { if (typeof _allyLevelRecompute === 'function') _allyLevelRecompute(a); } catch (e) {}
    var wrote = false;
    if (ctx) { ctx.src.poly = JSON.parse(JSON.stringify(r.st)); ctx.src.buffs.poly = dur; ctx.src._afkPolyPick = name; wrote = writeSource(slot, ctx); }
    sys('<span class="text-emerald-300">' + esc(nameOf(a)) + ' 變身為 <span class="' + esc(r.st.c || '') + '">' + esc(r.st.n) + '</span>（花費 ' + paid + '）；到期會自動續買卷軸維持。'
      + (wrote ? '' : '（他的角色正在其他分頁開著，這次只改隊伍裡的設定）') + '</span>');
    try { saveGame(); } catch (e) {}
    try { updateUI(); } catch (e) {}
    rerender();
    return true;
  };
  var cancel = function (slot) {
    var a = allyOf(slot); if (!a) return;
    var was = a.poly && a.poly.n;
    a.poly = null; if (a.buffs) a.buffs.poly = 0; a._mercPolyAuto = false; delete a._afkPolyPick;
    try { if (typeof _allyLevelRecompute === 'function') _allyLevelRecompute(a); } catch (e) {}
    var ctx = readSource(slot);
    if (ctx) { ctx.src.poly = null; ctx.src.buffs.poly = 0; delete ctx.src._afkPolyPick; writeSource(slot, ctx); }
    sys('<span class="text-slate-300">' + esc(nameOf(a)) + ' 解除變身' + (was ? '（' + esc(was) + '）' : '') + '，不再自動續買卷軸。</span>');
    try { saveGame(); } catch (e) {}
    try { updateUI(); } catch (e) {}
    rerender();
  };

  // 選單按鈕呼叫 confirmPolySelect(TOKEN, 名稱) → 轉給隊員；其他照原本
  var oConfirm = W.confirmPolySelect;
  W.confirmPolySelect = function (uid, name) {
    if (uid === TOKEN) return apply(name);
    return oConfirm.apply(this, arguments);
  };
  try { (0, eval)('confirmPolySelect = window.confirmPolySelect'); } catch (e) {}
  var oClose = W.closePolyModal;
  if (typeof oClose === 'function') {
    W.closePolyModal = function () { var n = document.getElementById('afk-apoly-note'); if (n) n.remove(); return oClose.apply(this, arguments); };
    try { (0, eval)('closePolyModal = window.closePolyModal'); } catch (e) {}
  }

  // 11-23 Ping：幫隊員選的變身（例如聖衣）暫時不能用而被解除，或被換成別的變身 → 能用了就自動換回來（照原本到期續買的規則付一張卷軸）
  var restoreTick = function () {
    var p = P(); if (!p || !Array.isArray(p.allies)) return;
    p.allies.forEach(function (a) {
      if (!a || a._downed || !a._mercPolyAuto || !a._afkPolyPick) return;
      var pick = a._afkPolyPick; if (polyOn(a) && a.poly.n === pick) return;
      var r = null; try { r = asAlly(a, null, function () { return buildState(pick); }); } catch (e) { r = null; }
      if (!r || r.err || !r.st) return;
      var paid = polyOn(a) ? '（換回原本選的變身）' : null;
      if (!paid) { var got = takeScroll(); if (!got) return; paid = '（花費 ' + got + '）'; }
      a.buffs = a.buffs || {}; a.poly = JSON.parse(JSON.stringify(r.st)); a.buffs.poly = Math.max(Number(a.buffs.poly) || 0, Math.floor((DB.items.scroll_poly && DB.items.scroll_poly.dur) || 1800)); delete a._afkPolyLost;
      try { if (typeof _allyLevelRecompute === 'function') _allyLevelRecompute(a); } catch (e) {}
      sys('<span class="text-emerald-300">' + esc(nameOf(a)) + ' 恢復變身為 <span class="' + esc(r.st.c || '') + '">' + esc(r.st.n) + '</span>' + paid + '。</span>');
    });
  };
  setInterval(function () { try { restoreTick(); } catch (e) {} }, 30000);
  W.__afkAllyPoly = { pick: pick, cancel: cancel, apply: apply, row: rowHtml, _target: function (s) { target = s == null ? null : String(s); } };
})();

}catch(e){try{console.error("[pack] afk-allypoly.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-balance1101.js */
/* ============================================================================
 * afk-balance1101.js — 平衡調整（玩家 2026-11-01 17:27／17:36；經典模式一律不套用）
 *
 *   一、範圍魔法 3 秒冷卻（外掛開關 aoecd，預設開）：
 *       範圍魔法＝攻擊類、魔法傷害、打全體的法術（流星雨、冰雪暴、龍捲風、火風暴、雷霆風暴、極光雷電…）。
 *       施放成功後，同一個施法者 3 秒內不能再放同一招（玩家：攻擊技能、熱鍵、手動都算；傭兵：技能設定的攻擊技能）。
 *       冷卻中：玩家這次施法間隔空著（有熱鍵自動格時換別的法術）；傭兵改用普攻。
 *       迴響精通的連發、魔法精通（王族）的免費追加施放不受限，也不會讓冷卻重算。單體魔法、物理技能不受影響。
 *   一之二、粉碎能量 3 秒冷卻（玩家 2026-11-01 18:23「跟汙濁之水一樣獨立冷卻」；外掛開關 crushcd，預設開）：
 *       幻術師的「粉碎能量」放完後同一個施法者 3 秒內不能再放（跟範圍魔法同一套：玩家這次間隔空著／換熱鍵自動格，傭兵改普攻）。
 *   二、奇古獸的額外傷害不再乘魔法倍率（外掛開關 qiguflat，預設開）：
 *       原本（武器骰＋額外傷害＋魔法傷害）×魔法倍率（約 18 倍），物理用的「額外傷害」被放大十幾倍；
 *       改成（武器骰＋魔法傷害）×魔法倍率＋額外傷害，跟物理普攻一樣直接加上去。玩家與傭兵都一樣（核心補丁 79 呼叫這裡）。
 *   三、頭目的衝擊之暈必中（玩家 2026-11-01 18:23；外掛開關 bossstun，預設開）：
 *       頭目施放「衝擊之暈」（魔法型、附帶暈眩型、物理附加暈眩型都算；暗夢星迴、夢域頭目的群體衝擊之暈也算）
 *       不再看魔防、暈眩抵抗%——100% 暈眩；只有身上有「免疫暈眩」效果（裝備或遺物的免疫暈眩）才擋得住。玩家與傭兵都一樣。
 *   四、暈眩中受到的傷害 +15%（同上；外掛開關 stunvuln，預設開）：你與傭兵在暈眩狀態下受到的所有傷害 ×1.15。
 *   三、四經典模式都不套用。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) {
    T.register({ id: 'aoecd', name: '範圍魔法 3 秒冷卻', group: '遊戲玩法', seal: true,
      desc: '打全體的攻擊魔法（流星雨、冰雪暴、龍捲風…）放完後同一招 3 秒內不能再放；玩家與傭兵都套用，經典模式不套用' });
    T.register({ id: 'crushcd', name: '粉碎能量 3 秒冷卻', group: '遊戲玩法', seal: true,
      desc: '幻術師的「粉碎能量」放完後 3 秒內不能再放（獨立冷卻，跟汙濁之水一樣）；玩家與傭兵都套用，經典模式不套用' });
    T.register({ id: 'bossstun', name: '頭目的衝擊之暈必中', group: '遊戲玩法', seal: true,
      desc: '頭目的衝擊之暈不看魔防與暈眩抵抗，100% 暈眩；只有身上有免疫暈眩效果才擋得住。經典模式不套用' });
    T.register({ id: 'stunvuln', name: '暈眩中受到的傷害 +15%', group: '遊戲玩法', seal: true,
      desc: '你與傭兵在暈眩狀態下受到的傷害 +15%；經典模式不套用' });
    T.register({ id: 'qiguflat', name: '奇古獸額外傷害不乘魔法倍率', group: '遊戲玩法', seal: true,
      desc: '奇古獸普攻的「額外傷害」改成直接加上去（跟物理普攻一樣），不再跟魔法傷害一起乘魔法倍率；經典模式不套用' });
  }
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var classic = function (x) { var p = P(); return !!((x && x.classicMode) || (p && p.classicMode)); };
  var tk = function () { return (typeof state !== 'undefined' && state && Number(state.ticks)) || 0; };
  var EV = function (s) { try { return (0, eval)(s); } catch (e) { return undefined; } };

  // ── 一、範圍魔法冷卻 ──
  var AOE_CD = 30;   // 3 秒（tick＝0.1 秒）
  var aoeOn = function (x) { return (!T || T.enabled('aoecd')) && !classic(x); };
  var isAoe = function (sk) { return !!(sk && sk.type === 'atk' && sk.dmgType === 'magic' && sk.target === 'all'); };
  var CRUSH = 'sk_illu_crush';
  var isCrush = function (sk) { return !!(sk && DB.skills[CRUSH] === sk); };
  // 這一招對這個施法者有沒有 3 秒冷卻（範圍魔法看 aoecd、粉碎能量看 crushcd；經典模式都沒有）
  var cdOn = function (sk, x) {
    if (classic(x)) return false;
    if (isAoe(sk)) return !T || T.enabled('aoecd');
    if (isCrush(sk)) return !T || T.enabled('crushcd');
    return false;
  };
  var cds = new WeakMap();   // 施法者 → { 技能 id: 冷卻到期 tick }
  var mapOf = function (x) { var m = cds.get(x); if (!m) { m = Object.create(null); cds.set(x, m); } return m; };
  // 冷卻長度：範圍魔法在隱藏規則開著時是 3.5 秒（afk-hidden 的 __afkHiddenAoeCd），其餘 3 秒
  var cdLen = function (sk, x) { var h = W.__afkHiddenAoeCd, v = 0; try { v = typeof h === 'function' ? Number(h(sk, x)) || 0 : 0; } catch (e) {} return v > 0 ? v : AOE_CD; };
  var left = function (x, sid) {
    if (!x || !sid) return 0;
    var m = cds.get(x); if (!m || !m[sid]) return 0;
    var l = m[sid] - tk(); if (l > cdLen(DB.skills[sid], x) || l <= 0) { delete m[sid]; return 0; }   // 讀檔後 tick 重算：超過冷卻長度的視為過期
    return l;
  };
  // 這一次免冷卻（背神者本人、聖紋 E 回響 10%…；afk-arts、afk-sigil 掛在 __afkAoeCdFree）
  var lastFree = { x: null, sk: null, t: -1 };   // 最近一次免冷卻（熱鍵自動格讀這個，不再擲一次骰子）
  var cdFree = function (sk, x) { var f = W.__afkAoeCdFree, r = false; if (!isAoe(sk) || typeof f !== 'function') return false; try { r = !!f(sk, x); } catch (e) { r = false; } if (r) { lastFree.x = x; lastFree.sk = sk; lastFree.t = tk(); } return r; };
  var freeNow = function (x, sid) { return !!(sid && lastFree.x === x && lastFree.sk === DB.skills[sid] && lastFree.t === tk()); };
  var mark = function (x, sid) { if (x && sid) mapOf(x)[sid] = tk() + cdLen(DB.skills[sid], x); };

  // 玩家：castSkill
  if (typeof W.castSkill === 'function') {
    var oCast = W.castSkill;
    W.castSkill = function (skId) {
      var sk = DB.skills[skId], p = P();
      if (!p || !cdOn(sk, p)) return oCast.apply(this, arguments);
      var free = !!(EV('typeof _royalFreeCast !== "undefined" && _royalFreeCast') || EV('typeof _echoFree !== "undefined" && _echoFree'));
      if (!free && left(p, skId) > 0) return false;
      var r = oCast.apply(this, arguments);
      if (r && !free && !cdFree(sk, p)) mark(p, skId);
      return r;
    };
    try { (0, eval)('castSkill = window.castSkill'); } catch (e) {}
  }
  // 傭兵：技能回合的閘門
  if (typeof W.allyActWithSkillGate === 'function') {
    var oGate = W.allyActWithSkillGate;
    W.allyActWithSkillGate = function (ally, actFn) {
      var sid = ally && ally._atkSkill, sk = sid && DB.skills[sid];
      if (!cdOn(sk, ally)) return oGate.apply(this, arguments);
      if (left(ally, sid) > 0) {   // 冷卻中：這一回合普攻
        ally._atkSkill = '';
        try { return oGate.call(this, ally, actFn); } finally { ally._atkSkill = sid; }
      }
      var r = oGate.apply(this, arguments);
      if (r === true && !cdFree(sk, ally)) mark(ally, sid);
      return r;
    };
    try { (0, eval)('allyActWithSkillGate = window.allyActWithSkillGate'); } catch (e) {}
  }

  // ── 二、奇古獸額外傷害 ──
  var qOn = function (x) { return (!T || T.enabled('qiguflat')) && !classic(x); };
  W.__afkQiguFlat = function (raw, actor, wpn, target, ele) {
    try {
      if (!actor || !qOn(actor)) return raw;
      var d = actor.d || {}, ex = Math.max(0, Number(d.extraDmg) || 0); if (!ex) return raw;
      var B = W.AFK_RELIC_WEAPON_BRIDGE;
      var coef = B ? B.qiguCoef(actor, wpn, target, ele) : weaponMagicDamageCoef(d, wpn, target, ele);
      if (!(coef > 0)) return raw;
      return Math.max(0, raw - ex * coef + ex);
    } catch (e) { return raw; }
  };


  // ── 三、頭目的衝擊之暈必中 ──
  var SHOCK = '衝擊之暈';
  var shockOn = function (mob) { var p = P(); return !!(mob && mob.boss && p && !p.classicMode && (!T || T.enabled('bossstun'))); };
  var SLOTS = function () { return (typeof WEIGHT_COUNT_SLOTS !== 'undefined' && WEIGHT_COUNT_SLOTS) || ['wpn', 'offwpn', 'shield', 'helm', 'armor', 'shin', 'tshirt', 'cloak', 'gloves', 'boots', 'amulet', 'ear1', 'ear2', 'ring1', 'ring2', 'ring3', 'ring4', 'belt', 'eye', 'pet', 'doll']; };
  // 免疫暈眩：單件裝備就「免疫暈眩」（immStun，或單件暈眩抵抗 100%＝混沌頭盔、死亡之盾），或已經算進能力值的免疫（d.immStun）。
  //   多件抵抗加起來到 100% 不算免疫。遺物、技藝等的免疫暈眩由遺物防禦橋接在寫入暈眩時照樣擋下。
  var stunImmune = function (who) {
    if (!who) return false;
    try { if (W.__afkAbnForce && W.__afkAbnForce.scope()) return false; } catch (e) {}   // 次元裂縫／GD：強制異常（afk-abnforce），免疫不算
    if (who.immStun || (who.d && who.d.immStun)) return true;
    var eq = who.eq || {}, ks = SLOTS();
    for (var i = 0; i < ks.length; i++) { var e = eq[ks[i]], dd = e && DB.items[e.id]; if (dd && (dd.immStun || (Number(dd.stunResist) || 0) >= 100)) return true; }
    return false;
  };
  var shockDepth = 0;
  var inShock = function (fn) { shockDepth++; try { return fn(); } finally { shockDepth--; } };
  var BIG = 1e7;
  var boosted = function (sk) {   // 機率拉滿：(pbase − 魔防)/2 遠大於 100
    var c = {}; for (var k in sk) c[k] = sk[k];
    if (c.type === 'stun') c.pbase = BIG;
    if (c.sec && c.sec.type === 'stun') { var s2 = {}; for (var j in c.sec) s2[j] = c.sec[j]; s2.pbase = BIG; c.sec = s2; }
    return c;
  };
  var isShock = function (sk) { return !!(sk && sk.skn === SHOCK && (sk.type === 'stun' || (sk.sec && sk.sec.type === 'stun'))); };
  // 抵抗判定：衝擊之暈期間只看免疫
  if (typeof W.playerStatusResisted === 'function') {
    var oPSR = W.playerStatusResisted;
    W.playerStatusResisted = function (kind) { if (shockDepth > 0 && kind === 'stun') return stunImmune(P()); return oPSR.apply(this, arguments); };
    try { (0, eval)('playerStatusResisted = window.playerStatusResisted'); } catch (e) {}
  }
  if (typeof W.allyStatusResisted === 'function') {
    var oASR = W.allyStatusResisted;
    W.allyStatusResisted = function (ally, kind) { if (shockDepth > 0 && kind === 'stun') return stunImmune(ally); return oASR.apply(this, arguments); };
    try { (0, eval)('allyStatusResisted = window.allyStatusResisted'); } catch (e) {}
  }
  // 傭兵主要暈眩那條原本不看抵抗：免疫的直接擋下
  var wrapMagic = function (name, allyArg) {
    if (typeof W[name] !== 'function') return;
    var o = W[name];
    W[name] = function (mob, sk) {
      if (!isShock(sk) || !shockOn(mob)) return o.apply(this, arguments);
      var who = allyArg ? arguments[2] : P(), args = Array.prototype.slice.call(arguments);
      if (sk.type === 'stun' && stunImmune(who)) {
        try { if (typeof logCombat === 'function') logCombat('<span class="text-sky-300 font-bold">' + (allyArg ? ((who && who._allyName) || '傭兵') + ' 免疫' : '你免疫了') + '暈眩！</span>', 'magic'); } catch (e) {}
        return;
      }
      args[1] = boosted(sk);
      var self = this;
      return inShock(function () { return o.apply(self, args); });
    };
    try { (0, eval)(name + ' = window.' + name); } catch (e) {}
  };
  wrapMagic('applyMobMagic', false);
  wrapMagic('applyMobMagicToAlly', true);
  // 物理附加暈眩（衝擊之暈的「命中後機率暈眩」）：頭目的改成必中
  if (typeof W.enemyPhysicalAttack === 'function') {
    var oEPA = W.enemyPhysicalAttack;
    W.enemyPhysicalAttack = function (mob, idx, stunChance) {
      if (!(stunChance > 0) || !shockOn(mob)) return oEPA.apply(this, arguments);
      var args = Array.prototype.slice.call(arguments); args[2] = 1000;
      var self = this;
      return inShock(function () { return oEPA.apply(self, args); });
    };
    try { (0, eval)('enemyPhysicalAttack = window.enemyPhysicalAttack'); } catch (e) {}
  }
  // 給其他外掛（夢域頭目的群體衝擊之暈）：回傳「這個人擋不擋得住」；規則沒開回傳 null＝照原本判定
  W.__afkShockResist = function (who, mob) { return shockOn(mob) ? stunImmune(who) : null; };

  // ── 四、暈眩中受到的傷害 +15% ──
  var VULN = 1.15;
  var stunned = function (ent) { var st = ent && (ent.statuses || ent._statuses); return !!(st && st.stun > 0); };
  (W.__afkTakenMods = W.__afkTakenMods || []).push(function (ent) {
    var p = P(); if (!p || p.classicMode || (T && !T.enabled('stunvuln'))) return 1;
    if (!(ent === p || (p.allies || []).indexOf(ent) >= 0)) return 1;
    return stunned(ent) ? VULN : 1;
  });

  W.__afkBalance1101 = { AOE_CD: AOE_CD, cdLen: cdLen, isAoe: isAoe, isCrush: isCrush, cdOn: cdOn, aoeLeft: left, aoeOn: aoeOn, freeNow: freeNow, qOn: qOn, stunImmune: stunImmune, shockOn: shockOn, VULN: VULN };
})();

}catch(e){try{console.error("[pack] afk-balance1101.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-autosupply.js */
/* ============================================================================
 * afk-autosupply.js — 自動喝／自動買：三段加速藥水、增益料理（玩家 2026-11-01 18:23；外掛開關 autosupply，預設開）
 *
 *   技能設定分頁的藥水區（自我加速藥水、變形卷軸、魔法屏障卷軸…那一塊）多兩個勾選，跟原本的勾選一樣「自動使用＝自動購買」：
 *   ‧三段加速藥水：身上沒有三段加速時，喝背包裡的三段加速藥水（洛依賣的那幾種）；背包沒有就自動買一瓶再喝。
 *     買的時候挑洛依貨架上「持續最久、同持續時間最便宜」的那一種；價格照洛依的售價（金幣）。
 *   ‧增益料理：身上沒有那一盤料理的增益時吃一盤；背包沒有就自動買一盤再吃。可選「全部營養料理」或指定一種
 *     （營養料理各盤可以疊加，所以「全部」＝每一種都維持著）。
 *   ‧時空裂痕加速藥水（1～3 段）、時空裂痕魔力藥水（2026-11-03 23:11，預設不勾）：帶出裂痕的那幾瓶，一般地圖上沒有效果時自動喝，
 *     每次照 afk-riftsupply 的帶出規則收龍鑽（__afkDiaCost）；不夠就安靜跳過。裂痕裡照舊由 afk-riftsupply 自動喝。只有 riftout 開著才顯示。
 *     11-19（Ping）：背包沒有就自動買——裂痕內花戰勳（補給原價）、一般地圖每瓶 50 龍鑽（魔力 30），只扣龍鑽。
 *   設定每個角色各自記住（player._afkAutoSupply）。經典模式不顯示、不動作。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'autosupply', name: '自動喝三段加速藥水、增益料理', group: '遊戲玩法', seal: true,
    desc: '技能設定的藥水區多兩個勾選：三段加速藥水、增益料理；身上沒有效果時自動使用，背包沒有就自動向洛依的價格買一份' });
  var on = function () { return !T || T.enabled('autosupply'); };
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var A = function () { return W.AFK_TTMI_ITEMS || null; };
  var esc = function (x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  var cfg = function (p) { p = p || P(); if (!p) return { haste3: false, food: false, foodSel: 'all' }; var c = p._afkAutoSupply; if (!c || typeof c !== 'object') c = p._afkAutoSupply = { haste3: false, food: false, foodSel: 'all' }; return c; };
  var stock = function () { var a = A(); try { var s = a && a.shopStock ? a.shopStock() : []; return (Array.isArray(s) ? s : Object.keys(s || {})).map(function (x) { return typeof x === 'string' ? x : (x && x.id); }).filter(Boolean); } catch (e) { return []; } };
  var isH3 = function (d) { return !!(d && !d.ttmiRiftOnly && !d.gmOnly && (d.ttmiAction === 'thirdHaste' || (d.ttmiHaste || []).some(function (h) { return h && h.stage === 3 && !h.moveOnly; }))); };
  var FOOD_PREFIX = 'ttmi_mix_food_';
  var isFood = function (id) { var d = DB.items[id]; return !!(d && id.indexOf(FOOD_PREFIX) === 0 && d.ttmiBuffFamily === 'food' && !d.ttmiRiftOnly); };
  var priceOf = function (id) { var a = A(); try { var v = a && a.price ? Number(a.price(id)) : 0; return Number.isFinite(v) && v > 0 ? Math.ceil(v) : 0; } catch (e) { return 0; } };
  var bestH3 = function () {
    var ids = stock().filter(function (id) { return isH3(DB.items[id]) && priceOf(id) > 0 && !(A().priceDia && A().priceDia(id)); });
    ids.sort(function (a, b) { return ((DB.items[b].dur || 0) - (DB.items[a].dur || 0)) || (priceOf(a) - priceOf(b)) || (a < b ? -1 : 1); });
    return ids[0] || null;
  };
  var foods = function () { return stock().filter(isFood); };
  var invOf = function (pred) { var p = P(); return (p.inv || []).find(function (i) { return i && pred(i.id); }) || null; };
  var potBlocked = function () { try { return typeof pvpArenaPotionBlocked === 'function' && pvpArenaPotionBlocked(); } catch (e) { return false; } };
  var stats = { used: 0, bought: 0, gold: 0 };

  // 用一份：背包有就用，沒有就買一份再用；buyId＝要買的那一種
  var supply = function (pred, buyId) {
    var p = P(), it = invOf(pred);
    if (!it && buyId) {
      var cost = priceOf(buyId);
      if (!cost || (p.gold || 0) < cost) return false;
      p.gold -= cost; stats.gold += cost; stats.bought++;
      try { gainItem(buyId, 1, true, true); } catch (e) { p.gold += cost; return false; }
      try { if (typeof logSys === 'function' && !(state && state.ff)) logSys('自動花費 ' + cost.toLocaleString() + ' 金幣購買了 1 份' + esc(DB.items[buyId].n) + '。'); } catch (e) {}
      it = invOf(function (id) { return id === buyId; });
    }
    if (!it) return false;
    try { useItem(it.uid, true); stats.used++; return true; } catch (e) { return false; }
  };
  var buffLeft = function (k) { var p = P(); return Number(p && p.buffs && p.buffs[k]) || 0; };

  var step = function () {
    var p = P(); if (!p || !on() || p.classicMode || p.dead || !A() || potBlocked()) return;
    var c = cfg(p);
    if (c.haste3 && buffLeft('ttmi_haste3') <= 0) supply(function (id) { return isH3(DB.items[id]); }, bestH3());
    riftOut(p, c);
    if (c.food) {
      var list = foods(), want = c.foodSel && c.foodSel !== 'all' ? [c.foodSel] : list;
      want.forEach(function (id) { if (!isFood(id) || buffLeft('ttmi_food:' + id) > 0) return; supply(function (x) { return x === id; }, list.indexOf(id) >= 0 ? id : null); });
    }
  };

  // ── 帶出裂痕的加速／魔力藥水（玩家 2026-11-03 23:11）：一般地圖上沒有效果時自動喝背包裡的，每次照 riftout 收龍鑽；龍鑽不夠就安靜跳過 ──
  //   裂痕裡照舊由 afk-riftsupply 自己自動喝；這裡只管裂痕外。不會自動買（裂痕補給只能在裂痕裡用戰勳換）。
  var RS = function () { return W.__afkRiftSupply || null; };
  var riftOutOk = function () { var r = RS(); try { return !!(r && r.outOn && r.outOn()); } catch (e) { return false; } };
  // 11-19（Ping 04:18、04:30）：背包沒有就自動買——裂痕裡用戰勳（照補給原價），一般地圖用龍鑽（每瓶 OUT_BUY，只扣龍鑽；喝的時候另照 riftout 收費）
  var OUT_BUY = { h1: 50, h2: 50, h3: 50, blue: 30 };
  var credits = function () { var A0 = A(), cid = null; try { cid = A0 && A0.resolve ? A0.resolve(12039) : null; } catch (e) {} if (!cid) return { id: null, n: 0 }; var p = P(); return { id: cid, n: (p.inv || []).reduce(function (s, it) { return s + (it && it.id === cid && !it.lock ? Math.max(0, Number(it.cnt) || 1) : 0); }, 0) }; };
  var diaHave = function () { try { return Math.max(0, Math.floor(Number(W.pandoraGetSharedDiamonds()) || 0)); } catch (e) { return 0; } };
  var riftRetry = { p: null };   // 測試對話 11-19：這一次沒喝成／沒買成 → 5 拍後再試，不每一拍都掃整個背包
  var riftOut = function (p, c) {
    var r = RS(); if (!r || !(c.riftHaste || c.riftBlue) || !riftOutOk()) return;
    var A0 = A(), inR = false; try { inR = !!(A0 && A0.inRift && A0.inRift()); } catch (e) {}
    var ids = r.ids(), DC = W.__afkDiaCost;
    var ks = (c.riftHaste ? ['h1', 'h2', 'h3'] : []).concat(c.riftBlue ? ['blue'] : []);
    ks.forEach(function (k) {
      if ((Number(p.buffs && p.buffs[r.BUFF[k]]) || 0) > 0) return;
      var tk = (typeof state !== 'undefined' && state) ? Number(state.ticks) || 0 : 0;
      if (riftRetry.p === p && riftRetry[k] > tk && riftRetry[k] - tk <= 5) return;
      riftRetry.p = p; riftRetry[k] = tk + 5;
      var it = (p.inv || []).find(function (x) { return x && x.id === ids[k] && !x.lock && (Number(x.cnt) || 1) > 0; }) || null;
      if (!it) {
        var d = DB.items[ids[k]]; if (!d) return;
        if (inR) {   // 裂痕裡：戰勳買 1 瓶（afk-riftsupply 會在同一輪自動喝）
          var cr = credits(), cost = Number(d.ttmiCost) || 0;
          if (!cost || cr.n < cost || !A0.riftBuy) return;
          try { if (A0.riftBuy(ids[k], 1)) { stats.bought++; riftRetry[k] = 0; if (typeof logSys === 'function' && !(state && state.ff)) logSys('自動花費 ' + cost + ' 戰勳兌換了 1 瓶' + esc(d.n) + '。'); } } catch (e) {}
          return;
        }
        var price = OUT_BUY[k], fee = r.OUT_FEE || 10;
        try { if (DC && DC.check(fee)) return; } catch (e) { return; }
        if (diaHave() < price + fee) return;   // 買完還要付得起喝的費用
        var res = null; try { res = W.pandoraAdjustSharedDiamonds(-price) || {}; } catch (e) { res = {}; }
        if (!res.ok) return;
        try { gainItem(ids[k], 1, true, true); } catch (e) { try { W.pandoraAdjustSharedDiamonds(price); } catch (e2) {} return; }
        stats.bought++;
        try { if (typeof logSys === 'function' && !(state && state.ff)) logSys('自動花費 ' + price + ' 龍之鑽石購買了 1 瓶' + esc(d.n) + '。'); } catch (e) {}
        it = (p.inv || []).find(function (x) { return x && x.id === ids[k] && !x.lock; }) || null;
        if (!it) return;
      }
      if (inR) return;   // 裂痕裡的喝由 afk-riftsupply 處理
      try { if (DC && DC.check(r.OUT_FEE)) return; } catch (e) { return; }   // 龍鑽／金幣不夠：安靜跳過
      try { if (r.use(it, true) === true) { stats.used++; riftRetry[k] = 0; } } catch (e) {}
    });
  };

  // ── 設定介面：藥水區（弓箭自動購買那一列的上面）──
  var ui = function () {
    var p = P(), arrow = document.getElementById('set-auto-buy-arrow'), box = arrow && arrow.closest('label') && arrow.closest('label').parentElement;
    var old = document.getElementById('afk-autosupply-rows');
    if (!box || !p || !on() || p.classicMode) { if (old) old.style.display = 'none'; return; }
    if (!old) {
      old = document.createElement('div'); old.id = 'afk-autosupply-rows'; old.className = 'col-span-2 grid grid-cols-2 gap-x-3 gap-y-1.5 items-center';
      old.innerHTML = '<label class="cursor-pointer flex items-center gap-2"><input type="checkbox" id="set-afk-haste3" class="w-4 h-4"> <span class="text-emerald-300">三段加速藥水</span></label>'
        + '<label class="cursor-pointer flex items-center gap-2"><input type="checkbox" id="set-afk-food" class="w-4 h-4"> <span class="text-orange-200">增益料理</span></label>'
        + '<label class="cursor-pointer flex items-center gap-2" id="afk-rift-haste-row"><input type="checkbox" id="set-afk-rift-haste" class="w-4 h-4"> <span class="text-violet-300" id="afk-rift-haste-lb">時空裂痕加速藥水</span></label>'
        + '<label class="cursor-pointer flex items-center gap-2" id="afk-rift-blue-row"><input type="checkbox" id="set-afk-rift-blue" class="w-4 h-4"> <span class="text-violet-300" id="afk-rift-blue-lb">時空裂痕魔力藥水</span></label>'
        + '<div id="afk-food-sel-row" class="col-span-2 flex items-center gap-2 text-xs text-slate-400"><span>料理</span><select id="set-afk-food-sel" class="flex-1 bg-slate-900 border text-orange-200 px-2 py-1 rounded text-xs"></select></div>';
      box.insertBefore(old, arrow.closest('label'));
      old.addEventListener('change', function (ev) {
        var c = cfg(); if (!c) return;
        if (ev.target.id === 'set-afk-haste3') c.haste3 = !!ev.target.checked;
        if (ev.target.id === 'set-afk-food') c.food = !!ev.target.checked;
        if (ev.target.id === 'set-afk-food-sel') c.foodSel = ev.target.value || 'all';
        if (ev.target.id === 'set-afk-rift-haste') c.riftHaste = !!ev.target.checked;
        if (ev.target.id === 'set-afk-rift-blue') c.riftBlue = !!ev.target.checked;
        sync(); try { if (typeof saveGame === 'function') saveGame(); } catch (e) {}
      });
    }
    old.style.display = '';
    sync();
  };
  var lastSel = null;   // 11-21：洛依沒賣料理時清單是空字串，原本跟初值相同＝選單一直空白
  var sync = function () {
    var p = P(); if (!p) return; var c = cfg(p);
    var h = document.getElementById('set-afk-haste3'), f = document.getElementById('set-afk-food'), s = document.getElementById('set-afk-food-sel'), row = document.getElementById('afk-food-sel-row');
    if (h) h.checked = !!c.haste3; if (f) f.checked = !!c.food;
    if (s) {
      var list = foods(), key = list.join(',');
      if (key !== lastSel) { lastSel = key; s.innerHTML = '<option value="all">全部營養料理（各盤疊加）</option>' + list.map(function (id) { return '<option value="' + esc(id) + '">' + esc(DB.items[id].n) + '（' + priceOf(id).toLocaleString() + ' 金幣）</option>'; }).join(''); }
      s.value = (c.foodSel && list.indexOf(c.foodSel) >= 0) ? c.foodSel : 'all';
    }
    if (row) row.style.display = c.food ? '' : 'none';
    var rok = riftOutOk(), fee = (RS() && RS().OUT_FEE) || 10;
    [['afk-rift-haste', 'riftHaste', '時空裂痕加速藥水（1～3 段）'], ['afk-rift-blue', 'riftBlue', '時空裂痕魔力藥水']].forEach(function (x) {
      var r0 = document.getElementById(x[0] + '-row'), cb = document.getElementById('set-' + x[0]), lb = document.getElementById(x[0] + '-lb');
      if (r0) { r0.style.display = rok ? '' : 'none'; r0.title = '沒有效果時自動喝；背包沒有就自動買（裂痕內花戰勳、一般地圖花龍鑽），不夠就不買不喝'; }
      if (cb) cb.checked = !!c[x[1]];
      if (lb) {
        var bp = x[1] === 'riftBlue' ? OUT_BUY.blue : OUT_BUY.h1, cc = (RS() && DB.items[RS().ids()[x[1] === 'riftBlue' ? 'blue' : 'h1']] || {}).ttmiCost || 0;
        var t = x[2] + '<br><small class="text-slate-400">沒有就自動買：裂痕內 ' + cc + ' 戰勳／瓶、一般地圖 ' + bp + ' 龍鑽／瓶；一般地圖每次喝另付 ' + fee + ' 龍鑽＋' + (fee * 10) + ' 萬金幣</small>';
        if (lb.innerHTML !== t) lb.innerHTML = t;
      }
    });
    var hl = h && h.closest('label'); if (hl) { var b = bestH3(); hl.title = b ? '沒有三段加速時自動喝；背包沒有就買「' + DB.items[b].n + '」（' + priceOf(b).toLocaleString() + ' 金幣）' : '洛依沒有賣三段加速藥水'; }
  };

  var lastP = null;
  if (typeof W.autoActions === 'function') {
    var oAA = W.autoActions;
    W.autoActions = function () {
      var r = oAA.apply(this, arguments);
      try { var p = P(); if (p !== lastP) { lastP = p; ui(); } step(); } catch (e) { console.warn('[AFK-autosupply]', e); }
      return r;
    };
    try { (0, eval)('autoActions = window.autoActions'); } catch (e) {}
  }
  ['loadGame', 'renderTabs'].forEach(function (fn) {
    var o = W[fn]; if (typeof o !== 'function') return;
    W[fn] = function () { var r = o.apply(this, arguments); try { if (fn === 'loadGame' || !document.getElementById('afk-autosupply-rows')) ui(); } catch (e) {} return r; };
    try { (0, eval)(fn + ' = window.' + fn); } catch (e) {}
  });
  setTimeout(function () { try { ui(); } catch (e) {} }, 0);

  W.__afkAutoSupply = { OUT_BUY: OUT_BUY, step: step, riftOut: riftOut, ui: ui, sync: sync, cfg: cfg, bestH3: bestH3, foods: foods, stats: stats, isH3: isH3 };
})();

}catch(e){try{console.error("[pack] afk-autosupply.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-riftsupply.js */
/* ============================================================================
 * afk-riftsupply.js — 裂痕補給大幅增強（玩家 2026-11-01 23:44；外掛開關 riftsupply，預設開；經典模式不套用）
 *
 *   時空裂痕的「裂痕專用」補給（用裂痕戰勳換）：
 *   ‧1／2／3 段加速藥水（裂痕專用）、魔力藥水（裂痕專用）：效果是一般版的 2 倍，而且跟一般版分開算、可以疊加。
 *       1 段：攻擊與移動速度 +66%（一般加速 +33%）　2 段：攻擊速度 +66%（一般勇敢藥水 +33%）
 *       3 段：攻擊、移動與施法速度 +30%（一般三段加速 +15%）　魔力藥水：MP 自然恢復量 +50%（2026-11-03 23:44 改；一般魔力藥水另外照算）
 *   ‧治癒藥水（裂痕專用，1 戰勳）：恢復 5,000 HP，15 秒冷卻。
 *   ‧瞬間治癒藥水（裂痕專用，5 戰勳）：恢復最大 HP 30%，自己的 10 秒冷卻（2026-11-03 21:57 改；原本 5,000 HP、跟治癒藥水共用冷卻）。
 *   ‧魔力恢復劑（裂痕專用）：恢復 200 MP。
 *   ‧解毒藥水（裂痕專用）：清除身上所有負面狀態，並在 5 秒內免疫負面狀態。
 *   ‧治癒、魔力恢復劑、解毒各 15 秒冷卻，都不佔一般藥水的冷卻。
 *   ‧2026-11-03 新增（本檔自己定義物品 afk_rift_calm／afk_rift_bone，經 AFK_TTMI_ITEMS.addRift 放進裂痕補給清單、離場清掉）：
 *       暴走抑制劑（20 戰勳）：時空暴走「每 10 秒再 +5%」的層數歸零（從現在重新起算，仍從 5% 起跳；afk-rift2 calm），60 秒冷卻；
 *         沒有頭目在暴走時不能用（不會白白消耗）。
 *       骸之護符（15 戰勳）：60 秒內你與傭兵受到的真實傷害 −20%（包 __afkTrueCut：時空暴走、裂痕崩塌、王登場衝擊、王的殘響…）；
 *         效果中不能再用。
 *   ‧自動使用：HP 低於「藥水」設定時先喝瞬間治癒藥水、還是太低再喝治癒藥水（兩個冷卻各算）；
 *       時空暴走疊到 2 層以上（每秒 15% 以上）喝暴走抑制劑；有時空暴走或裂痕崩塌時、護符沒效果就戴骸之護符。
 *   ‧裂痕裡身上有這些藥水時自動使用：HP 低於「藥水」設定的百分比喝治癒藥水、MP 低於 30% 喝魔力恢復劑、
 *     被暈眩／冰凍／石化／麻痺／沉睡／沉默／魔法封印時喝解毒藥水；加速與魔力藥水沒有效果時自動喝。
 *   離開裂痕時這些效果一起消失（補給本身原本就會消失）。
 *   2026-11-03（子開關 riftout）：1／2／3 段加速藥水與魔力藥水（裂痕專用）離開裂痕不會消失，在一般地圖也能用，
 *     每用一次收龍之鑽石 10（＋等比例金幣，afk-diacost）；效果照裂痕裡（一般版的 2 倍、可疊加）。不會自動喝。
 *     在一般地圖喝的效果，進出裂痕都不會被清掉；在裂痕裡喝的，離開時照舊清掉。其他裂痕補給照舊只能在裂痕裡用、離場消失。
 *   2026-11-04 03:14（玩家）：加速與魔力藥水（裂痕專用）的效果也套到傭兵身上——只在之後的「次元裂縫」難度裡。
 *     那個難度還沒做：判斷集中在 window.__afkDimRiftOn()（先回 false），做好時改成真正的判斷就會生效；玩家看不到任何文字。
 *     傭兵重算能力時（_recomputingAlly）讀隊長身上的裂痕藥水效果；隊長的效果變了就重算全部傭兵。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'riftsupply', name: '裂痕補給增強', group: '遊戲玩法', seal: true,
    desc: '裂痕專用的加速藥水效果 2 倍、魔力藥水 MP 自然恢復 +50%，都可跟一般版疊加；治癒藥水恢復 5000 HP、瞬間治癒藥水恢復 30% HP、魔力恢復劑 200 MP、解毒藥水清除所有負面狀態並免疫 5 秒；新增暴走抑制劑、骸之護符；裂痕裡自動使用' });
  if (T && T.register) T.register({ id: 'riftout', name: '裂痕加速與魔力藥水帶出裂痕', group: '遊戲玩法', parent: 'riftsupply', seal: true,
    desc: '裂痕專用的 1／2／3 段加速藥水與魔力藥水離開裂痕不會消失，在一般地圖每用一次收龍之鑽石 10' });
  var on = function () { return !T || (T.enabled('riftsupply') && T.enabled('ttmi-items')); };
  var outOn = function () { var p = P(); return !!(p && !p.classicMode && on() && (!T || T.enabled('riftout'))); };
  var OUT = { h1: 1, h2: 1, h3: 1, blue: 1 }, OUT_FEE = 10;   // 古物與材料工坊關掉時補給本身也停用
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var A = function () { return W.AFK_TTMI_ITEMS || null; };
  var R = function (sid) { var a = A(); try { return a && a.resolve ? a.resolve(sid) : null; } catch (e) { return null; } };
  var inRift = function () { var a = A(); try { return !!(a && a.inRift && a.inRift()); } catch (e) { return false; } };
  var tk = function () { return (typeof state !== 'undefined' && state && Number(state.ticks)) || 0; };
  var say = function (h, silent) { try { if (!silent && typeof logSys === 'function' && !(state && state.ff)) logSys(h); } catch (e) {} };
  var active = function (p) { p = p || P(); return !!(p && on() && !p.classicMode && inRift()); };

  var HEAL = 5000, HEAL2_PCT = 0.30, MPV = 200, CD = 150, IMMUNE = 50;   // CD／免疫以 tick 計（0.1 秒）
  var CDS = { heal: 150, heal2: 100, mp: 150, anti: 150, calm: 600 };
  var BONE_SEC = 60, BONE_CUT = 0.20, CALM_STACKS = 2;
  var BUFF = { h1: 'afk_rift_h1', h2: 'afk_rift_h2', h3: 'afk_rift_h3', blue: 'afk_rift_blue', bone: 'afk_rift_bone' };
  var BLUE_K = 1.5;
  var K1 = 1 + 0.33 * 2, K2 = 1 + 0.33 * 2, K3 = 1 + 0.15 * 2;
  var NAMES = {}; NAMES[BUFF.h1] = '裂痕加速（1 段×2）'; NAMES[BUFF.h2] = '裂痕加速（2 段×2）'; NAMES[BUFF.h3] = '裂痕加速（3 段×2）'; NAMES[BUFF.blue] = '裂痕魔力（+50%）'; NAMES[BUFF.bone] = '骸之護符';
  if (typeof BUFF_NAMES !== 'undefined') Object.keys(NAMES).forEach(function (k) { BUFF_NAMES[k] = NAMES[k]; });
  // ── 新的裂痕補給（2026-11-03）：暴走抑制劑、骸之護符 ──
  var CALM_ID = 'afk_rift_calm', BONE_ID = 'afk_rift_bone';
  (function defineNew() {
    if (typeof DB === 'undefined' || !DB.items) return;
    var img = function (sid, fb) { var id = R(sid), d = id && DB.items[id]; return (d && d.img) || fb || ''; };
    var amulet = ''; try { var k = Object.keys(DB.items).find(function (id) { var d = DB.items[id]; return d && d.img && /護符/.test(d.n || '') && d.type === 'acc'; }); amulet = k ? DB.items[k].img : ''; } catch (e) {}
    var lim = ' 僅限時空裂痕內使用，離場後消失。';
    if (!DB.items[CALM_ID]) DB.items[CALM_ID] = { n: '暴走抑制劑（裂痕專用）', type: 'misc', req: 'all', gachaWeight: 0, p: 0, ttmiRiftOnly: true, noTrade: true, eff: 'ttmi_item', c: 'text-violet-300', img: img(12038),
      d: '把頭目時空暴走越疊越重的部分歸零（從每秒 5% 重新算起）。冷卻 60 秒；沒有頭目在暴走時用不了。' + lim };
    if (!DB.items[BONE_ID]) DB.items[BONE_ID] = { n: '骸之護符（裂痕專用）', type: 'misc', req: 'all', gachaWeight: 0, p: 0, ttmiRiftOnly: true, noTrade: true, eff: 'ttmi_item', c: 'text-violet-300', img: amulet || img(12035),
      d: '60 秒內，你與傭兵受到的真實傷害（時空暴走、裂痕崩塌等）−20%。效果還在時不能再用。' + lim };
    if (on()) { DB.items[CALM_ID].ttmiCost = 20; DB.items[BONE_ID].ttmiCost = 15; }
    var a = A(); if (a && typeof a.addRift === 'function') { a.addRift(CALM_ID); a.addRift(BONE_ID); }
  })();
  // 物品 id：用透視鏡編號換成本作 id（afk-ttmi-items 的 resolve）
  var ID = {};
  var ids = function () {
    if (ID.ok) return ID;
    var m = { heal1: 12029, heal2: 12030, h1: 12031, h2: 12032, h3: 12033, blue: 12034, mp: 12035, anti: 12038 };
    Object.keys(m).forEach(function (k) { ID[k] = R(m[k]); });
    ID.calm = CALM_ID; ID.bone = BONE_ID;
    ID.ok = !!ID.heal1; return ID;
  };
  var kindOf = function (id) { var I = ids(); for (var k in I) if (k !== 'ok' && I[k] === id) return k; return null; };

  // 冷卻：p._afkRiftCd = { heal: 到期 tick, mp: …, anti: … }
  var cdOf = function (k) { return CDS[k] || CD; };
  var cdLeft = function (p, k) { var c = p._afkRiftCd || {}; var v = (c[k] || 0) - tk(); if (v > cdOf(k)) { c[k] = 0; return 0; } return Math.max(0, v); };
  var setCd = function (p, k) { (p._afkRiftCd = p._afkRiftCd || {})[k] = tk() + cdOf(k); };
  var DEBUFF = ['stun', 'freeze', 'stone', 'paralyze', 'sleep', 'silence', 'magicseal', 'poison', 'venom', 'deadlyPoison', 'poisonDmg', 'poisonTick', 'poisonStacks',
    'burn', 'burnStacks', 'scald', 'evilAura', 'weaken', 'disease', 'blind', 'potionFrost', 'foulWater', 'slow', 'slowAtk', 'bind', 'bleed', 'bleedStacks', 'curse', 'fear', 'confuse', 'mrDown', 'acDown'];
  var HARD = ['stun', 'freeze', 'stone', 'paralyze', 'sleep', 'silence', 'magicseal'];
  var cleanse = function (p) {
    var st = p.statuses || {}, n = 0;
    DEBUFF.forEach(function (k) { if (st[k] > 0) { st[k] = 0; n++; } });
    if (PLAYER_DEBUFF_NAME_SAFE()) Object.keys(PLAYER_DEBUFF_NAME).forEach(function (k) { if (st[k] > 0) { st[k] = 0; n++; } });
    return n;
  };
  var PLAYER_DEBUFF_NAME_SAFE = function () { return typeof PLAYER_DEBUFF_NAME !== 'undefined' && PLAYER_DEBUFF_NAME; };
  var immune = function (p) { return !!(p && (p._afkRiftImmune || 0) > tk() && active(p)); };

  var consume = function (p, it) { it.cnt = (it.cnt || 1) - 1; if (it.cnt <= 0) p.inv.splice(p.inv.indexOf(it), 1); };
  var recalc = function () { try { if (typeof calcStats === 'function') calcStats(); } catch (e) {} };
  var DUR = function (id) { var d = DB.items[id]; return Number(d && d.dur) || 600; };
  // 用一份裂痕補給；回傳 true＝已使用（呼叫端不再往下走）、false＝不能用、null＝不是這支外掛管的
  var use = function (it, silent) {
    var p = P(); if (!p || !it) return null;
    var k = kindOf(it.id); if (!k) return null;
    var outside = !active(p) && OUT[k] && outOn() && !inRift();
    if (!active(p) && !outside) return null;
    if (p.dead || it.lock || !(it.cnt > 0)) return false;
    if (outside) {
      var DC = W.__afkDiaCost, miss = DC ? DC.check(OUT_FEE) : null;
      if (miss) { say('<span class="text-amber-300">在裂痕外使用要' + DC.txt(OUT_FEE) + '：' + miss + '。</span>', false); return false; }
      if (DC && !DC.pay(OUT_FEE)) { say('<span class="text-amber-300">龍之鑽石帳戶暫時無法寫入，沒有使用。</span>', false); return false; }
      p._afkRiftOut = p._afkRiftOut || {}; p._afkRiftOut[k] = 1;
    } else if (p._afkRiftOut) delete p._afkRiftOut[k];
    var d = DB.items[it.id];
    if (k === 'heal1') {
      if (cdLeft(p, 'heal') > 0) return false;
      p.hp = Math.min(p.mhp, (p.hp || 0) + Math.floor(HEAL * (typeof W.__afkGdHealMult === 'function' ? W.__afkGdHealMult() : 1))); setCd(p, 'heal');
    } else if (k === 'heal2') {
      if (cdLeft(p, 'heal2') > 0) return false;
      p.hp = Math.min(p.mhp, (p.hp || 0) + Math.floor((Number(p.mhp) || 0) * HEAL2_PCT * (typeof W.__afkGdHealMult === 'function' ? W.__afkGdHealMult() : 1))); setCd(p, 'heal2');
    } else if (k === 'calm') {
      var R2 = W.__afkRift2, en = R2 && R2.enrage ? R2.enrage() : null;
      if (cdLeft(p, 'calm') > 0) return false;
      if (!en || !(en.pct > 0)) { say('<span class="text-amber-300">現在沒有頭目在時空暴走。</span>', silent); return false; }
      R2.calm(); setCd(p, 'calm');
    } else if (k === 'bone') {
      if (p.buffs[BUFF.bone] > 0) { say('<span class="text-amber-300">骸之護符的效果還在。</span>', silent); return false; }
      p.buffs[BUFF.bone] = BONE_SEC;
    } else if (k === 'mp') {
      if (cdLeft(p, 'mp') > 0) return false;
      p.mp = Math.min(p.mmp, (p.mp || 0) + MPV); setCd(p, 'mp');
    } else if (k === 'anti') {
      if (cdLeft(p, 'anti') > 0) return false;
      cleanse(p); p._afkRiftImmune = tk() + IMMUNE; setCd(p, 'anti');
    } else {
      p.buffs[BUFF[k]] = DUR(it.id); recalc();
    }
    consume(p, it);
    try { if (typeof renderTabs === 'function' && !silent) renderTabs(); } catch (e) {}
    say('使用了 ' + (d ? d.n : '裂痕補給') + '。', silent);
    return true;
  };

  if (typeof W.useItem === 'function') {
    var oUse = W.useItem;
    W.useItem = function (uidv, silent) {
      var p = P(), it = p && (p.inv || []).find(function (x) { return x && x.uid === uidv; });
      if (it) { var r = null; try { r = use(it, silent); } catch (e) { console.warn('[AFK-riftsupply]', e); } if (r !== null) return r; }
      return oUse.apply(this, arguments);
    };
    try { (0, eval)('useItem = window.useItem'); } catch (e) {}
  }

  // ── 次元裂縫（之後的難度，還沒做）：裂痕藥水的效果也給傭兵 ──
  //   ⚠ 做出次元裂縫時，把這個判斷改成「現在是不是次元裂縫難度」；其他地方不用動
  if (typeof W.__afkDimRiftOn !== 'function') W.__afkDimRiftOn = function () { return false; };
  var dimOn = function () { try { return !!W.__afkDimRiftOn(); } catch (e) { return false; } };
  var leader = null;   // 最近一次的真正角色（傭兵重算時全域 player 會暫時換成傭兵）
  var allyCalc = function () { try { return typeof _recomputingAlly !== 'undefined' && !!_recomputingAlly; } catch (e) { return false; } };
  // ── 效果：攻速、施法、移動、MP 恢復 ──
  var bf = function (p, k) { return !!(p && p.buffs && p.buffs[BUFF[k]] > 0 && (active(p) || (OUT[k] && outOn()))); };
  var anyOut = function (p) { return Object.keys(OUT).some(function (k) { return bf(p, k); }); };
  if (typeof W.recomputeStats === 'function') {
    var oRe = W.recomputeStats;
    W.recomputeStats = function () {
      var r = oRe.apply(this, arguments);
      try {
        var p = P(), src = p;
        if (allyCalc()) { if (!dimOn() || !leader || leader === p) return r; src = leader; }   // 傭兵：只在次元裂縫，吃隊長的藥水
        else if (p) leader = p;
        if (!p || !p.d || !src || !(active(src) || anyOut(src))) return r;
        var d = p.d, a = 1, c = 1;
        if (bf(src, 'h1')) a *= K1;
        if (bf(src, 'h2')) a *= K2;
        if (bf(src, 'h3')) { a *= K3; c *= K3; }
        if (a > 1 && d.aspd) d.aspd /= a;
        if (c > 1) { if (d.castLock) d.castLock /= c; if (d.supportCastLock) d.supportCastLock /= c; }
        if (bf(src, 'blue')) d.mpR = Math.ceil((Number(d.mpR) || 0) * BLUE_K);   // 玩家 2026-11-03 23:44：改成 MP 自然恢復 +50%
      } catch (e) {}
      return r;
    };
    try { (0, eval)('recomputeStats = window.recomputeStats'); } catch (e) {}
  }
  if (typeof W.playerMoveDelayMultiplier === 'function') {
    var oMv = W.playerMoveDelayMultiplier;
    W.playerMoveDelayMultiplier = function () {
      var r = oMv.apply(this, arguments);
      try { var p = P(), m = 1; if (bf(p, 'h1')) m *= K1; if (bf(p, 'h3')) m *= K3; if (m > 1) r = r / m; } catch (e) {}
      return r;
    };
    try { (0, eval)('playerMoveDelayMultiplier = window.playerMoveDelayMultiplier'); } catch (e) {}
  }
  // 免疫負面狀態：抵抗判定一律擋下，tick 後也把新上身的負面狀態清掉
  if (typeof W.playerStatusResisted === 'function') {
    var oRes = W.playerStatusResisted;
    W.playerStatusResisted = function () { if (immune(P())) return true; return oRes.apply(this, arguments); };
    try { (0, eval)('playerStatusResisted = window.playerStatusResisted'); } catch (e) {}
  }

  // 骸之護符：你與傭兵受到的真實傷害 −20%（效果掛在你身上；裂痕裡才有效）
  var boneOn = function () { var p = P(); return !!(p && p.buffs && p.buffs[BUFF.bone] > 0 && active(p)); };
  var party = function (t) { var p = P(); return !!(p && t && (t === p || (p.allies || []).indexOf(t) >= 0)); };
  var hookCut = function () {
    var o = W.__afkTrueCut; if (o && o.__afkBone) return;
    var f = function (t, dmg) {
      var v = typeof o === 'function' ? o.apply(this, arguments) : dmg;
      try { if (v > 0 && boneOn() && party(t)) v = Math.max(1, Math.floor(v * (1 - BONE_CUT))); } catch (e) {}
      return v;
    };
    f.__afkBone = true; W.__afkTrueCut = f;
  };
  hookCut();

  // ── 自動使用、離場清除 ──
  var find = function (p, k) { var id = ids()[k]; return id ? (p.inv || []).find(function (x) { return x && x.id === id && !x.lock && x.cnt > 0; }) : null; };
  var potThr = function () { try { var el = document.getElementById('set-hp-pot'); var v = el ? parseInt(el.value, 10) : NaN; return Number.isFinite(v) && v > 0 ? v : 60; } catch (e) { return 60; } };
  var auto = function () {
    var p = P(); if (!p || p.dead || !active(p)) return;
    var st = p.statuses || {};
    if (HARD.some(function (k) { return st[k] > 0; }) && cdLeft(p, 'anti') <= 0) { var a = find(p, 'anti'); if (a) use(a, true); }
    var low = function () { return p.hp / Math.max(1, p.mhp) * 100 <= potThr(); };
    if (low() && cdLeft(p, 'heal2') <= 0) { var h2 = find(p, 'heal2'); if (h2) use(h2, true); }
    if (low() && cdLeft(p, 'heal') <= 0) { var h1 = find(p, 'heal1'); if (h1) use(h1, true); }
    var R2 = W.__afkRift2, en = null; try { en = R2 && R2.enrage ? R2.enrage() : null; } catch (e) {}
    if (en && en.pct > 0 && en.stacks >= CALM_STACKS && cdLeft(p, 'calm') <= 0) { var c = find(p, 'calm'); if (c) use(c, true); }
    var wall = false; try { wall = !!(R2 && R2.rule && R2.rule() && R2.minutes() >= R2.TUNE.wallFrom); } catch (e) {}
    if (((en && en.pct > 0) || wall) && !(p.buffs[BUFF.bone] > 0)) { var b = find(p, 'bone'); if (b) use(b, true); }
    if (p.mp / Math.max(1, p.mmp) < 0.3 && cdLeft(p, 'mp') <= 0) { var m = find(p, 'mp'); if (m) use(m, true); }
    ['h1', 'h2', 'h3', 'blue'].forEach(function (k) { if (!(p.buffs[BUFF[k]] > 0)) { var b = find(p, k); if (b) use(b, true); } });
  };
  // keepOut：在裂痕外喝的（_afkRiftOut 記著）留著，只清裂痕裡喝的
  var wipe = function (p, keepOut) {
    var any = false, out = p._afkRiftOut || {};
    Object.keys(BUFF).forEach(function (k) { if (keepOut && OUT[k] && out[k] && outOn()) return; if (p.buffs && p.buffs[BUFF[k]] > 0) { p.buffs[BUFF[k]] = 0; any = true; } if (out[k]) delete out[k]; });
    delete p._afkRiftCd; delete p._afkRiftImmune;
    if (any) recalc();
  };
  // 次元裂縫：隊長的加速／魔力效果開始或結束時，重算傭兵（核心 _allyLevelRecompute：保留目前 HP／MP）
  var allySig = '';
  var allySync = function (p) {
    var sig = dimOn() ? ['h1', 'h2', 'h3', 'blue'].map(function (k) { return bf(p, k) ? 1 : 0; }).join('') : '';
    if (sig === allySig) return;
    var had = allySig; allySig = sig;
    if (!had && sig === '0000') return;
    if (typeof W._allyLevelRecompute !== 'function') return;
    (p.allies || []).forEach(function (a) { if (a) { try { W._allyLevelRecompute(a); } catch (e) {} } });
  };
  // 離開裂痕不消失的補給（afk-ttmi-items 的 clearRift 問這裡）
  var keep = function (id) { var k = kindOf(id); return !!(k && OUT[k] && outOn()); };
  if (typeof W.tick === 'function') {
    var oTick = W.tick;
    W.tick = function () {
      var r = oTick.apply(this, arguments);
      try {
        var p = P(); if (!p) return r;
        if (!allyCalc()) leader = p;
        allySync(p);
        if (!inRift() || !on()) {
          var out = p._afkRiftOut || {}, stray = Object.keys(BUFF).some(function (k) { return p.buffs && p.buffs[BUFF[k]] > 0 && !(OUT[k] && out[k] && outOn()); });
          if (p._afkRiftCd || p._afkRiftImmune || stray) wipe(p, true);
          return r;
        }
        if (immune(p)) cleanse(p);
        auto();
      } catch (e) { console.warn('[AFK-riftsupply] tick', e); }
      return r;
    };
    try { (0, eval)('tick = window.tick'); } catch (e) {}
  }

  // ── 說明文字（裂痕補給清單、物品視窗讀 DB.items 的 d）──
  var texts = function () {
    var I = ids(); if (!I.ok) return;
    var outT = (!T || T.enabled('riftout')) ? ' 離開時空裂痕不會消失；在裂痕外每用一次要龍之鑽石 ' + OUT_FEE + '（＋金幣 ' + (OUT_FEE * 100000).toLocaleString() + '）。' : ' 僅限時空裂痕內使用，離場後消失。';
    var put = function (k, t, out) { var d = I[k] && DB.items[I[k]]; if (!d) return; if (d._afkRiftOrig == null) d._afkRiftOrig = d.d; d.d = on() ? t + (out ? outT : ' 僅限時空裂痕內使用，離場後消失。') : d._afkRiftOrig; };
    put('heal1', '恢復 5,000 HP，冷卻 15 秒（不佔一般藥水冷卻）。');
    put('heal2', '恢復最大 HP 的 30%，冷卻 10 秒（跟治癒藥水分開算，不佔一般藥水冷卻）。');
    put('mp', '恢復 200 MP，冷卻 15 秒。');
    put('anti', '清除身上所有負面狀態，並在 5 秒內免疫負面狀態。冷卻 15 秒。');
    put('h1', '攻擊與移動速度 +66%（一般加速的 2 倍），可以跟一般加速疊加。持續 1,800 秒。', true);
    put('h2', '攻擊速度 +66%（一般勇敢藥水的 2 倍），可以跟一般二段加速疊加。持續 600 秒。', true);
    put('h3', '攻擊、移動與施法速度 +30%（一般三段加速的 2 倍），可以跟一般三段加速疊加。持續 600 秒。', true);
    put('blue', 'MP 自然恢復量 +50%，可以跟一般魔力藥水疊加。持續 1,800 秒。', true);
  };
  texts(); W.addEventListener('load', texts);

  W.__afkRiftSupply = { dimOn: dimOn, allySync: allySync, use: use, ids: ids, BUFF: BUFF, CDS: CDS, HEAL2_PCT: HEAL2_PCT, BONE_SEC: BONE_SEC, BONE_CUT: BONE_CUT, CALM_STACKS: CALM_STACKS, boneOn: boneOn, K1: K1, K2: K2, K3: K3, HEAL: HEAL, MPV: MPV, CD: CD, IMMUNE: IMMUNE, cdLeft: cdLeft, immune: immune, auto: auto, wipe: wipe, NAMES: NAMES, keep: keep, OUT: OUT, OUT_FEE: OUT_FEE, outOn: outOn };
})();

}catch(e){try{console.error("[pack] afk-riftsupply.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-autocancel.js */
/* ============================================================================
 * afk-autocancel.js — 相消術卷軸自動解控（Ping 11-12 15:05）
 *
 *   被暈眩、冰凍、石化、麻痺、沉睡其中一種控住時，身上有相消術卷軸就自動用 1 張：
 *   清除自己身上所有負面狀態，之後 3 秒免疫負面狀態。30 秒一次（遊戲時間）。只解自己，不解傭兵。
 *   外掛面板「玩法選項」可以關（想把卷軸留著打暗夢星迴的聖結界時）。
 *   卷軸原本的用途（暗夢星迴的聖結界、次元裂縫的光蝕、裂縫副本）不受影響。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'autocancel', name: '相消術卷軸自動解控', group: '玩法選項',
    desc: '被暈眩、冰凍、石化、麻痺、沉睡控住時，自動用 1 張相消術卷軸：清除自己的負面狀態、3 秒內免疫（30 秒一次）' });
  if (typeof DB === 'undefined' || !DB.items) return;
  var ID = 'afk_cancel_scroll', CD = 300, IMM = 30;   // tick（0.1 秒）
  var HARD = ['stun', 'freeze', 'stone', 'paralyze', 'sleep'];
  var DEBUFF = ['stun', 'freeze', 'stone', 'paralyze', 'sleep', 'silence', 'magicseal', 'poison', 'venom', 'deadlyPoison', 'poisonDmg', 'poisonTick', 'poisonStacks',
    'burn', 'burnDmg', 'burnTick', 'burnStacks', 'scald', 'scaldDmg', 'scaldTick', 'evilAura', 'weaken', 'disease', 'blind', 'potionFrost', 'foulWater', 'slow', 'slowAtk',
    'bind', 'bleed', 'bleedDmg', 'bleedTick', 'bleedStacks', 'curse', 'fear', 'confuse', 'mrDown', 'acDown'];
  var on = function () { return !T || T.enabled('autocancel'); };
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var tk = function () { return (typeof state !== 'undefined' && state && Number(state.ticks)) || 0; };
  var have = function () { try { return typeof questCountId === 'function' ? questCountId(ID) : 0; } catch (e) { return 0; } };
  var immune = function (p) { return !!(p && (p._afkCxImm || 0) > tk()); };
  var cleanse = function (p) {
    var st = p.statuses || {};
    DEBUFF.forEach(function (k) { if (st[k] > 0) st[k] = 0; });
    try { if (typeof PLAYER_DEBUFF_NAME !== 'undefined' && PLAYER_DEBUFF_NAME) Object.keys(PLAYER_DEBUFF_NAME).forEach(function (k) { if (st[k] > 0) st[k] = 0; }); } catch (e) {}
  };
  var check = function () {
    var p = P(); if (!p || p.dead || !on()) return;
    var st = p.statuses || {};
    if (!HARD.some(function (k) { return st[k] > 0; })) return;
    var t = tk(), cd = Number(p._afkCxCd) || 0;
    if (cd > t + CD) cd = 0;   // 讀檔後 tick 歸零：舊的冷卻作廢
    if (cd > t || have() < 1) return;
    try { questConsumeId(ID, 1); } catch (e) { return; }
    cleanse(p); p._afkCxImm = t + IMM; p._afkCxCd = t + CD;
    try { if (typeof logSys === 'function' && !(state && state.ff)) logSys('<span style="color:#86efac">你撕開一張相消術卷軸，身上的負面狀態全部消散了（3 秒內免疫；剩 ' + have() + ' 張）。</span>'); } catch (e) {}
    try { if (typeof updateUI === 'function' && !(state && state.ff)) updateUI(); } catch (e) {}
  };
  if (typeof W.tick === 'function') {
    var oTick = W.tick;
    W.tick = function () { var r = oTick.apply(this, arguments); try { check(); if (immune(P())) cleanse(P()); } catch (e) { console.warn('[AFK-autocancel]', e); } return r; };
    try { (0, eval)('tick = window.tick'); } catch (e) {}
  }
  if (typeof W.playerStatusResisted === 'function') {
    var oRes = W.playerStatusResisted;
    W.playerStatusResisted = function () { if (immune(P())) return true; return oRes.apply(this, arguments); };
    try { (0, eval)('playerStatusResisted = window.playerStatusResisted'); } catch (e) {}
  }
  // 說明文字：物品視窗、哈瑪大師的清單讀 DB.items 的 d
  var d = DB.items[ID];
  if (d && !/控住時/.test(d.d || '')) d.d = (d.d || '') + '另外，被暈眩、冰凍、石化、麻痺、沉睡控住時也會自動用 1 張：清除自己身上所有負面狀態，3 秒內免疫（30 秒一次；外掛面板「玩法選項」可以關）。';
  W.__afkAutoCancel = { check: check, CD: CD, IMM: IMM, HARD: HARD };
})();

}catch(e){try{console.error("[pack] afk-autocancel.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-bufficons.js */
/* ============================================================================
 * afk-bufficons.js — 料理、三段加速等古物增益在戰鬥畫面右上的狀態圖示（玩家 2026-11-01 23:44；外掛開關 bufficons，預設開）
 *
 *   原本營養料理、三段加速藥水、戰鬥補給、歷練加持、魔力湧泉、疾行，以及裂痕補給的加速與魔力，身上有效果卻看不到。
 *   現在都在戰鬥畫面右上的狀態圖示列出現（用那件道具的圖示）；跟其他狀態圖示一樣，滑鼠移上去（或點一下）才顯示名稱、效果說明與剩餘時間
 *   （玩家 2026-11-02 02:56：圖示上不常駐倒數）。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'bufficons', name: '料理與三段加速的狀態圖示', group: '遊戲介面', seal: true,
    desc: '營養料理、三段加速、戰鬥補給、裂痕補給等增益在戰鬥畫面右上顯示圖示；滑鼠移上去或點一下看說明與剩餘時間' });
  var on = function () { return !T || T.enabled('bufficons'); };
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var A = function () { return W.AFK_TTMI_ITEMS || null; };
  var esc = function (x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var R = function (sid) { var a = A(); try { return a && a.resolve ? a.resolve(sid) : null; } catch (e) { return null; } };
  var icon = function (id) { var d = id && DB.items[id]; try { return d && typeof getIconUrl === 'function' ? getIconUrl(d) : ''; } catch (e) { return ''; } };
  var fmt = function (s) { s = Math.max(0, Math.ceil(s)); if (s >= 3600) return Math.floor(s / 3600) + 'h'; if (s >= 600) return Math.floor(s / 60) + 'm'; return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); };
  var clock = function (s) { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); };
  var fmtLong = function (s) { s = Math.max(0, Math.ceil(s)); var m = Math.floor(s / 60), x = s % 60; return (m ? m + ' 分 ' : '') + x + ' 秒'; };
  var plain = function (h) { return String(h || '').replace(/<[^>]*>/g, ''); };
  var h3Item = function () {
    var a = A(), s = W.__afkAutoSupply;
    try { var b = s && s.bestH3 && s.bestH3(); if (b) return b; } catch (e) {}
    try { var st = a && a.shopStock ? a.shopStock() : []; for (var i = 0; i < st.length; i++) { var id = typeof st[i] === 'string' ? st[i] : st[i] && st[i].id, d = DB.items[id]; if (d && (d.ttmiAction === 'thirdHaste' || (d.ttmiHaste || []).some(function (h) { return h && h.stage === 3; }))) return id; } } catch (e) {}
    return R(12033);
  };

  // 目前要顯示的增益：[{ key, id(道具), name, desc, sec }]
  var rows = function (p) {
    var out = [], b = p.buffs || {};
    Object.keys(b).forEach(function (k) {
      if (!(b[k] > 0) || k.indexOf('ttmi_food:') !== 0) return;
      var id = k.slice(10), d = DB.items[id]; if (!d) return;
      out.push({ key: k, id: id, name: d.n, desc: plain(d.d), sec: b[k] });
    });
    var fam = p.ttmiBuffs || {};
    Object.keys(fam).forEach(function (f) {
      var k = 'ttmi_' + f, id = fam[f], d = DB.items[id]; if (!(b[k] > 0) || !d) return;
      out.push({ key: k, id: id, name: d.n, desc: plain(d.d), sec: b[k] });
    });
    if (b.ttmi_haste3 > 0) { var f3 = Number(p.ttmiHaste3Factor) || 1.15; out.push({ key: 'ttmi_haste3', id: h3Item(), name: '三段加速', desc: '攻擊、移動與施法速度 +' + Math.round((f3 - 1) * 100) + '%。', sec: b.ttmi_haste3 }); }
    if (b.ttmi_blue > 0) out.push({ key: 'ttmi_blue', id: R(12034), name: '魔力湧泉', desc: '提高 MP 自然恢復：精神未滿 12 時 +1；精神達 12 時增加「精神－' + (p.ttmiBlueBase || 8) + '」。', sec: b.ttmi_blue });
    if (b.ttmi_walk2 > 0) out.push({ key: 'ttmi_walk2', id: R(12032), name: '疾行加持', desc: '移動速度提高（×' + (Number(p.ttmiWalkFactor) || 1) + '）。', sec: b.ttmi_walk2 });
    var S = W.__afkRiftSupply;
    if (S) {
      var map = { h1: 12031, h2: 12032, h3: 12033, blue: 12034 };
      Object.keys(map).forEach(function (k) {
        var key = S.BUFF[k]; if (!(b[key] > 0)) return;
        var id = R(map[k]), d = DB.items[id];
        out.push({ key: key, id: id, name: S.NAMES[key], desc: plain(d && d.d), sec: b[key] });
      });
      if (S.BUFF.bone && b[S.BUFF.bone] > 0) { var bid = S.ids().bone, bd = DB.items[bid]; out.push({ key: S.BUFF.bone, id: bid, name: S.NAMES[S.BUFF.bone], desc: plain(bd && bd.d), sec: b[S.BUFF.bone] }); }   // 骸之護符（2026-11-03）
    }
    try { clothRows(p, out); } catch (e) {}
    return out;
  };
  // 12-03（Ping）：聖衣的冷卻倒數、連續戰鬥剩餘時間與光輝次數常駐顯示在增益圖示列（圖示上直接看得到數字）
  var CLOTH_IMG = 'assets/icons/items/鑽石卡.png', CLOTH_FIGHT = 18000;
  var clothRows = function (p, out) {
    var s = p.cardAscension; if (!s || p.classicMode) return;
    var cd = Math.max(0, (Number(s.samsaraCdUntil) || 0) - Date.now());
    if (cd > 0) out.push({ key: 'cloth_cd', img: CLOTH_IMG, name: '聖衣冷卻中', desc: '連續戰鬥三十分鐘後聖衣剝離，倒數結束才能再穿上；這段時間可以先用其他變身。修復過的聖衣不受影響。', sec: cd / 1000, show: true });
    var f = p.poly; if (!(f && f.cardAscensionTier === 'samsara' && p.buffs && p.buffs.poly > 0)) return;
    var id = f.cardAscensionId, c = id && s.cloth && s.cloth[id], fixed = !!(c && (c.recoveredAt || c.grade || c.ex || c.special)), SC = W.__afkSaintCloth, glow = '', tag = '';
    try { if (id && SC && SC.usesOf && !(s.sealed || {})[id] && !(c && c.ex)) { if (SC.dim && SC.dim(id, p)) { glow = '已失去光輝，用雅典娜祝福可以恢復。'; tag = '0／' + SC.USES; } else { var left = Math.max(0, SC.USES - SC.usesOf(id, p)); glow = '光輝還剩 ' + left + '／' + SC.USES + ' 次。'; tag = left + '／' + SC.USES; } } } catch (e) {}
    if (!fixed) out.push({ key: 'cloth_on', img: CLOTH_IMG, name: String(f.n || '聖衣'), desc: '沒有回安全區、連續戰鬥滿三十分鐘，聖衣會剝離並冷卻三十分鐘；回到安全區就重新計算。' + glow, sec: Math.max(0, CLOTH_FIGHT - (Number(s.samsaraFight) || 0)) / 10, show: true });
    else if (tag) out.push({ key: 'cloth_glow', img: CLOTH_IMG, name: String(f.n || '聖衣'), desc: '這件聖衣沒有連續戰鬥的時間限制。' + glow, sec: null, tag: tag });
  };

  var css = function () {
    if (document.getElementById('afk-bufficons-css')) return;
    var s = document.createElement('style'); s.id = 'afk-bufficons-css';
    s.textContent = '#afk-buff-extra{display:contents}'
      + '.afk-bi{cursor:pointer;position:relative}'
      + '.afk-bi .afk-bi-t{position:absolute;left:0;right:0;bottom:0;font:700 9px/11px sans-serif;text-align:center;color:#fef9c3;background:rgba(2,6,23,.72);text-shadow:0 0 2px #000;pointer-events:none}'
      + '#afk-bi-tip{position:fixed;z-index:10050;max-width:min(280px,86vw);background:#0f172a;border:1px solid #a78bfa;border-radius:8px;padding:8px 10px;color:#e2e8f0;font-size:12px;line-height:1.5;box-shadow:0 6px 18px rgba(0,0,0,.6)}'
      + '#afk-bi-tip b{color:#fde68a}#afk-bi-tip .t{color:#93c5fd}';
    document.head.appendChild(s);
  };
  var tipKey = null, tipTimer = 0;
  var hideTip = function () { var t = document.getElementById('afk-bi-tip'); if (t) t.remove(); tipKey = null; };
  var showTip = function (el, r) {
    hideTip(); tipKey = r.key;
    var t = document.createElement('div'); t.id = 'afk-bi-tip';
    t.innerHTML = '<b>' + esc(r.name) + '</b><div>' + esc(r.desc || '') + '</div>' + (r.sec == null ? '' : '<div class="t">剩餘 ' + fmtLong(r.sec) + '</div>');
    document.body.appendChild(t);
    var rc = el.getBoundingClientRect(), w = t.offsetWidth, x = Math.min(window.innerWidth - w - 8, Math.max(8, rc.left + rc.width / 2 - w / 2));
    t.style.left = x + 'px'; t.style.top = Math.min(window.innerHeight - t.offsetHeight - 8, rc.bottom + 6) + 'px';
    clearTimeout(tipTimer); tipTimer = setTimeout(hideTip, 5000);
  };
  var cur = [];
  var render = function () {
    var bar = document.getElementById('status-icon-bar'), p = P();
    var box = document.getElementById('afk-buff-extra');
    if (!bar || !p || !on() || p.classicMode) { if (box) box.innerHTML = ''; cur = []; return; }
    if (!box || box.parentNode !== bar) { if (box) box.remove(); box = document.createElement('div'); box.id = 'afk-buff-extra'; bar.appendChild(box); box.dataset.sig = ''; }
    css();
    cur = rows(p);
    var sig = cur.map(function (r) { return r.key + '|' + (r.id || r.img || ''); }).join(',');
    if (box.dataset.sig !== sig) {
      box.dataset.sig = sig;
      box.innerHTML = cur.map(function (r, i) {
        return '<button type="button" class="status-icon afk-bi" data-afk-bi="' + i + '"><img src="' + esc(r.img || icon(r.id)) + '" alt="' + esc(r.name) + '">' + (r.show || r.tag ? '<span class="afk-bi-t"></span>' : '') + '</button>';
      }).join('');
    }
    cur.forEach(function (r, i) {
      var el = box.querySelector('[data-afk-bi="' + i + '"]'); if (!el) return;
      var title = r.name + '｜' + (r.desc || '') + (r.sec == null ? '' : '｜剩餘 ' + fmtLong(r.sec)); if (el.title !== title) el.title = title;
      if (r.show || r.tag) { var lb = el.querySelector('.afk-bi-t'), tx = r.tag || clock(r.sec); if (lb && lb.textContent !== tx) lb.textContent = tx; }
      if (tipKey === r.key) { var tip = document.getElementById('afk-bi-tip'), tt = tip && tip.querySelector('.t'); if (tt) tt.textContent = '剩餘 ' + fmtLong(r.sec); }
    });
    if (tipKey && !cur.some(function (r) { return r.key === tipKey; })) hideTip();
  };
  document.addEventListener('click', function (ev) {
    var el = ev.target && ev.target.closest && ev.target.closest('[data-afk-bi]');
    if (!el) { if (!(ev.target && ev.target.closest && ev.target.closest('#afk-bi-tip'))) hideTip(); return; }
    if (ev.defaultPrevented) { hideTip(); return; }
    var r = cur[Number(el.getAttribute('data-afk-bi'))]; if (!r) return;
    if (tipKey === r.key) hideTip(); else showTip(el, r);
  });
  if (typeof W.renderStatusIconBar === 'function') {
    var o = W.renderStatusIconBar;
    W.renderStatusIconBar = function () {
      var r = o.apply(this, arguments);
      try { if (!(typeof state !== 'undefined' && state.ff)) render(); } catch (e) { console.warn('[AFK-bufficons]', e); }
      return r;
    };
    try { (0, eval)('renderStatusIconBar = window.renderStatusIconBar'); } catch (e) {}
  }
  // 聖衣倒數每秒更新一次（站在安全區沒有戰鬥時，狀態列不會自己重畫）
  setInterval(function () { try { var p = P(), s = p && p.cardAscension; if (!s || (typeof state !== 'undefined' && state.ff)) return; if ((Number(s.samsaraCdUntil) || 0) > Date.now() || cur.some(function (r) { return r.key.indexOf('cloth_') === 0; })) render(); } catch (e) {} }, 1000);
  W.__afkBuffIcons = { rows: rows, render: render, fmt: fmt };
})();

}catch(e){try{console.error("[pack] afk-bufficons.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
