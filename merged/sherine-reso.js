/* 席琳共鳴（12-05 Ping 定案，取代「新舊界約」）
 *   一套＝那一組開到 5 件效果（件數減免算進去）。
 *   2 舊（2～3 套舊系、新系不到 2 套）：抽一套沒穿的舊版套裝，拿它一半的能力；4 舊：完整版。
 *     抽到的套裝記在身上那幾件舊系遺骸（it.shrDraw），穿上就鎖定；只能用倒影之鏡 1 個重抽，或把遺骸賣掉重弄。
 *   2 新（2～3 套新系、舊系不到 2 套）：流派加強——只對走「職業進化」的本職角色有效。
 *   2 新 2 舊：轉職系加強——只對走「職業轉職」（融合）的角色有效；不另外抽舊版。
 *   4 新：覺醒職業加強——只對覺醒職業有效。
 *   穿法跟角色對不上：沒有效果。
 *   新舊界約停用，解鎖過的角色每個界約退 200 次元結晶（一次）。
 */
(function (W) {
  'use strict';
  var C = W.LineageSherineCore, SD = W.__afkSherineDream;
  if (!C || !SD) return;
  var N = function (x) { return Number(x) || 0; };
  var MIRROR = 'afk_rd_mirror', CRYSTAL = 'afk_dim_crystal';
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var OLD = C.D.legacy.map(function (x) { return x.name; });
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  // ── 一半的舊版（照夢域版的數字減半；嘲諷、連射、冰雪暴這類特殊機制不給） ──
  var HALF = {
    '紅獅': { t: '額外傷害 +25、額外魔法點數 +15、傷害減免 +25、最終傷害 +15%', s: { extraDmg: 25, extraMp: 15, dr: 25 }, out: { all: 1.15 } },
    '白鳥': { t: '額外命中 +25、魅力 +15、造成的傷害 +9%', s: { extraHit: 25, cha: 15 }, out: { all: 1.09 } },
    '鐵衛': { t: 'AC −15、傷害減免 +15、受到的傷害 −22%', s: { ac: -15, dr: 15 }, taken: 0.78 },
    '麗人': { t: '近距離傷害 +15、近距離命中 +15、近距離爆擊率 +7%、近距離爆擊傷害 +15%、近距離傷害 ×1.125', s: { meleeDmg: 15, meleeHit: 15, meleeCrit: 7, meleeCritDmg: 15 }, out: { melee: 1.125 } },
    '疾風': { t: '遠距離傷害 +15、遠距離命中 +15、遠距離爆擊率 +7%、遠距離爆擊傷害 +15%、遠距離傷害 ×1.15', s: { rangedDmg: 15, rangedHit: 15, rangedCrit: 7, rangedCritDmg: 15 }, out: { ranged: 1.15 } },
    '月光': { t: '額外傷害 +10、額外命中 +15、迴避 +10、魔防 +50、造成的傷害 +7.5%', s: { extraDmg: 10, extraHit: 15, er: 10, mr: 50 }, out: { all: 1.075 } },
    '學徒': { t: 'MP 自然恢復 +25、額外魔法點數 +30、魔法爆擊率 +7%、魔法傷害 ×1.1', s: { mpR: 25, extraMp: 30, magicCrit: 7 }, out: { magic: 1.1 } },
    '魔女': { t: '魔法傷害 +15、四屬性抗性 +50、額外魔法點數 +25、魔法傷害 ×1.15', s: { magicDmg: 15, resFire: 50, resWater: 50, resWind: 50, resEarth: 50, extraMp: 25 }, out: { magic: 1.15 } },
    '暗影': { t: '額外傷害 +35、近距離爆擊率 +5%、近距離傷害 ×1.15', s: { extraDmg: 35, meleeCrit: 5 }, out: { melee: 1.15 } },
    '幻覺': { t: '魔法傷害 +10、額外魔法點數 +25、魔法傷害 ×1.15', s: { magicDmg: 10, extraMp: 25 }, out: { magic: 1.15 } },
    '龍血': { t: '物理傷害的 2.5% 轉成 HP、受到的傷害 −10%、造成的傷害 +12.5%', leech: 0.025, taken: 0.9, out: { all: 1.125 } },
    '狂怒': { t: '最大 HP +2500 再 +25%、造成的傷害 +7.5%、受到的傷害 −6%', hp: 2500, hpPct: 1.25, out: { all: 1.075 }, taken: 0.94 }
  };
  var fullText = function (g) { var D = SD.DREAM && SD.DREAM[g]; return D ? [2, 3, 5].map(function (n) { return n + ' 件：' + D[n].t; }).join('；') : ''; };

  // ── 角色走哪一條 ──
  var tree = function (p) { try { return W.LineageClassCore && W.LineageClassCore.tree(p); } catch (e) { return null; } };
  var isAw = function (p) { try { return !!(W.__afkAwaken && W.__afkAwaken.isAw(p)); } catch (e) { return false; } };
  var KIND = {
    half: { n: '舊版半套', need: '所有角色' },
    full: { n: '舊版全套', need: '所有角色' },
    school: { n: '流派加強', need: '走「職業進化」的本職角色', fit: function (p) { var t = tree(p); return !isAw(p) && !!t && !t.requiresFusionTransfer; } },
    transfer: { n: '轉職系加強', need: '走「職業轉職」（融合）的角色', fit: function (p) { var t = tree(p); return !isAw(p) && !!(t && t.requiresFusionTransfer); } },
    awaken: { n: '覺醒職業加強', need: '覺醒職業', fit: function (p) { return isAw(p); } }
  };
  var EFFECT = {
    school: '流派的兩個光環數字 ×1.25；大絕冷卻 −15%',
    transfer: '職業底加強（騎士劍誓上限 4、誓約斬 +80%；王族王旗每 12 秒、持續 8 秒；妖精每 7 箭一發精靈箭；法師元素爆發 325%；黑暗妖精背刺 +55%、影步每 6 秒；戰士狂怒 10 秒、連打 40%；龍騎士收割 +80%；幻術士分身最多 3 個、各多擋 1 下）；借來的外職強項 ×1.2；雙核共振冷卻 −4 秒；龍魔法冷卻 −15%',
    awaken: '覺醒進化、覺醒轉職的被動增傷 ×1.3；大絕冷卻 60 秒 → 45 秒；技藝倍率 +0.5'
  };

  var rng = function () { try { if (typeof lootRng === 'function') return lootRng('shrDraw'); } catch (e) {} return Math.random(); };
  var remainsOf = function (p, groups) {
    var out = [];
    if (typeof SHERINE_REMAINS === 'undefined' || !p || !p.eq) return out;
    SHERINE_REMAINS.forEach(function (r) { if (r.id === SD.SOUL) return; var e = p.eq[r.id]; if (e && e.seteff && groups.indexOf(String(e.seteff).slice(0, 2)) >= 0) out.push(e); });
    return out;
  };

  // c：核心算好的各組件數（已含件數減免）
  function evaluate(p, c) {
    var worn = Object.keys(c).filter(function (g) { return c[g] > 0; });
    var news = worn.filter(function (g) { return C.fresh.has(g) && c[g] >= 5; });
    var olds = worn.filter(function (g) { return C.old.has(g) && c[g] >= 5; });
    var r = { news: news, olds: olds, kind: null, ok: false, draw: null };
    if (p.classicMode) return r;
    var nN = Math.min(4, news.length), nO = Math.min(4, olds.length);
    if (nN >= 2 && nO >= 2) r.kind = 'transfer';
    else if (nN >= 4) r.kind = 'awaken';
    else if (nN >= 2) r.kind = 'school';
    else if (nO >= 4) r.kind = 'full';
    else if (nO >= 2) r.kind = 'half';
    if (!r.kind) return r;
    r.ok = KIND[r.kind].fit ? KIND[r.kind].fit(p) : true;
    if (r.kind === 'half' || r.kind === 'full') {
      var pieces = remainsOf(p, olds), pool = OLD.filter(function (g) { return worn.indexOf(g) < 0; });
      var tally = {}; pieces.forEach(function (e) { if (e.shrDraw && pool.indexOf(e.shrDraw) >= 0) tally[e.shrDraw] = (tally[e.shrDraw] || 0) + 1; });
      var best = Object.keys(tally).sort(function (a, b) { return tally[b] - tally[a]; })[0];
      if (!best && pool.length && p === P()) best = pool[Math.floor(rng() * pool.length) % pool.length];
      if (best && p === P()) pieces.forEach(function (e) { if (e.shrDraw !== best) e.shrDraw = best; });
      r.draw = best || null;
    }
    return r;
  }

  // 核心計件後：算共鳴；舊版全套＝把抽到的那一組當成穿滿 5 件
  if (W.AFK_RELIC_GM && typeof W.AFK_RELIC_GM.sherine === 'function') {
    var oSh = W.AFK_RELIC_GM.sherine;
    W.AFK_RELIC_GM.sherine = function (p, c) {
      var ret = oSh.apply(this, arguments);
      try {
        if (p && p === P()) {
          var r = evaluate(p, c); p._shrReso = r;
          if (r.kind === 'full' && r.ok && r.draw) c[r.draw] = Math.max(N(c[r.draw]), 5);
        }
      } catch (e) { console.warn('[sherine-reso]', e); }
      return ret;
    };
  }
  var get = function (p) { p = p || P(); return p && p._shrReso && p._shrReso.ok ? p._shrReso : null; };
  var on = function (k, p) { var r = get(p); return !!(r && r.kind === k); };

  // 抽到的舊版：一半＝HALF 表；全套＝核心效果（上面計件）＋夢域那一段
  var apply = function (p, e, k) {
    var d = p.d, fx = p._sdreamFx || { out: { all: 1, melee: 1, ranged: 1, magic: 1 }, taken: 1, leech: 0 };
    if (e.s) Object.keys(e.s).forEach(function (key) { d[key] = N(d[key]) + Math.round(e.s[key] * k); });
    if (e.out) Object.keys(e.out).forEach(function (key) { fx.out[key] = N(fx.out[key] || 1) * (1 + (e.out[key] - 1) * k); });
    if (e.taken) fx.taken *= 1 - (1 - e.taken) * k;
    if (e.leech) fx.leech += e.leech * k;
    p._sdreamFx = fx;
  };
  if (typeof W.recomputeStats === 'function') {
    var oRe = W.recomputeStats;
    W.recomputeStats = function () {
      var ret = oRe.apply(this, arguments);
      try {
        var p = P(), r = get(p); if (!p || !p.d || !r || !r.draw) return ret;
        if (r.kind === 'half' && HALF[r.draw]) apply(p, HALF[r.draw], 1);
        if (r.kind === 'full' && SD.DREAM[r.draw]) [2, 3, 5].forEach(function (n) { apply(p, SD.DREAM[r.draw][n], 1); });
      } catch (e) { console.warn('[sherine-reso] recompute', e); }
      return ret;
    };
  }
  if (W.__afkMaxAdd && W.__afkMaxAdd.add) W.__afkMaxAdd.add(function (p) {
    try {
      var r = get(p); if (!r || !r.draw || p !== P()) return;
      var list = r.kind === 'half' ? [HALF[r.draw]] : r.kind === 'full' ? [2, 3, 5].map(function (n) { return SD.DREAM[r.draw][n]; }) : [];
      list.forEach(function (e) { if (!e) return; if (e.hp) p.mhp = N(p.mhp) + e.hp; if (e.hpPct) p.mhp = Math.floor(N(p.mhp) * e.hpPct); });
    } catch (e) {}
  });

  // ── 職業的加強（class-v2、class-combat、afk-awaken-ext 讀這些） ──
  var wrapCdr = function () {
    var cdr = W.__afkCdrMult; if (cdr && cdr.__shr) return;
    var f = function (p, s) { var m = typeof cdr === 'function' ? cdr.apply(this, arguments) : 1; try { if (s && s.type === '龍魔法' && on('transfer', p)) m *= 0.85; } catch (e) {} return m; };
    f.__shr = 1; W.__afkCdrMult = f;
  };
  var coreCls = function () { try { return W.LineageClassCombat.__cores.cls(); } catch (e) { return ''; } };
  var T_ = function (c) { return on('transfer') && coreCls() === c; };
  var ADD = {
    oathCap: function (v) { return T_('knight') ? N(v) + 1 : v; },          // 騎士：劍誓上限 3 → 4
    oathAdd: function (v) { return T_('knight') ? N(v) + 0.2 : v; },        //       誓約斬 +60% → +80%
    flagCd: function (v) { return T_('royal') ? N(v) - 3 : v; },            // 王族：王旗每 15 秒 → 12 秒
    flagDur: function (v) { return T_('royal') ? N(v) + 2 : v; },           //       持續 6 秒 → 8 秒
    spiritPer: function (v) { return T_('elf') ? Math.max(4, N(v) - 3) : v; },   // 妖精：每 10 箭 → 7 箭
    burstMult: function (v) { return T_('mage') ? N(v) * 1.3 : v; },        // 法師：元素爆發 250% → 325%
    backAdd: function (v) { return T_('dark') ? N(v) + 0.15 : v; },         // 黑暗妖精：背刺 +40% → +55%
    stepCd: function (v) { return T_('dark') ? Math.max(2, N(v) - 2) : v; },     //           影步每 8 秒 → 6 秒
    rageAdd: function (v) { return T_('warrior') ? N(v) + 2 : v; },         // 戰士：狂怒 8 秒 → 10 秒
    rageChain: function (v) { return T_('warrior') ? N(v) + 0.1 : v; },     //       連打 30% → 40%
    harvestAdd: function (v) { return T_('dragon') ? N(v) + 0.2 : v; },     // 龍騎士：收割 +60% → +80%
    cloneCap: function (v) { return T_('illusion') ? N(v) + 1 : v; },       // 幻術士：分身最多 2 → 3
    cloneHits: function (v) { return T_('illusion') ? N(v) + 1 : v; },      //         每個分身多擋 1 下
    comboCdr: function (v) { return on('transfer') ? N(v) + 4 : v; }        // 雙核共振冷卻 −4 秒
  };
  var DEF = { oathCap: 3, oathAdd: 0, flagCd: 15, flagDur: 6, spiritPer: 10, burstMult: 1, backAdd: 0, stepCd: 8, rageAdd: 0, rageChain: 0, harvestAdd: 0, cloneCap: 2, cloneHits: 0, comboCdr: 0 };
  var wrapHooks = function () {
    wrapCdr();
    var H = W.__afkCoreHooks || (W.__afkCoreHooks = {});
    Object.keys(ADD).forEach(function (k) {
      var o = H[k]; if (o && o.__shr) return;
      var f = function () { var v = typeof o === 'function' ? o.apply(this, arguments) : (o == null ? DEF[k] : o); if (v == null) v = DEF[k]; try { return ADD[k](v); } catch (e) { return v; } };
      f.__shr = 1; H[k] = f;
    });
  };
  W.__afkShrReso = {
    HALF: HALF, KIND: KIND, EFFECT: EFFECT, get: get, on: on,
    auraMul: function () { return on('school') ? 1.25 : 1; },
    borrowMul: function () { return on('transfer') ? 1.2 : 1; },
    ultMul: function (p) { return on('school', p) ? 0.85 : 1; },
    awkUlt: function (p) { return on('awaken', p) ? 45 : 60; },
    awkArt: function (p) { return on('awaken', p) ? 0.5 : 0; },
    awkPassive: function (p) { return on('awaken', p) ? 1.3 : 1; }
  };

  // ── 新舊界約停用：效果不再觸發；解鎖過的退結晶 ──
  C.active = function () { return null; };
  var refund = function () {
    var p = P(); if (!p || p.classicMode || p.shrMixRefunded != null) return;
    var s = p.sherineMixed, n = s && s.unlocked ? Object.keys(s.unlocked).filter(function (k) { return s.unlocked[k] === true; }).length : 0;
    if (n > 0 && typeof gainItem === 'function') {
      gainItem(CRYSTAL, 200 * n, true);
      try { if (typeof addLog === 'function') addLog('<span style="color:#f0abfc">新舊界約改成席琳共鳴，退還次元結晶 ' + (200 * n) + ' 個。</span>'); } catch (e) {}
    }
    p.sherineMixed = { schema: 1, unlocked: {}, active: '' };
    p.shrMixRefunded = n;
  };

  // ── 重抽（席琳神殿 次元的鍛造師 → 席琳面板） ──
  var cnt = function (id) { var p = P(); return p ? (p.inv || []).filter(function (e) { return e.id === id && !e.lock; }).reduce(function (s, e) { return s + (e.cnt == null ? 1 : N(e.cnt)); }, 0) : 0; };
  var take = function (id, n) { var p = P(); for (var i = 0; i < p.inv.length && n > 0; i++) { var e = p.inv[i]; if (e.id !== id || e.lock) continue; var have = e.cnt == null ? 1 : N(e.cnt), x = Math.min(n, have); e.cnt = have - x; n -= x; } p.inv = p.inv.filter(function (e) { return e.id !== id || e.cnt !== 0; }); };
  function reroll() {
    var p = P(); if (!p || p.dead || p.classicMode) throw Error('請在非經典模式操作');
    if (!/^town_/.test(String(mapState.current))) throw Error('請在村莊操作');
    if (W.__afkCraftLock && W.__afkCraftLock.on && W.__afkCraftLock.on()) throw Error(W.__afkCraftLock.MSG);
    var r = p._shrReso; if (!r || !(r.kind === 'half' || r.kind === 'full') || !r.draw) throw Error('身上要先穿 2 套以上的舊系套裝（5 件效果）');
    if (cnt(MIRROR) < 1) throw Error('倒影之鏡不夠');
    var worn = Object.keys(p._sherineSetCnt || {}).filter(function (g) { return g !== r.draw; });
    var pool = OLD.filter(function (g) { return g !== r.draw && worn.indexOf(g) < 0; });
    if (!pool.length) throw Error('沒有其他舊版套裝可以抽');
    take(MIRROR, 1);
    var g = pool[Math.floor(rng() * pool.length) % pool.length];
    remainsOf(p, r.olds).forEach(function (e) { e.shrDraw = g; });
    if (typeof recomputeStats === 'function') recomputeStats();
    try { if (typeof saveGame === 'function') saveGame(); } catch (e) {}
    return g;
  }
  W.__afkShrReso.reroll = reroll;

  function describe() {
    return '<p>同時穿兩套以上席琳套裝（每一套都開到 5 件效果，件數減免算進去），會依新系、舊系的套數結成「席琳共鳴」：</p>' +
      '<ul style="margin:4px 0 4px 18px;padding:0">' +
      '<li><b>2 套舊系</b>：從沒穿的舊版套裝裡隨機抽一套，得到它<b>一半</b>的能力。</li>' +
      '<li><b>4 套舊系</b>：抽到的那套得到<b>完整</b>的能力（2、3、5 件效果全部，夢域版的數字）。</li>' +
      '<li><b>2 套新系</b>：' + KIND.school.n + '（限' + KIND.school.need + '）——' + EFFECT.school + '。</li>' +
      '<li><b>2 套新系＋2 套舊系</b>：' + KIND.transfer.n + '（限' + KIND.transfer.need + '）——' + EFFECT.transfer + '。這個組合不抽舊版。</li>' +
      '<li><b>4 套新系</b>：' + KIND.awaken.n + '（限' + KIND.awaken.need + '）——' + EFFECT.awaken + '。</li></ul>' +
      '<p>3 套算 2 套。穿法跟角色對不上就沒有效果。抽到的套裝記在那幾件舊系遺骸上，穿上就鎖定；想換只能用倒影之鏡 1 個重抽（不會抽到原本那套和身上穿的），或把遺骸賣掉重新弄。</p>';
  }
  W.__afkShrReso.describe = describe;
  function halfRows() { return OLD.map(function (g) { return [esc(g), esc(HALF[g].t), esc(fullText(g))]; }); }
  W.__afkShrReso.halfRows = halfRows;

  function panel() {
    var p = P(), r = p && p._shrReso, h = '<div class="ax-h" style="margin-top:0">席琳共鳴</div>';
    if (!r) return h + '<div class="ax-note">穿上席琳套裝後這裡會顯示共鳴。</div>';
    h += '<div class="ax-note">新系 5 件效果：' + (r.news.length ? r.news.map(esc).join('、') : '無') + '　舊系 5 件效果：' + (r.olds.length ? r.olds.map(esc).join('、') : '無') + '</div>';
    if (!r.kind) h += '<div class="ax-note">目前沒有共鳴（要兩套以上都開到 5 件效果）。</div>';
    else {
      var k = KIND[r.kind];
      h += '<div class="ax-desc" style="margin:6px 0"><b style="color:#fde68a">' + esc(k.n) + '</b>' + (r.ok ? '　<span style="color:#86efac">生效中</span>' : '　<span style="color:#fca5a5">沒有效果（限' + esc(k.need) + '）</span>') + '</div>';
      if (EFFECT[r.kind]) h += '<div class="ax-note">' + esc(EFFECT[r.kind]) + '</div>';
      if (r.draw) {
        h += '<div class="ax-note">抽到：<b style="color:#f0abfc">' + esc(r.draw) + '</b>（' + (r.kind === 'full' ? '完整' : '一半') + '）——' + esc(r.kind === 'full' ? fullText(r.draw) : HALF[r.draw].t) + '</div>';
        h += '<div style="margin-top:6px"><button type="button" class="btn py-1 px-3" data-shr-reroll="1"' + (cnt(MIRROR) < 1 ? ' disabled' : '') + '>重抽（倒影之鏡 1，你有 ' + cnt(MIRROR) + '）</button></div>';
      }
    }
    h += '<details class="sf-rule"><summary>共鳴規則</summary><div class="ax-note">' + describe() + '</div></details>';
    return h;
  }
  W.__afkShrReso.panel = panel;

  // 掛進席琳面板：①② 界約換成共鳴
  var F = W.LineageSherineForge;
  if (F && F.mount) {
    var oMount = F.mount;
    F.mount = function (div) {
      var r = oMount.apply(this, arguments);
      try {
        var box = div.querySelector('#sherine-forge'); if (!box) return r;
        var fix = function () {
          if (box.querySelector('#shr-reso')) return;
          var hs = box.querySelectorAll('.ax-h'), cut = null;
          for (var i = 0; i < hs.length; i++) if (/遺骸淬鍊/.test(hs[i].textContent)) { cut = hs[i]; break; }
          var keepSel = box.querySelector('select[name="sherineNew"]');
          if (cut) cut.textContent = cut.textContent.replace(/^③\s*/, '');
          var sec = document.createElement('div'); sec.id = 'shr-reso'; sec.innerHTML = panel();
          while (box.firstChild && box.firstChild !== cut) box.removeChild(box.firstChild);
          box.insertBefore(sec, cut);
          if (keepSel && cut) { var lab = document.createElement('div'); lab.className = 'ax-note'; lab.style.margin = '4px 0'; lab.appendChild(document.createTextNode('淬鍊成新系：')); lab.appendChild(keepSel); box.insertBefore(lab, cut.nextSibling); }
        };
        fix();
        if (!box.__shrObs) { box.__shrObs = new MutationObserver(function () { fix(); }); box.__shrObs.observe(box, { childList: true }); }
        if (!box.__shrClick) {
          box.__shrClick = 1;
          box.addEventListener('click', async function (e) {
            var b = e.target.closest('[data-shr-reroll]'); if (!b || b.disabled) return;
            b.disabled = true;
            try { if (!await W.confirm('用倒影之鏡 1 個重抽舊版套裝？')) return; var g = reroll(); await W.alert('抽到：' + g); } catch (err) { await W.alert(err.message); }
            finally { var s = box.querySelector('#shr-reso'); if (s) s.innerHTML = panel(); }
          });
        }
      } catch (e) { console.warn('[sherine-reso] panel', e); }
      return r;
    };
    F.description = describe;
  }
  // 遺骸說明：新系那一行不再提界約
  var oDesc = W.buildItemDescHTML;
  if (typeof oDesc === 'function') W.buildItemDescHTML = function (e) {
    var h = oDesc.apply(this, arguments);
    try {
      if (typeof h === 'string') h = h.replace('已裂縫淬鍊，可計入新舊界約。', '已裂縫淬鍊。');
      if (typeof h === 'string' && e && e.shrDraw && DB.items[e.id] && DB.items[e.id].remains) h += '<br><span style="color:#f0abfc">席琳共鳴抽到：' + esc(e.shrDraw) + '</span>';
    } catch (x) {}
    return h;
  };

  setInterval(function () { try { wrapHooks(); refund(); } catch (e) {} }, 2000);
  try { wrapHooks(); } catch (e) {}
})(window);
