/* 合併檔（發版時自動產生，原始檔在各自的 .js）：afk-gdrift.js, afk-dollrift.js, afk-riftdungeons.js, afk-riftquest.js, afk-relic-newfx.js, afk-dimrelic.js */
;try{/*@ afk-gdrift.js */
/* ============================================================================
 * afk-gdrift.js — 時空裂痕新難度「GD之子的期待」的規則與新的裂痕補給（Ping 11-12 12:00／12:06／12:15／12:24；設計稿 docs/gd-rift-design.md）
 *
 *   難度本體（入口、只出頭目、60 分鐘起的曲線、沒有結算、掉落）在 afk-rift2.js；這裡是進場後的規則：
 *   ‧吃次元裂縫的規則：afk-dimrift 的 on() 會問 window.__afkGdRiftOn()。
 *   ‧保底不生效：afk-mio、afk-starcard 的保底問 window.__afkNoFloor()。
 *   ‧五屬性抗性：每 5 分鐘 −50（無屬性、火、水、風、地），沒有下限（afk-rift2 換階段時重算面板）。
 *   ‧治療降低：進場 10 分鐘起 −10%，每 10 分鐘再 −10%，最多 −80%。吸血不受影響。
 *       掛點：foulWaterHealMult（治療魔法、遺物治療）、AFK_RELIC_RUNTIME.foreignHeal 的藥水、AFK_RELIC_COMPANIONS.regenAmount 的 HP 自然恢復、
 *       js/03 團隊持續回復、afk-riftsupply 的兩種治癒藥水，都乘 window.__afkGdHealMult()。
 *   ‧傷害降低：進場 20 分鐘起 −10%，每 20 分鐘再 −10%，最多 −80%（AFK_CARD_COMBAT.damage：隊伍打怪）。
 *
 *   新的裂痕補給（所有時空裂痕都能用；離場消失；各自冷卻，不佔一般藥水冷卻）：見下面 SUP 表。
 *   自動使用：頭目時空暴走時，鐵壁藥劑、生命之泉沒效果就自動用；復活之羽帶著就在倒下時自動生效（每一場一次）。其他手動。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.enabled && !T.enabled('rift2')) return;
  if (typeof DB === 'undefined' || !DB.items) return;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var S = function () { return (typeof state !== 'undefined' && state) ? state : {}; };
  var tk = function () { return Number(S().ticks) || 0; };
  var esc = function (x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var say = function (h, silent) { try { if (!silent && typeof logSys === 'function' && !S().ff) logSys(h); } catch (e) {} };
  var GD = function () { return W.__afkGdTune || {}; };
  var R2 = function () { return W.__afkRift2 || null; };
  var inRift = function () { var s = S(); return !!(s.riftRun && typeof mapState !== 'undefined' && mapState && mapState.current === 'rift_battle'); };
  var gdOn = function () { return inRift() && S()._r2Mode === 'gd'; };
  // 次元裂縫規則、保底不生效只套在能進次元裂縫的角色（Ping 11-12 17:13）
  W.__afkGdRiftOn = function () { return gdOn() && !!S()._r2GdElite; };
  W.__afkNoFloor = function () { return W.__afkGdRiftOn(); };
  var mins = function () { var r = R2(); try { return r && r.minutes ? r.minutes() : 0; } catch (e) { return 0; } };
  var step = function (m, from, every, st, max) { return m < from ? 0 : Math.min(max, st * (1 + Math.floor((m - from) / every))); };

  // ── 補給的效果計時：p._gdSup = { buf: {key: 到期 tick}, cd: {key: 到期 tick} }（離場清掉）──
  var rec = function (p) { var r = p._gdSup; if (!r || typeof r !== 'object') r = p._gdSup = { buf: {}, cd: {} }; r.buf = r.buf || {}; r.cd = r.cd || {}; return r; };
  var buf = function (k, p) { p = p || P(); if (!p || !inRift()) return false; var b = (p._gdSup && p._gdSup.buf) || {}; return (b[k] || 0) > tk(); };

  // ── 治療降低、傷害降低 ──
  var healCut = function () { if (!gdOn()) return 0; var g = GD(), c = step(mins(), g.healFrom, g.healEvery, g.healStep, g.healMax); if (!c) return 0; if (buf('holy2') || buf('purify')) return 0; if (buf('holy1')) c /= 2; return c; };
  var dmgCut = function () { if (!gdOn()) return 0; var g = GD(), c = step(mins(), g.dmgFrom, g.dmgEvery, g.dmgStep, g.dmgMax); if (!c) return 0; if (buf('will2')) return 0; if (buf('will1')) c /= 2; return c; };
  W.__afkGdHealMult = function () { return 1 - healCut(); };
  W.__afkGdCuts = function () { return { heal: healCut(), dmg: dmgCut(), res: gdOn() ? Math.floor(mins() / (GD().resEvery || 5)) * (GD().resStep || 50) : 0 }; };
  var party = function (t) { var p = P(); if (!p || !t) return false; if (t === p) return true; if ((p.allies || []).indexOf(t) >= 0) return true; try { if (typeof petsOutList === 'function' && petsOutList().indexOf(t) >= 0) return true; } catch (e) {} return false; };

  if (typeof W.foulWaterHealMult === 'function') {
    var oFw = W.foulWaterHealMult;
    W.foulWaterHealMult = function (t) { var m = oFw.apply(this, arguments); try { var c = healCut(); if (c && party(t)) m *= 1 - c; } catch (e) {} return m; };
    try { (0, eval)('foulWaterHealMult = window.foulWaterHealMult'); } catch (e) {}
  }
  var hookObj = function () {
    var RR = W.AFK_RELIC_RUNTIME;
    if (RR && typeof RR.foreignHeal === 'function' && !RR.foreignHeal.__gd) {
      var oF = RR.foreignHeal, f = function (actor, amount, source) { var v = oF.apply(this, arguments); try { var c = healCut(); if (c && source === 'potion' && v > 0) v = Math.max(1, Math.floor(v * (1 - c))); } catch (e) {} return v; };
      f.__gd = true; try { RR.foreignHeal = f; } catch (e) {}
    }
    var RC = W.AFK_RELIC_COMPANIONS;
    if (RC && typeof RC.regenAmount === 'function' && !RC.regenAmount.__gd) {
      var oR = RC.regenAmount, g = function (owner, value, kind) { var v = oR.apply(this, arguments); try { var c = healCut(); if (c && kind === 'hp' && v > 0) v = v * (1 - c); } catch (e) {} return v; };
      g.__gd = true; try { RC.regenAmount = g; } catch (e) {}
    }
    var C = W.AFK_CARD_COMBAT;
    if (C && typeof C.damage === 'function' && !C.damage.__gd) {
      var oD = C.damage, h = function (actor, target, amount, opt) {
        try {
          if (inRift() && actor && !actor.mobId && target && target.mobId && amount > 0) {
            var k = 1 - dmgCut(); if (buf('rage')) k *= 1 + SUP.rage.v;
            if (k !== 1) amount = Math.max(1, Math.floor(amount * k));
          }
        } catch (e) {}
        return oD.call(this, actor, target, amount, opt);
      };
      h.__gd = true; C.damage = h;
    }
  };
  hookObj(); W.addEventListener('load', hookObj);

  // ── 五屬性抗性每 5 分鐘 −50（沒有下限）──
  var RES5 = ['resNone', 'resFire', 'resWater', 'resWind', 'resEarth'];
  if (typeof W.recomputeStats === 'function') {
    var oRe = W.recomputeStats;
    W.recomputeStats = function () {
      var r = oRe.apply(this, arguments);
      try { var p = P(); if (p && p.d && gdOn()) { var cut = W.__afkGdCuts().res; if (cut) RES5.forEach(function (k) { p.d[k] = (Number(p.d[k]) || 0) - cut; }); } } catch (e) {}
      return r;
    };
    try { (0, eval)('recomputeStats = window.recomputeStats'); } catch (e) {}
  }

  // ── 新的裂痕補給 ──
  //   c＝戰勳、sec＝效果秒數、cd＝冷卻秒數、v＝數值
  var SUP = {
    iron:   { id: 'afk_rift_iron',   n: '鐵壁藥劑',   c: 150,  sec: 30, cd: 60,  v: 0.30, d: '30 秒內，你與傭兵受到的傷害 −30%。冷卻 60 秒。頭目時空暴走時會自動使用。' },
    ward:   { id: 'afk_rift_ward',   n: '時之庇護',   c: 400,  sec: 3,  cd: 120,          d: '你與傭兵無敵 3 秒（真實傷害也擋）。冷卻 120 秒。' },
    spring: { id: 'afk_rift_spring', n: '生命之泉',   c: 200,  sec: 30, cd: 60,  v: 0.03, d: '30 秒內，你與傭兵每秒回復最大 HP 的 3%。冷卻 60 秒。頭目時空暴走時會自動使用。' },
    cut:    { id: 'afk_rift_cut',    n: '裂隙斬殺符', c: 300,            cd: 30,           d: '直接擊殺目前的目標（只能對一般怪物用，不能對頭目用）。冷卻 30 秒。' },
    bcut:   { id: 'afk_rift_bcut',   n: '頭目斬殺符', c: 1000,           cd: 300, v: 0.30, w: 0.20, d: '目前的目標是頭目時：HP 30% 以下直接擊殺；30% 以上扣它最大 HP 的 20%。冷卻 300 秒。' },
    rage:   { id: 'afk_rift_rage',   n: '狂戰藥劑',   c: 250,  sec: 30, cd: 90,  v: 0.30, d: '30 秒內，你與傭兵造成的傷害 +30%。冷卻 90 秒。' },
    flow:   { id: 'afk_rift_flow',   n: '魔力洪流',   c: 150,  sec: 30, cd: 90,           d: '30 秒內施放技能不消耗 MP。冷卻 90 秒。' },
    purify: { id: 'afk_rift_purify', n: '淨化之光',   c: 300,  sec: 10, cd: 120,          d: '清除負面狀態，10 秒內免疫負面狀態；這 10 秒內「GD之子的期待」的治療降低不生效。冷卻 120 秒。' },
    glass:  { id: 'afk_rift_glass',  n: '時之沙漏',   c: 350,  sec: 30, cd: 120,          d: '頭目的時空暴走歸零，30 秒內不再累積。冷卻 120 秒。' },
    feather:{ id: 'afk_rift_feather',n: '復活之羽',   c: 800,                             d: '你倒下時，以 50% HP 原地站起來一次（帶著就會自動生效；每一場最多一次）。' },
    will1:  { id: 'afk_rift_will1',  n: '不屈戰意',   c: 1000, sec: 60, cd: 180,          d: '60 秒內，「GD之子的期待」的傷害降低減半。冷卻 180 秒。' },
    will2:  { id: 'afk_rift_will2',  n: '破界戰意',   c: 2000, sec: 60, cd: 300,          d: '60 秒內，「GD之子的期待」的傷害降低不生效。冷卻 300 秒。' },
    holy1:  { id: 'afk_rift_holy1',  n: '聖泉祝福',   c: 1000, sec: 60, cd: 180,          d: '60 秒內，「GD之子的期待」的治療降低減半。冷卻 180 秒。' },
    holy2:  { id: 'afk_rift_holy2',  n: '聖泉恩典',   c: 2000, sec: 60, cd: 300,          d: '60 秒內，「GD之子的期待」的治療降低不生效。冷卻 300 秒。' }
  };
  var ORDER = ['iron', 'ward', 'spring', 'cut', 'bcut', 'rage', 'flow', 'purify', 'glass', 'feather', 'will1', 'will2', 'holy1', 'holy2'];
  var BY_ID = {}; ORDER.forEach(function (k) { BY_ID[SUP[k].id] = k; });
  var A = function () { return W.AFK_TTMI_ITEMS || null; };
  (function define() {
    var a = A(), img = function (sid) { try { var id = a && a.resolve ? a.resolve(sid) : null, d = id && DB.items[id]; return (d && d.img) || ''; } catch (e) { return ''; } };
    var IMG = { iron: 12035, ward: 12038, spring: 12030, cut: 12038, bcut: 12038, rage: 12031, flow: 12034, purify: 12038, glass: 12033, feather: 12029, will1: 12032, will2: 12032, holy1: 12030, holy2: 12030 };
    ORDER.forEach(function (k) {
      var s = SUP[k];
      if (!DB.items[s.id]) DB.items[s.id] = { n: s.n + '（裂痕專用）', type: 'misc', req: 'all', gachaWeight: 0, p: 0, ttmiRiftOnly: true, noTrade: true, eff: 'ttmi_item', c: 'text-violet-300', img: img(IMG[k]) };
      DB.items[s.id].d = s.d + ' 僅限時空裂痕內使用，離場後消失。';
      DB.items[s.id].ttmiCost = s.c; DB.items[s.id].img = 'assets/icons/rift-supply/rift_' + k + '.webp';   // GPT 11-12 新圖
      if (a && typeof a.addRift === 'function') a.addRift(s.id);
    });
  })();
  var cdLeft = function (p, k) { var c = rec(p).cd; return Math.max(0, (c[k] || 0) - tk()); };
  var consume = function (p, it) { it.cnt = (it.cnt || 1) - 1; if (it.cnt <= 0) p.inv.splice(p.inv.indexOf(it), 1); };
  var target = function (boss) {
    var ms = (typeof mapState !== 'undefined' && mapState && mapState.mobs) || [], i = mapState.targetIdx;
    var ok = function (m) { return m && !m._dead && (m.curHp || 0) > 0 && m.race !== '建築' && !!m.boss === boss; };
    if (i >= 0 && ok(ms[i])) return i;
    for (var j = 0; j < ms.length; j++) if (ok(ms[j])) return j;
    return -1;
  };
  var finish = function (idx) { var m = mapState.mobs[idx]; m.curHp = 0; try { if (typeof W.killMob === 'function') W.killMob(idx); } catch (e) { console.warn('[AFK-gdrift] kill', e); } };
  var use = function (it, silent) {
    var p = P(), k = it && BY_ID[it.id]; if (!k || !p) return null;
    var s = SUP[k], r = rec(p), t = tk();
    if (!inRift()) { say('<span class="text-amber-300">' + s.n + '只能在時空裂痕裡使用。</span>', silent); return false; }
    if (p.dead) return false;
    if (k === 'feather') { say('<span class="text-amber-300">復活之羽帶著就會在你倒下時自動生效。</span>', silent); return false; }
    var left = cdLeft(p, k); if (left > 0) { say('<span class="text-amber-300">' + s.n + '還在冷卻（' + Math.ceil(left / 10) + ' 秒）。</span>', silent); return false; }
    if (k === 'cut' || k === 'bcut') {
      var idx = target(k === 'bcut'); if (idx < 0) { say('<span class="text-amber-300">' + (k === 'bcut' ? '目前沒有頭目可以用。' : '目前沒有一般怪物可以用（不能對頭目用）。') + '</span>', silent); return false; }
      var m = mapState.mobs[idx];
      if (k === 'cut' || (m.curHp || 0) <= (m.hp || 1) * s.v) { finish(idx); say('<span class="font-bold" style="color:#f0abfc;">✦ ' + s.n + '：' + esc(m.n) + ' 被直接斬殺了。</span>', silent); }
      else { m.curHp = Math.max(1, Math.floor((m.curHp || 0) - (m.hp || 0) * s.w)); say('<span class="font-bold" style="color:#f0abfc;">✦ ' + s.n + '：' + esc(m.n) + ' 被削去最大 HP 的 ' + Math.round(s.w * 100) + '%。</span>', silent); }
    } else if (k === 'glass') {
      var R = R2(); try { if (R && R.calm) R.calm(); } catch (e) {}
      r.buf[k] = t + s.sec * 10;
    } else if (k === 'purify') {
      try { var RS = W.__afkRiftSupply; var st = p.statuses || {}; Object.keys(st).forEach(function (x) { if (/^(stun|freeze|stone|paralyze|sleep|silence|magicseal|poison|venom|deadlyPoison|burn|scald|evilAura|weaken|disease|blind|potionFrost|foulWater|slow|slowAtk|bind|bleed|curse|fear|confuse|mrDown|acDown)$/.test(x) && st[x] > 0) st[x] = 0; }); } catch (e) {}
      p._afkRiftImmune = Math.max(p._afkRiftImmune || 0, t + s.sec * 10);   // afk-riftsupply 的「免疫負面狀態」
      r.buf[k] = t + s.sec * 10;
    } else {
      r.buf[k] = t + s.sec * 10;
    }
    if (s.cd) r.cd[k] = t + s.cd * 10;
    consume(p, it);
    try { if (typeof renderTabs === 'function' && !silent) renderTabs(); } catch (e) {}
    say('使用了 ' + DB.items[it.id].n + '。', silent);
    return true;
  };
  if (typeof W.useItem === 'function') {
    var oUse = W.useItem;
    W.useItem = function (uidv, silent) {
      var p = P(), it = p && (p.inv || []).find(function (x) { return x && x.uid === uidv; });
      if (it && BY_ID[it.id]) { try { return use(it, silent); } catch (e) { console.warn('[AFK-gdrift]', e); return false; } }
      return oUse.apply(this, arguments);
    };
    try { (0, eval)('useItem = window.useItem'); } catch (e) {}
  }
  // 鐵壁藥劑：受到的傷害 −30%；時之庇護：無敵
  (W.__afkTakenMods = W.__afkTakenMods || []).push(function (ent) { if (!party(ent)) return 1; if (buf('ward')) return 0; return buf('iron') ? 1 - SUP.iron.v : 1; });
  var hookTrue = function () {
    var o = W.__afkTrueCut; if (o && o.__gd) return;
    var f = function (t, dmg) { var v = typeof o === 'function' ? o.apply(this, arguments) : dmg; try { if (v > 0 && party(t) && buf('ward')) v = 0; } catch (e) {} return v; };
    if (o) Object.keys(o).forEach(function (k) { f[k] = o[k]; });   // 保留裡面那幾層的標記（聖衣光輝、骸之護符）
    f.__gd = true; W.__afkTrueCut = f;
  };
  hookTrue(); W.addEventListener('load', hookTrue);
  // 復活之羽：倒下時以 50% HP 站起來（每一場一次）
  if (typeof W.killPlayer === 'function') {
    var oKill = W.killPlayer;
    W.killPlayer = function () {
      try {
        var p = P(), s = S();
        if (p && inRift() && s._gdFeather !== s.riftStartMs) {
          var it = (p.inv || []).find(function (x) { return x && x.id === SUP.feather.id && !x.lock && x.cnt > 0; });
          if (it) {
            s._gdFeather = s.riftStartMs; consume(p, it);
            p.hp = Math.max(1, Math.floor((p.mhp || 1) * 0.5)); p.dead = false;
            say('<span class="font-bold" style="color:#f0abfc;">🪶 復活之羽燃燒起來——你以一半的 HP 重新站了起來。</span>');
            try { if (typeof updateUI === 'function') updateUI(); } catch (e) {}
            return;
          }
        }
      } catch (e) { console.warn('[AFK-gdrift] feather', e); }
      return oKill.apply(this, arguments);
    };
    try { (0, eval)('killPlayer = window.killPlayer'); } catch (e) {}
  }
  // 每秒：生命之泉回血、魔力洪流補滿 MP、時之沙漏壓住暴走、自動使用；離場清掉
  var find = function (p, k) { var id = SUP[k].id; return (p.inv || []).find(function (x) { return x && x.id === id && !x.lock && x.cnt > 0; }); };
  var second = function (p) {
    var R = R2(), en = null; try { en = R && R.enrage ? R.enrage() : null; } catch (e) {}
    if (en && en.pct > 0) ['iron', 'spring'].forEach(function (k) { if (!buf(k, p) && cdLeft(p, k) <= 0) { var it = find(p, k); if (it) use(it, true); } });
    if (buf('spring', p)) {
      var hm = W.__afkGdHealMult();
      [p].concat(GiranPartyView.combatAllies(p)).forEach(function (t) {
        if (!t || t._downed || t.dead) return; var mh = Number(t.mhp) || 0, add = Math.max(1, Math.floor(mh * SUP.spring.v * hm));
        if (t === p) p.hp = Math.min(p.mhp, (p.hp || 0) + add); else if ((t.curHp || 0) > 0) t.curHp = Math.min(mh, (t.curHp || 0) + add);
      });
    }
    if (buf('glass', p)) { try { if (en && en.pct > 0 && R.calm) R.calm(); } catch (e) {} }
  };
  if (typeof W.tick === 'function') {
    var oTick = W.tick;
    W.tick = function () {
      var r = oTick.apply(this, arguments);
      try {
        var p = P(); if (!p) return r;
        if (!inRift()) { if (p._gdSup) delete p._gdSup; return r; }
        if (buf('flow', p)) p.mp = p.mmp;   // 魔力洪流：效果中 MP 一直是滿的
        if (!p.dead && tk() % 10 === 0) second(p);
      } catch (e) { console.warn('[AFK-gdrift] tick', e); }
      return r;
    };
    try { (0, eval)('tick = window.tick'); } catch (e) {}
  }

  // ── 時空裂痕入口：GD之子的期待 ──
  if (typeof W.renderRiftEntrance === 'function') {
    var oRender = W.renderRiftEntrance;
    W.renderRiftEntrance = function (container) {
      var r = oRender.apply(this, arguments);
      try {
        if (!container || typeof W.afkGdEnter !== 'function') return r;
        var p = P(), g = GD(), best = p && Number(p.afkGdBest) || 0;
        var div = document.createElement('div');
        div.className = 'rounded-lg p-3 text-sm leading-relaxed text-slate-200';
        div.style.cssText = 'background:#1a0b24cc;border:1px solid #c026d3';
        var elite = (function () { try { var D = W.__afkDimRift; return !!(D && D.canOpen && p && D.canOpen(p) === ''); } catch (e) { return false; } })();
        div.innerHTML = '<button type="button" id="afk-gd-enter" class="btn w-full py-3 text-lg font-bold text-white" style="background:#701a75;border:1px solid #f0abfc">🌀 GD之子的期待</button>'
          + '<div class="mt-2 text-xs text-slate-400">規則、難度與掉落請看 <a href="javascript:void(0)" class="underline text-sky-300" onclick="window.AFK_WIKI_API&&AFK_WIKI_API.goto({tab:\'rift\'})">📚 小百科「時空裂痕」</a></div>'   // 11-22 Ping：難度說明統一放小百科
          + '<div class="text-fuchsia-300">最久紀錄：' + (best ? Math.floor(best) + ' 分鐘' : '還沒有') + '</div>';
        (container.firstElementChild || container).appendChild(div);
        var b = div.querySelector('#afk-gd-enter'); if (b) b.onclick = function () { W.afkGdEnter(); };
      } catch (e) { console.warn('[AFK-gdrift] entrance', e); }
      return r;
    };
  }

  W.__afkGdRift = { SUP: SUP, ORDER: ORDER, use: use, healCut: healCut, dmgCut: dmgCut, buf: buf };
})();

}catch(e){try{console.error("[pack] afk-gdrift.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-dollrift.js */
/* afk-dollrift.js — 魔法娃娃 7～10 階（次元裂縫，32 隻）
 *   設計稿 docs/mio-doll-rift-design.md 第二節；圖 assets/doll/rift/doll_<階>_<路線>.webp（GPT 柔暗版 v3，11-11 20:45 交件）。
 *   取得：王之徽章 1,000 → 隨機一隻七階；王者鑽石卡 10 張抽一次 → 30% 隨機八階（連續 9 次沒中，第 10 次必中）。
 *   合成：同階 2 隻 → 高一階隨機路線；7→8 50%、8→9 30%、9→10 10%；失敗吃 1 隻退 1 隻；同階連續失敗 9 次，第 10 次必中。
 *   哈瑪不算在裡面（不是材料、不在名單）。核心的 DOLL_BY_TIER 不放這 32 隻，避免被一般合成、六階重組、袋子拿去用。
 *   不做滑鼠游標（Ping 11-11 19:58）。經典模式沒有；外掛開關 dollrift。
 */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'dollrift', name: '魔法娃娃 7～10 階', group: '遊戲內容', desc: '次元裂縫的魔法娃娃：王之徽章換七階、王者鑽石卡抽八階、往上合成（魔法娃娃商人）' });
  if (T && !T.enabled('dollrift')) return;
  if (typeof DB === 'undefined' || !DB.items) return;
  var X = W.__afkProc;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var S = function () { return (typeof state !== 'undefined' && state) ? state : {}; };
  var tk = function () { return Number(S().ticks) || 0; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var sys = function (h) { try { logSys(h); } catch (e) {} };
  var inRift = function () { try { return !!(W.__afkDimRift && W.__afkDimRift.on()); } catch (e) { return false; } };
  var BADGE = 'afk_mb_badge', BADGE_N = 1000, DRAW_N = 10, DRAW_RATE = 30, PITY = 10;
  var RATE = { 7: 50, 8: 30, 9: 10 };
  var CN = { 7: '七階', 8: '八階', 9: '九階', 10: '十階' }, COL = { 7: 'c-doll7', 8: 'c-doll8', 9: 'c-doll9', 10: 'c-doll10' };
  var BASE = { hpR: [25, 30, 35, 40], mpR: [12, 15, 18, 20], mhp: [200, 300, 400, 500], mr: [12, 15, 18, 20] };
  var EXP = [12, 15, 18, 22], EXP_RULE = 5;   // 11-23 Ping：經驗值獲得量（共通）；統御（王族）路線再 +5%
  // 路線：平常的能力（items 上的數值、或 fx 動態）＋裂縫專屬
  var R = [
    { k: 'rule', n: '統御', cls: '王族', st: {}, fx: { ally: [4, 6, 8, 10] }, rift: { allyEro: [10, 15, 20, 25] },
      txt: function (i) { return '傭兵、召喚物造成的傷害 +' + this.fx.ally[i] + '%'; }, rtxt: function (i) { return '傭兵受到的地圖侵蝕扣血 −' + this.rift.allyEro[i] + '%'; } },
    { k: 'wall', n: '堅壁', cls: '騎士', st: { dr: [12, 15, 18, 22] }, fx: {}, rift: { ero: [8, 12, 16, 20] },
      txt: function (i) { return '傷害減免 +' + this.st.dr[i]; }, rtxt: function (i) { return '你受到的地圖侵蝕扣血 −' + this.rift.ero[i] + '%'; } },
    { k: 'arrow', n: '遠矢', cls: '妖精', st: { rangedDmg: [5, 6, 8, 10], rangedHit: [10, 12, 15, 20] }, fx: {}, rift: { light: [60, 50, 40, 30] },
      txt: function (i) { return '遠距離傷害 +' + this.st.rangedDmg[i] + '、遠距離命中 +' + this.st.rangedHit[i]; }, rtxt: function (i) { return '光蝕每 ' + this.rift.light[i] + ' 秒自動少 1 層'; } },
    { k: 'star', n: '星詠', cls: '法師', st: { mdmg: [6, 8, 10, 12], magicHit: [3, 4, 5, 6] }, fx: {}, rift: { magic: [5, 8, 11, 15] },
      txt: function (i) { return '魔法傷害 +' + this.st.mdmg[i] + '、魔法命中 +' + this.st.magicHit[i]; }, rtxt: function (i) { return '攻擊魔法造成的傷害 +' + this.rift.magic[i] + '%'; } },
    { k: 'shade', n: '影刃', cls: '黑暗妖精', st: {}, fx: { crit: [2, 3, 4, 5] }, rift: { boss: [4, 6, 8, 10] },
      txt: function (i) { return '近距離爆擊率 +' + this.fx.crit[i] + '%'; }, rtxt: function (i) { return '對頭目造成的傷害 +' + this.rift.boss[i] + '%'; } },
    { k: 'breath', n: '龍息', cls: '龍騎士', st: { meleeDmg: [5, 6, 8, 10], resFire: [15, 20, 25, 30], resWater: [15, 20, 25, 30], resWind: [15, 20, 25, 30], resEarth: [15, 20, 25, 30] }, fx: {}, rift: { eroStat: [10, 20, 30, 40] },
      txt: function (i) { return '近距離傷害 +' + this.st.meleeDmg[i] + '、火水風地抗性 +' + this.st.resFire[i]; }, rtxt: function (i) { return '地圖侵蝕造成的 AC、魔防、抗性下降 −' + this.rift.eroStat[i] + '%'; } },
    { k: 'dream', n: '幻夢', cls: '幻術士', st: { mdmg: [5, 6, 8, 10], abnormalResist: [5, 8, 11, 15] }, fx: {}, rift: { weight: [800, 1200, 1600, 2000] },
      txt: function (i) { return '魔法傷害 +' + this.st.mdmg[i] + '、異常狀態抵抗 +' + this.st.abnormalResist[i] + '%'; }, rtxt: function (i) { return '負重上限 +' + this.rift.weight[i].toLocaleString(); } },
    { k: 'will', n: '不屈', cls: '戰士', st: { meleeHit: [10, 12, 15, 20] }, fx: { mhpPct: [3, 4, 5, 6] }, rift: { heal: [6, 9, 12, 15] },
      txt: function (i) { return '最大 HP 再 +' + this.fx.mhpPct[i] + '%、近距離命中 +' + this.st.meleeHit[i]; }, rtxt: function (i) { return '受到的治療 +' + this.rift.heal[i] + '%'; } }
  ];
  var NAMES = {
    7: ['縫口的學徒', '天梯守衛', '搜尋之光', '監視之眼', '時之蛀蟲', '燃燼的礦工', '呼喊者', '守門影'],
    8: ['鏽蝕的鐘匠', '鐘擺守衛', '墜星', '裂痕的窺視者', '漂流墓船的船長', '熔岩挖掘者 博格', '映照者 米菈', '冬至夜的守門影'],
    9: ['無盡的守門者', '停擺之主 克羅諾斯塔', '星蝕者 艾斯崔亞', '最早的那一點光', '你的倒影', '深淵的大王烏賊', '次元裂隙', '時之沙的旅人'],
    10: ['縫口', '第一世的你', '織星者', '說書人', '第二世的你', '墮光天使 阿納金', '歸一之光', '縫天之人']
  };
  var ACT = { 9: 90, 10: 60 };   // 裂縫主動：秒
  var idOf = function (t, k) { return 'doll_rift_' + t + '_' + k; };
  var imgOf = function (t, k, big) { return 'assets/doll/rift/doll_' + t + '_' + k + (big ? '_256' : '') + '.webp'; };
  var BY = {}, LIST = [], TIER_IDS = { 7: [], 8: [], 9: [], 10: [] };

  try { if (!document.getElementById('afk-dollrift-css')) { var cs = document.createElement('style'); cs.id = 'afk-dollrift-css';
    cs.textContent = '.c-doll8{color:#cbd5e1!important;text-shadow:0 0 1px #000,0 0 6px rgba(203,213,225,.55)}.c-doll9{color:#fcd34d!important;text-shadow:0 0 1px #000,0 0 7px rgba(252,211,77,.6)}.c-doll10{color:#e9d5ff!important;text-shadow:0 0 1px #000,0 0 6px rgba(168,85,247,.8),0 0 10px rgba(56,189,248,.45)}'
      + '.afk-dr-sec{margin:0 16px 12px;border:1px solid #6d28d9;border-radius:8px;background:rgba(15,10,30,.6);padding:10px 12px}.afk-dr-sec h4{font-weight:700;color:#c4b5fd;margin:0 0 6px}.afk-dr-row{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;background:rgba(2,6,23,.5);border:1px solid #334155;border-radius:6px;padding:7px 10px;margin:6px 0;font-size:13px}'
      + '.afk-dr-row button{padding:4px 10px;font-size:12px;font-weight:700;border-radius:6px;border:1px solid #7c3aed;background:#4c1d95;color:#f5f3ff}.afk-dr-row button:disabled{opacity:.45;cursor:not-allowed;background:#334155;border-color:#475569}'
      + '.afk-dr-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(76px,1fr));gap:6px;margin-top:6px}.afk-dr-cell{text-align:center;font-size:11px;line-height:1.25;color:#cbd5e1;border:1px solid #334155;border-radius:6px;padding:4px 2px;background:#0b1020}.afk-dr-cell img{width:64px;height:64px;display:block;margin:0 auto 2px}.afk-dr-cell.off img{filter:grayscale(1) brightness(.45)}.afk-dr-cell b{display:block;color:#94a3b8;font-weight:400}.afk-dr-note{font-size:12px;color:#94a3b8;margin:2px 0}';
    (document.head || document.documentElement).appendChild(cs); } } catch (e) {}

  // ── 道具 ──
  [7, 8, 9, 10].forEach(function (t) {
    var i = t - 7;
    R.forEach(function (r, ri) {
      var id = idOf(t, r.k), name = NAMES[t][ri];
      var d = { n: '魔法娃娃：' + name, type: 'acc', slot: 'doll', req: 'all', safe: 0, p: 0, doll: true, dollTier: t, noEnhance: true, gachaWeight: 0, c: COL[t], img: imgOf(t, r.k), afkRiftDoll: { t: t, k: r.k } };
      Object.keys(BASE).forEach(function (s) { d[s] = BASE[s][i]; });
      Object.keys(r.st).forEach(function (s) { d[s] = (d[s] || 0) + r.st[s][i]; });
      d.expBonus = EXP[i] + (r.k === 'rule' ? EXP_RULE : 0);
      var parts = ['HP 恢復 +' + BASE.hpR[i], 'MP 恢復 +' + BASE.mpR[i], '最大 HP +' + BASE.mhp[i], '魔防 +' + BASE.mr[i], '經驗值獲得量 +' + d.expBonus + '%', r.txt(i)];
      var rp = [r.rtxt(i)]; if (ACT[t]) rp.push('每 ' + ACT[t] + ' 秒自動發動「縫光」：全隊光蝕 −3 層、5 秒內地圖侵蝕暫停'); if (t === 10) rp.push('造成的傷害 +6%、受到的傷害 −6%');
      d.d = CN[t] + '魔法娃娃（次元裂縫・' + r.n + '）。' + parts.join('、') + '。在次元裂縫裡另外有：' + rp.join('；') + '。';
      if (!DB.items[id]) DB.items[id] = d; else { DB.items[id].expBonus = d.expBonus; DB.items[id].d = d.d; }
      var row = { id: id, t: t, i: i, k: r.k, r: r, n: name };
      BY[id] = row; LIST.push(row); TIER_IDS[t].push(id);
    });
  });

  // ── 存檔資料 ──
  var store = function (p) { p = p || P(); if (!p) return { pity: {}, draw: 0 }; var s = p.afkDollRift && typeof p.afkDollRift === 'object' ? p.afkDollRift : (p.afkDollRift = {}); if (!s.pity || typeof s.pity !== 'object') s.pity = {}; s.draw = Number(s.draw) || 0; s.seen = s.seen || {}; return s; };
  var cnt = function (id) { return typeof questCountId === 'function' ? questCountId(id) : 0; };
  var invTier = function (t) { var p = P(); if (!p) return []; return (p.inv || []).filter(function (it) { var r = it && BY[it.id]; return r && r.t === t && !it.lock && (it.cnt || 1) > 0; }); };
  var tierCount = function (t) { return invTier(t).reduce(function (s, it) { return s + (it.cnt || 1); }, 0); };
  var takeTier = function (t, n) {   // 只吃背包、未鎖定；回傳吃掉的 id
    var p = P(), out = [];
    for (var j = 0; j < p.inv.length && out.length < n; j++) { var it = p.inv[j], r = BY[it.id]; if (!r || r.t !== t || it.lock) continue; var c = it.cnt || 1, k = Math.min(c, n - out.length); for (var q = 0; q < k; q++) out.push(it.id); it.cnt = c - k; }
    p.inv = p.inv.filter(function (it) { return it.cnt == null || it.cnt > 0; });
    return out;
  };
  var diaCards = function () { var p = P(); if (!p) return 0; return (p.inv || []).reduce(function (s, it) { return s + (it && /^bcard_d_/.test(it.id) && !it.lock ? (it.cnt || 1) : 0); }, 0); };
  var takeDia = function (n) { var p = P(); for (var j = 0; j < p.inv.length && n > 0; j++) { var it = p.inv[j]; if (!/^bcard_d_/.test(it.id) || it.lock) continue; var k = Math.min(it.cnt || 1, n); it.cnt = (it.cnt || 1) - k; n -= k; } p.inv = p.inv.filter(function (it) { return it.cnt == null || it.cnt > 0; }); };
  var pick = function (t) { var a = TIER_IDS[t]; return a[Math.floor(Math.random() * a.length)]; };
  var give = function (id) { try { gainItem(id, 1, true, true); } catch (e) {} store().seen[id] = 1; };
  var nameHtml = function (id) { var d = DB.items[id] || {}; return '<span class="' + (d.c || '') + ' font-bold">' + esc(d.n || id) + '</span>'; };
  var after = function () { try { if (typeof _dollAfterChange === 'function') _dollAfterChange(); else { calcStats(); renderTabs(true); updateUI(); saveGame(); } } catch (e) {} var c = document.getElementById('interaction-content'); if (c && c.querySelector('#afk-dollrift')) try { W.renderCardSynth(c); } catch (e) {} };
  var ok = function () { var p = P(); return !!(p && !p.classicMode); };

  var exchange = function () {
    if (!ok()) return; if (cnt(BADGE) < BADGE_N) { sys('<span class="text-red-400">王之徽章不夠（要 ' + BADGE_N.toLocaleString() + ' 個）。</span>'); return; }
    questConsumeId(BADGE, BADGE_N); var id = pick(7); give(id);
    sys('<span class="text-violet-300 font-bold">🪆 王之徽章 ×' + BADGE_N.toLocaleString() + ' 換到了 </span>' + nameHtml(id) + '！'); after();
  };
  var draw = function () {
    if (!ok()) return; if (diaCards() < DRAW_N) { sys('<span class="text-red-400">王者鑽石卡不夠（要 ' + DRAW_N + ' 張）。</span>'); return; }
    takeDia(DRAW_N); var s = store(), sure = s.draw >= PITY - 1, win = sure || Math.random() * 100 < DRAW_RATE;
    if (win) { s.draw = 0; var id = pick(8); give(id); sys('<span class="text-slate-200 font-bold">🎴 王者鑽石卡 ×' + DRAW_N + '：抽中了 </span>' + nameHtml(id) + '！' + (sure ? '<span class="text-amber-300 text-xs">（保底）</span>' : '')); }
    else { s.draw++; sys('<span class="text-slate-400">🎴 王者鑽石卡 ×' + DRAW_N + '：沒有抽中……</span><span class="text-amber-300 text-xs">（保底 ' + s.draw + '/' + (PITY - 1) + '）</span>'); }
    after();
  };
  var synth = function (t) {
    t = +t; if (!ok() || !RATE[t]) return; if (tierCount(t) < 2) { sys('<span class="text-red-400">' + CN[t] + '魔法娃娃不足 2 隻（未鎖定、在背包）。</span>'); return; }
    var used = takeTier(t, 2), s = store(), pit = Number(s.pity[t]) || 0, sure = pit >= PITY - 1, win = sure || Math.random() * 100 < RATE[t];
    if (win) { s.pity[t] = 0; var id = pick(t + 1); give(id); sys('<span class="text-amber-200 font-bold">🪆 合成成功！</span>得到 ' + nameHtml(id) + '。' + (sure ? '<span class="text-amber-300 text-xs">（保底）</span>' : '')); }
    else { s.pity[t] = pit + 1; var back = used[Math.floor(Math.random() * used.length)]; give(back); sys('<span class="text-slate-400">🪆 合成失敗……</span>退還 ' + nameHtml(back) + '。<span class="text-amber-300 text-xs">（' + CN[t] + '保底 ' + s.pity[t] + '/' + (PITY - 1) + '）</span>'); }
    after();
  };

  // 11-17：同階一次合成多次（×10／×20／×30／全部）；機率、保底每次照算，訊息只出一條總結
  var askAll = 0;
  var synthMany = function (t, n) {
    t = +t; n = +n || 0; askAll = 0; if (!ok() || !RATE[t]) return;
    if (tierCount(t) < 2) { sys('<span class="text-red-400">' + CN[t] + '魔法娃娃不足 2 隻（未鎖定、在背包）。</span>'); after(); return; }
    var s = store(), done = 0, win = 0, sure = 0, got = {}, back = 0;
    while ((n === 0 || done < n) && tierCount(t) >= 2 && done < 100000) {
      var used = takeTier(t, 2); if (used.length < 2) { used.forEach(give); break; }
      var pit = Number(s.pity[t]) || 0, sr = pit >= PITY - 1, w = sr || Math.random() * 100 < RATE[t];
      done++;
      if (w) { s.pity[t] = 0; win++; if (sr) sure++; var id = pick(t + 1); give(id); got[id] = (got[id] || 0) + 1; }
      else { s.pity[t] = pit + 1; back++; give(used[Math.floor(Math.random() * used.length)]); }
    }
    var gl = Object.keys(got).map(function (id) { return nameHtml(id) + (got[id] > 1 ? '×' + got[id] : ''); }).join('、');
    sys('<span class="text-amber-200 font-bold">🪆 ' + CN[t] + '合成 ×' + done + '：</span>成功 ' + win + ' 次' + (sure ? '（含保底 ' + sure + ' 次）' : '') + (gl ? '，得到 ' + gl : '') + '；失敗 ' + back + ' 次（退還 ' + back + ' 隻）。<span class="text-amber-300 text-xs">（' + CN[t] + '保底 ' + (Number(s.pity[t]) || 0) + '/' + (PITY - 1) + '）</span>');
    after();
  };
  var askMany = function (t) { askAll = +t; after(); };
  var noMany = function () { askAll = 0; after(); };
  var manyBtns = function (t, n) {
    var dis = n >= 2 ? '' : ' disabled';
    if (askAll === t) return '<div class="afk-dr-row" style="justify-content:flex-end;gap:6px"><span class="text-amber-300">把可用的' + CN[t] + '全部拿去合成？</span><button type="button" onclick="__afkDollRift.synthMany(' + t + ',0)">確定</button><button type="button" onclick="__afkDollRift.noMany()">取消</button></div>';
    return '<div class="afk-dr-row" style="justify-content:flex-end;gap:6px"><span class="text-slate-400 text-xs">一次合成</span>'
      + [10, 20, 30].map(function (k) { return '<button type="button" onclick="__afkDollRift.synthMany(' + t + ',' + k + ')"' + dis + '>×' + k + '</button>'; }).join('')
      + '<button type="button" onclick="__afkDollRift.askMany(' + t + ')"' + dis + '>全部</button></div>';
  };

  // ── 面板（魔法娃娃商人） ──
  var panel = function () {
    if (!ok()) return '';
    var s = store(), b = cnt(BADGE), dc = diaCards(), h = '<div id="afk-dollrift" class="afk-dr-sec"><h4>🌀 七～十階魔法娃娃（次元裂縫）</h4>';
    h += '<div class="afk-dr-note">32 隻，每階 8 條路線。平常就有能力，在次元裂縫裡另外再多一種效果；九階以上會自動發動「縫光」。七階以上只能這裡換、抽、往上合成。</div>';
    h += '<div class="afk-dr-row"><span>👑 王之徽章 ' + BADGE_N.toLocaleString() + ' 個 → 隨機一隻<span class="c-doll7 font-bold">七階</span>　持有 <b class="' + (b >= BADGE_N ? 'text-green-400' : 'text-red-400') + '">' + b.toLocaleString() + '</b></span><button type="button" onclick="__afkDollRift.exchange()"' + (b >= BADGE_N ? '' : ' disabled') + '>兌換</button></div>';
    h += '<div class="afk-dr-row"><span>🎴 王者鑽石卡 ' + DRAW_N + ' 張抽一次 → ' + DRAW_RATE + '% 隨機一隻<span class="c-doll8 font-bold">八階</span>　持有 <b class="' + (dc >= DRAW_N ? 'text-green-400' : 'text-red-400') + '">' + dc + '</b>　保底 ' + s.draw + '/' + (PITY - 1) + '</span><button type="button" onclick="__afkDollRift.draw()"' + (dc >= DRAW_N ? '' : ' disabled') + '>抽一次</button></div>';
    [7, 8, 9].forEach(function (t) {
      var n = tierCount(t), p = Number(s.pity[t]) || 0;
      h += '<div class="afk-dr-row"><span>🪆 <span class="' + COL[t] + ' font-bold">' + CN[t] + '</span> 2 隻 → <span class="' + COL[t + 1] + ' font-bold">' + CN[t + 1] + '</span>（路線隨機）成功率 ' + RATE[t] + '%　可用 <b class="' + (n >= 2 ? 'text-green-400' : 'text-red-400') + '">' + n + '</b>　保底 ' + p + '/' + (PITY - 1) + '</span><button type="button" onclick="__afkDollRift.synth(' + t + ')"' + (n >= 2 ? '' : ' disabled') + '>合成</button></div>';
      h += manyBtns(t, n);
    });
    h += '<div class="afk-dr-note">失敗會吃掉 1 隻、退還 1 隻。同一階連續失敗 9 次，第 10 次必定成功（抽卡也一樣）。「×10／×20／×30／全部」是同一階連續合成好幾次，每次機率、保底都照算，娃娃不夠就停。鎖定的、放在倉庫的娃娃不會被拿去合成。</div>';
    [7, 8, 9, 10].forEach(function (t) {
      h += '<div class="afk-dr-note" style="margin-top:8px"><span class="' + COL[t] + ' font-bold">' + CN[t] + '</span></div><div class="afk-dr-grid">';
      TIER_IDS[t].forEach(function (id) { var r = BY[id], have = s.seen[id] || tierHas(id); h += '<div class="afk-dr-cell' + (have ? '' : ' off') + '" title="' + esc(DB.items[id].d) + '"><img src="' + imgOf(t, r.k) + '" alt="" loading="lazy">' + esc(r.n) + '<b>' + r.r.n + '</b></div>'; });
      h += '</div>';
    });
    return h + '</div>';
  };
  var tierHas = function (id) { var p = P(); if (!p) return false; if (p.eq && p.eq.doll && p.eq.doll.id === id) return true; return (p.inv || []).some(function (it) { return it && it.id === id; }); };
  if (typeof W.renderCardSynth === 'function') {
    var oR = W.renderCardSynth;
    W.renderCardSynth = function (div) {
      var r = oR.apply(this, arguments);
      try { if (div && ok()) { var old = div.querySelector('#afk-dollrift'); if (old) old.remove(); div.insertAdjacentHTML('beforeend', panel()); } } catch (e) { console.warn('[AFK-dollrift] panel', e); }
      return r;
    };
    try { (0, eval)('renderCardSynth = window.renderCardSynth'); } catch (e) {}
  }

  // ── 能力 ──
  var cur = function () { var p = P(); if (!ok() || !p.eq || !p.eq.doll) return null; return BY[p.eq.doll.id] || null; };
  var V = function (row, grp, k) { return row && row.r[grp][k] ? row.r[grp][k][row.i] : 0; };
  // 不做游標：裝著這 32 隻時清掉核心換上的游標
  if (typeof W.applyDollCursor === 'function') {
    var oCur = W.applyDollCursor;
    W.applyDollCursor = function () {
      var r = oCur.apply(this, arguments);
      try { if (cur()) { document.body.style.cursor = ''; document.body.classList.remove('has-doll-cursor'); var g = document.getElementById('doll-cursor-glow'); if (g) g.classList.remove('active'); } } catch (e) {}
      return r;
    };
    try { (0, eval)('applyDollCursor = window.applyDollCursor'); } catch (e) {}
  }
  if (typeof W.recomputeStats === 'function') {
    var oRe = W.recomputeStats;
    W.recomputeStats = function () {
      // 幻夢：裂縫裡的負重上限掛在娃娃身上（核心算負重時會讀娃娃欄的 weightCap）
      try { LIST.forEach(function (x) { if (x.k === 'dream') DB.items[x.id].weightCap = 0; }); var c0 = cur(); if (c0 && c0.k === 'dream' && inRift()) DB.items[c0.id].weightCap = V(c0, 'rift', 'weight'); } catch (e) {}
      var r = oRe.apply(this, arguments);
      try { var p = P(), c = cur(); if (p && p.d && c) { var cr = V(c, 'fx', 'crit'); if (cr) p.d.meleeCrit = (Number(p.d.meleeCrit) || 0) + cr; } } catch (e) {}
      return r;
    };
    try { (0, eval)('recomputeStats = window.recomputeStats'); } catch (e) {}
  }
  if (W.__afkMaxAdd && W.__afkMaxAdd.add) W.__afkMaxAdd.add(function (p) { if (p !== P()) return; var c = cur(), v = V(c, 'fx', 'mhpPct'); if (v) p.mhp = Math.floor((p.mhp || 0) * (1 + v / 100)); });
  // 次元裂縫：侵蝕扣血（afk-dimrift 的 __afkErodeCuts）、侵蝕下降、暫停
  (W.__afkErodeCuts = W.__afkErodeCuts || []).push(function (p, x) {
    var c = cur(); if (!c || !inRift()) return 0;
    if (x === p) return V(c, 'rift', 'ero') / 100;
    return V(c, 'rift', 'allyEro') / 100;
  });
  W.__afkEroMult = function (p) { var c = cur(); return c && inRift() ? 1 - V(c, 'rift', 'eroStat') / 100 : 1; };
  var g = { lightAt: 0, actAt: 0, pauseUntil: 0 };
  W.__afkErodePaused = function () { return tk() < g.pauseUntil; };
  if (typeof W.foulWaterHealMult === 'function') {
    var oHeal = W.foulWaterHealMult;
    W.foulWaterHealMult = function (target) { var m = oHeal.apply(this, arguments); try { var c = cur(), p = P(); if (c && target === p && inRift()) m *= 1 + V(c, 'rift', 'heal') / 100; } catch (e) {} return m; };
    try { (0, eval)('foulWaterHealMult = window.foulWaterHealMult'); } catch (e) {}
  }
  var lightRec = function () { try { var D = W.__afkDimRift, p = P(); return D && D.rec ? D.rec(p) : null; } catch (e) { return null; } };
  if (X) {
    X.on('dealt', function (actor, target, v, opt) {
      var p = P(), c = cur(); if (!p || !c || !(v > 0)) return v;
      opt = opt || {};
      if (actor !== p) { var al = V(c, 'fx', 'ally'); return al ? v * (1 + al / 100) : v; }
      if (!inRift()) return v;
      var m = 1;
      var mg = V(c, 'rift', 'magic'); if (mg && opt.kind === 'magic') m *= 1 + mg / 100;
      var bs = V(c, 'rift', 'boss'); if (bs && target && target.boss) m *= 1 + bs / 100;
      if (c.t === 10) m *= 1.06;
      return v * m;
    });
    X.on('taken', function (ent, dmg) { var p = P(), c = cur(); if (!p || ent !== p || !c || c.t !== 10 || !inRift() || !(dmg > 0)) return dmg; return dmg * 0.94; });
    X.on('tick', function () {
      var p = P(), c = cur(); if (!p || !c || p.dead || !inRift()) return;
      var t = tk(), rc = lightRec();
      var lt = V(c, 'rift', 'light');
      if (lt && rc) { if (!g.lightAt) g.lightAt = t + lt * 10; if (t >= g.lightAt) { g.lightAt = t + lt * 10; if ((rc.light || 0) > 0) { rc.light--; try { calcStats(); } catch (e) {} } } }
      var a = ACT[c.t];
      if (a && X.inCombat()) {
        if (!g.actAt) g.actAt = t + a * 10;
        if (t >= g.actAt) {
          g.actAt = t + a * 10; g.pauseUntil = t + 50;
          if (rc && (rc.light || 0) > 0) { rc.light = Math.max(0, rc.light - 3); try { calcStats(); } catch (e) {} }
          try { X.pop('dollrift', imgOf(c.t, c.k), '縫光', '#c4b5fd'); X.note('dollrift', '<span style="color:#c4b5fd">🪆【縫光】</span>' + esc(c.n) + '：全隊光蝕 −3 層，5 秒內地圖侵蝕暫停。'); } catch (e) {}
        }
      }
    });
  }

  W.__afkDollRift = { EXP: EXP, EXP_RULE: EXP_RULE, synthMany: synthMany, askMany: askMany, noMany: noMany, R: R, NAMES: NAMES, LIST: LIST, BY: BY, TIER_IDS: TIER_IDS, RATE: RATE, BADGE_N: BADGE_N, DRAW_N: DRAW_N, DRAW_RATE: DRAW_RATE, PITY: PITY, ACT: ACT, CN: CN, COL: COL, BASE: BASE,
    idOf: idOf, imgOf: imgOf, store: store, exchange: exchange, draw: draw, synth: synth, panel: panel, cur: cur, tierCount: tierCount };
  try { console.log('[AFK-dollrift] 已載入：魔法娃娃 7～10 階（32 隻）'); } catch (e) {}
})();

}catch(e){try{console.error("[pack] afk-dollrift.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-riftdungeons.js */
/* ============================================================================
 * afk-riftdungeons.js — 次元裂縫的副本（dimension-rift-design 4.1～4.7、rift-zodiac-plan 第五節 A～E、decisions-1107 1.7 入場）
 *
 *   入口：席琳神殿「裂縫之門」。要開著次元裂縫（afk-dimrift）；副本裡照樣套裂縫的世界規則（侵蝕、光蝕、面板壓到五成、怪物倍率、掉落）。
 *   三段（取回的力量）：第一段 0%：哈汀・裂縫、謀叛・裂縫、時光・裂縫、A 沉默的鐘樓、B 倒影迴廊
 *                       第二段 20%：四龍・裂縫、C 燃燼礦坑、D 漂流的墓船
 *                       第三段 40%：墮光天使 阿納金（五形態）、E 星墜的祭壇、封印戰「裂縫之中」、無盡的裂縫
 *   入場一律血龍鑽（decisions-1107 1.7）；A～E 的入場、所有頭目 HP 是暫定，之後用三份存檔模擬再調。
 *   隊伍倍率：HP ×（1＋0.25×活著的傭兵數）。每個副本最後頭目每天第一次給裂縫點數 10（每天最多 60）。
 *   「第二輪」：倒影迴廊的位置交換、星線距離、齒輪站位、增益全消、魔法屏障擋光柱、四龍的我方 NPC、時光副本的影子走位。
 *   經典模式沒有；外掛開關 riftdungeons。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES, L = W.__afkLore, K = W.__afkNpcKit, DR = W.__afkDimRift;
  if (T && T.register) T.register({ id: 'riftdungeons', name: '次元裂縫的副本', group: '遊戲內容', desc: '席琳神殿 裂縫之門：哈汀、謀叛、時光、四龍、阿納金、封印戰、無盡的裂縫與五個新副本（要開著次元裂縫）' });
  if (T && !T.enabled('riftdungeons')) return;
  if (!L || !K || !DR || typeof DB === 'undefined' || !DB.maps) return;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var S = function () { return (typeof state !== 'undefined' && state) ? state : {}; };
  var tk = function () { return Number(S().ticks) || 0; };
  var esc = L.esc, sys = L.sys, clog = L.clog;
  var dayKey = function () { return Math.floor((Date.now() + 8 * 3600000) / 86400000); };
  var weekKey = function () { return Math.floor((dayKey() + 3) / 7); };   // 週一 00:00 換週
  var mobs = function () { return (typeof mapState !== 'undefined' && mapState.mobs) || []; };
  var MAP = 'afk_riftdg', TOWN = 'town_sherine', DOOM_TOWN = 'town_behemoth', backTown = TOWN, NPC_ID = 'npc_afk_riftgate', NPC_N = '裂縫之門';
  var IMG = 'assets/icons/items/', BLOOD = 'afk_blood_dia', REF = 65;
  var R = { allyHp: 0.25, pts: 10, ptsDay: 60, mobHpK: 0.3, riftHp: 1.5, mobRef: 125000, bossRef: 30000, hpT: { hardin: 1.3, treason: 1, past: 8, clock: 90, mirror: 220, dragons: 68, ship: 53, anakin1: 8, anakin2: 6, anakin3: 5, anakin4: 3.5, anakin5: 2.2, altar: 68, seal: 1.3, endless: 1 } };   // hpT：11-07 依畢業存檔（面板 90%）校到目標通關時間：一般 3～5 分、四龍與阿納金 8～10 分、每週 15 分   // 11-07：HP 改用固定基準（不吃借來外觀的怪物原本 HP）

  // ── 材料 ──
  var MAT = {
    afk_rd_sand: ['凝結的時之沙', '哈汀、謀叛、時光副本裂縫版留下的沙。時光副本的門票，也用在席琳遺骸淬鍊、之魂憶起。'],
    afk_rd_water: ['席琳的水之記憶', '謀叛、時光副本裡偶爾撿到的水滴，裡面有席琳的記憶。席琳遺骸淬鍊、之魂憶起用得到。'],
    afk_rd_scale: ['侵蝕龍鱗', '四龍副本・裂縫的龍身上剝下的鱗，還帶著裂縫的熱度。請好好保留。'],
    afk_rd_feather: ['焦黑的光羽', '傲慢之塔 91～100 樓的裂縫怪物、墮光天使身上落下的羽毛。10 片可以召喚墮光天使 阿納金。'],
    afk_rd_echo: ['號角的殘音', '阿納金第 3～5 形態留下的聲音。50 個可以在席琳神殿「藝能的守門人」開啟次元藝能的單人副本（號角）。'],
    afk_rd_thread: ['天空的縫線', '封印戰與無盡的裂縫留下的線，摸起來像星光。請好好保留。'],
    afk_rd_remnant: ['殷海薩的殘光', '封印戰、無盡的裂縫深處留下的光。50 個可以在席琳神殿「藝能的守門人」開啟次元藝能的單人副本（殘光）。'],
    afk_rd_pick: ['自選至高昇華支配強化石', '在席琳神殿「次元的鍛造師」換成任一種昇華支配強化石（武器／防具／飾品）。'],
    afk_rd_mirror: ['倒影之鏡', '倒影迴廊的鏡子。次元時空進化要用（10／15／20 個）；100 個可以在佩特拉後裔村「時光的引路人」換 1 個時光之鏡。'],
    afk_time_mirror: ['時光之鏡', '照得出過去的鏡子。次元遺物強化到 +3／+5 要 1／5 個、重抽 +3 套裝要 1 個；5 個可以在佩特拉後裔村「時光的引路人」那裡開啟時光副本；倒影之鏡 100 個換 1 個。'],
    afk_rd_ember: ['熾燼原石', '燃燼礦坑的鑽機挖出來的原石。50 個可以在席琳神殿「藝能的守門人」開啟次元藝能的單人副本（熾燼）。'],
    afk_rd_ink: ['深淵墨晶', '深淵的大王烏賊的墨凝成的晶體。50 個可以在席琳神殿「藝能的守門人」開啟次元藝能的單人副本（墨）。'],
    afk_rd_neptune: ['海神的鱗片', '漂流的墓船深處撿到的鱗片。50 個可以在席琳神殿「藝能的守門人」開啟次元藝能的單人副本（海）。'],
    afk_rd_eclipse: ['星蝕之核', '星墜的祭壇的星蝕者留下的核。黃道星卡升到歸一要 5 個。'],
    afk_rd_hmark: ['哈汀的魔法印記', '哈汀的時空・裂縫留下的印記。50 個可以在席琳神殿「藝能的守門人」開啟次元藝能的單人副本（哈汀）。'],
    afk_anakin_horn: ['阿納金的號角', '墮光天使 阿納金第一次被擊倒第五形態時留下的號角。裝在裝備視窗第二頁「聖紋下面、之鱗上面」那一格；在「次元的鍛造師」強化，提高次元裂縫裡聖十字之盾擋下的侵蝕。']
  };
  Object.keys(MAT).forEach(function (id) { var x = MAT[id]; if (!DB.items[id]) DB.items[id] = { n: x[0], type: 'etc', p: 0, gachaWeight: 0, weight: 0, noUse: true, noSell: true, c: 'text-cyan-300', img: IMG + '原石碎片.png', d: x[1] + '（次元裂縫限定）' }; });
  var cnt = function (id) { return typeof questCountId === 'function' ? questCountId(id) : 0; };
  var take = function (id, n) { try { questConsumeId(id, n); return true; } catch (e) { return false; } };
  var give = function (id, n) { if (n > 0 && DB.items[id]) { gainItem(id, n, true, true); try { if (W.__afkGuardTwin) W.__afkGuardTwin(id, n); } catch (e) {} return (DB.items[id].n || id) + (n > 1 ? ' ×' + n : ''); } return ''; };
  var rr = function (a, b) { return a + Math.floor(Math.random() * (b - a + 1)); };
  var nm = function (id) { return (DB.items[id] && DB.items[id].n) || id; };

  // ── 頭目的外觀：從現有怪物借（名字比對），找不到就用備用 ──
  L.addMob('afk_rd_base', { n: '裂縫的影子', lv: REF, s: 'L', beh: '主動', boss: true, race: '裂縫', e: 'none', hp: 30000, ac: -70, mr: 100, exp: 8000, goldMin: 5000, goldMax: 9000, atkSpd: 1.6, dmg: [3, 45], db: 45, hit: 85,
    mag: { skn: '裂縫的碎光', cd: 70, chance: 0.4, dmg: [4, 60], db: 80, ele: 'none', alwaysHit: true } }, '闇黑的騎士范德');
  var baseCache = {};
  var findBase = function (re) {
    if (baseCache[re]) return baseCache[re];
    var rx = new RegExp(re), id = Object.keys(DB.mobs).filter(function (k) { var m = DB.mobs[k]; return m && m.n && rx.test(m.n) && m.hp > 0; }).sort(function (a, b) { return (DB.mobs[b].boss ? 1 : 0) - (DB.mobs[a].boss ? 1 : 0); })[0] || 'afk_rd_base';
    return (baseCache[re] = id);
  };
  var scale = function (base, Lv, hpMult) {
    var k = Lv / REF, m = JSON.parse(JSON.stringify(base));
    m.lv = Lv; m.hp = Math.max(1, Math.round((base.hp || 1000) * Math.pow(k, 2.5) * (hpMult || 1)));
    if (Array.isArray(base.dmg)) m.dmg = [base.dmg[0], Math.max(2, Math.round(base.dmg[1] * k))];
    m.db = Math.round((base.db || 0) * Math.pow(k, 1.3)); m.hit = Math.round((base.hit || 0) * k * 4 / 3);
    m.exp = Math.round((base.exp || 0) * k * k * 1.2); m.goldMin = Math.round((base.goldMin || 0) * k); m.goldMax = Math.round((base.goldMax || 0) * k);
    return m;
  };
  var POOL = function (maps) { var a = []; (maps || ['pride_91_100']).forEach(function (mp) { (DB.maps[mp] || []).forEach(function (id) { var m = DB.mobs[id]; if (m && !m.boss) a.push(id); }); }); return a.length ? a : ['afk_rd_base']; };

  // ── 共用機制 ──
  var party = function () { return L.boss.party(); };
  var hpOf = function (x) { return x === P() ? x.hp : x.curHp; };
  var setHp = function (x, v) { if (x === P()) x.hp = v; else x.curHp = v; };
  var mhp = function (x) { return x.mhp || 1; };
  var status = function (x, k, t) { try { var B = W.AFK_RELIC_DEFENSE_BRIDGE; if (B && B.setStatus) B.setStatus(x, k, t, null); else (x.statuses || (x.statuses = {}))[k] = t; } catch (e) {} };
  var who = function (x) { return x === P() ? '你' : (x._allyName || x.name || '傭兵'); };
  var allPct = function (pct, label) { party().forEach(function (x) { L.boss.hurt(x, mhp(x) * pct); }); if (label) clog(label); };
  var every = function (M, key, sec, t) { if (!M[key]) M[key] = t + sec * 10; if (t >= M[key]) { M[key] = t + sec * 10; return true; } return false; };
  var alive = function (f) { return mobs().filter(function (x) { return x && !x._dead && x.curHp > 0 && (!f || f(x)); }); };
  var bossOf = function () { return alive(function (x) { return x._rdBoss; })[0]; };
  var heal = function (pct) { party().forEach(function (x) { setHp(x, Math.min(mhp(x), Math.floor(hpOf(x) + mhp(x) * pct))); }); };
  var execute = function (th, back, label) { party().forEach(function (x) { if (hpOf(x) < mhp(x) * th) { setHp(x, 1); (function (y) { setTimeout(function () { try { if (run && !y.dead) setHp(y, Math.max(hpOf(y), Math.floor(mhp(y) * back))); } catch (e) {} }, 1000); })(x); } }); if (label) clog(label); };
  var tag = function (c, s) { return '<span class="font-bold" style="color:' + c + '">【' + s + '】</span>'; };
  // 增益全消：清掉身上的增益（變身、72 分鐘以上的長效增益不算）
  var dispel = function (label, list) { (list || party()).forEach(function (x) { var b = x && x.buffs; if (!b) return; Object.keys(b).forEach(function (k) { if (k !== 'poly' && typeof b[k] === 'number' && b[k] > 0 && b[k] < 43200) b[k] = 0; }); }); try { calcStats(); } catch (e) {} if (label) clog(label); };
  var barrier = function (x) { var b = x && x.buffs; return !!(b && ((b.sk_magic_shield || 0) > 0 || (b.sk_abs_barrier || 0) > 0)); };
  var MELEE = { knight: 1, dark: 1, dragon: 1, warrior: 1, royal: 1 };
  var front = function (x) { return !!(x && MELEE[x.cls]); };
  // 四龍・裂縫的房間傷害（每秒，侵蝕、光蝕另外算）：物理 1,000（扣傷害減免）＋真實 1,000＋魔法 1,000（照魔防）＋該龍屬性 1,000（照屬性抗性）＋最大 HP 1%
  var DRAGON_ELE = { '安塔瑞斯': 'earth', '法利昂': 'water', '林德拜爾': 'wind', '巴拉卡斯': 'fire' };
  var ROOM = { phys: 1000, tru: 1000, mag: 1000, ele: 1000, pct: 0.01 };
  function earthField(run) {
    if (!run || run.id !== 'dragons' || run.pick !== '安塔瑞斯') return '';
    return run.bd ? 'antharas_lair' : run.si === 0 ? 'antharas_nest_1' : 'antharas_nest_3';
  }
  function earthRoomTargets(run, key, members) {
    var combat = W.GiranCombat, field = combat && (combat.field || combat.suspendedField);
    if (!field || !field.ready() || field.map !== MAP ||
        field.scene !== key + '@' + run.until || field.terrain.key !== key) return [];
    var terrain = field.terrain, geometry = W.GiranGeometry;
    var entry = { x: terrain.origin[0], y: terrain.origin[1] };
    var boss = run.bd && bossOf(), home = boss && W.GiranBossRooms.home(terrain, boss);
    if (run.bd && (!home || !field.point(boss) || Number(terrain.world.map.id) !== 37)) return [];
    return members.filter(function (actor) {
      var position = field.point(actor);
      if (!position || actor.dead || actor._downed || hpOf(actor) <= 0) return false;
      if (!boss) return geometry.distance(position, entry) > 8;
      if (geometry.distance(position, home) > 12) return false;
      return combat.permits(boss, actor, 'magic');
    });
  }
  var roomDmg = function (run) {
    var ele = DRAGON_ELE[run.pick] || 'none';
    var key = earthField(run), members = party();
    if (key && document.documentElement.dataset.playMode !== 'dimension') members = earthRoomTargets(run, key, members);
    members.forEach(function (x) {
      if (W.__afkBloodRoomImmune && W.__afkBloodRoomImmune(x)) return;   // 命脈：戰士「神聖光榮」不受四龍房間傷害
      var d = x.d || x, ph = Math.max(0, ROOM.phys - (Number(d.dr) || 0));
      var mg = ROOM.mag * (typeof mrMult === 'function' ? mrMult(Math.max(0, Number(d.mr) || 0)) : 1);
      var el = ROOM.ele * (1 - (typeof magicAttrDefense === 'function' ? magicAttrDefense(x, ele) : 0));
      var cut = 1 - ((W.__afkDimRelic && W.__afkDimRelic.roomCut()) || 0); L.boss.hurt(x, (ph + mg + el) * cut, false); L.boss.hurt(x, (ROOM.tru + mhp(x) * ROOM.pct) * cut);
    });
  };
  // 封印戰：四龍守四角（第一段會被墜落物打，不能治療，倒下就失去那一項）
  var DRAGONS = [['ant', '安塔瑞斯', '全隊受到的傷害 −10%'], ['fa', '法利昂', '受到的治療 +20%'], ['val', '巴拉卡斯', '造成的傷害 +10%'], ['lin', '林德拜爾', '裁決之光的傷害 −50%']];
  var dragonOn = function (k) { return !!(run && run.dragons && run.dragons[k] > 0); };
  var judge = function (x, back) { var cur = hpOf(x), th = 0.5 - (P() && P().afkDimRift && P().afkDimRift.soulMem ? 0.05 : 0); if (cur >= mhp(x) * th) return; var to = dragonOn('lin') ? Math.max(1, Math.floor(cur - (cur - 1) / 2)) : 1; setHp(x, to); setTimeout(function () { try { if (run) setHp(x, Math.max(hpOf(x), Math.floor(mhp(x) * back))); } catch (e) {} }, 1000); };

  // ── 副本表 ──
  // stage：{ n 名稱, waves 一般波數, pool 怪物地圖, per 每波隻數, dur 秒（時間到就叫頭目／timed 撐滿就過）, boss:{ n, re, hp 絕對值或 hpX 倍率, lv, adds, mech(run,b,t,M), dmgIn(run,b,amt,kind,M) } }
  var D = [];
  var def = function (o) { o.per = o.per || 'day'; o.limit = o.limit || 1; D.push(o); return o; };

  def({ id: 'hardin', n: '哈汀的時空・裂縫', tier: 1, fee: { blood: 100 }, min: 25, lore: '1～6 波魔界怪，封印儀式要在 90 秒內打斷 4 條伊娃的鎖鏈；7～12 波賽尼斯加入，每 15 秒全隊回 5%。哈汀 HP 30% 合上禁書：60 秒不受傷、全隊每秒 −1%，撐過就通關。',
    stages: [
      { n: '魔界的波', waves: 6, boss: { n: '伊娃的鎖鏈', re: '鎖鏈|守衛', hpX: 3, adds: 3, addN: '伊娃的鎖鏈', ritual: 90, mech: function (run, b, t, M) { if (!M.t0) M.t0 = t; if (t - M.t0 > 900) fail('封印儀式完成了——你沒能打斷伊娃的鎖鏈。'); } } },
      { n: '賽尼斯加入', waves: 6, onTick: function (run, t, M) { if (every(M, 'senis', 15, t)) { heal(0.05); clog('<span class="text-sky-300">賽尼斯的水流過全隊（回復 5%）。</span>'); } },
        boss: { n: '黑暗大法師 哈汀', re: '哈汀', hpX: 14, final: true,
          mech: function (run, b, t, M) {
            if (every(M, 'senis', 15, t)) heal(0.05);
            if (!M.book && b.curHp <= b.hp * 0.3) { M.book = t + 600; clog(tag('#a78bfa', '合上禁書') + '哈汀不再受傷——撐過 60 秒「禁書的反噬」。'); }
            if (M.book) { if (t % 10 === 0) allPct(0.01); if (t >= M.book) { b.curHp = 0; b._rdForce = true; } }
          },
          dmgIn: function (run, b, amt, kind, M) { return M.book && !b._rdForce ? 0 : amt; } } }
    ],
    reward: function (r) { return [give('afk_rd_sand', rr(1, 2)), give('afk_rift_shard', rr(20, 40)), give('afk_rd_hmark', 2)]; } });

  def({ id: 'treason', n: '謀叛者的低語・裂縫', tier: 1, fee: { blood: 500 }, min: 30, needClear: 'hardin', lore: '八長老 → 四大軍王 → 丹特斯與肯恩。賽尼斯每 15 秒全隊回 5%。肯恩 HP 20%「作證」：60 秒裡每 10 秒三道光柱，各打最大 HP 40%；最後光落在肯恩身上。',
    stages: [
      { n: '八長老', waves: 2, boss: { n: '長老會議', re: '長老', hpX: 4, adds: 3, addN: '長老' } },
      { n: '四大軍王', waves: 2, boss: { n: '軍王', re: '軍王|將軍', hpX: 5, adds: 3, addN: '軍王' } },
      { n: '冥皇與反王', waves: 1, boss: { n: '反王 肯恩', re: '肯恩|反王', hpX: 16, final: true, adds: 1, addN: '冥皇丹特斯', addRe: '丹特斯',
        mech: function (run, b, t, M) {
          if (every(M, 'senis', 15, t)) heal(0.05);
          if (!M.wit && b.curHp <= b.hp * 0.2) { M.wit = t + 600; clog(tag('#fde047', '作證') + '肯恩舉起了手——裁決之光要落下了（撐 60 秒）。'); }
          if (M.wit) { if (every(M, 'pillar', 10, t)) { var blk = 0; party().sort(function () { return Math.random() - 0.5; }).slice(0, 3).forEach(function (x) { if (barrier(x) && !blk) { blk = 1; return; } L.boss.hurt(x, mhp(x) * 0.4); }); clog(tag('#fde047', '光柱') + '三道光柱落下。' + (blk ? '<span class="text-sky-300">（魔法屏障擋下了一道）</span>' : '')); }
            if (t >= M.wit) { clog('<span class="text-amber-200">最後一道光落在肯恩身上。他沒有躲。</span>'); b.curHp = 0; b._rdForce = true; } }
        }, dmgIn: function (run, b, amt, kind, M) { return M.wit && !b._rdForce ? 0 : amt; } } }
    ],
    reward: function () { return [give('sherine_crystal', rr(40, 80)), Math.random() < 0.3 ? give('afk_asc_shard', rr(2, 4)) : '', give('afk_rd_sand', rr(1, 2)), Math.random() < 0.05 ? give('afk_rd_water', 1) : '']; } });

  def({ id: 'past', n: '回到過去的時光・裂縫', tier: 1, fee: { blood: 1000, items: [['afk_rd_sand', 5]] }, min: 30, needClear: 'treason', meter: true, lore: '時間線穩定度 100% → 0% 就失敗。艾爾摩礦坑（金線每 45 秒，有相消術卷軸會自動讓它縮回，沒有就 −25%）、紅獅王的冬至夜（號角：30 秒全隊每秒 −2%）、反王之夜（窺視者每 40 秒詠唱，8 秒內打掉 3% 否則 −20%；第 9 分鐘起傷害 ×2）。蛀蟲、呼喊者活著每隻每秒 −0.5%，有人倒下 −5%。',
    stages: [
      { n: '艾爾摩礦坑', waves: 4, onTick: function (run, t, M) { if (every(M, 'gold', 45, t)) { if (cnt('afk_cancel_scroll') > 0) { take('afk_cancel_scroll', 1); clog('<span class="text-emerald-300">金線碰到相消的光，縮了回去（用掉相消術卷軸 1）。</span>'); } else { run.meter -= 25; clog(tag('#fde047', '金線') + '金線碰到了阿斯泰——穩定度 −25%。'); } } },
        boss: { n: '搜尋之光', re: '光|天使', hp: 1e7 } },
      { n: '紅獅王的冬至夜', waves: 3, onTick: function (run, t, M) { if (!M.horn) M.horn = t + 3600; if (t >= M.horn && !M.hornEnd) { M.hornEnd = t + 300; clog(tag('#fde047', '號角') + '聖光滿溢，30 秒全隊每秒 −2%。'); } if (M.hornEnd && t < M.hornEnd && t % 10 === 0) allPct(0.02);
          if (every(M, 'shadow', 60, t)) { summonRd(findBase('影'), 1, { _rd: true, _dimRift: true, _rdShadow: t + 150, n: '走向窗邊的影子', noAutoTeleport: true }); clog(tag('#a78bfa', '影子') + '一道影子往窗邊走——15 秒內打倒牠！'); }
          alive(function (x) { return x._rdShadow && t >= x._rdShadow; }).forEach(function (x) { x.curHp = 0; x._dead = true; run.meter -= 15; clog('<span class="text-red-400">影子走到了窗邊——穩定度 −15%。</span>'); }); },
        boss: { n: '守門影', re: '影', hp: 1.5e7 } },
      { n: '反王之夜', waves: 3, boss: { n: '裂痕的窺視者', re: '窺視|眼', hp: 4.5e7, final: true,
        mech: function (run, b, t, M) {
          if (!M.t0) M.t0 = t;
          if (every(M, 'chant', 40, t)) { M.chant = t + 80; M.mark = b.curHp; clog(tag('#a78bfa', '詠唱') + '8 秒內打掉牠 3%！'); }
          if (M.chant && t >= M.chant) { if (M.mark - b.curHp < b.hp * 0.03) { run.meter -= 20; clog('<span class="text-red-400">詠唱完成——穩定度 −20%。</span>'); } M.chant = 0; }
          if (every(M, 'disp', 20, t)) { dispel(tag('#93c5fd', '黑夜') + '全隊的增益被抹去，目盲 5 秒。'); party().forEach(function (x) { status(x, 'blind', 50); }); }
          if (every(M, 'call', 15, t)) summonRd(findBase('呼喊|亡靈|幽靈'), 2, { _rd: true, _dimRift: true, _rdWorm: true, noAutoTeleport: true });
        }, dmgOut: function (run, b, M) { return M.t0 && tk() - M.t0 > 5400 ? 2 : 1; } } }
    ],
    meterTick: function (run, t) { if (t % 10 === 0) run.meter -= 0.5 * alive(function (x) { return x._rdWorm; }).length; },
    reward: function (r) { return [give('afk_rd_sand', rr(3, 5) + (r.meter >= 80 ? 2 : 0)), Math.random() < 0.2 ? give('afk_rd_water', 1) : '', give('afk_rift_shard', rr(30, 50)), give('afk_dream_crystal', 30)]; } });

  def({ id: 'clock', n: 'A 沉默的鐘樓', tier: 1, fee: { blood: 200 }, min: 20, lore: '10 層，每層打倒鐘擺守衛拿鑰匙上樓；第 5 層鏽蝕的鐘匠、第 10 層停擺之主 克羅諾斯塔（每 60 秒敲鐘，全隊時間停止 2 秒）。剩下的時間越多寶箱越好（>10 分、>5 分、其他）。',
    stages: (function () { var a = []; for (var i = 1; i <= 10; i++) a.push({ n: '第 ' + i + ' 層', waves: 1, per: 3, boss: i === 10 ? { n: '停擺之主 克羅諾斯塔', re: '時|鐘|守護', hpX: 14, final: true, mech: function (run, b, t, M) {
        if (!M.bell) M.bell = t + 600;
        if (!M.gear && t >= M.bell - 50) { M.gear = 1; M.safe = false; summonRd('afk_rd_base', 1, { _rd: true, _dimRift: true, _rdGear: true, n: '發光的齒輪', hp: Math.max(1000, Math.floor(b.hp * 0.004)), noAutoTeleport: true }); clog(tag('#fde047', '齒輪') + '發光的齒輪轉起來了——5 秒內打倒它，鐘聲就停不住你們。'); }
        if (t >= M.bell) { M.bell = t + 600; M.gear = 0; alive(function (x) { return x._rdGear; }).forEach(function (x) { x.curHp = 0; x._dead = true; }); if (M.safe) clog('<span class="text-emerald-300">鐘響了，但齒輪的光護住了全隊。</span>'); else { party().forEach(function (x) { status(x, 'stun', 20); }); clog(tag('#93c5fd', '敲鐘') + '時間停止了 2 秒。'); } }
      } }
      : { n: i === 5 ? '鏽蝕的鐘匠' : '鐘擺守衛', re: '機械|人偶|守衛', hpX: i === 5 ? 6 : 2 } }); return a; })(),
    onKill: function (r, m) { if (m._rdGear && r.M) { r.M.safe = true; clog('<span class="text-emerald-300">齒輪的光亮了起來。</span>'); } },
    reward: function (r) { var left = (r.until - Date.now()) / 60000, g = left > 10 ? 3 : left > 5 ? 2 : 1; return [give('afk_dim_crystal', 20 * g), give('afk_rift_shard', 15 * g), g >= 3 && Math.random() < 0.2 ? give('afk_mio_dim', 1) : '']; } });

  def({ id: 'mirror', n: 'B 倒影迴廊', tier: 1, fee: { blood: 300 }, min: 15, lore: '3 個房間，敵人是你隊伍的倒影（你們裂縫面板的 70%）。最後的映照者 米菈：倒影活著時她受到的傷害 −50%。',
    stages: [1, 2, 3].map(function (i) { return { n: '第 ' + i + ' 房', waves: 0, mirror: true, boss: i === 3 ? { n: '映照者 米菈', re: '鏡|映', hpX: 12, final: true, mirrorAdds: true,
      mech: function (run, b, t, M) { if (!every(M, 'swap', 25, t)) return; var ms = alive(function (x) { return x._rdMirror; }); if (!ms.length) return; var m = ms[Math.floor(Math.random() * ms.length)], x = m._rdOf === 'p' ? P() : (P().allies || [])[m._rdOf]; if (!x || hpOf(x) <= 0) return; var rx = hpOf(x) / mhp(x), rm = m.curHp / m.hp; setHp(x, Math.max(1, Math.floor(mhp(x) * rm))); m.curHp = Math.max(1, Math.floor(m.hp * rx)); clog(tag('#c4b5fd', '映照') + who(x) + '和自己的倒影交換了位置（HP 比例對調）。'); },
      dmgIn: function (run, b, amt) { return alive(function (x) { return x._rdMirror; }).length ? amt * 0.5 : amt; } } : null }; }),
    reward: function () { return [give('afk_rd_mirror', 1), give('afk_dim_crystal', 30)]; } });

  def({ id: 'dragons', n: '四龍副本・裂縫', tier: 2, fee: { blood: 500 }, min: 40, pick: [['安塔瑞斯', '安塔瑞斯'], ['法利昂', '法利昂'], ['林德拜爾', '林德拜爾'], ['巴拉卡斯', '巴拉卡斯']], onTick: null, lore: '每座龍每天 1 次。房間每秒造成物理 1,000、真實 1,000、魔法 1,000、該龍屬性 1,000（各自照減傷、魔防、屬性抗性算）與最大 HP 1%。地龍巢穴前段及深處的入口八格內安全，王房內須在安塔瑞斯施法範圍及射線內才受傷。龍之護甲每 40 秒 10 秒，每一下先扣 5,000；每 4 分鐘沒打倒「龍怒」傷害 +20%。',
    stages: [
      { n: '巢穴前段', waves: 3, onTick: function (run, t) { if (t % 10 === 0) roomDmg(run); } },
      { n: '巢穴深處', waves: 2, onTick: function (run, t) { if (t % 10 === 0 && !bossOf()) roomDmg(run); }, boss: { n: '', re: '', hpX: 30, final: true, dragon: true,
        mech: function (run, b, t, M) { if (t % 10 === 0) roomDmg(run); if (every(M, 'armor', 40, t)) { M.armor = t + 100; clog(tag('#fb923c', '龍之護甲') + '10 秒內每一下先扣 5,000。'); } if (every(M, 'fury', 240, t) && !(W.__afkDimRelic && W.__afkDimRelic.noFury())) { M.fury = (M.fury || 0) + 1; clog(tag('#f87171', '龍怒') + '傷害 +' + (M.fury * 20) + '%'); } },
        dmgIn: function (run, b, amt, kind, M) { return (M.armor || 0) > tk() && !(W.__afkDimRelic && W.__afkDimRelic.ignoreArmor()) ? Math.max(0, amt - 5000) : amt; }, dmgOut: function (run, b, M) { return 1 + 0.2 * (M.fury || 0); } } }
    ],
    reward: function () { return [give('afk_rd_scale', rr(3, 5)), Math.random() < 0.02 ? give('afk_abyss_key', 1) : '', give('afk_rift_shard', 50)]; } });

  def({ id: 'mine', n: 'C 燃燼礦坑', tier: 2, fee: { blood: 500 }, min: 11, lore: '保護裂縫鑽機，怪物共 20 波：最慢每 30 秒一波，清完一波下一波馬上來。20 波全部打完或撐滿 10 分鐘就過關；鑽機 HP 歸零就失敗；第 10、20 波熔岩挖掘者 博格會直接打鑽機。每打完 2 波（或每撐 1 分鐘）產出 1 個熾燼原石，最多 10 個。',
    stages: [{ n: '鑽機', timed: 600, spawnEvery: 30, per: 3, waveBoss: { 10: 1, 20: 1 }, boss: { n: '熔岩挖掘者 博格', re: '挖掘|礦|岩', hpX: 6 } }],
    onStart: function (r) { r.drill = 100; r.ore = 0; },
    drillTick: function (r, t) { if (t % 10) return; var n = alive().length, bo = alive(function (x) { return x._rdBoss; }).length; r.drill -= n * 0.08 + bo * 1; if (t % 600 === 0 && t > r.t0) r.ore++; if (r.drill <= 0) fail('裂縫鑽機被打壞了。'); },
    reward: function (r) { return [give('afk_rd_ember', Math.max(1, Math.min(10, Math.max(r.ore, Math.floor((r.wave || 0) / 2))))), give('afk_dim_crystal', 30)]; } });   // 11-23：每打完 2 波也算 1 個（提早打完 20 波＝10 個），最多 10 個

  def({ id: 'ship', n: 'D 漂流的墓船', tier: 2, fee: { blood: 500 }, min: 25, lore: '三艘船依序登船，每艘船有船長。最後的深淵的大王烏賊：8 條觸手全部打斷前本體不受傷；每 30 秒墨潮，全隊命中 −50% 5 秒（目盲）。',
    stages: [
      { n: '第一艘船', waves: 2, pool: ['zone_04', 'zone_05'], boss: { n: '亡靈船長', re: '船長|海賊', hpX: 5 } },
      { n: '第二艘船', waves: 2, pool: ['zone_04', 'zone_05'], boss: { n: '溺死的船長', re: '船長|海賊', hpX: 6 } },
      { n: '船底的巢', waves: 1, boss: { n: '深淵的大王烏賊', re: '^大王烏賊$',   /* 11-13 Ping：原本 '烏賊|章魚|海' 先抓到別的頭目（海音守護塔／冥法軍王）的圖 */ hpX: 20, final: true, adds: 4, addN: '觸手', tentacles: 8,
        mech: function (run, b, t, M) { if (M.cut == null) M.cut = 0; if (every(M, 'ink', 30, t)) { party().forEach(function (x) { status(x, 'blind', 50); }); clog(tag('#64748b', '墨潮') + '全隊命中 −50%（5 秒）。'); } if (M.cut < 8 && !alive(function (x) { return x._rdAdd; }).length) { summonRd(findBase('觸手|烏賊|章魚'), Math.min(4, 8 - M.cut), { _rd: true, _dimRift: true, _rdAdd: true, _rdTent: true, n: '觸手', noAutoTeleport: true }); } },
        dmgIn: function (run, b, amt, kind, M) { return (M.cut || 0) < 8 ? 0 : amt; } } }
    ],
    onKill: function (r, m) { if (m._rdTent && r.M) { r.M.cut = (r.M.cut || 0) + 1; clog('<span class="text-sky-300">打斷了第 ' + r.M.cut + '／8 條觸手。</span>'); } },
    reward: function () { return [give('afk_rd_ink', rr(2, 4)), Math.random() < 0.3 ? give('afk_rd_neptune', 1) : '', give('afk_dim_crystal', 30)]; } });

  var ANA = [6e7, 8e7, 1e8, 1.3e8, 1.6e8];
  def({ id: 'anakin', n: '墮光天使 阿納金', tier: 3, fee: { blood: 500, items: [['afk_rd_feather', 10]] }, min: 12, pick: [['1', '第 1 形態 號角'], ['2', '第 2 形態 神諭'], ['3', '第 3 形態 光翼'], ['4', '第 4 形態 天梯'], ['5', '第 5 形態 沉默']], pickChain: true,
    lore: '傲慢之塔頂「斷裂的天梯」。每形態每天 1 次，要先打倒前一形態。每 20 秒「擋」6 秒（受傷 −80%）。號角：每 30 秒全隊沉默 3 秒。神諭：每 20 秒光羽雨 3 人各 15%。光翼：HP 70%／40% 飛起 10 秒。天梯：每 60 秒 3 名天梯守衛，活著時他受傷 −50%。沉默：HP 30% 停手 30 秒，30 秒內打掉 10%，不然全隊斬殺。',
    stages: [{ n: '斷裂的天梯', waves: 0, boss: { n: '墮光天使 阿納金', re: '天使|阿納金', hpAbs: function (r) { return ANA[(+r.pick || 1) - 1]; }, final: true,
      mech: function (run, b, t, M) {
        var f = +run.pick || 1, cd = f === 5 ? 0.6 : 1;
        if (M.artF !== f) { M.artF = f; anakinArt(f); }
        if (every(M, 'block', 20, t)) { M.block = t + 60; clog(tag('#fde047', '擋') + '6 秒內受傷 −80%。'); }
        if ((f === 1 || f === 5) && every(M, 'sil', 30 * cd, t)) { party().forEach(function (x) { status(x, 'silence', 30); }); dispel(tag('#93c5fd', '號角') + '全隊沉默 3 秒，增益全部消失。'); }
        if ((f === 2 || f === 5) && every(M, 'rain', 20 * cd, t)) { party().sort(function () { return Math.random() - 0.5; }).slice(0, 3).forEach(function (x) { L.boss.hurt(x, mhp(x) * 0.15); }); clog(tag('#fde047', '光羽雨') + '三個人被光羽打中。'); }
        if (f === 3 || f === 5) [0.7, 0.4].forEach(function (th) { if (!M['fly' + th] && b.curHp <= b.hp * th) { M['fly' + th] = 1; M.fly = t + 100; clog(tag('#fde047', '光翼') + '阿納金飛了起來，10 秒打不到。'); } });
        if ((f === 4 || f === 5) && every(M, 'guard', 60 * cd, t)) { summonRd(findBase('天使|守衛'), 3, { _rd: true, _dimRift: true, _rdAdd: true, n: '天梯守衛', noAutoTeleport: true }); clog(tag('#fde047', '天梯') + '三名天梯守衛降下。'); }
        if (f === 5 && !M.stop && b.curHp <= b.hp * 0.3) { M.stop = t + 300; M.mark = b.curHp; clog(tag('#f87171', '沉默') + '阿納金停手了——30 秒內打掉他 10%！'); }
        if (M.stop && t >= M.stop) { if (M.mark - b.curHp < b.hp * 0.1) execute(0.6, 0.7, tag('#f87171', '斬殺') + 'HP 低於 60% 的人剩 1。'); M.stop = 0; M.stopDone = 1; }
      },
      dmgIn: function (run, b, amt, kind, M) { var t = tk(); if ((M.fly || 0) > t) return 0; if ((M.block || 0) > t) amt *= 0.2; if (alive(function (x) { return x._rdAdd; }).length) amt *= 0.5; return amt; } } }],
    reward: function (r) { var f = +r.pick || 1, a = [give('afk_rd_feather', rr(10, 20)), give('afk_rift_shard', rr(50, 100)), Math.random() < 0.05 ? give('afk_rd_pick', 1) : '']; if (f >= 3 && f <= 4 && Math.random() < 0.2) a.push(give('afk_rd_echo', 1)); if (f === 5) { a.push(give('afk_rd_echo', rr(1, 2))); var s = store(); if (!s.horn) { s.horn = Date.now(); a.push(give('afk_anakin_horn', 1)); } } return a; } });

  def({ id: 'altar', n: 'E 星墜的祭壇', tier: 3, per: 'week', fee: { blood: 1000 }, min: 30, lore: '每週 1 次。四座墜星各自免疫一種傷害（近、遠、魔，最後一座只吃真實以外的全部）；星蝕者 艾斯崔亞每 45 秒星線（兩個人各受到最大 HP 50%）；HP 20% 狂暴隕石雨，站在墜星殘骸裡減傷 70%。',
    stages: [
      { n: '墜星', waves: 0, boss: { n: '墜星', re: '星|石像', hpX: 6, adds: 3, addN: '墜星', stars: true, dmgIn: function (run, b, amt, kind) { return amt; } } },
      { n: '星蝕者', waves: 0, boss: { n: '星蝕者 艾斯崔亞', re: '星|女神|天使', hpX: 40, final: true,
        mech: function (run, b, t, M) { if (every(M, 'line', 45, t)) { var two = party().sort(function () { return Math.random() - 0.5; }).slice(0, 2); if (two.length === 2) { var k = front(two[0]) && front(two[1]) ? 0.5 : (front(two[0]) || front(two[1])) ? 0.1 : 0; if (k) two.forEach(function (x) { L.boss.hurt(x, mhp(x) * k); }); clog(tag('#a78bfa', '星線') + who(two[0]) + '和' + who(two[1]) + '被星線連住' + (k === 0.5 ? '——兩個人都站在前排，太近了，各受到最大 HP 50%。' : k ? '——一前一後，各受到最大 HP 10%。' : '——兩個人都在後排，距離夠遠。')); } } if (b.curHp <= b.hp * 0.2 && every(M, 'meteor', 3, t)) allPct(0.1 * 0.3); } } }
    ],
    reward: function () { return [give('afk_rd_eclipse', rr(1, 2)), give('afk_mio_dim', 1), give('afk_dim_crystal', 100)]; } });

  def({ id: 'seal', n: '封印戰「裂縫之中」', tier: 3, per: 'week', fee: { blood: 1500, items: [['afk_abyss_key', 1]] }, min: 30, needClear: 'anakin5', lore: '每週 1 次，三段。被鑿穿的天空（墜落的天使）→ 裂縫之中（第一世、第二世的你；監視之眼每 10 秒裁決之光：HP 低於 50% 剩 1，1 秒內補回 60%；你本人不吃）→ 封印（殷海薩：每 45 秒吸走增益、回 1%；HP 75／50／25% 縫合 3 個縫口，20 秒內打掉，沒打掉每個回 5%；HP 10% 光核 30 秒內打掉＝封印成功，不然回到 15%）。',
    stages: [
      { n: '被鑿穿的天空', waves: 6, pool: ['pride_91_100'], onTick: function (run, t, M) { if (!every(M, 'fall', 10, t)) return; var ks = DRAGONS.filter(function (d) { return run.dragons[d[0]] > 0; }); if (!ks.length) return; var d = ks[Math.floor(Math.random() * ks.length)]; run.dragons[d[0]] -= rr(12, 25); if (run.dragons[d[0]] <= 0) clog('<span class="text-red-400">' + d[1] + ' 被墜落的天使壓垮了——失去「' + d[2] + '」。</span>'); } },
      { n: '裂縫之中', waves: 0, boss: { n: '第二世的你', re: '騎士|戰士', hpX: 16, adds: 1, addN: '第一世的你', mech: function (run, b, t, M) {
        if (every(M, 'eyes', 20, t)) summonRd(findBase('眼'), 2, { _rd: true, _dimRift: true, _rdAdd: true, _rdEye: true, n: '監視之眼', noAutoTeleport: true });
        if (every(M, 'eye', 10, t) && alive(function (x) { return x._rdEye; }).length) { party().forEach(function (x) { if (x !== P()) judge(x, 0.6); }); clog(tag('#fde047', '裁決之光') + '監視之眼的光落下（死亡是不會被裁決的——你本人不受影響）。'); }
      } } },
      { n: '封印', waves: 0, boss: { n: '殷海薩', re: '殷海薩|女神', hp: 6e8, final: true,
        mech: function (run, b, t, M) {
          if (every(M, 'need', 45, t)) { b.curHp = Math.min(b.hp, b.curHp + Math.floor(b.hp * 0.01)); dispel(tag('#fde047', '我需要') + '殷海薩吸走了全隊的增益，回復 1%。'); }
          [0.75, 0.5, 0.25].forEach(function (th) { if (!M['st' + th] && b.curHp <= b.hp * th) { M['st' + th] = 1; M.stitch = t + 200; summonRd('afk_rd_base', 3, { _rd: true, _dimRift: true, _rdAdd: true, _rdStitch: true, n: '縫口', hp: Math.floor(b.hp * 0.02), noAutoTeleport: true }); clog(tag('#a78bfa', '縫合') + '3 個縫口出現了——20 秒內打掉！'); } });
          if (M.stitch && t >= M.stitch) { var left = alive(function (x) { return x._rdStitch; }); left.forEach(function (x) { x.curHp = 0; x._dead = true; }); if (left.length) { b.curHp = Math.min(b.hp, b.curHp + Math.floor(b.hp * 0.05 * left.length)); clog('<span class="text-red-400">沒打掉的縫口讓她回復了 ' + (5 * left.length) + '%。</span>'); } M.stitch = 0; }
          if (!M.core && b.curHp <= b.hp * 0.1) { M.core = t + 300; summonRd('afk_rd_base', 1, { _rd: true, _dimRift: true, _rdAdd: true, _rdCore: true, n: '最早的那一點光', hp: Math.floor(b.hp * 0.03), noAutoTeleport: true }); clog(tag('#fde047', '光核') + '30 秒內打掉「最早的那一點光」！'); }
          if (M.core && t >= M.core) { if (alive(function (x) { return x._rdCore; }).length) { alive(function (x) { return x._rdCore; }).forEach(function (x) { x.curHp = 0; x._dead = true; }); b.curHp = Math.floor(b.hp * 0.15); M.core = 0; clog('<span class="text-red-400">光核沒被打掉——殷海薩回到 15%。</span>'); } }
        },
        dmgIn: function (run, b, amt, kind, M) {   // 光核在場時，打在殷海薩身上的傷害轉到光核（隊友常常鎖定頭目，不轉的話光核幾乎打不到）
          if (!M.core) return amt;
          var c = alive(function (x) { return x._rdCore; })[0];
          if (c && amt > 0) { c.curHp -= amt; if (c.curHp <= 0) { c.curHp = 0; try { killMob(mapState.mobs.indexOf(c)); } catch (e) {} } }
          return 0; } } }
    ],
    onStart: function (r) { r.dragons = { ant: 100, fa: 100, val: 100, lin: 100 }; r.mirBuff = 0; clog('<span class="text-amber-200">四龍守住了四角：' + DRAGONS.map(function (d) { return d[1] + '（' + d[2] + '）'; }).join('、') + '。</span>'); },
    onKill: function (r, m) { if (r.si === 1 && (m._rdBoss || (m._rdAdd && !m._rdEye))) { r.mirBuff += 0.1; clog('<span class="text-emerald-300">收回了' + esc(m.n) + '——全隊造成的傷害 +' + Math.round(r.mirBuff * 100) + '%。</span>'); } if (m._rdCore) { var b = bossOf(); if (b) { b.curHp = 0; b._rdForce = true; clog('<span class="text-yellow-200 font-bold">最早的那一點光熄滅了。天空被縫上了。</span>'); } } },
    reward: function (r) { var s = store(), a = []; if (!s.sealFirst) { s.sealFirst = Date.now(); a.push(give('afk_rd_remnant', 1), give('afk_rd_thread', 10)); a.push('稱號「代理之人」'); try { var dr = DR.rec(P()); dr.agent = true; } catch (e) {} } a.push(give('afk_rd_thread', rr(3, 5)), Math.random() < 0.1 ? give('afk_rd_remnant', 1) : '', give('afk_rift_shard', 200)); return a; } });

  def({ id: 'endless', n: '無盡的裂縫', tier: 3, fee: { blood: 500, items: [['afk_star_core', 15], ['afk_rift_shard', 50]] }, min: 0, needClear: 'seal', endless: true, lore: '沒有時間上限，每 5 分鐘一層，每層最後一隻頭目。怪物 HP、傷害 ×（1＋0.15×層數）。侵蝕沒有上限、也沒有最低保留：AC、魔防、抗性會一直被扣下去。面板再壓 25%（取回滿的 90% 進來剩 65%）；侵蝕扣血、光蝕疊層、王的傷害都 ×2。你倒下或自己撤離就結束，記最高層數。每層頭目碎光 10＋層數；第 5 層起每層 5% 天空的縫線；第 10 層起每隻頭目 0.5% 殷海薩的殘光。',
    stages: [], reward: function (r) { var s = store(); s.best = Math.max(s.best || 0, r.floor || 0); return ['最高到第 ' + (r.floor || 0) + ' 層（紀錄 ' + s.best + '）']; } });
  def({ id: 'doom', n: '屠龍者的劍塚', npc: 'doom', tier: 0, noRift: true, fee: {}, min: 15, lore: '只有修習「絕望屠龍者」的龍騎士能進入（一轉後、席琳夢域鏡）。三段：劍塚的亡者 → 斷劍的龍騎士 → 握劍的回憶。最後的頭目每 15 秒「龍之咆哮」全隊受到最大 HP 10%；HP 50% 召喚兩把「不肯放下的劍」，劍還在時他受到的傷害 −50%。通關後就能在絕望屠龍者下拿起武器（拿著武器時一般攻擊的倍率從 ×10 變 ×5）。',
    stages: [
      { n: '劍塚的亡者', waves: 3, pool: ['dragon_valley'] },
      { n: '斷劍的龍騎士', waves: 2, pool: ['dragon_valley'], boss: { n: '斷劍的龍騎士', re: '龍騎士|騎士', hpX: 6 } },
      { n: '握劍的回憶', waves: 0, boss: { n: '握劍的回憶', re: '龍騎士|騎士', hpX: 14, final: true,
        mech: function (run, b, t, M) { if (every(M, 'roar', 15, t)) allPct(0.1, tag('#f87171', '龍之咆哮') + '全隊受到最大 HP 10%。'); if (!M.sw && b.curHp <= b.hp * 0.5) { M.sw = 1; summonRd(findBase('劍|騎士'), 2, { _rd: true, _rdAdd: true, n: '不肯放下的劍', noAutoTeleport: true }); clog(tag('#fde047', '劍') + '兩把劍從塚裡站了起來。'); } },
        dmgIn: function (run, b, amt) { return alive(function (x) { return x._rdAdd; }).length ? amt * 0.5 : amt; } } }
    ],
    reward: function () { var p = P(), a = []; if (!p.afkDoomWield) { p.afkDoomWield = Date.now(); a.push('「握劍」：絕望屠龍者也能裝備武器了'); } a.push(give('afk_dream_crystal', 50)); return a; } });
  // ── 時光副本（Ping 11-18 18:24；materials-plan-1118）：佩特拉後裔村「時光的引路人」。時光之鏡 5 個入場，回到過去打自己的隊伍或自己一個人；
  //    倒影＝你（與傭兵）現在數值的 1.2 倍。掉次元符文石 ★1／★2／★3。不分世界、不用開次元裂縫；次數不限（靠時光之鏡）。
  var TB = { k: 1.2, hpSelf: 1000, hpAlly: 300, min: 10,
    drop: { solo: { s1: 0.01, s2: 0.005, s3: 0.0001 }, team: { s1: 0.005, s2: 0.0005, s3: 0.00005 } } };   // 11-18 18:34（Ping）：每種各判定一次、掉 1 顆
  var tbCopy = function (m, x, hp) {   // 把 x 的數值 ×1.2 套到倒影身上
    var d = x.d || {}, k = TB.k, mh = Number(x.mhp || x.mhpBase || (x.d && x.d.mhp)) || 1000;
    m.hp = m.curHp = Math.max(1000, Math.round(mh * k * hp * (1 + R.allyHp * allyN())));
    m.ac = Math.round((Number(d.ac) || 0) * k); m.mr = Math.round((Number(d.mr) || 0) * k); m.dr = Math.round((Number(d.dr) || 0) * k);
    ['resFire', 'resWater', 'resWind', 'resEarth'].forEach(function (r) { m[r] = Math.round((Number(d[r]) || 0) * k); });
    var dmg = Math.max(20, Math.round(((Number(d.meleeDmg) || Number(d.dmg) || 60) + (Number(d.extraDmg) || 0)) * k));
    m.dmg = [1, dmg]; m.db = 0; m.hit = Math.round(((Number(d.meleeHit) || Number(d.hit) || 50) + (Number(d.extraHit) || 0)) * k); m.er = Math.round((Number(d.er) || 0) * k);
    m.hard = false; m.hardSkin = 0; m.exp = 0; m.noGold = true; return m;
  };
  // 倒影放你的職業技能（Ping 11-18 18:47）：每 6 秒從你學會的攻擊技能抽一招打你；傷害＝該技能平均傷害（沒有骰子的用你一般攻擊 ×2）×（1＋智力／20）×3，至少你最大 HP 6%；再 ×1.2、吃你的魔防
  var reflSkills = function () { var p = P(); return ((p && p.skills) || []).filter(function (id) { var k = DB.skills[id]; return k && k.type === 'atk' && !k.procOnly && !k.passive; }); };
  var reflCast = function (run, b, t, M) {
    if (!M.sk) M.sk = t + 60; if (t < M.sk) return; M.sk = t + 60;
    var p = P(), list = reflSkills(); if (!p || p.dead || !list.length) return;
    var id = list[Math.floor(Math.random() * list.length)], k = DB.skills[id], d = p.d || {};
    var dice = k.dmgDice ? k.dmgDice[0] * (k.dmgDice[1] + 1) / 2 + (Number(k.dmgBase) || 0) : 0;
    var base = dice > 0 ? dice * (1 + (Number(d.int) || 0) / 20) : ((Number(d.meleeDmg) || Number(d.dmg) || 60) + (Number(d.extraDmg) || 0)) * 2;
    var mrk = 1; try { mrk = (W.mrMultTaken || W.mrMult)(Number(d.mr) || 0); } catch (e) {}
    // 11-18 19:18 Ping：倒影的技能傷害太低（約 200）→ 改成 ×3，而且至少是你最大 HP 6%（都再 ×1.2、吃魔防）
    var dmg = Math.max(base * 3, (Number(p.mhp) || 0) * 0.06) * TB.k * mrk;
    L.boss.hurt(p, dmg, false);
    clog('<span class="font-bold" style="color:#c4b5fd;">【' + esc(b.n) + '】</span>施放「' + esc(k.n) + '」，你受到 ' + Math.floor(dmg).toLocaleString() + ' 點傷害。', 'enemy');
  };
  var tbWave = function (lv) {   // 第一段：傭兵的倒影（個人模式沒有傭兵＝直接進下一段）
    var p = P(), list = GiranPartyView.combatAllies(p).filter(function (a) { return a && !a._downed; }).slice(0, 4), slots = [0, 1, 3, 4];
    run.wave++;
    if (!list.length) { nextStage(); run.pending = true; return; }
    list.forEach(function (x, i) {
      var m = place(slots[i], findBase('騎士|戰士'), lv, 1, { _rdMirror: true, _rdTb: true, n: '過去的' + (x._allyName || x.name || '傭兵'), boss: false }, 1000);
      if (m) tbCopy(m, x, TB.hpAlly);
    });
  };
  def({ id: 'timeback', n: '時光副本', npc: 'petra', tier: 0, noRift: true, anyWorld: true, town: 'town_petra', fee: { items: [['afk_time_mirror', 5]] }, min: TB.min, limit: 99999,
    pick: [['solo', '個人'], ['team', '隊伍']],
    lore: '回到過去，打自己的隊伍或自己一個人。過去的你們是現在數值的 1.2 倍。個人：傭兵不跟（結束後回到隊伍）；隊伍：先打傭兵的倒影，再打你自己的倒影。',
    onStart: function (r) { var p = P(); if (r.pick === 'solo' && (p.allies || []).length) { p.afkTbStash = p.allies; p.allies = []; try { renderSquadPanel(); } catch (e) {} } },
    stages: [
      { n: '過去的同伴', waves: 1, tb: true },
      { n: '過去的你', waves: 0, boss: { n: '過去的你', re: '騎士|戰士', hpX: 1, final: true,
        hpAbs: function () { var p = P(); return (Number(p.mhp) || 1000) * TB.k * TB.hpSelf; },
        mech: function (run, b, t, M) { if (!M.cp) { M.cp = 1; var hp = b.hp; tbCopy(b, P(), TB.hpSelf); b.hp = b.curHp = hp; b.n = '過去的你'; } reflCast(run, b, t, M); } } }
    ],
    reward: function (r) {
      var D2 = TB.drop[r.pick === 'team' ? 'team' : 'solo'], a = [];
      if (Math.random() < D2.s1) a.push(give('afk_rune_dim', 1)); if (Math.random() < D2.s2) a.push(give('afk_rune_dim2', 1)); if (Math.random() < D2.s3) a.push(give('afk_rune_dim3', 1));
      return a;
    } });
  // 時光的引路人（佩特拉後裔村）：入場（個人／隊伍）、倒影之鏡 100 → 時光之鏡 1
  var TB_NPC = 'npc_afk_timeguide', TB_N = '時光的引路人';
  var pc = function (x) { return (Math.round(x * 100000) / 1000) + '%'; };
  var tbRender = function (div) {
    if (!div) return; var d = BYID.timeback, h = '<div class="p-4 flex flex-col gap-3 text-sm leading-relaxed">';
    h += '<div class="afk-lore">「鏡子裡的不是現在的你……是你曾經以為自己會成為的樣子。」</div>';
    h += '<div class="text-slate-200">' + esc(d.lore) + '<br>入場：時光之鏡 ×5（你有 ' + cnt('afk_time_mirror') + '）。限時 ' + TB.min + ' 分鐘；倒下或時間到＝失敗，時光之鏡照樣用掉。<br>'
      + '通關時各判定一次、每種 1 顆：個人 次元符文石★1 ' + pc(TB.drop.solo.s1) + '、★2 ' + pc(TB.drop.solo.s2) + '、★3 ' + pc(TB.drop.solo.s3) + '；'
      + '隊伍 ★1 ' + pc(TB.drop.team.s1) + '、★2 ' + pc(TB.drop.team.s2) + '、★3 ' + pc(TB.drop.team.s3) + '。</div>';
    ['solo', 'team'].forEach(function (pk) { var why = canEnter(d, pk); h += '<button type="button" class="btn py-2 font-bold ' + (why ? 'bg-slate-700 opacity-60' : 'bg-cyan-950 border-cyan-600') + '" data-tbgo="' + pk + '"' + (why ? ' title="' + esc(why) + '"' : '') + '>⏳ 進入時光副本（' + (pk === 'solo' ? '個人' : '隊伍') + '）' + (why ? '　' + esc(why) : '') + '</button>'; });
    var mk = cnt('afk_rd_mirror');
    h += '<button type="button" class="btn py-2" data-tbswap="1"' + (mk < 100 ? ' disabled' : '') + '>倒影之鏡 ×100 → 時光之鏡 ×1（你有倒影之鏡 ' + mk + '）</button></div>';
    div.innerHTML = h;
  };
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-tbgo],[data-tbswap]'); if (!b) return;
    if (b.dataset.tbgo) { enter('timeback', b.dataset.tbgo); return; }
    if (cnt('afk_rd_mirror') < 100) return;
    if (take('afk_rd_mirror', 100)) { give('afk_time_mirror', 1); sys('<span class="text-cyan-200">' + TB_N + '把一百面倒影之鏡疊在一起——成了一面時光之鏡。</span>'); }
    try { tbRender(document.getElementById('interaction-content')); } catch (e2) {}
  }, true);
  var tbNpc = function () {
    try {
      var tw = DB.towns && DB.towns.town_petra; if (!tw || (tw.npcs || []).some(function (x) { return x && x.id === TB_NPC; })) return;
      if (K && K.addNpc) { K.addNpc('town_petra', { id: TB_NPC, n: TB_N, title: '時光副本', type: 'quest', classicHide: true, d: '帶你回到過去，跟從前的自己交手。' }); if (K.hookNpc && !tbNpc.hooked) { tbNpc.hooked = 1; K.hookNpc(TB_NPC, TB_N, '時光副本', tbRender); } }
    } catch (e) { console.warn('[AFK-riftdg] 時光的引路人', e); }
  };
  tbNpc(); W.addEventListener('load', function () { tbNpc(); setTimeout(tbNpc, 2000); });   // 佩特拉後裔村由 afk-newzones 建立（可能在這支之後）
  setInterval(function () { try { if (!run && P() && P().afkTbStash) tbRestore(); } catch (e) {} }, 3000);
  // ── 次元藝能的單人副本（Ping 11-18；設計稿 claude/dim-arts-design.md v2）：藝能的守門人（席琳神殿），六種材料各 100 個入場 ──
  //    單人（傭兵寄放、結束歸隊）；小怪 10 波照次元裂縫強度（HP ×1.5；開著裂縫時傷害照裂縫倍率）；頭目「你的倒影」＝你現在數值 ×1.2，會放你的職業技能。
  var ARTS = [['horn', '號角迴廊', 'afk_rd_echo', '號角'], ['light', '殘光聖所', 'afk_rd_remnant', '殘光'], ['ember', '燃燼深坑', 'afk_rd_ember', '熾燼'],
    ['ink', '墨海沉船', 'afk_rd_ink', '深淵墨'], ['sea', '海神祭壇', 'afk_rd_neptune', '海神'], ['hardin', '哈汀的書庫', 'afk_rd_hmark', '哈汀']];
  ARTS.forEach(function (a) {
    def({ id: 'art_' + a[0], n: a[1], npc: 'arts', tier: 0, anyWorld: true, fee: { items: [[a[2], 50]] }, min: 15, limit: 99999,
      lore: '交出 50 個' + nm(a[2]) + '，一個人走進「' + a[1] + '」：10 波怪物，最後是你的倒影（現在數值 ×1.2，會放你的職業技能）。打倒必掉「失落的次元藝能・' + a[3] + '」。',
      onStart: function () { var p = P(); if ((p.allies || []).length) { p.afkTbStash = p.allies; p.allies = []; try { renderSquadPanel(); } catch (e) {} } },
      stages: [{ n: a[1], waves: 10, per: 3, pool: ['pride_91_100'], boss: { n: '你的倒影', re: '騎士|戰士', hpX: 1, final: true,
        hpAbs: function () { var p = P(); return (Number(p.mhp) || 1000) * TB.k * 1500; },
        mech: function (run, b, t, M) { if (!M.cp) { M.cp = 1; var hp = b.hp; tbCopy(b, P(), 1500); b.hp = b.curHp = hp; b.n = '你的倒影'; } reflCast(run, b, t, M); } } }],
      reward: function () { return [give('afk_art_' + a[0], 1)]; } });
  });
  var tbRestore = function () { var p = P(); if (!p || !p.afkTbStash) return; var st = p.afkTbStash; delete p.afkTbStash; p.allies = (p.allies || []).concat(st.filter(function (a) { return a && (p.allies || []).indexOf(a) < 0; })); try { renderSquadPanel(); } catch (e) {} };
  var BYID = {}; D.forEach(function (d) { BYID[d.id] = d; });

  // ── 記錄 ──
  var store = function (p) { p = p || P(); if (!p) return {}; var s = p.afkRiftDg && typeof p.afkRiftDg === 'object' ? p.afkRiftDg : (p.afkRiftDg = {}); s.c = s.c || {}; s.clear = s.clear || {}; return s; };
  // Dragons and Anakin's forms already have individual daily counters in existing saves.
  var dailyGate = d => d.per === 'day' && !d.npc && !d.noRift;
  var useKey = (d,pick) => d.id + (pick ? ':' + pick : '');
  function admission(d,pick) {
    var key = useKey(d,pick), at = d.per === 'week' ? weekKey() : dayKey();
    var c = store().c[key];
    return c && c.at === at ? c : {at:at,n:0};
  }
  function remaining(d,pick) {
    var c = admission(d,pick);
    return Math.max(0,(dailyGate(d) ? 1 + (c.extra || 0) : d.limit) - c.n);
  }
  function reentry(d,pick) {
    if (!dailyGate(d)) return null;
    var c = admission(d,pick);
    if (!c.n || remaining(d,pick) || c.n >= 6) return null;
    // A save from the two-admission rules may already have spent its second free entry today.
    var purchase = (c.bought || 0) + 1;
    return {price:purchase * 100, blood:purchase * 500, next:c.n + 1};
  }
  function reentryShortage(offer) {
    if (cnt(W.TwistedSpace.proof) < offer.price) return '次元獵殺證明不足。';
    if (cnt(BLOOD) < offer.blood) return '血龍鑽不足。';
    return '';
  }
  function redeem(id,pick) {
    var d = BYID[id], p = P();
    if (!d || !p || !dailyGate(d) || entryGate(d,pick)) return false;
    var offer = reentry(d,pick);
    if (!offer || reentryShortage(offer)) return false;
    var c = admission(d,pick);
    questConsumeId(W.TwistedSpace.proof,offer.price);
    questConsumeId(BLOOD,offer.blood);
    c.bought = (c.bought || 0) + 1;
    c.extra = c.n; // one unused admission, also honoring old saves which already entered twice
    store(p).c[useKey(d,pick)] = c;
    saveGame();
    sys('已消耗 ' + offer.price + ' 張次元獵殺證明及 ' + offer.blood.toLocaleString() + ' 顆血龍鑽，可再進入「' + esc(d.n) + '」一次。');
    return true;
  }
  var mark = function (d,pick) { var c=admission(d,pick); c.n++; store().c[useKey(d,pick)] = c; };
  var tierNeed = function (d) { return d.tier === 3 ? 40 : d.tier === 2 ? 20 : 0; };
  var feeTxt = function (d) { var a = []; if (d.fee.blood) a.push('血龍鑽 ' + d.fee.blood.toLocaleString()); (d.fee.items || []).forEach(function (x) { a.push(nm(x[0]) + ' ×' + x[1]); }); return a.join('＋'); };
  var entryGate = function (d, pick) {
    var p = P(); if (!p) return '請先進入遊戲。'; if (p.classicMode) return '經典模式沒有。';
    if (d.pick ? !d.pick.some(x => x[0] === pick) : !!pick) return '請選擇有效的副本入口。';
    if (d.id === 'doom') { if (p.cls !== 'dragon' || p.rebirthArt !== 'k_doom') return '只有修習絕望屠龍者的龍騎士能進入。'; if (!(Math.floor(p.rebirth || 0) >= 1)) return '一轉後才能進入。'; if (!(p.sherineDream && p.sherineMad)) return '要在席琳夢域鏡。'; if (p.afkDoomWield) return '你已經握回了劍。'; }
    else if (!d.anyWorld) { if (!DR.on()) return '要先在席琳那裡打開次元裂縫。'; if (DR.recoverPct(p) < tierNeed(d)) return '要取回 ' + tierNeed(d) + '% 以上的力量。'; }
    var s = store(p); if (d.needClear && !s.clear[d.needClear]) return '要先通關「' + (d.needClear === 'anakin5' ? '阿納金第 5 形態' : BYID[d.needClear].n) + '」。';
    if (d.pickChain && +pick > 1 && !s.clear['anakin' + (+pick - 1)]) return '要先打倒前一個形態。';
    var st = S(); if (st.riftRun || st._afkFinal || st.antharas || st.prideClimb) return '你正身在其他副本之中。';
    if (d.id === 'doom') { if (typeof mapState !== 'undefined' && mapState.current !== DOOM_TOWN) return '要在貝希摩斯（劍塚的守墓人在那裡）。'; }   // Ping 11-12：守墓人搬到龍騎士出生地
    else if (d.town) { if (typeof mapState !== 'undefined' && mapState.current !== d.town) return '要在' + ((DB.towns && DB.towns[d.town] && DB.towns[d.town].n) || '對應的村莊') + '。'; }
    else if (typeof mapState !== 'undefined' && mapState.current !== TOWN) return '要在席琳神殿。';
    return '';
  };
  var canEnter = function (d,pick) {
    var why = entryGate(d,pick);
    if (why) return why;
    if (!remaining(d,pick)) return d.per === 'week' ? '這週已經挑戰過了。' : '今天的入場次數已用完。';
    if (d.fee.blood && cnt(BLOOD) < d.fee.blood) return '血龍鑽不夠。';
    var lack = (d.fee.items || []).find(x => cnt(x[0]) < x[1]);
    return lack ? nm(lack[0]) + '不夠。' : '';
  };

  // ── 地圖 ──
  DB.maps[MAP] = (DB.maps.pride_91_100 || []).slice(0, 1);
  try { W.__afkNoOfflineMaps = (W.__afkNoOfflineMaps || []).concat([MAP]); } catch (e) {}
  try { SPECIAL_AREA_BG[MAP] = 'assets/area/地監深層.jpg'; } catch (e) {}
  try { if (typeof SANCTUARY_MAP_NAMES !== 'undefined') SANCTUARY_MAP_NAMES[MAP] = '次元裂縫'; } catch (e) {}

  var run = null, lastMap = null, leaving = 0;
  // 11-16 Ping：無盡的裂縫裡侵蝕跟 GD 一樣沒有下限（afk-dimrift 看這個）
  W.__afkRdEndlessOn = function () { try { return !!(run && run.D && run.D.endless && typeof mapState !== 'undefined' && mapState.current === MAP); } catch (e) { return false; } };
  var allyN = function () { var p = P(); return p ? (p.allies || []).filter(function (a) { return a && !a._downed; }).length : 0; };
  var endlessStage = function (f) { return { n: '第 ' + f + ' 層', dur: 300, per: 4, boss: { n: '第 ' + f + ' 層的守門者', re: '守護|騎士|惡魔', hpX: 8, final: false } }; };
  var curStage = function () { return run.D.endless ? endlessStage(run.floor) : run.D.stages[run.si]; };
  var enter = function (id, pick) {
    var d = BYID[id], p = P(); if (!d) return; var why = canEnter(d, pick); if (why) { sys('<span class="text-amber-300">' + esc(NPC_N) + '：' + esc(why) + '</span>'); return; }
    if (d.fee.blood) take(BLOOD, d.fee.blood); (d.fee.items || []).forEach(function (x) { take(x[0], x[1]); });
    mark(d, pick);
    try { if (typeof closeNpcInteraction === 'function') closeNpcInteraction(); } catch (e) {}
    mapState.current = MAP; p.lastBattleMap = MAP;
    mapState.mobs = [null, null, null, null, null]; mapState.spawnAt = [null, null, null, null, null]; mapState.targetIdx = -1; mapState.forceBoss = false;
    run = { id: id, D: d, pick: pick, si: 0, wave: 0, pending: true, t0: tk(), st0: tk(), until: d.min ? Date.now() + d.min * 60000 : 0, lv: Math.max(80, Math.min(130, (Number(p.lv) || 100) + 5 * d.tier)), meter: 100, floor: 1, M: {}, SM: {}, deaths: 0 };
    if (d.onStart) d.onStart(run);
    backTown = id === 'doom' ? DOOM_TOWN : (d.town || TOWN);
    var DRAGON_BG = { '安塔瑞斯': '侵蝕的安塔瑞斯巢穴深處', '法利昂': '破滅的法利昂巢穴深處', '林德拜爾': '災厄的林德拜爾巢穴深處', '巴拉卡斯': '深淵的巴拉卡斯巢穴深處' };   // 11-17 Ping：四龍各用自己的巢穴背景
    try { SPECIAL_AREA_BG[MAP] = (id === 'dragons' && DRAGON_BG[pick]) ? 'assets/area/1920x1080/' + DRAGON_BG[pick] + '.jpg' : 'assets/area/1920x1080/rift_' + id + '.jpg'; } catch (e) {}   // 11-12：每個副本自己的背景（GPT）
    lastMap = MAP;
    sys('<span class="font-bold" style="color:#67e8f9">🌀 你走進了「' + esc(d.n) + (pick && d.pick ? '・' + esc((d.pick.filter(function (x) { return x[0] === pick; })[0] || [])[1] || pick) : '') + '」。</span>');
    try {
      var mapPanel = document.getElementById('town-view').parentElement;
      document.getElementById('battle-view').classList.remove('hidden'); document.getElementById('combat-log-panel').classList.remove('hidden');
      document.getElementById('town-view').classList.add('hidden'); document.getElementById('town-view').classList.remove('flex'); mapPanel.classList.remove('flex-1', 'overflow-hidden');
    } catch (e) {}
    try { if (typeof applyAreaBackground === 'function') applyAreaBackground(); } catch (e) {}
    try { renderMobs(); syncMapSelectors(); updateUI(); renderTabs(true); saveGame(); } catch (e) {}
  };
  var leave = function (msg) {
    try { tbRestore(); } catch (e) {}
    run = null; leaving = Date.now(); if (msg) sys(msg);
    setTimeout(function () { try { if (mapState.current === MAP && run === null) { setMapSelectors(backTown); changeMap(true); try { saveGame(); } catch (e) {} } } catch (e) {} }, 1500);
  };
  function fail(msg) { if (!run) return; var r = run; if (r.D.endless) { finish(true); return; } leave('<span class="text-red-400">' + esc(msg) + '——挑戰失敗。</span>'); }
  var points = function () { var p = P(), dr = DR.rec(p), dk = dayKey(); if (dr.ptsDay !== dk) { dr.ptsDay = dk; dr.ptsToday = 0; } var key = 'pf_' + run.id + (run.pick || ''); dr.ptsSeen = dr.ptsSeen || {}; if (dr.ptsSeen[key] === dk || dr.ptsToday >= R.ptsDay) return ''; dr.ptsSeen[key] = dk; var g = Math.min(R.pts, R.ptsDay - dr.ptsToday); dr.ptsToday += g; dr.pts = (dr.pts || 0) + g; return '裂縫點數 +' + g; };
  function finish(endless) {
    var r = run, d = r.D, s = store(), got;
    if (!endless) s.clear[d.id + (d.pickChain ? r.pick : '')] = s.clear[d.id] = Date.now();
    if (!endless && r.pick && !d.pickChain) s.clear[d.id + '@' + r.pick] = Date.now();   // 11-18：四龍各自記（自動遠征判斷「這一項打完了沒」用）
    got = (d.reward(r) || []).filter(Boolean); var pt = d.noRift ? '' : endless ? (r.floor > 1 ? points() : '') : points(); if (pt) got.push(pt);
    leave('<span class="text-cyan-200 font-bold">🏆 「' + esc(d.n) + '」' + (endless ? '結束' : '通關') + '。</span><span class="text-amber-200">得到：' + (got.length ? got.map(esc).join('、') : '—') + '</span>');
  }
  // 機制叫出來的怪：HP 不吃夢域鏡倍率；有給 hp 就照給的，沒給就用頭目最大 HP 的 0.5%（沒頭目時用一般怪的基準）
  var summonRd = function (id, n, extra) {
    var ms = mapState.mobs, before = ms.slice(), got = L.boss.summon(id, n, extra);
    var b = (typeof bossOf === 'function') ? bossOf() : null;
    var hp = extra && extra.hp ? extra.hp : b ? b.hp * 0.005 : R.mobRef * Math.pow(((run && run.lv) || 100) / REF, 2.5) * R.mobHpK * ((run && hpTOf(run)) || 1);
    ms.forEach(function (m, i) { if (m && !m._dead && m !== before[i]) { m.hp = m.curHp = Math.max(1, Math.round(hp)); } });
    return got;
  };
  var hpTOf = function (r) { return R.hpT[r.D.id + (r.D.pickChain ? r.pick : '')] || R.hpT[r.D.id] || 1; };
  var place = function (idx, baseId, Lv, hpMult, extra, absHp) {
    var b = DB.mobs[baseId] || DB.mobs.afk_rd_base, m = scale(b, Lv, hpMult);
    m.hp = Math.max(1, Math.round((extra && extra._rdBoss || extra && extra._rdAdd ? R.bossRef : R.mobRef) * Math.pow(Lv / REF, 2.5) * (hpMult || 1)));
    if (absHp) m.hp = Math.round(absHp);
    var tk2 = run && !(extra && extra._rdMirror) && hpTOf(run); if (tk2) m.hp = Math.round(m.hp * tk2);
    var mob = L.boss.place(idx, m, Object.assign({ mobId: baseId, _rd: true, _dimRift: !(run && run.D.noRift), noAutoTeleport: true, noCharm: true }, extra || {}));
    if (extra && extra.n) { mob.n = extra.n; try { if (b.n && b.n !== extra.n) { if (!(GPT_ART && GPT_ART.includes(extra.n) && typeof _manifestCount === 'function' && _manifestCount('assets/anim/' + extra.n + '/idle_0.png') > 0)) L.aliasAnim(extra.n, b.n); if (b.img && !mob.img) mob.img = b.img; } } catch (e) {} }   // 11-11：改名的頭目沿用原型的動畫（原本找不到圖，顯示成深色方塊）
    if (mob) { mob.hp = mob.curHp = m.hp; }   // HP 用這裡算好的（不再乘夢域鏡的怪物倍率；攻擊、命中等其他倍率照舊）
    return mob;
  };
  var endlessK = function () { return run.D.endless ? 1 + 0.15 * run.floor : 1; };
  var spawnWave = function () {
    var st = curStage(), d = run.D, hpk = (1 + R.allyHp * allyN()) * (d.noRift ? 1 : R.riftHp) * endlessK(), lv = d.noRift ? Math.max(60, Number(P().lv) || 80) : run.lv;
    run.pending = false;
    var bossTime = st.boss && (st.dur ? (tk() - run.st0) >= st.dur * 10 : run.wave >= (st.waves || 0));
    if (st.timed) bossTime = st.waveBoss && st.waveBoss[run.wave + 1];
    if (st.tb) { tbWave(lv); return; }
    if (st.mirror && !st.boss) { mirrorWave(lv, hpk); return; }
    if (bossTime && st.boss) {
      var bd = st.boss, re = bd.dragon ? run.pick : bd.re, baseId = re ? findBase(re) : 'afk_rd_base';
      var abs = typeof bd.hpAbs === 'function' ? bd.hpAbs(run) : bd.hp, n = bd.dragon ? (DB.mobs[baseId] ? DB.mobs[baseId].n : run.pick) : bd.n;
      var bossSlot = 2;
      if(st.timed && W.GiranRoam?.waveSize(0) && mobs()[bossSlot]?.curHp>0 && !mobs()[bossSlot]._dead){
        bossSlot = mobs().findIndex(x=>!x||x._dead||x.curHp<=0);
        if(bossSlot<0)bossSlot=mobs().length;
      }
      var m = place(bossSlot, baseId, lv + 5, (bd.hpX || 10) * hpk, { _rdBoss: true, _rdFinal: !!bd.final, boss: true, n: n }, abs ? abs * (1 + R.allyHp * allyN()) * endlessK() : 0);
      run.M = {}; run.bd = bd;
      if (bd.adds) { var aBase = bd.addRe ? findBase(bd.addRe) : baseId; for (var i = 0; i < bd.adds; i++) { var a = place([1, 3, 0, 4][i], aBase, lv, (bd.tentacles ? 1.5 : (bd.hpX || 10) * 0.4) * hpk, { _rdAdd: true, _rdTent: !!bd.tentacles, n: bd.addN || n }); a.boss = false; } }
      if (bd.mirrorAdds) mirrorWave(lv, hpk, true);
      if (bd.stars) { var ks = [['melee', '近距離'], ['ranged', '遠距離'], ['magic', '魔法'], ['all', '真實傷害以外']]; [m].concat(alive(function (x) { return x._rdAdd; })).forEach(function (x, i) { x._rdStar = ks[i][0]; x.n = '墜星（免疫' + ks[i][1] + '）'; }); }
      clog('<span class="font-bold" style="color:#67e8f9">【' + esc(st.n) + '】</span>' + esc(m.n) + ' 現身了。', 'enemy');
      try { if (typeof vfxBossEntrance === 'function' && !S().ff) vfxBossEntrance(m); } catch (e) {}
      if (st.timed) run.wave++;
    } else {
      var pool = POOL(st.pool), nativePer = st.per || 4, per = W.GiranRoam?.waveSize(nativePer) ?? nativePer;
      var slots = W.GiranRoam?.waveSize(5) ?? 5;
      var free = Array.from({length:slots},(_,i)=>i).filter(function (i) { var x = mobs()[i]; return !x || x._dead || x.curHp <= 0; });
      per = Math.min(per, slots - mobs().filter(x=>x&&!x._dead&&x.curHp>0).length);
      for (var j = 0; j < per && j < free.length; j++) { var id = pool[Math.floor(Math.random() * pool.length)]; place(free[j], id, lv, R.mobHpK * hpk, d.id === 'past' ? { _rdWorm: true } : {}); }
      run.wave++;
    }
    try { if (!S().ff) renderMobs(); } catch (e) {}
  };
  var mirrorWave = function (lv, hpk, skipBoss) {
    var p = P(), list = [p].concat((p.allies || []).filter(Boolean)).slice(0, skipBoss ? 2 : 4), slots = skipBoss ? [1, 3] : [0, 1, 3, 4];
    list.forEach(function (x, i) {
      var mh = Math.max(1000, Math.round((x.mhp || 1000) * 0.7 * 15 * (hpk / R.riftHp))), dmg = Math.max(20, Math.round(((x.d && (x.d.meleeDmg || x.d.dmg)) || 60) * 0.7));
      var m = place(slots[i], findBase('騎士|戰士'), lv, 1, { _rdMirror: true, _rdOf: x === p ? 'p' : (p.allies || []).indexOf(x), _rdAdd: !!skipBoss, n: (x === p ? '你' : (x._allyName || x.name || '傭兵')) + '的倒影', boss: false }, mh);
      m.dmg = [1, dmg];
    });
    if (!skipBoss) run.wave++;
  };
  if (typeof W.spawnMob === 'function') {
    var oSpawn = W.spawnMob;
    W.spawnMob = function (idx) {
      if (mapState.current === MAP) { if (!mobs()[idx] || mobs()[idx]._dead) mobs()[idx] = null; if (run && run.pending && idx === 0) spawnWave(); return; }
      return oSpawn.apply(this, arguments);
    };
  }
  var nextStage = function () {
    var d = run.D;
    if (d.endless) { var f = run.floor, a = []; a.push(give('afk_rift_shard', 10 + f)); if (f >= 5 && Math.random() < 0.05) a.push(give('afk_rd_thread', 1)); if (f >= 10 && Math.random() < 0.005) a.push(give('afk_rd_remnant', 1)); run.floor++; sys('<span style="color:#67e8f9">第 ' + f + ' 層的守門者倒下了（' + a.filter(Boolean).map(esc).join('、') + '）。第 ' + run.floor + ' 層。</span>'); }
    else if (run.si + 1 >= d.stages.length) { finish(); return false; }
    else { run.si++; sys('<span style="color:#67e8f9">「' + esc(d.stages[run.si].n) + '」</span>'); }
    run.wave = 0; run.st0 = tk(); run.SM = {}; run.M = {}; run.bd = null; return true;
  };
  if (typeof W.killMob === 'function') {
    var oKill = W.killMob;
    W.killMob = function (idx) {
      var m = mobs()[idx], was = !!(m && m._dead), r = oKill.apply(this, arguments);
      try {
        if (m && !was && m._dead && m._rd && run && mapState.current === MAP) {
          if (run.D.onKill) run.D.onKill(run, m);
          if (m._rdBoss && !(run.bd && run.bd.stars)) alive(function (x) { return x._rd; }).forEach(function (x) { x.curHp = 0; x._dead = true; });
          var st = curStage();
          if (!st.timed && !alive(function (x) { return x._rd; }).length) {
            if (run.bd || (!st.boss && run.wave >= (st.waves || 0) && !st.dur) || (st.mirror && !st.boss)) { if (nextStage() === false) return r; }
            run.pending = true;
          }
        }
      } catch (e) { console.warn('[AFK-riftdg] kill', e); }
      return r;
    };
  }

  // ── 機制、傷害 ──
  var hooked = false;
  var hookDamage = function () {
    var C = W.AFK_CARD_COMBAT; if (hooked || !C || typeof C.damage !== 'function') return hooked;
    var o = C.damage; hooked = true;
    C.damage = function (actor, target, amount, opt) {
      try {
        if (run && target && target._rd && amount > 0) {
          var bd = run.bd;
          if (target._rdBoss && bd && bd.dmgIn) amount = bd.dmgIn(run, target, amount, opt && opt.kind, run.M);
          if (dragonOn('val')) amount *= 1.1;
          if (run.mirBuff) amount *= 1 + run.mirBuff;
          if (target._rdStar) { var k = opt && opt.kind; if (target._rdStar === k) amount = 0; else if (target._rdStar === 'all' && !(opt && opt.trueDmg)) amount *= 0.2; }
        }
      } catch (e) {}
      return o.call(this, actor, target, Math.max(0, Math.floor(amount)), opt);
    };
    return true;
  };
  if (!hookDamage()) { try { document.addEventListener('DOMContentLoaded', hookDamage); } catch (e) {} }
  (W.__afkTakenMods = W.__afkTakenMods || []).push(function (ent, mob) { if (!mob || !mob._rd || !run) return 1; var k = endlessK(); if (dragonOn('ant')) k *= 0.9; if (mob._rdBoss && run.bd && run.bd.dmgOut) k *= run.bd.dmgOut(run, mob, run.M); return k; });
  if (typeof W.foulWaterHealMult === 'function') {
    var oFoul = W.foulWaterHealMult;
    W.foulWaterHealMult = function () { var m = oFoul.apply(this, arguments); try { if (dragonOn('fa') && mapState.current === MAP) m *= 1.2; } catch (e) {} return m; };
    try { (0, eval)('foulWaterHealMult = window.foulWaterHealMult'); } catch (e) {}
  }
  // 紅獅王的冬至夜不能用相消（−30%）
  if (typeof W.useItem === 'function') {
    var oUse = W.useItem;
    W.useItem = function (uid) { var p = P(), it = p && (p.inv || []).find(function (x) { return x && x.uid === uid; }), r = oUse.apply(this, arguments); try { if (it && it.id === 'afk_cancel_scroll' && run && run.id === 'past' && run.si === 1) { run.meter -= 30; clog('<span class="text-red-400">在聖光滿溢的夜裡用了相消——光暗了下來，穩定度 −30%。</span>'); } } catch (e) {} return r; };
  }
  if (typeof W.tick === 'function') {
    var oTick = W.tick;
    W.tick = function () {
      var t0 = tk(), r = oTick.apply(this, arguments);
      try {
        var cur = mapState.current; if (cur !== lastMap) { if (lastMap === MAP && run) run = null; lastMap = cur; }
        if (!run && cur === MAP && Date.now() - leaving > 3000) leave('<span class="text-amber-300">裂縫闔上了，你回到了席琳神殿。</span>');
        var t = tk();
        var p = P();
        if (run && cur === MAP && p && p.dead) { if (run.D.endless) finish(true); else leave('<span class="text-red-400">你在裂縫裡倒下了，這次挑戰失敗。</span>'); return r; }
        if (run && cur === MAP && t !== t0) {
          var d = run.D, st = curStage();
          if (run.until && Date.now() > run.until) { leave('<span class="text-red-400">時間到，裂縫闔上了——挑戰失敗。</span>'); return r; }
          if (st.timed) {
            // 11-23 19:41 Ping：打完怪不用乾等——這一波清光，下一波 2 秒後就來；全部波數打完直接過關（撐滿時間照舊也算過關）
            var totW = Math.round(st.timed / st.spawnEvery), clearW = run.wave > 0 && !run.pending && !alive().length;
            if (t - run.st0 >= st.timed * 10 || (clearW && run.wave >= totW)) { finish(); return r; }
            if (clearW && run.SM.spawn && run.SM.spawn - t > 20) run.SM.spawn = t + 20;
            if (every(run.SM, 'spawn', st.spawnEvery, t) || run.wave === 0 && run.pending) { run.pending = true; spawnWave(); } }
          else { if (!run.pending && !alive(function (x) { return x._rd; }).length) run.pending = true; if (st.dur && run.pending === false && (t - run.st0) >= st.dur * 10 && !run.bd && !alive(function (x) { return x._rdBoss; }).length) run.pending = true; }
          if (st.onTick) st.onTick(run, t, run.SM);
          if (d.drillTick) d.drillTick(run, t);
          if (d.meterTick) d.meterTick(run, t);
          if (d.meter) { var downs = party().length; if (run._pc != null && downs < run._pc) run.meter -= 5 * (run._pc - downs); run._pc = downs; if (run.meter <= 0) { fail('時間線崩塌了'); return r; } }
          var b = bossOf(); if (b && run.bd && run.bd.mech && !L.boss.halted(b)) run.bd.mech(run, b, t, run.M);
          if (b && b._rdForce && b.curHp <= 0) { var idx = mobs().indexOf(b); b.curHp = 0; try { killMob(idx); } catch (e) {} }
        }
      } catch (e) { console.warn('[AFK-riftdg] tick', e); }
      return r;
    };
    try { (0, eval)('tick = window.tick'); } catch (e) {}
  }

  // ── 光羽：傲慢之塔 91～100 的裂縫怪 1% ──
  if (typeof W.killMob === 'function') {
    var oKill2 = W.killMob;
    W.killMob = function (idx) { var m = mobs()[idx], was = !!(m && m._dead), r = oKill2.apply(this, arguments); try { if (m && !was && m._dead && m._dimRift && !m._rd && mapState.current === 'pride_91_100' && Math.random() < 0.01) { give('afk_rd_feather', 1); sys('<span class="text-cyan-200">撿到了焦黑的光羽。</span>'); } } catch (e) {} return r; };
  }

  // ── 裂縫之門 ──
  var TIERS = [[1, '第一段（剛進裂縫）'], [2, '第二段（取回 20% 以上）'], [3, '第三段（取回 40%）']];
  var paintDoom = function (div) {
    var box = div.querySelector('#afk-rd-doom'); if (!box) return; var p = P(); if (!p) return; var d = BYID.doom, why = canEnter(d);
    K.repaint(box, K.rowHtml({ key: 'doom', name: esc(d.n) + (p.afkDoomWield ? '　<span style="color:#86efac">✓ 已握回劍</span>' : ''), color: '#f87171', desc: esc(d.lore), note: '每天 1 次　時限 15 分鐘', why: why, btns: [['go:doom:', '進入', !why]] }, 'data-rd'));
  };
  var paint = function (div) {
    if (div.querySelector('#afk-rd-doom')) return paintDoom(div);
    var box = div.querySelector('#afk-rd-gate'); if (!box) return; var p = P(); if (!p) return;
    var rp = DR.recoverPct(p), pf = DR.panelF ? Math.round(DR.panelF(p) * 100) : 50 + rp;   // 11-16（Ping）：寫出目前的力量（壓縮後 50%＋已取回）
    var h = '<div class="ax-note">目前的力量：<b>' + pf + '%</b>（裂縫裡面板壓到 50%，已取回 ' + rp + '%／最多 40%）　血龍鑽：' + cnt(BLOOD).toLocaleString() + (DR.on() ? '' : '　<span class="no">次元裂縫沒有打開</span>') + '</div>';
    if (DR.on()) h += '<div class="ax-note">持有次元獵殺證明 <b>' + cnt(W.TwistedSpace.proof).toLocaleString() + '</b> 張。每個每日副本可用證明與血龍鑽加場五次，進場時另付原入場材料。證明可在席琳神殿地區的扭亂時空取得。</div>';
    if (DR.RANKS) { var rk = DR.rec(p).rank || 0, nx = DR.RANKS[rk + 1], rw = DR.rankWhy(p); h += K.rowHtml({ key: 'drank', name: '遠征位階（裂縫）：' + DR.RANKS[rk].n, color: '#67e8f9', desc: nx ? '下一階「' + nx.n + '」：' + (nx.cur === 'exped' ? '遠征點數 ' : '裂縫點數 ') + nx.cost + '。' + nx.d : '已經是最高位階。', note: '裂縫點數 ' + (DR.rec(p).pts || 0) + '（每個副本最後頭目每天第一次 10 點，一天最多 60）', why: nx ? rw : '', btns: nx ? [['rank:', '升階', !rw]] : [] }, 'data-rd'); }
    TIERS.forEach(function (tr) {
      h += '<div class="ax-h" style="margin-top:8px">' + tr[1] + '</div>';
      D.filter(function (d) { return d.tier === tr[0] && !d.npc; }).forEach(function (d) {
        var picks = d.pick || [['', '']], s = store(p);
        picks.forEach(function (pk) {
          var choice = pk[0] || undefined, why = canEnter(d,choice), cap = remaining(d,choice);
          var buttons = [['go:' + d.id + ':' + pk[0], '進入', !why]], fee = reentry(d,choice);
          if (fee && !entryGate(d,choice)) {
            why = reentryShortage(fee);
            buttons.push(['extra:' + d.id + ':' + pk[0], '兌換第 ' + fee.next + ' 次入場 · ' + fee.price + ' 張證明＋' + fee.blood.toLocaleString() + ' 血龍鑽',!why]);
          }
          h += K.rowHtml({ key: d.id + pk[0], name: esc(d.n) + (pk[1] ? '・' + esc(pk[1]) : '') + (s.clear[d.id + (d.pickChain ? pk[0] : '')] ? '　<span style="color:#86efac">✓</span>' : ''), color: '#67e8f9', desc: pk === picks[0] ? esc(d.lore) : '', note: '入場：' + esc(feeTxt(d)) + '　' + (d.per === 'week' ? '本週' : '今天') + '剩 ' + Math.max(0, cap) + ' 次' + (d.min ? '　時限 ' + d.min + ' 分鐘' : '') + (d.endless && s.best ? '　最高第 ' + s.best + ' 層' : ''), why: why, btns: buttons }, 'data-rd');
        });
      });
    });
    K.repaint(box, h);
  };
  var render = function (div) {
    if (!div) return; K.css();
    div.innerHTML = '<div class="afk-ax"><div class="ax-lore">那道縫在神殿的角落裡呼吸。「這扇門只能從外面開。」有人在門框上刻過這行字，又被劃掉了一半。</div></div>';
    var box = document.createElement('div'); box.className = 'afk-ax'; box.id = 'afk-rd-gate'; div.appendChild(box); paint(div);
    if (!div.__afkRdBound) { div.__afkRdBound = true; div.addEventListener('click', function (ev) { var b = ev.target.closest('button[data-rd]'); if (!b || b.disabled || !(div.querySelector('#afk-rd-gate') || div.querySelector('#afk-rd-doom'))) return; var k = (b.getAttribute('data-rd') || '').split(':'); if (k[0] === 'go') enter(k[1], k[2] || undefined); else if (k[0] === 'extra') redeem(k[1],k[2] || undefined); else if (k[0] === 'rank') DR.rankUp(); paint(div); }); }
  };
  K.addNpc(TOWN, { id: NPC_ID, n: NPC_N, title: '次元裂縫', type: 'quest', classicHide: true, d: '神殿角落一道會呼吸的縫。次元裂縫打開時，從這裡進入裂縫的副本。' });
  // Ping 11-12：裂縫之門是一道傳送門，不是人（assets/npc/rift_gate：石框裡旋轉的紫藍裂縫，12 格）
  try { if (typeof NPC_SPR !== 'undefined' && !NPC_SPR.rift_gate) NPC_SPR.rift_gate = { g: 'rift_gate', f: 12, shadow: false }; if (typeof NPC_SPR_FIXED !== 'undefined') NPC_SPR_FIXED[NPC_ID] = 'rift_gate'; } catch (e) {}
  K.hookNpc(NPC_ID, NPC_N, '次元裂縫', render);
  var renderDoom = function (div) {
    if (!div) return; K.css();
    div.innerHTML = '<div class="afk-ax"><div class="ax-lore">「我們放下劍，是因為劍再也砍不動龍了。」守墓的老龍騎士看著你空著的手，「可是你不一樣。」</div></div>';
    var box = document.createElement('div'); box.className = 'afk-ax'; box.id = 'afk-rd-doom'; div.appendChild(box); paintDoom(div);
    if (!div.__afkRdBound) { div.__afkRdBound = true; div.addEventListener('click', function (ev) { var b = ev.target.closest('button[data-rd]'); if (!b || b.disabled) return; var k = (b.getAttribute('data-rd') || '').split(':'); if (k[0] === 'go') enter(k[1], k[2] || undefined); paint(div); }); }
  };
  K.addNpc(DOOM_TOWN, { id: 'npc_afk_doomgrave', n: '劍塚的守墓人', title: '龍騎士', type: 'quest', classicHide: true, d: '在貝希摩斯村外守著一座劍塚的老龍騎士。' });
  K.hookNpc('npc_afk_doomgrave', '劍塚的守墓人', '龍騎士', renderDoom);

  function growthCanShortcut(before) {
    if(!run||!before||run.id!==before.id||run.si!==before.si||run.wave!==before.wave||run.D.endless)return false;
    var stage=curStage();return !!(run.si+1<run.D.stages.length&&!stage.boss&&!stage.timed&&!stage.dur&&!stage.mirror&&!run.bd);
  }
  function growthShortcut(before) {
    if(!growthCanShortcut(before))return false;
    // Do not use nextStage: that path can grant guardian/floor completion rewards.
    run.si++;run.wave=0;run.st0=tk();run.SM={};run.M={};run.bd=null;run.pending=true;
    mapState.mobs=[null,null,null,null,null];mapState.targetIdx=-1;return true;
  }
  function growthCheckpoint(){if(!run)return null;var copy=Object.assign({},run);delete copy.D;delete copy.bd;return JSON.parse(JSON.stringify(copy));}
  function growthRestore(q){if(!q||!BYID[q.id])throw Error('副本進度不相容');run=Object.assign({},q,{D:BYID[q.id]});var stage=curStage();run.bd=mobs().some(function(m){return m&&m._rdBoss&&!m._dead;})?stage.boss:null;lastMap=MAP;}
  (W.LineageAbsoluteDamageGates=W.LineageAbsoluteDamageGates||[]).push(function(a,b,n,k){
    if(!run||!b||!b._rd)return n;var M=run.M||{};
    if(b._rdStar===k||b._rdBoss&&(M.book&&!b._rdForce||M.wit&&!b._rdForce||M.cut!=null&&M.cut<8||M.core||(M.fly||0)>tk()))return 0;
    return n;
  });
  // 11-18：下一波卡住的保險——等待下一波超過 1 秒、核心還沒叫出怪（例如格子裡留著倒下的怪、沒排到重生時間），就自己叫
  if (typeof W.tick === 'function') {
    var oTickW = W.tick;
    W.tick = function () {
      var r = oTickW.apply(this, arguments);
      try {
        if (run && run.pending && mapState.current === MAP) { run._pw = (run._pw || 0) + 1; if (run._pw > 10) { run._pw = 0; W.spawnMob(0); } }
        else if (run) run._pw = 0;
      } catch (e) {}
      return r;
    };
  }
  W.__afkRiftDg = { growthCanShortcut:growthCanShortcut,growthShortcut:growthShortcut,growthCheckpoint:growthCheckpoint,growthRestore:growthRestore, D: D, BYID: BYID, R: R, reentry:reentry, redeem:redeem, remaining:remaining, canEnter: canEnter, enter: enter, run: function () { return run; }, store: store, MAP: MAP, findBase: findBase, nextStage: nextStage, earthField: earthField };
  try { console.log('[AFK-riftdg] 已載入：次元裂縫的副本 ' + D.length + ' 個'); } catch (e) {}

  // ── 11-12（Ping）：GPT 重繪的次元裂縫頭目與小怪、黃道十二宮、守護者之戒的王上線（assets/anim/<名字>/idle、attack、skill、hurt、death）──
  //   這些名字原本借別的怪的圖（MOB_ANIM_ALIAS）；改成用自己的資料夾，並把借來的方向、武器層、陰影設定拿掉（那些是原本那隻怪的圖才有的）。
  //   320 的大畫布給 mob-anim-big（跟頭目一樣的高度上限）。阿納金五個形態各一套：號角用本體，神諭／光翼／天梯／沉默各自一個資料夾。
  var GPT_ART = ["伊娃的鎖鏈", "反王 肯恩", "搜尋之光", "守門影", "裂痕的窺視者", "鐘擺守衛", "鏽蝕的鐘匠", "停擺之主 克羅諾斯塔", "映照者 米菈", "熔岩挖掘者 博格", "墮光天使 阿納金", "墜星", "星蝕者 艾斯崔亞", "第二世的你", "殷海薩", "斷劍的龍騎士", "握劍的回憶", "衝角的牧者 伊芙蕾", "磐石的公牛 葛倫", "鏡雙子 莉亞與莉歐", "鏡雙子 莉歐", "潮甲的守衛 卡斯", "金鬃獅王 雷恩", "靜謐的祈禱者 瑟芙", "衡量者 艾斯特", "毒尾的刺客 薩迦", "星矢的獵手 奧瑞", "斷罪的山羊 卡普", "寒泉的侍者 阿克亞", "雙鰭的歌姬 菲絲", "魚形分身", "滿月的歐文", "巴爾森的鎧甲", "海音的深淵歌姬", "沒有影子的人", "黑暗之星", "裂縫的影子", "走向窗邊的影子", "時之蛀蟲", "呼喊者", "發光的齒輪", "天梯守衛", "監視之眼", "縫口", "最早的那一點光", "觸手", "不肯放下的劍", "白羊宮的星衛", "金牛宮的星衛", "雙子宮的星衛", "巨蟹宮的星衛", "獅子宮的星衛", "處女宮的星衛", "天秤宮的星衛", "天蠍宮的星衛", "射手宮的星衛", "摩羯宮的星衛", "水瓶宮的星衛", "雙魚宮的星衛"];
  var GPT_BIG = ["停擺之主 克羅諾斯塔", "熔岩挖掘者 博格", "墮光天使 阿納金", "星蝕者 艾斯崔亞", "殷海薩", "握劍的回憶", "衝角的牧者 伊芙蕾", "磐石的公牛 葛倫", "鏡雙子 莉亞與莉歐", "鏡雙子 莉歐", "潮甲的守衛 卡斯", "金鬃獅王 雷恩", "靜謐的祈禱者 瑟芙", "衡量者 艾斯特", "毒尾的刺客 薩迦", "星矢的獵手 奧瑞", "斷罪的山羊 卡普", "寒泉的侍者 阿克亞", "雙鰭的歌姬 菲絲", "滿月的歐文", "巴爾森的鎧甲", "海音的深淵歌姬", "沒有影子的人", "黑暗之星"];
  var GG = function (n) { try { return (0, eval)(n); } catch (e) { return null; } };
  var clearCache = function (n) { try { var c = GG('_mobAnimCache'); if (c) delete c[n]; } catch (e) {} };
  var gptArt = function () {
    var names = GG('MOB_ANIM_NAMES'), alias = GG('MOB_ANIM_ALIAS'); if (!names || !names.add) return;
    var drop = ['MOB_ANIM_8DIR', 'MOB_ANIM_WEAPON_FX', 'MOB_ANIM_WEAPON_FX2', 'MOB_ANIM_BAKED_SHADOW', 'MOB_ANIM_SPRITE_SHADOW', 'MOB_SHADOW_TINT', 'MOB_ANIM_SMALL'].map(GG);
    var ylift = GG('MOB_YLIFT'), bigS = GG('MOB_ANIM_BIG');
    GPT_ART.forEach(function (n) {
      if (n === '墮光天使 阿納金' && alias && alias[n] && /^墮光天使 阿納金・/.test(alias[n])) { names.add(n); return; }   // 形態換圖中，別蓋掉
      names.add(n); if (alias && alias[n]) { delete alias[n]; clearCache(n); }
      drop.forEach(function (st) { if (st && st.delete) st.delete(n); });
      if (ylift && ylift[n] != null) delete ylift[n];
      if (bigS && bigS.add && GPT_BIG.indexOf(n) >= 0) bigS.add(n);
    });
    // 11-16（Ping：星墜的祭壇圖有問題）：四座墜星進場後改名「墜星（免疫…）」，名字變了就找不到「墜星」的動畫 → 借回「墜星」的資料夾
    ['近距離', '遠距離', '魔法', '真實傷害以外'].forEach(function (k) {
      var n = '墜星（免疫' + k + '）'; names.add(n); if (alias && alias[n] !== '墜星') { alias[n] = '墜星'; clearCache(n); }
      drop.forEach(function (st) { if (st && st.delete) st.delete(n); });
      if (bigS && bigS.add && bigS.has && bigS.has('墜星')) bigS.add(n);
    });
  };
  var anakinArt = function (f) {
    var alias = GG('MOB_ANIM_ALIAS'), n = '墮光天使 阿納金', to = { 2: '神諭', 3: '光翼', 4: '天梯', 5: '沉默' }[f];
    if (!alias) return;
    if (to) alias[n] = n + '・' + to; else delete alias[n];
    clearCache(n);
  };
  W.__afkGptArt = { names: GPT_ART, apply: gptArt, anakin: anakinArt };
  gptArt(); W.addEventListener('load', function () { gptArt(); setTimeout(gptArt, 2000); });
})();

}catch(e){try{console.error("[pack] afk-riftdungeons.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-riftquest.js */
/* ============================================================================
 * afk-riftquest.js — 次元裂縫任務線「吞噬天空的光」（6 章）＋伊娃支線「伊娃的水」（3 章）
 *   設計：claude/story-design.md 第三節 b、claude/story-fix-1118.md 第 2～8 項（Ping 11-18 20:02 同意；獎勵依現在的裂縫材料重排；21:31「開始製作 然後上線」）
 *
 *   開放：完成二次轉生，而且進過次元裂縫一次（afkDimRift.ever）。
 *   任務道具只在「次元裂縫開著」時掉（野外），或在裂縫副本裡打倒指定頭目時掉。
 *   吞噬天空的光：
 *     1 次元裂隙（長老會議廳）：裂縫中一般怪 ×50；野外不回村撐過 10 分鐘 ×1
 *     2 迷幻森林之母：裂縫中精靈墓穴一般怪 ×40；深淵之主 ×3
 *     3 希蓮恩：裂縫中日出之國東、西、北、城墎各 1 顆種子；四張地圖一般怪 ×60
 *     4 半身的席琳（席琳神殿，看過第三階層真相後出現）：裂縫中傲慢之塔 91～100 一般怪 ×40；墮光天使 阿納金（任一形態）×5
 *     5 奧拉奇里亞：四條龍各 1 次（裂縫中的巢穴或四龍副本・裂縫）；交付時隊伍裡要有龍騎士
 *     6 無名的說書人：深淵的大王烏賊 ×1、星蝕者 艾斯崔亞 ×1
 *   伊娃的水（完成吞噬天空的光第 3 章後，海音 琉米埃爾）：
 *     1 裂縫中伊娃王國 ×40；映照者 米菈 ×1
 *     2 裂縫中傲慢之塔頂的四位精靈王各 1 次
 *     3 裂縫中伊娃王國 ×30；墮光天使 阿納金（任一形態）×1
 *   經典模式沒有；外掛開關 riftquest。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window;
  if (W.AFK_TOGGLES && W.AFK_TOGGLES.register) W.AFK_TOGGLES.register({ id: 'riftquest', name: '劇情「吞噬天空的光」「伊娃的水」', desc: '次元裂縫任務線 6 章＋伊娃支線 3 章', group: '劇情', def: true });
  if (W.AFK_TOGGLES && W.AFK_TOGGLES.enabled && !W.AFK_TOGGLES.enabled('riftquest')) return;
  var L = W.__afkLore; if (!L) return;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var QC = function (p) { return (typeof questCls === 'function') ? questCls(p) : (p && p.cls); };
  var esc = L.esc, sys = L.sys;
  var classic = function (p) { return !!(p && p.classicMode); };
  var IMG = 'assets/icons/items/';
  var HALF_ID = 'npc_afk_halfsherine', HALF_N = '半身的席琳';
  var riftOn = function () { try { return !!(W.__afkDimRiftOn && W.__afkDimRiftOn()); } catch (e) { return false; } };
  // 11-19（Ping）：能進次元裂縫才接——要打贏終焉第三階層，而且真的踏進過一次（木人場的次元模擬不算）
  var t3win = function (p) { return !!(p && p.afkFinalTier && p.afkFinalTier.t3 === 'win'); };
  var opened = function (p) { var r = p && p.afkDimRift; return !!(t3win(p) && r && r.ever); };
  var TAIL = '（次元裂縫開著時才會掉）';

  var Q = {
    ero: { id: 'afk_rq_ero', n: '縫隙侵蝕結晶', img: IMG + '原石碎片.png', d: '裂縫的光落在怪物身上凝成的結晶，握在手裡會發燙。' },
    stay: { id: 'afk_rq_stay', n: '被拆開的光', img: IMG + '原石碎片.png', d: '在裂縫的光底下站了很久的人，身上會剝落這樣的光。' },
    root: { id: 'afk_rq_root', n: '枯萎的根脈', img: IMG + '原石碎片.png', d: '精靈墓穴底下的根，裡面的以太被抽得一乾二淨。' },
    heart: { id: 'afk_rq_heart', n: '被吸乾的樹心', img: IMG + '原石碎片.png', d: '深淵之主守著的樹心，摸起來像一塊冷掉的炭。' },
    seed: { id: 'afk_rq_seed', n: '沉睡的世界之樹種子', img: IMG + '原石碎片.png', d: '藏在日出之國的種子。它在異國長大，不認得天上的光。' },
    charm: { id: 'afk_rq_charm', n: '種子的守護符', img: IMG + '古代的卷軸.png', d: '日出之國的妖怪們貼在種子旁邊的符。' },
    plume: { id: 'afk_rq_plume', n: '沉默的光羽', img: IMG + '原石碎片.png', d: '傲慢之塔頂端落下的羽毛，摸不到溫度，也聽不到聲音。' },
    oracle: { id: 'afk_rq_oracle', n: '傳不下去的神諭', img: IMG + '古代的卷軸.png', d: '墮光天使倒下時留下的話，只寫到一半。' },
    assent: { id: 'afk_rq_assent', n: '龍的同意', img: IMG + '原石碎片.png', d: '一片自己脫落的龍鱗。龍不會把鱗交給敵人。' },
    log: { id: 'afk_rq_log', n: '沉船的航海日誌', img: IMG + '古老的交易文件.png', d: '墓船船長的日誌，最後一頁寫著：「天空裂開的那天，我們往另一邊划。」' },
    page: { id: 'afk_rq_page', n: '墜星的一頁', img: IMG + '古代的卷軸.png', d: '從天上掉下來的一頁故事，筆跡和說書人的很像。' },
    evaw: { id: 'afk_rq_evaw', n: '混了光的水', img: IMG + '原石碎片.png', d: '伊娃王國的水，底下沉著一層金色的光。' },
    refl: { id: 'afk_rq_refl', n: '看不見自己的倒影', img: IMG + '原石碎片.png', d: '倒影迴廊最深處的鏡片，照得出每一個人，唯獨照不出拿著它的人。' },
    oath: { id: 'afk_rq_oath', n: '精靈王的證言', img: IMG + '古代的卷軸.png', d: '四位精靈王各寫了一行字，說的是同一件事。' },
    tear: { id: 'afk_rq_tear', n: '伊娃的眼淚', img: IMG + '原石碎片.png', d: '水之女神第一次為自己流的眼淚。' },
    word: { id: 'afk_rq_word', n: '被截斷的神諭', img: IMG + '古代的卷軸.png', d: '從墮光天使身上取回的神諭，伊娃要親眼看看上面寫了什麼。' }
  };
  var DRAGONS = ['安塔瑞斯', '法利昂', '巴拉卡斯', '林德拜爾'];
  var SUN = { sunrise_east: '東之地', sunrise_west: '西之地', sunrise_north: '北之地', sunrise_castle: '城墎' };
  var KINGS = ['土精靈王', '水精靈王', '風精靈王', '火精靈王'];
  // 掉落規則：maps＝裂縫開著時在這些地圖打倒一般怪；field＝裂縫開著時任一野外一般怪；names＝打倒這些名字的怪（含副本）；uniq＝每個名字／地圖只算一次
  var RULE = {
    afk_rq_ero: { field: true },
    afk_rq_root: { maps: ['elf_grave'] },
    afk_rq_heart: { names: ['深淵之主'], rift: true },
    afk_rq_seed: { maps: Object.keys(SUN), uniqMap: true, anyMob: true },
    afk_rq_charm: { maps: Object.keys(SUN) },
    afk_rq_plume: { maps: ['pride_91_100', 'pride_f91', 'pride_f92', 'pride_f93', 'pride_f94', 'pride_f95', 'pride_f96', 'pride_f97', 'pride_f98', 'pride_f99', 'pride_f100'] },   // 11-21：傲慢之塔攀登模式的樓層也算
    afk_rq_oracle: { names: ['墮光天使 阿納金'], boss: true },
    afk_rq_assent: { dragon: true },
    afk_rq_log: { names: ['深淵的大王烏賊'], boss: true },
    afk_rq_page: { names: ['星蝕者 艾斯崔亞'], boss: true },
    afk_rq_evaw: { maps: ['eva_kingdom'] },
    afk_rq_refl: { names: ['映照者 米菈'], boss: true },
    afk_rq_oath: { names: KINGS, uniq: true, rift: true },
    afk_rq_tear: { maps: ['eva_kingdom'] },
    afk_rq_word: { names: ['墮光天使 阿納金'], boss: true }
  };
  var req = function (q, need, extra) { return Object.assign({ need: need, mobs: [] }, q, { d: q.d + (extra || '') }); };

  // ── 吞噬天空的光 ──
  var line = L.defineLine({
    id: 'riftq', name: '吞噬天空的光', own: HALF_ID, hostIds: ['npc_afk_gt_rift', 'npc_mother', 'npc_shenien', HALF_ID, 'npc_orachilia', 'npc_afk_storyteller'], hostN: '次元裂隙',
    intro: '天上的縫從兩道變成了三道。光從縫裡落下來，落在哪裡，哪裡就開始被拆開。（完成二次轉生、打贏終焉第三階層並進過次元裂縫一次後接取；任務道具只在次元裂縫裡取得）',
    outro: '說書人笑了，笑得很久：「我說過我只是個講故事的人。好吧——我叫格蘭肯。下一段故事，要從一把砸毀過巨人之都的錘子說起。」',
    chapters: [
      { lv: 80, title: '縫隙的第一道裂紋', map: '次元裂縫中任一野外（一般怪）＋不回村撐過 10 分鐘・接取：長老會議廳 次元裂隙',
        story: '次元裂隙：「我說過，裂痕的另一頭有人在往這邊看。現在，她伸手了。」我是從下面被撕開的；天上那幾道，是從上面割開的——很乾淨、很筆直，像一道切口。去外面待一會兒，別急著回村子。親身感覺一下，她要對這個世界做什麼。',
        reqs: [req(Q.ero, 50, TAIL), req(Q.stay, 1, '（次元裂縫開著時，在村莊以外連續撐過 10 分鐘取得；回村、倒下或關掉裂縫會重算）')],
        first: [['afk_rift_shard', 100], ['afk_dim_crystal', 500], ['afk_star_dust', 300]] },
      { lv: 80, title: '世界之樹在流血', map: '次元裂縫中的精靈墓穴（一般怪）＋深淵之主・接取：妖精森林 迷幻森林之母',
        story: '迷幻森林之母：「我們向她祈禱了幾千年，她回應我們的方式，是拿走這棵樹。」樹的以太正被抽向天空。根脈上張著一層光龍的結界——奧拉奇里亞聽了神諭，替那道光守著樹根，她以為自己在保護它。根還連著每一座村子，只要根還在，村子就還是安全的。',
        reqs: [req(Q.root, 40, TAIL), req(Q.heart, 3, TAIL)],
        first: [['afk_dim_xcrystal', 100], ['afk_rd_water', 3], ['afk_rd_sand', 10]] },
      { lv: 80, title: '流落異國的種子', map: '次元裂縫中的日出之國 東之地、西之地、北之地、城墎（一般怪）・接取：希培利亞村莊 希蓮恩',
        story: '希蓮恩：「河童說，交給牠們種子的是一個水色頭髮的女人，眼睛很悲傷。」當年被偷運出國的世界之樹種子，是席琳託付給異國的妖怪們藏起來的。在異國長大的分身不認得天上的光，所以吸不走——那是她留給這個世界的後路。',
        reqs: [req(Q.seed, 4, '（東之地、西之地、北之地、城墎各一顆）' + TAIL), req(Q.charm, 60, TAIL)],
        first: [['afk_fate_unlock', 1], ['afk_rd_mirror', 20], ['afk_split_dust', 300]] },
      { lv: 80, title: '沉默的天使', map: '次元裂縫中的傲慢之塔 91～100 樓（一般怪）＋墮光天使 阿納金（任一形態）・接取：席琳神殿 半身的席琳',
        story: '半身的席琳：「是他牽著我的手走上那座塔的。他的手在發抖。」阿納金的號角，是天上向人間傳話用的。亞丁的祭司們開始吵架了：一派說光沒有錯，另一派第一次在祈禱時睜開眼睛。打倒他，讓神諭傳不下來。',
        reqs: [req(Q.plume, 40, TAIL), req(Q.oracle, 5, '（墮光天使 阿納金任一形態，每次打倒得到一份）')],
        first: [['afk_rd_pick', 2], ['afk_rd_feather', 20], ['afk_time_mirror', 2]] },
      { lv: 80, title: '第二次諸神之戰', map: '次元裂縫中的四龍巢穴或四龍副本・裂縫（四條龍各一次）・接取：燃柳村 奧拉奇里亞（交付時隊伍裡要有龍騎士）',
        story: '奧拉奇里亞：「我替那道光守了樹根，守到樹快死了，才知道自己守的是誰。」她撤掉了根脈上的結界。「上一次，我求母親住手。這一次，我們一起叫另一位住手。」去請四條龍點頭；龍不會把鱗交給敵人。',
        reqs: [req(Q.assent, 4, '（安塔瑞斯、法利昂、巴拉卡斯、林德拜爾各一片）')],
        first: [['afk_fate_unlock', 2], ['afk_dim_xcrystal', 200], ['afk_rd_scale', 10]],
        onDone: function () { var t = ['<span class="afk-lore" style="color:#fcd34d">普洛凱爾：「龍騎士守了這棵樹幾百年，原來是在等今天。」</span>', '<span class="afk-lore" style="color:#cbd5e1">天空裂開了。一道光筆直地落向四龍——奧拉奇里亞張開翅膀擋在前面。光散去的時候，她已經不在了。</span>', '<span class="afk-lore" style="color:#cbd5e1">裂縫的另一邊有星星，不是你認得的任何一顆。</span>']; t.forEach(function (h, i) { setTimeout(function () { sys(h); }, 800 + i * 900); }); } },
      { lv: 80, title: '說書人的笑', map: '漂流的墓船 深淵的大王烏賊＋星墜的祭壇 星蝕者 艾斯崔亞・接取：席琳神殿 無名的說書人',
        story: '說書人：「人類改寫過一次神話，我笑了。這一次改寫的是神自己，我笑不出來。」他說故事散落在兩個地方：一艘往天空另一邊划的船，和一顆從天上掉下來的星。把那兩頁帶回來，他就把結局講給你聽。',
        reqs: [req(Q.log, 1), req(Q.page, 1)],
        first: [['afk_fate_unlock', 1], ['afk_star_core', 15], ['afk_merge_dust', 10]],
        onDone: function () { var t = ['<span class="afk-lore" style="color:#a5f3fc">半身的席琳把手伸進水裡，撈起一片燒焦的龍鱗。「妳替我擋過一次光。這一次，換我。」</span>', '<span class="afk-lore" style="color:#fcd34d">奧拉奇里亞睜開眼睛。燃柳村的天空，下了第一場雨。</span>']; t.forEach(function (h, i) { setTimeout(function () { sys(h); }, 2200 + i * 900); }); } }
    ]
  });

  // ── 伊娃的水 ──
  var eva = L.defineLine({
    id: 'evaq', name: '伊娃的水', hostIds: ['npc_lumiel'], hostN: '琉米埃爾',
    intro: '「女神最近不太說話了。」受伊娃眷顧的鍛者琉米埃爾說，海音的水井裡，開始浮起不該有的光。（完成「吞噬天空的光」第 3 章後接取；任務道具只在次元裂縫裡取得）',
    outro: '伊娃：「我替她管了幾千年的水，管到忘了水是誰的。」水色頭髮的女人站在她身後，沒有說話，只是把她扶了起來。',
    chapters: [
      { lv: 80, title: '水之權柄', map: '次元裂縫中的伊娃王國（一般怪）＋倒影迴廊 映照者 米菈・接取：海音 琉米埃爾',
        story: '琉米埃爾：「女神把水之權柄握得很緊，可是水不聽她的。」伊娃王國的水底沉著一層金光——伊娃握著的，是從席琳手裡拿走的權柄。倒影迴廊最深處有一面鏡子，照得出每一個人，唯獨照不出拿著它的人。帶回來給女神看。',
        reqs: [req(Q.evaw, 40, TAIL), req(Q.refl, 1, '（倒影迴廊 映照者 米菈）')],
        first: [['afk_rd_neptune', 30], ['afk_rd_water', 5]] },
      { lv: 80, title: '女神的劍', map: '次元裂縫中的傲慢之塔頂 土、水、風、火精靈王（各一次）・接取：海音 琉米埃爾',
        story: '伊娃：「如果我是傀儡，那就讓我親手斬斷線。」她要去死亡之海，殺掉剩下的那一半席琳，證明自己不是誰的手。帕格里奧、瑪普勒、莎哈攔在海邊，說書人也來了。四位精靈王寫下證言：水之權柄是被一道光從席琳手裡切下來，再放進伊娃掌心的。',
        reqs: [req(Q.oath, 4, '（土、水、風、火精靈王各一份）' + TAIL)],
        first: [['afk_fate_unlock', 1], ['afk_dim_xcrystal', 200]] },
      { lv: 80, title: '水回到水裡', map: '次元裂縫中的伊娃王國（一般怪）＋墮光天使 阿納金（任一形態）・接取：海音 琉米埃爾',
        story: '伊娃：「把神諭拿來，我要親眼看。」神諭上寫著她的名字，寫在「可以捨棄」那一欄。她把權柄還給了水，轉身對著天空舉起劍——那道光比劍快。伊娃王國下了很久的雨，雨水是黑的，跟夢裡一樣。',
        reqs: [req(Q.tear, 30, TAIL), req(Q.word, 1, '（墮光天使 阿納金任一形態）')],
        first: [['afk_time_mirror', 3], ['afk_merge_dust', 10], ['afk_fate_unlock', 1]],
        onDone: function () { var t = ['<span class="afk-lore" style="color:#a5f3fc">半身的席琳在雨裡蹲下來，捧起一掌黑色的水：「妹妹，該醒了。」</span>', '<span class="afk-lore" style="color:#cbd5e1">海音的水井裡，光沉下去了。</span>']; t.forEach(function (h, i) { setTimeout(function () { sys(h); }, 1500 + i * 900); }); } }
    ]
  });

  var keyR = function (i, p) { return L.keyOf(line, i, QC(p || P() || {}) || ''); };
  var keyE = function (i, p) { return L.keyOf(eva, i, QC(p || P() || {}) || ''); };
  var idxOf = function (key) { var m = /^afkL_(riftq|evaq)_(\d+)_/.exec(String(key || '')); return m ? { l: m[1], i: Number(m[2]) - 1 } : null; };
  var have = function (id) { return typeof questCountId === 'function' ? questCountId(id) : 0; };
  var st = function (p) { p.afkRiftQ = p.afkRiftQ && typeof p.afkRiftQ === 'object' ? p.afkRiftQ : {}; return p.afkRiftQ; };
  var halfOn = function (p) { return !!(p && (p.afkTruth || t3win(p))); };   // 11-19：打贏第三階層就算看過真相（沒帶鏡片也一樣）
  var baseCls = function (a) { var c = a && (a._awkSw || a.cls); try { var b = W.__afkAwkMerc && W.__afkAwkMerc.baseOf(c); if (b) return b; } catch (e) {} return a === P() ? QC(a) : c; };
  var hasDK = function (p) { if (baseCls(p) === 'dragon') return true; return (p.allies || []).some(function (a) { return a && baseCls(a) === 'dragon'; }); };

  var gate = function (x, p) {
    if (classic(p)) return '經典模式沒有這條劇情。';
    if (Math.floor(p.rebirth || 0) < 2) return '要完成二次轉生。';
    if (!t3win(p)) return '要先打贏終焉第三階層、能踏進次元裂縫，才能接這條劇情。';
    if (!opened(p)) return '先進一次次元裂縫（席琳神殿 裂縫的守門人）。';
    if (x.l === 'riftq' && x.i === 3 && !halfOn(p)) return '半身的席琳還沒有醒來。（要先在終焉第三階層看過真相）';
    if (x.l === 'evaq' && x.i === 0 && trialQStateFor(p, keyR(2, p)) !== 2) return '琉米埃爾：「女神不見外人。」（要先完成「吞噬天空的光」第 3 章）';
    return '';
  };
  (W.__afkQGates = W.__afkQGates || []).push(function (key, p) { var x = idxOf(key); return x && p ? gate(x, p) : ''; });   // 11-21：隊長替隊員接取也要過
  if (typeof W.trialQAccept === 'function') {
    var oAcc = W.trialQAccept;
    W.trialQAccept = function (key) {
      var x = idxOf(key), p = P();
      if (x && p) { var why = gate(x, p); if (why) { sys('<span class="text-amber-300">' + esc(why) + '</span>'); try { W.alert('還不能接這個任務：' + why); } catch (e) {} return; } }   // 11-19：原本只寫在系統訊息，按了像沒反應
      // 11-19：沒帶鏡片打贏第三階層的人沒看過真相對話 → 接第 4 章時補播一次
      if (x && p && x.l === 'riftq' && x.i === 3 && !p.afkTruth && W.__afkTruthTalk) { try { setTimeout(function () { W.__afkTruthTalk(p); }, 800); } catch (e) {} }
      return oAcc.apply(this, arguments);
    };
  }
  if (typeof W.trialQComplete === 'function') {
    var oDone = W.trialQComplete;
    W.trialQComplete = function (key) {
      var x = idxOf(key), p = P();
      if (x && p && x.l === 'riftq' && x.i === 4 && trialQState(key) === 1 && !hasDK(p)) { sys('<span class="text-amber-300">奧拉奇里亞：「這件事，要有龍騎士在場見證。」（你本人或出戰的傭兵要有龍騎士）</span>'); return; }
      return oDone.apply(this, arguments);
    };
  }

  // ── 掉落 ──
  var NEED = {};
  [line, eva].forEach(function (ln) { ln.chapters.forEach(function (c, i) { c.reqs.forEach(function (r) { NEED[r.id] = { need: r.need, i: i, ln: ln }; }); }); });
  var needOf = function (id) { return (NEED[id] || {}).need || 0; };
  var activeFor = function (id, p) { var x = NEED[id]; if (!x) return false; return trialQStateFor(p, L.keyOf(x.ln, x.i, QC(p))) === 1 && have(id) < x.need; };
  var giveOne = function (p, id, why) {
    try { gainItem(id, 1, true, true); } catch (e) { return; }
    var d = DB.items[id] || {}, ln = NEED[id].ln;
    sys('<span style="color:#67e8f9">✦ ' + esc(ln.name) + '：取得 ' + esc(d.n || id) + '（' + Math.min(have(id), needOf(id)) + '／' + needOf(id) + '）' + (why ? '・' + esc(why) : '') + '</span>');
  };
  var inTown = function () { var id = (typeof mapState !== 'undefined' && mapState) ? mapState.current : ''; return !!(id && ((DB.towns && DB.towns[id]) || /^town_/.test(id))); };
  var dragonOf = function (n) { n = String(n || ''); for (var j = 0; j < DRAGONS.length; j++) if (n.indexOf(DRAGONS[j]) >= 0) return DRAGONS[j]; return ''; };
  function onKill(m, map) {
    var p = P(); if (!p || !m || classic(p)) return;
    var on = riftOn(), n = m.n || '', s = st(p);
    Object.keys(RULE).forEach(function (id) {
      if (!activeFor(id, p)) return;
      var r = RULE[id], hit = false, why = '';
      if (r.field && on && !m.rd && !m.boss && !inTown()) hit = true;
      if (r.maps && on && r.maps.indexOf(map) >= 0 && (r.anyMob || !m.boss)) {
        if (r.uniqMap) { s.sun = s.sun || {}; if (!s.sun[map]) { s.sun[map] = 1; hit = true; why = SUN[map] || ''; } }
        else hit = true;
      }
      if (r.names) {
        var nm = r.names.filter(function (x) { return n === x || n.indexOf(x) >= 0; })[0];
        var ok = nm && (!r.boss || m.boss || m.rdBoss) && (!r.rift || on || m.rd);
        if (ok) { if (r.uniq) { s.kings = s.kings || {}; if (!s.kings[nm]) { s.kings[nm] = 1; hit = true; why = nm; } } else hit = true; }
      }
      if (r.dragon && (m.boss || m.rdBoss) && (on || m.rd)) { var dg = dragonOf(n); s.dragons = s.dragons || {}; if (dg && !s.dragons[dg]) { s.dragons[dg] = 1; hit = true; why = dg; } }
      if (hit) giveOne(p, id, why);
    });
    // 種子集滿、四王、龍的計數跟手上對不起來時（掉了、交過）重算
    try { if (s.sun && Object.keys(s.sun).length > have('afk_rq_seed') && activeFor('afk_rq_seed', p)) s.sun = {}; if (s.kings && Object.keys(s.kings).length > have('afk_rq_oath') && activeFor('afk_rq_oath', p)) s.kings = {}; if (s.dragons && Object.keys(s.dragons).length > have('afk_rq_assent') && activeFor('afk_rq_assent', p)) s.dragons = {}; } catch (e) {}
  }
  if (typeof W.killMob === 'function') {
    var oKill = W.killMob;
    W.killMob = function (idx) {
      var m = null, map = '';
      try { m = (typeof mapState !== 'undefined' && mapState.mobs) ? mapState.mobs[idx] : null; map = mapState.current; } catch (e) {}
      var snap = m ? { n: m.n, boss: !!m.boss, rd: !!m._rd, rdBoss: !!m._rdBoss, dead: !!m._dead } : null;
      var r = oKill.apply(this, arguments);
      try { if (snap && !snap.dead) onKill(snap, map); } catch (e) { console.warn('[AFK-riftquest] kill', e); }
      return r;
    };
  }
  // 第 1 章：次元裂縫開著、在村莊以外連續撐過 10 分鐘（離線、木人場不算）
  setInterval(function () {
    try {
      var p = P(); if (!p || !activeFor('afk_rq_stay', p)) return;
      var s = st(p), off = typeof W.__afkOfflineNow === 'function' && W.__afkOfflineNow(), trn = !!(W.__afkTrainIn && W.__afkTrainIn());
      if (!riftOn() || inTown() || p.dead || off || trn) { s.stay = 0; return; }
      s.stay = (s.stay || 0) + 1;
      if (s.stay >= 600) { s.stay = 0; giveOne(p, 'afk_rq_stay', '撐過 10 分鐘'); }
    } catch (e) {}
  }, 1000);

  // ── 半身的席琳（席琳神殿；看過第三階層的真相才會出現）──
  L.addNpc('town_sherine', { id: HALF_ID, n: HALF_N, title: '劇情', type: 'quest', classicHide: true,
    d: '水影凝成的女人，只有半邊身子。她說自己是還醒著的那一半。' }, null, [44, 40]);
  try { if (typeof NPC_FEMALE_IDS !== 'undefined') NPC_FEMALE_IDS.add(HALF_ID); } catch (e) {}   // 11-27：沒指定外型時會被配到男性外型
  if (typeof W.interactNPC === 'function') {
    var oNpc = W.interactNPC;
    W.interactNPC = function (npcId) {
      var r = oNpc.apply(this, arguments);
      try {
        if (npcId === HALF_ID) { var div = document.getElementById('interaction-content'), p = P(); if (div && p && !halfOn(p)) div.innerHTML = '<div class="text-sm text-slate-400">水面晃了一下，什麼也沒有。</div>'; }
      } catch (e) {}
      return r;
    };
  }

  // 11-19：之前還不能進次元裂縫就接到的（例如在木人場用次元模擬時接的），退回「未接」，等能進次元裂縫再接
  var undoEarly = function () {
    var p = P(); if (!p || !p.trialQ || opened(p)) return;
    var n = 0;
    Object.keys(p.trialQ).forEach(function (k) { if (/^afkL_(riftq|evaq)_/.test(k) && p.trialQ[k] === 1) { delete p.trialQ[k]; n++; } });
    if (n) sys('<span class="text-amber-300">「吞噬天空的光」要打贏終焉第三階層、能踏進次元裂縫後才能接，已經先退回未接；條件達成後再到次元裂隙接取。</span>');
  };
  if (typeof W.loadGame === 'function') {
    var oLoad = W.loadGame;
    W.loadGame = function () { var r = oLoad.apply(this, arguments); try { undoEarly(); } catch (e) {} return r; };
    try { (0, eval)('loadGame = window.loadGame'); } catch (e) {}
  }
  setTimeout(function () { try { undoEarly(); } catch (e) {} }, 0);

  W.AFK_RIFTQ = { undoEarly: undoEarly, t3win: t3win, line: line, eva: eva, keyR: keyR, keyE: keyE, gate: gate, rule: RULE, onKill: onKill, hasDK: hasDK, halfOn: halfOn };
  console.log('[AFK-riftquest] 已啟用：「吞噬天空的光」6 章＋「伊娃的水」3 章');
})();

}catch(e){try{console.error("[pack] afk-riftquest.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-relic-newfx.js */
/* ============================================================================
 * afk-relic-newfx.js — 遺物新特效（Ping 11-15 05:23「融合進入次元遺物、舊遺物的升級系統」、05:48 確認數值；設計稿 Projects claude/awaken-transfer-relic-1115.md 第四節）
 *
 *   七種新特效（共通引擎，其他外掛用 W.__afkNewFx.add(來源) 加進來）：
 *     嫉妒 envy（命中時 X% 機率，目標 5 秒內受到的傷害 +Y%；同一隻只取最高）
 *     昏迷命中 stunHit（每 +1 ≈ 昏迷成功率 +5%；全身最多 +20）
 *     施法速度 cast（施法間隔 −X%；全身最多 −30%）
 *     信念 faith（受到攻擊時 X% 機率，3 秒內受到的傷害 −Y%；同時一層）
 *     遠距離減傷 rDR、近距離減傷 mDR（各自全身最多 −30%）
 *     猜忌 doubt（受到攻擊時 X% 機率，攻擊者 2 秒內無法攻擊，頭目 0.5 秒；同一隻 10 秒一次）
 *   舊遺物：12 件防具、飾品多一條新特效，跟著階段（本體／+5／+10／昇華支配／昇華支配 +5）變強；
 *           第二、第三詞綴繼承到這幾件的話，新特效拿本體數值的一半。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'relicnewfx', name: '遺物新特效', group: '遊戲玩法', desc: '嫉妒、昏迷命中、施法速度、信念、近／遠距離減傷、猜忌' });
  if (T && !T.enabled('relicnewfx')) return;
  var N = function (x) { return Number(x) || 0; };
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var ms = function () { return Date.now(); };
  var log = function (h) { try { if (typeof logCombat === 'function' && !(typeof state !== 'undefined' && state.ff)) logCombat(h, 'player-special'); } catch (e) {} };
  var tag = function (t, c) { return '<span class="font-bold" style="color:' + c + '">【' + t + '】</span>'; };
  var CAP = { rDR: 0.30, mDR: 0.30, cast: 0.30, stunHit: 20 };

  // ── 來源 ──
  var SRC = [];
  var add = function (fn) { if (typeof fn === 'function') SRC.push(fn); };
  var cache = new WeakMap();
  var collect = function (ent) {
    if (!ent) return null;
    var key = Math.floor(ms() / 500), c = cache.get(ent); if (c && c.k === key) return c.v;
    var v = { envyC: 0, envyP: 0, stunHit: 0, cast: 0, faithC: 0, faithP: 0, rDR: 0, mDR: 0, doubt: 0 };
    SRC.forEach(function (fn) { var list; try { list = fn(ent) || []; } catch (e) { list = []; } list.forEach(function (e) {
      if (!e) return;
      switch (e[0]) {
        case 'envy': v.envyC += N(e[1]); v.envyP = Math.max(v.envyP, N(e[2])); break;
        case 'faith': v.faithC += N(e[1]); v.faithP = Math.max(v.faithP, N(e[2])); break;
        case 'stunHit': v.stunHit += N(e[1]); break;
        case 'cast': v.cast += N(e[1]); break;
        case 'rDR': v.rDR += N(e[1]); break;
        case 'mDR': v.mDR += N(e[1]); break;
        case 'doubt': v.doubt += N(e[1]); break;
      }
    }); });
    Object.keys(CAP).forEach(function (k) { v[k] = Math.min(CAP[k], v[k]); });
    v.envyC = Math.min(1, v.envyC); v.faithC = Math.min(1, v.faithC); v.doubt = Math.min(1, v.doubt);
    cache.set(ent, { k: key, v: v }); return v;
  };
  var party = function () { var p = P(); return p ? [p].concat(GiranPartyView.combatAllies(p).filter(Boolean)) : []; };
  var inParty = function (e) { var p = P(); return !!(e && p && (e === p || (p.allies || []).indexOf(e) >= 0)); };
  var alive = function (m) { return !!(m && !m._dead && m.curHp > 0); };
  var ranged = function (m) { return !!(m && /弓|射手|弩|投擲|狙擊|槍手/.test(m.n || '')); };

  // ── 嫉妒：命中時上標記；任何人打有標記的目標 +% ──
  var hookEv = function () {
    var g = W.LineageGrowth; if (!g || typeof g.event !== 'function' || g.__afkNewFx) return; var o = g.event;
    g.event = function (name, c) {
      var r = o.apply(this, arguments);
      try {
        if (name === 'afterHit' && c && inParty(c.actor) && alive(c.target)) {
          var v = collect(c.actor); if (v && v.envyC > 0 && Math.random() < v.envyC) { var t = c.target, cur = t._afkEnvy && t._afkEnvy.u > ms() ? t._afkEnvy.p : 0; if (!cur) log(tag('嫉妒', '#4ade80') + (t.n || '') + '受到的傷害 +' + Math.round(v.envyP * 100) + '%（5 秒）。'); t._afkEnvy = { u: ms() + 5000, p: Math.max(cur, v.envyP) }; }
        }
      } catch (e) {}
      return r;
    };
    g.__afkNewFx = true;
  };
  hookEv(); W.addEventListener('load', hookEv);
  var hookDmg = function () {
    var C = W.AFK_CARD_COMBAT; if (!C || typeof C.damage !== 'function' || C.__afkNewFx) return; var o = C.damage;
    C.damage = function (actor, target, amount, opt) {
      var r = o.apply(this, arguments);
      try { var e = target && target._afkEnvy; if (r > 0 && e && e.u > ms() && inParty(actor)) r = Math.floor(r * (1 + e.p)); } catch (er) {}
      return r;
    };
    C.__afkNewFx = true;
  };
  hookDmg(); W.addEventListener('load', hookDmg);

  // ── 受到的傷害：近／遠距離減傷、信念、猜忌 ──
  var hookTaken = function () {
    var o = W.__afkTaken; if (typeof o !== 'function' || W.__afkNewFxTaken) return; W.__afkNewFxTaken = true;
    W.__afkTaken = function (ent, dmg, mob, kind) {
      var v = o.apply(this, arguments);
      try {
        if (!(v > 0) || !inParty(ent)) return v;
        var f = collect(ent); if (!f) return v;
        if (kind !== 'magic') { var dr = ranged(mob) ? f.rDR : f.mDR; if (dr > 0) v = v * (1 - dr); }
        if (ent._afkFaith && ent._afkFaith.u > ms()) v = v * (1 - ent._afkFaith.p);
        else if (f.faithC > 0 && Math.random() < f.faithC) { ent._afkFaith = { u: ms() + 3000, p: f.faithP }; if (ent === P()) log(tag('信念', '#fde68a') + '3 秒內受到的傷害 −' + Math.round(f.faithP * 100) + '%。'); }
        if (f.doubt > 0 && alive(mob) && !((mob._afkDoubtCd || 0) > ms()) && Math.random() < f.doubt) {
          mob._afkDoubtCd = ms() + 10000; var sec = mob.boss ? 0.5 : 2;
          mob._atkCd = Math.max(N(mob._atkCd), sec * 10);
          try { var api = W.AFK_RELIC_RUNTIME && W.AFK_RELIC_RUNTIME.api; if (api && api.status) api.status(mob, 'attackDelay', sec, 1); } catch (e2) {}
          if (ent === P()) log(tag('猜忌', '#86efac') + (mob.n || '') + ' ' + sec + ' 秒內無法攻擊。');
        }
        v = Math.floor(v);
      } catch (e) {}
      return v;
    };
  };
  hookTaken(); W.addEventListener('load', hookTaken);

  // ── 昏迷命中（你本人的昏迷技能、昏迷特效）──
  if (typeof W.applyMobStatus === 'function') {
    var oAms = W.applyMobStatus;
    W.applyMobStatus = function (m, st) {
      try { if (st && st.kind === 'stun' && !st.force) { var f = collect(P()); if (f && f.stunHit > 0) arguments[1] = Object.assign({}, st, { hitOff: N(st.hitOff) + f.stunHit }); } } catch (e) {}
      return oAms.apply(this, arguments);
    };
  }
  // ── 施法速度 ──
  if (typeof W.getAutoCastInterval === 'function') {
    var oAci = W.getAutoCastInterval;
    W.getAutoCastInterval = function (actor) { var v = oAci.apply(this, arguments); try { var f = collect(actor || P()); if (f && f.cast > 0 && v > 0) v = v * (1 - f.cast); } catch (e) {} return v; };
  }

  // ════════ 舊遺物：12 件多一條新特效 ════════
  //   階段：0 本體、1 +5、2 +10、3 昇華支配、4 昇華支配 +5（照 afk-relic-runtime 的 stageOf）
  var PCT = function (b) { return [b, b * 1.25, b * 1.5, b * 2.4, b * 3.5]; };
  var CH = function (b) { return [b, b * 1.2, b * 1.4, b * 1.8, b * 2.2]; };
  var OLD = {
    relic_kaira_hood: { n: '遠距離減傷', fx: function (s) { return [['rDR', PCT(0.04)[s]]]; }, t: function (s) { return '受到的遠距離傷害 −' + r1(PCT(4)[s]) + '%'; } },
    relic_guardian_riddle: { n: '遠距離減傷', fx: function (s) { return [['rDR', PCT(0.03)[s]]]; }, t: function (s) { return '受到的遠距離傷害 −' + r1(PCT(3)[s]) + '%'; } },
    relic_steel_bulwark: { n: '近距離減傷', fx: function (s) { return [['mDR', PCT(0.04)[s]]]; }, t: function (s) { return '受到的近距離傷害 −' + r1(PCT(4)[s]) + '%'; } },
    relic_high_lizard_armguard: { n: '近／遠距離減傷', fx: function (s) { return [['rDR', PCT(0.03)[s]], ['mDR', PCT(0.03)[s]]]; }, t: function (s) { return '受到的近距離、遠距離傷害各 −' + r1(PCT(3)[s]) + '%'; } },
    relic_kurt_shield: { n: '信念', fx: function (s) { return [['faith', CH(0.02)[s], [0.3, 0.3, 0.35, 0.4, 0.5][s]]]; }, t: function (s) { return '「信念」受到攻擊時 ' + r1(CH(2)[s]) + '% 機率，3 秒內受到的傷害 −' + [30, 30, 35, 40, 50][s] + '%'; } },
    relic_mud_jar: { n: '信念', fx: function (s) { return [['faith', CH(0.02)[s], [0.3, 0.3, 0.35, 0.4, 0.5][s]]]; }, t: function (s) { return '「信念」受到攻擊時 ' + r1(CH(2)[s]) + '% 機率，3 秒內受到的傷害 −' + [30, 30, 35, 40, 50][s] + '%'; } },
    relic_mage_scrap_note: { n: '施法速度', fx: function (s) { return [['cast', PCT(0.04)[s]]]; }, t: function (s) { return '施法間隔 −' + r1(PCT(4)[s]) + '%'; } },
    relic_broken_halfhelm: { n: '施法速度', fx: function (s) { return [['cast', PCT(0.03)[s]]]; }, t: function (s) { return '施法間隔 −' + r1(PCT(3)[s]) + '%'; } },
    relic_goat_demon_feet: { n: '昏迷命中', fx: function (s) { return [['stunHit', [2, 3, 3, 5, 7][s]]]; }, t: function (s) { return '昏迷命中 +' + [2, 3, 3, 5, 7][s]; } },
    relic_orc_gloves: { n: '昏迷命中', fx: function (s) { return [['stunHit', [2, 3, 3, 5, 7][s]]]; }, t: function (s) { return '昏迷命中 +' + [2, 3, 3, 5, 7][s]; } },
    relic_beagle_nose: { n: '嫉妒', fx: function (s) { return [['envy', CH(0.03)[s], PCT(0.10)[s]]]; }, t: function (s) { return '「嫉妒」攻擊命中時 ' + r1(CH(3)[s]) + '% 機率，目標 5 秒內受到的傷害 +' + r1(PCT(10)[s]) + '%'; } },
    relic_ohm_shackle: { n: '猜忌', fx: function (s) { return [['doubt', CH(0.02)[s]]]; }, t: function (s) { return '「猜忌」受到攻擊時 ' + r1(CH(2)[s]) + '% 機率，攻擊者 2 秒內無法攻擊（頭目 0.5 秒）'; } }
  };
  function r1(x) { return Math.round(x * 100) / 100; }
  var stageOf = function (d) { return d && d.relicAsc != null ? (d.relicAsc >= 5 ? 4 : 3) : d && d.relicPlus >= 10 ? 2 : d && d.relicPlus >= 5 ? 1 : 0; };
  var half = function (list) { return list.map(function (e) { var x = e.slice(); if (x[0] === 'stunHit') x[1] = Math.floor(N(x[1]) / 2); else if (x[0] === 'envy' || x[0] === 'faith') x[1] = N(x[1]) / 2; else x[1] = N(x[1]) / 2; return x; }); };
  add(function (ent) {
    var out = [], seen = {};
    Object.keys((ent && ent.eq) || {}).forEach(function (k) {
      var it = ent.eq[k], d = it && DB.items[it.id]; if (!d || it._relicVirtual) return;
      var key = d.relicBase || String(it.id).split('~')[0];
      if (OLD[key] && !seen[key]) { seen[key] = 1; out = out.concat(OLD[key].fx(stageOf(d))); }
      (d.relicInheritedEffects || []).forEach(function (x) { var ik = x && x.key; if (OLD[ik] && !seen['i' + ik]) { seen['i' + ik] = 1; out = out.concat(half(OLD[ik].fx(0))); } });
    });
    return out;
  });
  // 說明文字：遺物目錄的各階段說明後面加上新特效（小百科、物品說明都讀這份）
  try {
    var FIELDS = ['base_effect', 'plus5', 'plus10', 'ascend', 'ascend5'];
    (W.AFK_RELIC_CATALOG || []).forEach(function (c) { var o = OLD[c.key]; if (!o || c._newfx) return; c._newfx = 1; FIELDS.forEach(function (f, i) { if (c[f]) c[f] = String(c[f]).replace(/[。；\s]*$/, '') + '；' + o.t(i) + '。'; }); });
  } catch (e) {}

  W.__afkNewFx = { add: add, collect: collect, OLD: OLD, CAP: CAP };
})();

}catch(e){try{console.error("[pack] afk-relic-newfx.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-dimrelic.js */
/* ============================================================================
 * afk-dimrelic.js — 次元遺物（Ping 11-07 06:50、08:02）
 *
 *   180 件：武器 80（14 種武器）、防具 80（8 個部位 × 10）、飾品 20。名字、台詞取自次元裂縫裡出場的角色與怪物。
 *   製作：同部位（武器要同武器種類）的 +0 遺物 1 件＋次元結晶 500 → 自選一件同部位的次元遺物（席琳神殿「次元的鍛造師」）。
 *   基礎：武器大小傷 5／5、沒有武器特效；防具 AC 5；飾品 AC 2。不能強化（一般強化）、不能賣。
 *   次元強化：異化星塵 +1 20、+2 30、+3 40、+4 50、+5 100；成功率 100／80／60／40／100%；失敗不降級、不會壞、不扣材料。
 *   特效：+1、+2、+4 固定（每件不同的角色主題＋部位特性）；
 *         +3 隨機抽一套「套裝」：給套裝的名稱效果，同一套 3 件開「核心技能」、6 件開六件效果；
 *         +5 隨機抽一招同類（武器／防具／飾品）的「遺物絕技」，有冷卻、強度約曲線 100；同一套的 +5 有 9 件才開九件效果。
 *         倒影之鏡 1 個可以重抽 +3 的套裝或 +5 的遺物絕技。
 *   四龍專屬：四龍副本・裂縫的龍掉「次元時空・破」；倒影之鏡＋四龍的時空碎片進化成 斬 → 解 → 序。只在四龍副本裡有效果。
 *   效果只算你本人（傭兵身上沒有效果）。經典模式沒有；外掛開關 dimrelic。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES, K = W.__afkNpcKit, L = W.__afkLore;
  if (T && T.register) T.register({ id: 'dimrelic', name: '次元遺物', group: '遊戲內容', desc: '180 件次元遺物（+3 套裝、+5 遺物絕技）與四龍專屬的次元時空武器' });
  if (T && !T.enabled('dimrelic')) return;
  if (typeof DB === 'undefined' || !DB.items || !K) return;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var S = function () { return (typeof state !== 'undefined' && state) ? state : {}; };
  var tk = function () { return Number(S().ticks) || 0; };
  var esc = K.esc, sys = function (h) { try { logSys(h); } catch (e) {} }, clog = function (h) { try { if (L && L.clog) L.clog(h); else logSys(h); } catch (e) {} };
  var mobs = function () { return (typeof mapState !== 'undefined' && mapState.mobs) || []; };
  var cnt = function (id) { return typeof questCountId === 'function' ? questCountId(id) : 0; };
  var take = function (id, n) { try { questConsumeId(id, n); return true; } catch (e) { return false; } };
  var IMG = 'assets/icons/items/', CRYSTAL = 'afk_dim_crystal', DUST = 'afk_alien_dust', STARDUST = 'afk_star_dust', BLOOD = 'afk_blood_dia', MIRROR = 'afk_rd_mirror', FRAG = 'afk_rd_dfrag', SCALE = 'afk_rd_scale';
  // 11-18 材料比例（Ping 19:18 定案）：製作用異化次元結晶；強化 +3、+5 另外要時光之鏡；重抽改用時光之鏡、只能重抽 +3 的套裝
  var XCRY = 'afk_dim_xcrystal', TMIR = 'afk_time_mirror', MERGE = 'afk_merge_dust', LSTONE = 'afk_dimlib_stone';
  var COST = { craft: 500, en: [200, 300, 400, 500, 1000], mir: [0, 0, 1, 0, 5], rate: [100, 80, 60, 40, 100], synth: { star: 1000, blood: 100 }, merge: { split: 1000, blood: 5000 }, lstone: 100, reroll: 1 };

  // ── 角色（主題、台詞） ──
  var CH = [
    ['次元裂隙', 'rift', '「現在，她在看你。」'], ['縫口', 'rift', '「……還差一針。」'], ['無盡的守門者', 'rift', '「再往下，就沒有門了。」'], ['象牙塔的喬', 'rift', '「這扇門只能從外面開。」'],
    ['星蝕者 艾斯崔亞', 'crit', '「星星連成線的時候，就有人要分開。」'], ['墜星', 'crit', '「我們曾經也是光。」'], ['搜尋之光', 'crit', '「找到你了。」'], ['監視之眼', 'crit', '「看見了，就要裁決。」'],
    ['水之精靈 賽尼斯', 'heal', '「水會記得。」'], ['水龍 法利昂', 'heal', '「母親……被光切開了。」'], ['最早的那一點光', 'heal', '「我原本只是想照亮一點點地方。」'], ['八歲的阿斯泰', 'heal', '「這顆石頭是藍色的。」'],
    ['殷海薩', 'true', '「我需要。」'], ['反王 肯恩', 'true', '「我答應過要作證。」'], ['冥皇丹特斯', 'true', '「信仰是最後一縷光。」'], ['第二世的你', 'true', '「你又回來了。」'],
    ['墮光天使 阿納金', 'boss', '「號角吹了幾千年，我也累了。」'], ['天梯守衛', 'boss', '「天梯只往上。」'], ['地龍 安塔瑞斯', 'boss', '「大地不會忘記。」'], ['火龍 巴拉卡斯', 'boss', '「火會說真話。」'],
    ['時之蛀蟲', 'stack', '「咔嚓、咔嚓、咔嚓。」'], ['第一世的你', 'stack', '「……別回頭看天上的光。」'], ['長老會議', 'stack', '「我們投票決定了你的死。」'], ['呼喊者', 'stack', '「再大聲一點。」'],
    ['映照者 米菈', 'mirror', '「鏡子裡的你比較誠實。」'], ['你的倒影', 'mirror', '「我才是先站在這裡的那個。」'], ['守門影', 'mirror', '「窗外是冬至的夜。」'], ['風龍 林德拜爾', 'mirror', '「風從不停留。」'],
    ['熔岩挖掘者 博格', 'fire', '「再深一點，就是心臟。」'], ['燃燼的礦工', 'fire', '「鑽機不能停。」'], ['四大軍王', 'fire', '「王冠是燒紅的鐵。」'], ['黑暗大法師 哈汀', 'fire', '「你身上的時間是倒著流的。」'],
    ['深淵的大王烏賊', 'ink', '「（墨在水裡散開了）」'], ['斷掉的觸手', 'ink', '「（還在動）」'], ['亡靈船長', 'ink', '「這艘船不靠岸。」'], ['裂痕的窺視者', 'ink', '「我從縫裡看了你很久。」'],
    ['停擺之主 克羅諾斯塔', 'speed', '「時間是我停下來的。」'], ['鏽蝕的鐘匠', 'speed', '「這座鐘慢了一千年。」'], ['鐘擺守衛', 'speed', '「左、右、左、右。」'], ['伊娃的鎖鏈', 'speed', '「這不是我的水。」']
  ];
  // 主題：[ +1 小效果, +4 招牌 ] × [武器, 防具, 飾品]；每條 = [說明, 效果…]
  var TH = {
    rift: [[['對裂縫敵人傷害 +5%', ['out', 0.05, 'rift']], ['命中時 4% 機率「裂隙斬」：對全體敵人造成該次傷害 80%', ['aoe', 0.04, 0.8]]],
      [['侵蝕扣血每秒少 0.1%', ['erode', 0.1]], ['侵蝕扣血每秒再少 0.2%、侵蝕最低保留 +20', ['erode', 0.2], ['floor', 20]]],
      [['侵蝕最低保留 +10', ['floor', 10]], ['侵蝕最低保留 +30、對裂縫敵人傷害 +5%', ['floor', 30], ['out', 0.05, 'rift']]]],
    crit: [[['爆擊傷害 +10%', ['stat', 'critDmg', 10]], ['爆擊時 20% 機率讓下一擊傷害 ×2', ['critNext', 0.2, 2]]],
      [['HP 低於 30% 時受到的傷害 −6%', ['taken', 0.06, 'low30']], ['HP 低於 30% 時被打中，20% 機率回復 4% HP（10 秒冷卻）', ['hurtHeal', 0.2, 0.04, 10]]],
      [['爆擊率 +1%', ['stat', 'crit', 1]], ['爆擊傷害 +20%', ['stat', 'critDmg', 20]]]],
    heal: [[['吸血 2%', ['leech', 0.02]], ['吸血時得到 3 秒「潮汐」：受到的傷害 −8%', ['tide', 3, 0.08]]],
      [['受到的治療 +5%', ['healIn', 0.05]], ['每 10 秒回復 3% HP', ['regen', 0.03, 10]]],
      [['打倒怪物回復 2% HP', ['killHeal', 0.02]], ['全隊（含傭兵）每 10 秒回復 2% HP', ['regenParty', 0.02, 10]]]],
    true: [[['命中時追加 50 真實傷害', ['flat', 50]], ['每第 5 次攻擊傷害 ×2.5', ['everyN', 5, 2.5]]],
      [['受到的傷害 −2%', ['taken', 0.02, '']], ['單次受到超過最大 HP 20% 的傷害時，該次 −30%（20 秒冷卻）', ['bigHit', 0.2, 0.3, 20]]],
      [['命中時追加 30 真實傷害', ['flat', 30]], ['每次攻擊追加目標最大 HP 0.3% 的真實傷害（頭目 0.03%）', ['pctTrue', 0.003, 0.0003]]]],
    boss: [[['對頭目傷害 +4%', ['out', 0.04, 'boss']], ['頭目 HP 低於 50% 時對它傷害 +15%', ['out', 0.15, 'bossLow']]],
      [['受到頭目的傷害 −3%', ['taken', 0.03, 'boss']], ['受到頭目的傷害 −8%、魔防 +15；「信念」受到攻擊時 3% 機率，3 秒內受到的傷害 −30%', ['taken', 0.08, 'boss'], ['stat', 'mr', 15], ['faith', 0.03, 0.3]]],
      [['對頭目傷害 +3%', ['out', 0.03, 'boss']], ['對頭目傷害 +5%、受到頭目的傷害 −6%', ['out', 0.05, 'boss'], ['taken', 0.06, 'boss']]]],
    stack: [[['同一隻目標每打 10 下傷害 +1%（最多 +10%）', ['same', 0.10]], ['同一目標的加成上限 +10%', ['same', 0.10]]],
      [['戰鬥中每 30 秒受到的傷害 −1%（最多 −8%，回村或倒下清除）', ['timeTaken', 0.08]], ['上面的上限再 −4%', ['timeTaken', 0.04]]],
      [['戰鬥中每分鐘造成的傷害 +1%（最多 +8%）', ['timeOut', 0.08]], ['上面的上限再 +8%', ['timeOut', 0.08]]]],
    mirror: [[['命中時 3% 機率複製該次傷害一次', ['copy', 0.03]], ['複製出的那一擊 50% 機率再複製一次', ['copyChain', 0.5]]],
      [['迴避 +3；「猜忌」受到攻擊時 2% 機率，攻擊者 2 秒內無法攻擊（頭目 0.5 秒）', ['stat', 'er', 3], ['doubt', 0.02]], ['受到的傷害反彈 8%（真實傷害）', ['reflect', 0.08]]],
      [['受到的傷害反彈 3%', ['reflect', 0.03]], ['受到的傷害反彈 5%、受到的傷害 −5%', ['reflect', 0.05], ['taken', 0.05, '']]]],
    fire: [[['命中時 5% 機率點燃（每秒該次傷害 20%，5 秒）', ['burn', 0.05, 0.2, 5]], ['點燃最多疊 3 層', ['burnStack', 3]]],
      [['火屬性抗性 +40', ['stat', 'resFire', 40]], ['被攻擊時 10% 機率讓攻擊者燃燒（每秒最大 HP 0.3%，頭目 0.05%，5 秒）', ['thorn', 0.1, 0.003, 0.0005, 5]]],
      [['對燃燒中的目標傷害 +5%', ['out', 0.05, 'burn']], ['對燃燒中的目標傷害 +12%', ['out', 0.12, 'burn']]]],
    ink: [[['命中 +5', ['stat', 'hit', 5]], ['命中時 4% 機率「墨汁」：目標造成的傷害 −30%、5 秒', ['ink', 0.04, 5]]],
      [['魔防 +10', ['stat', 'mr', 10]], ['受到中了墨汁的敵人傷害時，再 −15%', ['inkTaken', 0.15]]],
      [['命中 +3', ['stat', 'hit', 3]], ['對有減益（墨汁、燃燒、暈眩、嫉妒）的目標傷害 +8%；「嫉妒」命中時 3% 機率，目標 5 秒內受到的傷害 +10%', ['out', 0.08, 'debuff'], ['envy', 0.03, 0.10]]]],
    speed: [[['每 20 秒下一擊傷害 ×2', ['cdHit', 20, 2]], ['上面那一擊改成 ×4，並暈眩目標 2 秒（頭目無效）；昏迷命中 +5', ['cdHit', 20, 2], ['cdStun', 2], ['stunHit', 5]]],
      [['暈眩、凍結的時間 −20%', ['cc', 0.2]], ['暈眩、凍結的時間再 −20%（含時間停止）', ['cc', 0.2]]],
      [['每 30 秒回復 5% MP、施法間隔 −3%', ['mp', 0.05, 30], ['cast', 0.03]], ['每 30 秒再回復 10% MP', ['mp', 0.10, 30]]]]
  };
  // 部位特性（+2）
  var WT = [['匕首', 6, '牙', ['對 HP 低於 30% 的目標傷害 +10%', ['out', 0.10, 'low30']]], ['單手劍', 6, '劍', ['傷害減免 +8', ['stat', 'dr', 8]]], ['雙手劍', 6, '大劍', ['造成的傷害 +4%', ['out', 0.04, '']]],
    ['武士刀', 6, '刃', ['爆擊傷害 +12%', ['stat', 'critDmg', 12]]], ['單手鈍器', 6, '錘', ['命中時 3% 機率暈眩目標 1 秒（頭目無效）、昏迷命中 +3', ['stun', 0.03, 1], ['stunHit', 3]]], ['雙手鈍器', 6, '巨錘', ['對頭目傷害 +5%', ['out', 0.05, 'boss']]],
    ['矛', 6, '長矛', ['一般攻擊波及另一個目標 30%', ['splash', 0.3]]], ['弓', 6, '弓', ['遠距離傷害 +6%', ['out', 0.06, 'ranged']]], ['魔杖', 6, '杖', ['魔法傷害 +6%、施法間隔 −5%', ['out', 0.06, 'magic'], ['cast', 0.05]]],
    ['奇古獸', 6, '靈', ['魔法爆擊傷害 +15%、施法間隔 −5%', ['stat', 'magicCritDmg', 15], ['cast', 0.05]]], ['十字弓', 5, '弩', ['命中時 5% 機率再射一次', ['copy', 0.05]]], ['鋼爪', 5, '爪', ['吸血 2%', ['leech', 0.02]]],
    ['雙刀', 5, '雙刃', ['命中時 5% 機率追加一擊', ['copy', 0.05]]], ['鎖鏈劍', 5, '鎖鏈劍', ['對有減益的目標傷害 +6%', ['out', 0.06, 'debuff']]]];
  var AS = [['頭盔', 'helm', '面具', ['魔防 +10', ['stat', 'mr', 10]]], ['盔甲', 'armor', '甲殼', ['最大 HP +4%', ['stat', 'mhpPct', 4]]], ['內衣', 'tshirt', '內襯', ['五屬性抗性 +20', ['stat', 'res5', 20]]], ['斗篷', 'cloak', '羽翼', ['迴避 +2、受到的遠距離傷害 −5%', ['stat', 'er', 2], ['rDR', 0.05]]],
    ['手套', 'gloves', '手', ['命中 +4', ['stat', 'hit', 4]]], ['長靴', 'boots', '足', ['暈眩、凍結的時間 −10%', ['cc', 0.1]]], ['脛甲', 'shin', '脛骨', ['傷害減免 +6、受到的近距離傷害 −5%', ['stat', 'dr', 6], ['mDR', 0.05]]], ['盾牌', 'shield', '鱗盾', ['受到的傷害 −3%；「信念」受到攻擊時 2% 機率，3 秒內受到的傷害 −30%', ['taken', 0.03, ''], ['faith', 0.02, 0.3]]]];
  var CS = [['戒指', 'ring', 6, '指環', ['造成的傷害 +2%', ['out', 0.02, '']]], ['項鍊', 'amulet', 5, '核心', ['最大 HP +3%', ['stat', 'mhpPct', 3]]], ['耳環', 'ear', 4, '耳語', ['魔防 +8；「嫉妒」命中時 3% 機率，目標 5 秒內受到的傷害 +10%', ['stat', 'mr', 8], ['envy', 0.03, 0.10]]], ['腰帶', 'belt', 5, '束帶', ['受到的傷害 −2%', ['taken', 0.02, '']]]];
  var CATALOG_SLOT = { '匕首': '匕首', '單手劍': '單手劍', '雙手劍': '雙手劍', '武士刀': '武士刀', '單手鈍器': '單手鈍器', '雙手鈍器': '雙手鈍器', '矛': '矛', '弓': '弓', '魔杖': '魔杖', '奇古獸': '奇古獸', '十字弓': '十字弓', '鋼爪': '鋼爪', '雙刀': '雙刀', '鎖鏈劍': '鎖鏈劍', '頭盔': '頭盔', '盔甲': '盔甲', '內衣': '內衣', '斗篷': '斗篷', '手套': '手套', '長靴': '長靴', '脛甲': '脛甲', '盾牌': '盾牌|臂甲', '戒指': '戒指', '項鍊': '項鍊', '耳環': '耳環', '腰帶': '腰帶' };

  // ── 套裝（+3 抽） ──
  var SETS = [
    { k: 'rift', n: '裂隙行者', piece: ['對裂縫敵人傷害 +2%', ['out', 0.02, 'rift']], core: { n: '裂隙步', cd: 30, d: '每 30 秒侵蝕的 AC、魔防、抗性扣減 −150' }, six: ['侵蝕扣血每秒少 0.3%', ['erode', 0.3]], nine: ['取回力量 +5%', ['recover', 5]] },
    { k: 'eclipse', n: '星蝕', piece: ['爆擊傷害 +4%', ['stat', 'critDmg', 4]], core: { n: '星蝕', cd: 30, d: '每 30 秒下一次一般攻擊必定 ×2' }, six: ['爆擊率 +2%、爆擊傷害 +20%', ['stat', 'crit', 2], ['stat', 'critDmg', 20]], nine: ['爆擊打頭目時再 +15%', ['out', 0.15, 'bossCrit']] },
    { k: 'tide', n: '潮汐記憶', piece: ['受到的治療 +2%', ['healIn', 0.02]], core: { n: '潮汐', cd: 20, d: '每 20 秒回復 6% HP' }, six: ['每 5 秒回復 2% HP', ['regen', 0.02, 5]], nine: ['全隊受到的傷害 −8%', ['partyTaken', 0.08]] },
    { k: 'seam', n: '縫天', piece: ['命中時追加 20 真實傷害', ['flat', 20]], core: { n: '縫合', cd: 25, d: '每 25 秒對目標造成等於你最大 HP 100% 的真實傷害' }, six: ['每第 4 次攻擊傷害 ×2', ['everyN', 4, 2]], nine: ['受到的傷害 −8%', ['taken', 0.08, '']] },
    { k: 'fallen', n: '墜光', piece: ['對頭目傷害 +2%', ['out', 0.02, 'boss']], core: { n: '墜光', cd: 30, d: '每 30 秒光蝕 −2 層' }, six: ['對頭目傷害 +10%', ['out', 0.10, 'boss']], nine: ['受到頭目的傷害 −10%', ['taken', 0.10, 'boss']] },
    { k: 'endless', n: '無盡', piece: ['戰鬥中每分鐘造成的傷害 +0.5%（最多 +5%）', ['timeOut', 0.05]], core: { n: '無盡', cd: 60, d: '每 60 秒 15 秒內造成的傷害 +20%' }, six: ['戰鬥超過 2 分鐘後造成的傷害 +8%', ['long', 0.08]], nine: ['倒下時以 30% HP 站起（每 10 分鐘一次）', ['revive', 0.3, 600]] },
    { k: 'mirror', n: '倒影', piece: ['迴避 +1', ['stat', 'er', 1]], core: { n: '鏡返', cd: 20, d: '每 20 秒 3 秒內反彈 50% 受到的傷害' }, six: ['命中時 5% 機率複製該次傷害一次', ['copy', 0.05]], nine: ['受到傷害時 10% 機率完全迴避', ['dodge', 0.10]] },
    { k: 'ember', n: '燃燼', piece: ['火屬性抗性 +10', ['stat', 'resFire', 10]], core: { n: '燎原', cd: 15, d: '每 15 秒點燃全體敵人 5 秒（每秒你最近一擊 30%）' }, six: ['對燃燒中的目標傷害 +10%', ['out', 0.10, 'burn']], nine: ['燃燒傷害 ×2', ['burnX', 2]] },
    { k: 'ink', n: '深淵墨', piece: ['命中 +2', ['stat', 'hit', 2]], core: { n: '墨潮', cd: 20, d: '每 20 秒讓全體敵人中墨汁 5 秒（造成的傷害 −30%）' }, six: ['對有減益的目標傷害 +10%', ['out', 0.10, 'debuff']], nine: ['墨汁改為造成的傷害 −50%', ['inkX', 0.2]] },
    { k: 'pendulum', n: '鐘擺', piece: ['暈眩、凍結的時間 −5%', ['cc', 0.05]], core: { n: '停擺', cd: 30, d: '每 30 秒讓全體敵人暈眩 2 秒（頭目 0.5 秒）' }, six: ['每 20 秒下一擊傷害 ×3', ['cdHit', 20, 3]], nine: ['不會被暈眩、凍結（含時間停止）', ['cc', 1]] }
  ];
  SETS.push({ k: 'belief', n: '信念之塔', piece: ['受到的近距離、遠距離傷害各 −1%', ['rDR', 0.01], ['mDR', 0.01]], core: { n: '信念之盾', cd: 30, d: '每 30 秒，6 秒內受到的傷害 −40%' },
    six: ['「嫉妒」命中時 4% 機率，目標 5 秒內受到的傷害 +15%；「猜忌」受到攻擊時 3% 機率，攻擊者 2 秒內無法攻擊', ['envy', 0.04, 0.15], ['doubt', 0.03]],
    nine: ['受到的傷害超過最大 HP 15% 時，接下來 3 秒受到的傷害 −30%（10 秒冷卻）', ['faithBig', 0.15, 0.3, 3, 10]] });   // Ping 11-15 05:48
  var SETK = {}; SETS.forEach(function (s) { SETK[s.k] = s; });
  // ── 遺物絕技（+5 抽，同類） ──
  var ULT = {
    w: [{ k: 'collapse', n: '次元崩落', cd: 60, off: true, d: '每 60 秒，下一擊 ×12，同時對其他敵人造成那一擊的 50%' },
      { k: 'ladder', n: '斷羽天梯', cd: 45, off: true, d: '每 45 秒，接下來 5 擊各 ×3' },
      { k: 'stop', n: '時停', cd: 90, off: true, d: '每 90 秒讓全體敵人暈眩 3 秒（頭目 1 秒），8 秒內造成的傷害 +50%' },
      { k: 'tentacle', n: '深淵觸腕', cd: 40, off: true, d: '每 40 秒放出 8 道真實傷害，每道＝你最近一擊，隨機打在敵人身上' },
      { k: 'meteor', n: '星墜', cd: 75, off: true, d: '每 75 秒對全體敵人造成你最大 HP ×3 的真實傷害（頭目 ×1）' },
      { k: 'drill', n: '熔岩鑽頭', cd: 50, off: true, d: '每 50 秒讓目標燃燒 10 秒，每秒＝你最近一擊' },
      { k: 'envyblade', n: '嫉妒之刃', cd: 45, off: true, d: '每 45 秒，全體敵人 8 秒內受到的傷害 +25%' }],
    a: [{ k: 'mirrorwall', n: '鏡面', cd: 60, d: '每 60 秒（有敵人時）4 秒內受到的傷害 −100%' },
      { k: 'song', n: '潮汐之歌', cd: 45, d: '每 45 秒（HP 低於 70% 時）全隊回復 40% HP' },
      { k: 'stitch', n: '縫合', cd: 120, d: 'HP 低於 30% 時自動回到 70%（120 秒冷卻）' },
      { k: 'nolight', n: '無光', cd: 60, d: '每 60 秒（有光蝕時）清除光蝕，6 秒內受到的傷害 −50%' },
      { k: 'death', n: '借來的死亡', cd: 300, d: '受到致命傷害時留下 1 HP、3 秒無敵（300 秒冷卻）' },
      { k: 'scale', n: '龍鱗', cd: 50, d: '每 50 秒（有敵人時）8 秒內受到的傷害 −40%、反彈 20%' },
      { k: 'faithwall', n: '不屈信念', cd: 40, d: '每 40 秒（有敵人時）6 秒內受到的近距離、遠距離傷害 −60%' }],
    c: [{ k: 'agent', n: '代理之人', cd: 120, off: true, d: '每 120 秒，15 秒內造成的傷害 +40%' },
      { k: 'horn', n: '號角', cd: 60, off: true, d: '每 60 秒，10 秒內全隊造成的傷害 +30%' },
      { k: 'stars', n: '群星', cd: 90, off: true, d: '每 90 秒，12 秒內爆擊的傷害再 ×1.5' },
      { k: 'sand', n: '時之沙', cd: 120, d: '每 120 秒（侵蝕超過 100 時）清除侵蝕的 AC、魔防、抗性扣減' },
      { k: 'quickcast', n: '疾詠', cd: 60, off: true, d: '每 60 秒，10 秒內施法間隔 −30%、昏迷命中 +10' }]
  };
  var ULTK = {}; ['w', 'a', 'c'].forEach(function (c) { ULT[c].forEach(function (u) { u.c = c; ULTK[u.k] = u; }); });

  // ── 物品 ──
  var CAT = {}; try { (W.AFK_RELIC_CATALOG || []).forEach(function (c) { (CAT[c.slot] = CAT[c.slot] || []).push(c); }); } catch (e) {}
  var nameToId = {}; Object.keys(DB.items).forEach(function (id) { var d = DB.items[id]; if (d && d.relic && d.n) nameToId[d.n] = nameToId[d.n] || id; });
  var templateOf = function (slotName) { var rx = new RegExp('^(' + CATALOG_SLOT[slotName] + ')$'), id = null; Object.keys(CAT).some(function (k) { if (!rx.test(k)) return false; return CAT[k].some(function (c) { var i = nameToId[c.name]; if (i && !DB.items[i].armguard) { id = i; return true; } return false; }); }); return id; };
  var reqUnion = function (slotName) { var rx = new RegExp('^(' + CATALOG_SLOT[slotName] + ')$'), set = {}, all = false; Object.keys(CAT).forEach(function (k) { if (!rx.test(k)) return; CAT[k].forEach(function (c) { var i = nameToId[c.name], q = i && DB.items[i].req; if (!q) return; if (q === 'all') all = true; else q.split(',').forEach(function (x) { set[x.trim()] = 1; }); }); }); return all ? 'all' : Object.keys(set).join(','); };
  var KEEP = ['type', 'slot', 'isBow', 'ranged', 'w2h', 'chainsword', 'qigu', 'isWand', 'req'];
  var LIST = [], BY = {};
  var mkItem = function (cat, slotName, idx, ch, part, p2) {
    var id = 'dimr_' + LIST.length, tpl = templateOf(slotName), base = tpl ? DB.items[tpl] : null, d = {};
    if (base) KEEP.forEach(function (k) { if (base[k] != null) d[k] = base[k]; });
    d.type = cat === 'w' ? 'wpn' : cat === 'a' ? 'arm' : 'acc';
    if (cat === 'w') { d.dmgS = 5; d.dmgL = 5; d.hit = 0; d.dmgBonus = 0; } else d.ac = cat === 'a' ? 5 : 2;
    if (cat !== 'w') d.req = 'all'; else d.req = reqUnion(slotName) || d.req || 'all';
    var th = TH[ch[1]][cat === 'w' ? 0 : cat === 'a' ? 1 : 2];
    d.n = ch[0] + '的' + part; d.p = 0; d.gachaWeight = 0; d.noEnhance = true; d.noSell = true; d.dimRelic = true; d.c = 'text-cyan-300'; d.weight = 0;
    d.img = (base && base.img) || IMG + '原石碎片.png';
    var row = { id: id, cat: cat, slotName: slotName, ch: ch, fx: [th[0], p2, null, th[1], null], tpl: tpl };
    d.d = '【次元遺物】' + ch[2] + '　' + ch[0] + '留在裂縫裡的' + part + '。\n+1：' + th[0][0] + '\n+2：' + p2[0] + '\n+3：隨機套裝\n+4：' + th[1][0] + '\n+5：隨機遺物絕技';
    DB.items[id] = d; LIST.push(row); BY[id] = row;
    try { if (tpl && typeof WEAPON_TAGS !== 'undefined' && WEAPON_TAGS[tpl]) WEAPON_TAGS[id] = WEAPON_TAGS[tpl].slice(); } catch (e) {}
    return row;
  };
  var ci = 0, nextCh = function (used) { for (var i = 0; i < CH.length; i++) { var c = CH[(ci + i) % CH.length]; if (!used[c[0]]) { ci = (ci + i + 1) % CH.length; used[c[0]] = 1; return c; } } return CH[(ci++) % CH.length]; };
  WT.forEach(function (w) { var used = {}; for (var i = 0; i < w[1]; i++) mkItem('w', w[0], i, nextCh(used), w[2], w[3]); });
  AS.forEach(function (a) { var used = {}; for (var i = 0; i < 10; i++) mkItem('a', a[0], i, nextCh(used), a[2], a[3]); });
  CS.forEach(function (c) { var used = {}; for (var i = 0; i < c[2]; i++) mkItem('c', c[0], i, nextCh(used), c[3], c[4]); });

  // 四龍專屬：次元時空・破／斬／解／序
  var DRG = ['破', '斬', '解', '序'], DRG_FX = [
    '對四大龍造成的傷害 +50%；無視龍之護甲',
    '對四大龍造成的傷害 +100%；無視龍之護甲；四龍房間傷害 −30%',
    '對四大龍造成的傷害 +150%；無視龍之護甲；四龍房間傷害 −50%；龍怒不會疊加',
    '對四大龍造成的傷害 +250%；無視龍之護甲；四龍房間傷害 −75%；龍怒不會疊加；每 30 秒對龍造成最大 HP 1% 的真實傷害'];
  var DRG_EVO = [null, { mirror: 10, frag: 30 }, { mirror: 15, frag: 60 }, { mirror: 20, frag: 100 }];
  var addMat = function (id, n, c, d) { if (!DB.items[id]) DB.items[id] = { n: n, type: 'etc', p: 0, gachaWeight: 0, weight: 0, noUse: true, noSell: true, c: c, img: IMG + '原石碎片.png', d: d }; };
  addMat(XCRY, '異化次元結晶', 'text-cyan-200', '被裂縫扭過的次元結晶。次元遺物製作（500）、覺醒神話技能書要用。次元裂縫副本的頭目 1% 掉落（隊伍人數加成，最多 ×8）。');
  addMat(MERGE, '聚合的蔑視塵埃', 'text-violet-300', '一千份分裂的蔑視塵埃被壓回一起。幻聖紋要用。次元的鍛造師：分裂的蔑視塵埃 1,000＋血龍鑽 5,000 合成。');
  addMat(LSTONE, '次元支配強化石', 'text-yellow-200', '昇華支配強化石在裂縫裡熔成的一顆。阿納金的號角強化要用。次元的鍛造師：昇華支配強化石 100 顆（三種都算）換 1 顆。');
  var dragonTpl = templateOf('單手劍');
  DRG.forEach(function (x, i) {
    var id = 'dimr_dragon_' + i, b = dragonTpl ? DB.items[dragonTpl] : {}, d = { type: 'wpn', dmgS: 5, dmgL: 5, hit: 0, dmgBonus: 0, req: 'all', n: '次元時空・' + x, p: 0, gachaWeight: 0, noEnhance: true, noSell: true, dimRelic: true, dimDragon: i, c: 'text-fuchsia-300', weight: 0, img: b.img || IMG + '原石碎片.png' };
    d.d = '【次元遺物・四龍專屬】「龍的同意，是用時間換的。」只在四龍副本裡有效果：' + DRG_FX[i] + '。' + (i < 3 ? '\n用倒影之鏡 ×' + DRG_EVO[i + 1].mirror + '＋四龍的時空碎片 ×' + DRG_EVO[i + 1].frag + ' 進化成「次元時空・' + DRG[i + 1] + '」（次元的鍛造師）。' : '');
    DB.items[id] = d;
    try { if (dragonTpl && typeof WEAPON_TAGS !== 'undefined' && WEAPON_TAGS[dragonTpl]) WEAPON_TAGS[id] = WEAPON_TAGS[dragonTpl].slice(); } catch (e) {}
  });
  if (!DB.items[FRAG]) DB.items[FRAG] = { n: '四龍的時空碎片', type: 'etc', p: 0, gachaWeight: 0, weight: 0, noUse: true, noSell: true, c: 'text-fuchsia-300', img: IMG + '原石碎片.png', d: '四龍副本・裂縫的龍留下的時空碎片。用來把「次元時空」武器進化。（次元裂縫限定）' };

  // ── 幻聖紋（decisions-1107 1.8）：裝備中的聖紋在裂縫裡升成幻聖紋；原本的特效保留，再加一條新效果 ──
  var PHANTOM = { merge: 100, blood: 1000 };   // 11-18 20:02 Ping：聚合的蔑視塵埃 1,000 → 100
  var PH = {
    A: ['Ascend', '遠距離傷害 +6%', ['out', 0.06, 'ranged']], B: ['Bloom', '每 10 秒回復 2% HP', ['regen', 0.02, 10]], C: ['Crown', '對頭目傷害 +5%', ['out', 0.05, 'boss']],
    D: ['Doom', '對 HP 低於 30% 的目標傷害 +10%', ['out', 0.10, 'low30']], E: ['Eclipse', '爆擊傷害 +10%', ['stat', 'critDmg', 10]], F: ['Flame', '命中時 5% 機率點燃（每秒該次 20%，5 秒）', ['burn', 0.05, 0.2, 5]],
    G: ['Gate', '侵蝕扣血每秒少 0.1%', ['erode', 0.1]], H: ['Halo', '受到的治療 +8%', ['healIn', 0.08]], I: ['Ink', '命中時 4% 機率墨汁（目標傷害 −30%、5 秒）', ['ink', 0.04, 5]],
    J: ['Jade', '侵蝕最低保留 +15', ['floor', 15]], K: ['Keep', '受到的傷害 −3%', ['taken', 0.03, '']], L: ['Lumen', '對裂縫敵人傷害 +5%', ['out', 0.05, 'rift']],
    M: ['Mirage', '命中時 3% 機率複製該次傷害', ['copy', 0.03]], N: ['Night', '迴避 +3', ['stat', 'er', 3]], O: ['Oath', '全隊受到的傷害 −3%', ['partyTaken', 0.03]],
    P: ['Pierce', '命中時追加 40 真實傷害', ['flat', 40]], Q: ['Quake', '命中時 4% 機率對其他敵人造成該次 50%', ['aoe', 0.04, 0.5]], R: ['Rift', '對裂縫敵人傷害 +6%', ['out', 0.06, 'rift']],
    S: ['Star', '爆擊率 +1%', ['stat', 'crit', 1]], T: ['Tide', '吸血 1.5%', ['leech', 0.015]], U: ['Umbra', '受到頭目的傷害 −4%', ['taken', 0.04, 'boss']],
    V: ['Vow', '打倒怪物回復 2% HP', ['killHeal', 0.02]], W: ['Wing', '每第 6 次攻擊傷害 ×2', ['everyN', 6, 2]], X: ['Xeno', '每次攻擊追加目標最大 HP 0.2% 真實傷害（頭目 0.02%）', ['pctTrue', 0.002, 0.0002]],
    Y: ['Yield', '每 30 秒回復 8% MP', ['mp', 0.08, 30]], Z: ['Zenith', '每 20 秒下一擊傷害 ×2', ['cdHit', 20, 2]]
  };
  var sigilOf = function (p) { var e = p && p.eq && p.eq.sigil, m = e && /^afk_sigil_([A-Z])$/.exec(e.id); return m ? { it: e, L: m[1] } : null; };
  function phantomUp() { if (W.__afkCraftLock && W.__afkCraftLock.stop()) return;   // 暫停次元裂縫材料的製作（afk-craftlock）
    var p = P(), sg = sigilOf(p); if (!sg) { sys('<span class="text-amber-300">要先裝備聖紋。</span>'); return; } if (sg.it.phantom) return;
    if (!(W.__afkDimRiftOn && W.__afkDimRiftOn())) { sys('<span class="text-amber-300">要在次元裂縫裡才能升成幻聖紋。</span>'); return; }
    if (cnt(MERGE) < PHANTOM.merge || cnt(BLOOD) < PHANTOM.blood) { sys('<span class="text-amber-300">要聚合的蔑視塵埃 ' + PHANTOM.merge + '＋血龍鑽 ' + PHANTOM.blood + '。</span>'); return; }
    take(MERGE, PHANTOM.merge); take(BLOOD, PHANTOM.blood); sg.it.phantom = 1;
    sys('<span class="font-bold" style="color:#c4b5fd">✦ 聖紋「' + sg.L + '」成了幻聖紋：多了「' + PH[sg.L][0] + '」——' + esc(PH[sg.L][1]) + '。</span>'); try { calcStats(); saveGame(); } catch (e) {}
  }

  // ── 身上的次元遺物 → 效果 ──
  // 第二版（11-18 21:14）：次元遺物＝原本的至高支配遺物本身，主題記在 it.dimV；舊版（大小傷 5／5）照舊用物品編號
  var rowOf = function (it) { return it ? (BY[it.dimV] || BY[it.id] || null) : null; };
  var equipped = function (p) { var e = p && p.eq; if (!e) return []; return Object.keys(e).map(function (k) { return e[k]; }).filter(function (it) { return it && rowOf(it); }); };
  var lv = function (it) { return Math.max(0, Math.min(5, Number(it.dimEn) || 0)); };
  var FX = null;
  var build = function (p) {
    var f = { out: [], taken: [], stat: {}, list: [], setN: {}, set9: {}, ults: [], cores: [] }, add = function (e) { f.list.push(e); };
    equipped(p).forEach(function (it) {
      var r = rowOf(it), n = lv(it);
      [0, 1, 3].forEach(function (i) { if (n >= i + 1) r.fx[i].slice(1).forEach(add); });
      if (n >= 3 && it.dimSet && SETK[it.dimSet]) { var s = SETK[it.dimSet]; s.piece.slice(1).forEach(add); f.setN[s.k] = (f.setN[s.k] || 0) + 1; if (n >= 5) f.set9[s.k] = (f.set9[s.k] || 0) + 1; }
      if (n >= 5 && it.dimUlt && ULTK[it.dimUlt]) f.ults.push(ULTK[it.dimUlt]);
    });
    var sg0 = sigilOf(p); if (sg0 && sg0.it.phantom && PH[sg0.L]) add(PH[sg0.L][2]);
    Object.keys(f.setN).forEach(function (k) { var s = SETK[k], c = f.setN[k]; if (c >= 3) f.cores.push(s.core); if (c >= 6) s.six.slice(1).forEach(add); if ((f.set9[k] || 0) >= 9) s.nine.slice(1).forEach(add); });
    var seenU = {}; f.ults = f.ults.filter(function (u) { if (seenU[u.k]) return false; seenU[u.k] = 1; return true; });
    var seenC = {}; f.cores = f.cores.filter(function (c) { if (seenC[c.n]) return false; seenC[c.n] = 1; return true; });
    f.sum = function (k) { return f.list.filter(function (e) { return e[0] === k; }); };
    f.v = function (k) { return f.sum(k).reduce(function (s, e) { return s + (Number(e[1]) || 0); }, 0); };
    return f;
  };
  var fx = function () { return FX || (FX = build(P())); };
  var NEWK = { envy: 1, stunHit: 1, cast: 1, faith: 1, rDR: 1, mDR: 1, doubt: 1 };
  var regNew = function () { if (regNew.done || !W.__afkNewFx) return; regNew.done = true; W.__afkNewFx.add(function (ent) { if (ent !== P()) return []; var l = fx().list.filter(function (e) { return NEWK[e[0]]; }); if (buffOn('quickcast')) l = l.concat([['cast', 0.30], ['stunHit', 10]]); return l; }); };
  regNew(); W.addEventListener('load', regNew);
  var dirty = function () { FX = null; };

  // ── 數值 ──
  var STATK = { critDmg: ['meleeCritDmg', 'rangedCritDmg', 'magicCritDmg'], crit: ['meleeCrit', 'rangedCrit', 'magicCrit'], hit: ['meleeHit', 'rangedHit', 'magicHit'], res5: ['resNone', 'resFire', 'resWater', 'resWind', 'resEarth'] };
  if (typeof W.recomputeStats === 'function') {
    var oRe = W.recomputeStats;
    W.recomputeStats = function () {
      var r = oRe.apply(this, arguments);
      try {
        var p = P(); FX = build(p); if (!p || !p.d) return r; try { libUnseal(p.eq && p.eq.wpn); } catch (e) {} if (!p._allyName) { syncFlags(); syncSoul(); }
        FX.sum('stat').forEach(function (e) { if (e[1] === 'mhpPct') return; (STATK[e[1]] || [e[1]]).forEach(function (k) { p.d[k] = (Number(p.d[k]) || 0) + e[2]; }); });
        if (eDR) eDR[1] = Math.min(2, FX.v('erode')); if (eFL) eFL[1] = FX.v('floor');
      } catch (e) { console.warn('[AFK-dimrelic] stats', e); }
      return r;
    };
    try { (0, eval)('recomputeStats = window.recomputeStats'); } catch (e) {}
  }
  if (W.__afkMaxAdd && W.__afkMaxAdd.add) W.__afkMaxAdd.add(function (p) { if (p !== P()) return; var pct = fx().sum('stat').filter(function (e) { return e[1] === 'mhpPct'; }).reduce(function (s, e) { return s + e[2]; }, 0); if (pct) p.mhp = Math.round(p.mhp * (1 + pct / 100)); });
  var DRm = W.__afkDimRift, eDR = null, eFL = null;
  if (DRm) {
    eDR = ['次元遺物', 0, function (p) { return p === P(); }]; DRm.REDUCE.push(eDR);
    eFL = ['次元遺物', 0, function (p) { return p === P(); }]; DRm.FLOOR.push(eFL);
    DRm.RECOVER.push(['次元遺物・裂隙行者', function (p) { return p === P() ? fx().v('recover') : 0; }]);
  }

  // ── 戰鬥狀態 ──
  var B = { hits: 0, lastHit: 0, tgt: null, same: 0, combatAt: 0, lastFight: 0, buffs: {}, cd: {}, next: [], tideUntil: 0, hurtCd: 0, bigCd: 0, reviveCd: 0 };
  var now = function () { return tk(); };
  var inRift = function () { try { return !!(W.__afkDimRiftOn && W.__afkDimRiftOn()); } catch (e) { return false; } };
  var hasDebuff = function (m) { var t = now(); return !!(m && ((m._afkEnvy && m._afkEnvy.u > Date.now()) || (m._dimInk || 0) > t || (m._dimBurn && m._dimBurn.until > t) || (m.st && ((m.st.stun || 0) > 0 || (m.st.freeze || 0) > 0)))); };
  var burning = function (m) { return !!(m && m._dimBurn && m._dimBurn.until > now()); };
  var condOk = function (c, m, opt, crit) {
    switch (c) {
      case '': return true; case 'rift': return inRift(); case 'boss': return !!(m && m.boss);
      case 'bossLow': return !!(m && m.boss && m.curHp < m.hp * 0.5); case 'low30': return !!(m && m.curHp < m.hp * 0.3);
      case 'burn': return burning(m); case 'debuff': return hasDebuff(m); case 'ranged': return opt && opt.kind === 'ranged'; case 'magic': return opt && opt.kind === 'magic';
      case 'bossCrit': return !!(m && m.boss && crit);
    } return false;
  };
  var hurtMob = function (m, v) {
    if (!m || m._dead || !(v > 0)) return; m.curHp -= Math.floor(v);
    if (m.curHp <= 0) { var i = mobs().indexOf(m); if (i >= 0) { m.curHp = 0; try { killMob(i); } catch (e) {} } }
  };
  var liveMobs = function () { return mobs().filter(function (m) { return m && !m._dead && m.curHp > 0 && !m.isAlly; }); };
  var buffOn = function (k) { return (B.buffs[k] || 0) > now(); };
  var dragonTier = function (p) { p = p || P(); var w = p && p.eq && p.eq.wpn, d = w && DB.items[w.id]; return d && d.dimDragon != null ? d.dimDragon : -1; };
  var inDragon = function () { try { var R = W.__afkRiftDg && W.__afkRiftDg.run(); if (R && R.id === 'dragons') return true; } catch (e) {} var s = S(); return !!s.antharas; };
  var isDragon = function (m) { return !!(m && /安塔瑞斯|法利昂|林德拜爾|巴拉卡斯/.test(m.n || '')); };
  W.__afkDimRelic = {
    LIST: LIST, BY: BY, SETS: SETS, ULT: ULT, fx: fx, rowOf: function (it) { return rowOf(it); },
    dragonTier: function () { return inDragon() ? dragonTier() : -1; },
    roomCut: function () { var t = inDragon() ? dragonTier() : -1; return t >= 3 ? 0.75 : t === 2 ? 0.5 : t === 1 ? 0.3 : 0; },
    ignoreArmor: function () { return inDragon() && dragonTier() >= 0; },
    noFury: function () { return inDragon() && dragonTier() >= 2; }
  };

  // 造成的傷害
  var hooked = false;
  var hookDamage = function () {
    var C = W.AFK_CARD_COMBAT; if (hooked || !C || typeof C.damage !== 'function') return hooked;
    var o = C.damage; hooked = true;
    C.damage = function (actor, target, amount, opt) {
      var p = P();
      try {
        if (p && actor === p && target && amount > 0 && !(opt && opt._dimNested)) {
          var f = fx(), crit = !!(opt && opt.packet && opt.packet.crit), normal = !!(opt && opt.packet), t = now(), mul = 1;
          B.lastFight = t; if (!B.combatAt) B.combatAt = t;
          f.sum('out').forEach(function (e) { if (condOk(e[2], target, opt, crit)) mul += e[1]; });
          // 越打越強
          if (B.tgt !== target) { B.tgt = target; B.same = Math.floor(B.same * (f.v('sameKeep') ? 0.5 : 0)); }
          B.same++; var sameCap = f.v('same'); if (sameCap) mul += Math.min(sameCap, Math.floor(B.same / 10) * 0.01);
          var mins = (t - B.combatAt) / 600, tOut = f.v('timeOut'); if (tOut) mul += Math.min(tOut, Math.floor(mins) * 0.01);
          if (f.v('long') && mins >= 2) mul += f.v('long');
          if (buffOn('agent')) mul += 0.4; if (buffOn('horn')) mul += 0.3; if (buffOn('stop')) mul += 0.5; if (buffOn('endless')) mul += 0.2;
          if (crit && buffOn('stars')) mul *= 1.5;
          // 四龍專屬
          var dt = dragonTier(p); if (dt >= 0 && inDragon() && isDragon(target)) mul += [0.5, 1, 1.5, 2.5][dt];
          if (normal) {
            B.hits++;
            if (f.sum('everyN').length) f.sum('everyN').forEach(function (e) { if (B.hits % e[1] === 0) mul *= e[2]; });
            f.sum('cdHit').forEach(function (e, i) { var key = 'cdh' + i; if (t >= (B.cd[key] || 0)) { B.cd[key] = t + e[1] * 10; mul *= e[2]; if (i === 0 && f.sum('cdStun').length && !target.boss) stunMob(target, f.sum('cdStun')[0][1] || 1); } });
            if (B.critNext) { mul *= B.critNext; B.critNext = 0; }
            if (B.next.length) mul *= B.next.shift();
            if (crit) f.sum('critNext').forEach(function (e) { if (Math.random() < e[1]) B.critNext = e[2]; });
          }
          amount = amount * mul;
          f.sum('flat').forEach(function (e) { amount += e[1]; });
          f.sum('pctTrue').forEach(function (e) { amount += (target.hp || 0) * (target.boss ? e[2] : e[1]); });
          B.lastHit = amount;
          // 命中後的觸發
          var after = amount;
          setTimeout(function () { try { onHit(p, target, after, opt, f); } catch (e) {} }, 0);
        }
      } catch (e) { console.warn('[AFK-dimrelic] out', e); }
      try { if (p && actor !== p && amount > 0 && buffOn('horn') && (p.allies || []).indexOf(actor) >= 0) amount *= 1.3; } catch (e) {}
      return o.call(this, actor, target, amount, opt);
    };
    return true;
  };
  var stunMob = function (m, sec) { try { var st = m.st || (m.st = {}); st.stun = Math.max(st.stun || 0, sec * 10); } catch (e) {} };
  function onHit(p, m, v, opt, f) {
    var t = now(), others = liveMobs().filter(function (x) { return x !== m; });
    if (B.collapse && opt && opt.packet) { B.collapse = 0; others.forEach(function (x) { hurtMob(x, v * 0.5); }); }
    f.sum('leech').forEach(function (e) { p.hp = Math.min(p.mhp, p.hp + Math.floor(v * e[1])); if (f.sum('tide').length) B.tideUntil = t + f.sum('tide')[0][1] * 10; });
    f.sum('aoe').forEach(function (e) { if (Math.random() < e[1]) { others.forEach(function (x) { hurtMob(x, v * e[2]); }); } });
    var chain = f.v('copyChain');
    f.sum('copy').forEach(function (e) { if (Math.random() < e[1]) { hurtMob(m, v); if (chain && Math.random() < chain) hurtMob(m, v); } });
    f.sum('stun').forEach(function (e) { if (!m.boss && Math.random() < e[1]) stunMob(m, e[2]); });
    f.sum('splash').forEach(function (e) { if (opt && opt.packet && others.length) hurtMob(others[0], v * e[1]); });
    var bx = f.v('burnX') || 1, stackMax = 1 + f.v('burnStack') - (f.sum('burnStack').length ? f.sum('burnStack').length : 0);
    f.sum('burn').forEach(function (e) { if (Math.random() < e[1]) { var b = m._dimBurn && m._dimBurn.until > t ? m._dimBurn : (m._dimBurn = { n: 0, per: 0, until: 0 }); b.n = Math.min(Math.max(1, stackMax), b.n + 1); b.per = Math.max(b.per, v * e[2] * bx); b.until = t + e[3] * 10; } });
    var inkX = f.v('inkX');
    f.sum('ink').forEach(function (e) { if (Math.random() < e[1]) { m._dimInk = t + e[2] * 10; m._dimInkK = 0.3 + inkX; } });
  }
  if (!hookDamage()) { try { document.addEventListener('DOMContentLoaded', hookDamage); } catch (e) {} }

  // 受到的傷害
  (W.__afkTakenMods = W.__afkTakenMods || []).push(function (ent, mob) {
    var p = P(); if (!p) return 1;
    if (ent !== p) { if (fx().v('partyTaken') && (p.allies || []).indexOf(ent) >= 0) return 1 - fx().v('partyTaken'); return 1; }
    var f = fx(), k = 1, t = now();
    f.sum('taken').forEach(function (e) { if (e[2] === '' || (e[2] === 'boss' && mob && mob.boss) || (e[2] === 'low30' && p.hp < p.mhp * 0.3)) k -= e[1]; });
    var tt = f.v('timeTaken'); if (tt && B.combatAt) k -= Math.min(tt, Math.floor((t - B.combatAt) / 300) * 0.01);
    if (B.tideUntil > t) k -= f.sum('tide').length ? f.sum('tide')[0][2] : 0;
    if (mob && (mob._dimInk || 0) > t) k -= (mob._dimInkK || 0.3) + f.v('inkTaken');
    if (f.v('partyTaken')) k -= f.v('partyTaken');
    if (buffOn('mirrorwall')) k = 0; if (buffOn('nolight')) k *= 0.5; if (buffOn('scale')) k *= 0.6; if (buffOn('invuln')) k = 0;
    if (buffOn('beliefShield')) k *= 0.6; if (buffOn('faithwall')) k *= 0.4; if (B.faithBig > t) k *= 1 - B.faithBigP;
    if (f.v('dodge') && Math.random() < f.v('dodge')) k = 0;
    return Math.max(0, k);
  });
  var R = W.AFK_RELIC_RUNTIME;
  if (R && typeof R.incoming === 'function') {
    var oInc = R.incoming;
    R.incoming = function (target, damage, attacker, opts) {
      var out = oInc.apply(this, arguments);
      try {
        var p = P(); if (p && target === p && typeof out === 'number' && out > 0) {
          var f = fx(), t = now();
          var fb = f.sum('faithBig')[0]; if (fb && out > p.mhp * fb[1] && t >= (B.faithBigCd || 0)) { B.faithBig = t + fb[3] * 10; B.faithBigP = fb[2]; B.faithBigCd = t + fb[4] * 10; }
          if (f.sum('bigHit').length && out > p.mhp * 0.2 && t >= B.bigCd) { var bh = f.sum('bigHit')[0]; out *= 1 - bh[2]; B.bigCd = t + bh[3] * 10; }
          var refl = f.v('reflect') + (buffOn('scale') ? 0.2 : 0) + (buffOn('mirrorback') ? 0.5 : 0);
          if (attacker && attacker !== p && refl > 0 && attacker.curHp > 0 && !attacker.isAlly && mobs().indexOf(attacker) >= 0) hurtMob(attacker, out * refl);
          f.sum('thorn').forEach(function (e) { if (attacker && mobs().indexOf(attacker) >= 0 && Math.random() < e[1]) attacker._dimThorn = { until: t + e[4] * 10, pct: attacker.boss ? e[3] : e[2] }; });
          if (p.hp < p.mhp * 0.3 && t >= B.hurtCd) f.sum('hurtHeal').forEach(function (e) { if (Math.random() < e[1]) { p.hp = Math.min(p.mhp, p.hp + Math.floor(p.mhp * e[2])); B.hurtCd = t + e[3] * 10; } });
          if (out >= p.hp) {
            if (hasUlt('death') && ready('death')) { use('death'); out = Math.max(0, p.hp - 1); B.buffs.invuln = t + 30; clog(tag('借來的死亡') + '死亡被推遲了。'); }
            else if (f.sum('revive').length && t >= B.reviveCd) { var rv = f.sum('revive')[0]; B.reviveCd = t + rv[2] * 10; out = Math.max(0, p.hp - 1); setTimeout(function () { try { p.hp = Math.max(p.hp, Math.floor(p.mhp * rv[1])); } catch (e) {} }, 0); clog(tag('無盡') + '你又站了起來。'); }
          }
        }
      } catch (e) {}
      return out;
    };
  }
  if (typeof W.foulWaterHealMult === 'function') {
    var oFoul = W.foulWaterHealMult;
    W.foulWaterHealMult = function (target) { var m = oFoul.apply(this, arguments); try { if (target === P() && fx().v('healIn')) m *= 1 + fx().v('healIn'); } catch (e) {} return m; };
    try { (0, eval)('foulWaterHealMult = window.foulWaterHealMult'); } catch (e) {}
  }
  if (typeof W.killMob === 'function') {
    var oKill = W.killMob;
    W.killMob = function (idx) {
      var m = mobs()[idx], was = !!(m && m._dead), r = oKill.apply(this, arguments);
      try { var p = P(); if (p && m && !was && m._dead && !p.dead) { var kh = fx().v('killHeal'); if (kh) p.hp = Math.min(p.mhp, p.hp + Math.floor(p.mhp * kh)); dropDragon(m); var dr0 = drec(); if (dr0 && dr0.libEn && dr0.ero) { dr0.resBack = Math.min(dr0.ero, (dr0.resBack || 0) + 5 * dr0.libEn); } } } catch (e) {}
      return r;
    };
  }

  // ── 冷卻：核心技能、遺物絕技 ──
  var tag = function (s) { return '<span class="font-bold" style="color:#67e8f9">【' + s + '】</span>'; };
  var hasUlt = function (k) { return fx().ults.some(function (u) { return u.k === k; }); };
  var ready = function (k) { return now() >= (B.cd['u' + k] || 0); };
  var use = function (k, cd) { var u = ULTK[k]; B.cd['u' + k] = now() + (cd || (u && u.cd) || 60) * 10; };
  var party = function () { var p = P(); if (!p) return []; return [p].concat(GiranPartyView.combatAllies(p).filter(function (a) { return a && !a._downed && a.curHp > 0; })); };
  var heal = function (x, pct) { if (x === P()) x.hp = Math.min(x.mhp, x.hp + Math.floor(x.mhp * pct)); else x.curHp = Math.min(x.mhp, (x.curHp || 0) + Math.floor(x.mhp * pct)); };
  var tgt = function () { try { var t = typeof getTarget === 'function' ? getTarget() : null; if (t && !t._dead && t.curHp > 0) return t; } catch (e) {} return liveMobs()[0]; };
  var drec = function () { try { return DRm && DRm.rec(P()); } catch (e) { return null; } };
  function castUlt(u) {
    var p = P(), t = now(), ms = liveMobs(), tg = tgt(), last = Math.max(1, B.lastHit || (p.d && p.d.meleeDmg) || 50);
    switch (u.k) {
      case 'collapse': if (!tg) return false; B.next.push(12); B.collapse = 1; break;
      case 'ladder': if (!tg) return false; B.next.push(3, 3, 3, 3, 3); break;
      case 'stop': if (!ms.length) return false; ms.forEach(function (m) { stunMob(m, m.boss ? 1 : 3); }); B.buffs.stop = t + 80; break;
      case 'tentacle': if (!ms.length) return false; for (var i = 0; i < 8; i++) hurtMob(ms[Math.floor(Math.random() * ms.length)], last); break;
      case 'meteor': if (!ms.length) return false; ms.forEach(function (m) { hurtMob(m, p.mhp * (m.boss ? 1 : 3)); }); break;
      case 'drill': if (!tg) return false; tg._dimBurn = { n: 1, per: last, until: t + 100 }; break;
      case 'mirrorwall': if (!ms.length) return false; B.buffs.mirrorwall = t + 40; break;
      case 'song': if (p.hp >= p.mhp * 0.7) return false; party().forEach(function (x) { heal(x, 0.4); }); break;
      case 'stitch': if (p.hp >= p.mhp * 0.3) return false; p.hp = Math.max(p.hp, Math.floor(p.mhp * 0.7)); break;
      case 'nolight': var r = drec(); if (!r || !(r.light > 0)) return false; r.light = 0; B.buffs.nolight = t + 60; try { calcStats(); } catch (e) {} break;
      case 'death': return false;
      case 'scale': if (!ms.length) return false; B.buffs.scale = t + 80; break;
      case 'envyblade': if (!ms.length) return false; ms.forEach(function (m) { var e0 = m._afkEnvy && m._afkEnvy.u > Date.now() ? m._afkEnvy.p : 0; m._afkEnvy = { u: Date.now() + 8000, p: Math.max(e0, 0.25) }; }); break;
      case 'faithwall': if (!ms.length) return false; B.buffs.faithwall = t + 60; break;
      case 'quickcast': if (!ms.length) return false; B.buffs.quickcast = t + 100; break;
      case 'agent': if (!ms.length) return false; B.buffs.agent = t + 150; break;
      case 'horn': if (!ms.length) return false; B.buffs.horn = t + 100; break;
      case 'stars': if (!ms.length) return false; B.buffs.stars = t + 120; break;
      case 'sand': var r2 = drec(); if (!r2 || !(r2.ero > 100)) return false; r2.ero = 0; try { calcStats(); } catch (e) {} break;
      default: return false;
    }
    use(u.k); clog(tag(u.n) + esc(u.d));
    return true;
  }
  function castCore(c) {
    var p = P(), t = now(), ms = liveMobs(), tg = tgt(), last = Math.max(1, B.lastHit || 50), key = 'c' + c.n;
    if (t < (B.cd[key] || 0)) return;
    var ok = true;
    switch (c.n) {
      case '裂隙步': var r = drec(); if (r && r.ero > 0) { r.ero = Math.max(0, r.ero - 150); /* Ping 11-13 14:41：−20 → −150（侵蝕改每秒 5 點後） */ try { calcStats(); } catch (e) {} } else ok = false; break;
      case '星蝕': if (tg) B.next.push(2); else ok = false; break;
      case '潮汐': if (p.hp < p.mhp) heal(p, 0.06); else ok = false; break;
      case '縫合': if (tg) hurtMob(tg, p.mhp); else ok = false; break;
      case '墜光': var r3 = drec(); if (r3 && r3.light > 0) { r3.light = Math.max(0, r3.light - 2); try { calcStats(); } catch (e) {} } else ok = false; break;
      case '無盡': if (ms.length) B.buffs.endless = t + 150; else ok = false; break;
      case '鏡返': if (ms.length) B.buffs.mirrorback = t + 30; else ok = false; break;
      case '燎原': if (ms.length) ms.forEach(function (m) { m._dimBurn = { n: 1, per: last * 0.3, until: t + 50 }; }); else ok = false; break;
      case '墨潮': if (ms.length) ms.forEach(function (m) { m._dimInk = t + 50; m._dimInkK = 0.3 + fx().v('inkX'); }); else ok = false; break;
      case '信念之盾': if (ms.length) B.buffs.beliefShield = t + 60; else ok = false; break;
      case '停擺': if (ms.length) ms.forEach(function (m) { stunMob(m, m.boss ? 0.5 : 2); }); else ok = false; break;
    }
    if (ok) B.cd[key] = t + c.cd * 10;
  }
  if (typeof W.tick === 'function') {
    var oTick = W.tick;
    W.tick = function () {
      var t0 = tk(), r = oTick.apply(this, arguments);
      try {
        var p = P(), t = tk(); if (!p || t === t0) return r;
        if (p.dead || (typeof mapState !== 'undefined' && /^town/.test(mapState.current || ''))) { B.combatAt = 0; B.same = 0; B.tgt = null; }
        // 控制縮短
        var cc = Math.min(1, fx().v('cc')); if (cc && p.statuses) ['stun', 'freeze'].forEach(function (k) { if (p.statuses[k] > 0) { if (cc >= 1) p.statuses[k] = 0; else if (Math.random() < cc) p.statuses[k] = Math.max(0, p.statuses[k] - 1); } });
        if (t % 10 !== 0) return r;
        var f = fx(), sec = Math.floor(t / 10);
        if (p.dead) return r;
        if (!B.combatAt && liveMobs().length) B.combatAt = t;
        f.sum('regen').forEach(function (e) { if (sec % e[2] === 0) heal(p, e[1]); });
        f.sum('regenParty').forEach(function (e) { if (sec % e[2] === 0) party().forEach(function (x) { heal(x, e[1]); }); });
        f.sum('mp').forEach(function (e) { if (sec % e[2] === 0) p.mp = Math.min(p.mmp || 0, (p.mp || 0) + Math.floor((p.mmp || 0) * e[1])); });
        // 燃燒、反燒
        liveMobs().forEach(function (m) {
          if (m._dimBurn && m._dimBurn.until > t) hurtMob(m, m._dimBurn.per * (m._dimBurn.n || 1));
          if (m._dimThorn && m._dimThorn.until > t) hurtMob(m, (m.hp || 0) * m._dimThorn.pct);
        });
        // 四龍・序：每 30 秒龍 1% 真實
        if (dragonTier(p) >= 3 && inDragon() && sec % 30 === 0) liveMobs().filter(isDragon).forEach(function (m) { hurtMob(m, m.hp * 0.01); });
        if (!liveMobs().length && !f.ults.some(function (u) { return !u.off; })) return r;
        f.cores.forEach(castCore);
        f.ults.forEach(function (u) { if (ready(u.k)) castUlt(u); });
      } catch (e) { console.warn('[AFK-dimrelic] tick', e); }
      return r;
    };
    try { (0, eval)('tick = window.tick'); } catch (e) {}
  }

  // ── 四龍掉落 ──
  function dropDragon(m) {
    try {
      var R2 = W.__afkRiftDg && W.__afkRiftDg.run(); if (!R2 || R2.id !== 'dragons' || !m._rdBoss) return;
      var n = 3 + Math.floor(Math.random() * 3); gainItem(FRAG, n, true, true);
      var got = '四龍的時空碎片 ×' + n;
      if (Math.random() < 0.1) { gainItem('dimr_dragon_0', 1, true, true); got += '、<b>' + esc(DB.items.dimr_dragon_0.n) + '</b>'; }
      sys('<span class="text-fuchsia-300">' + esc(m.n) + ' 留下了 ' + got + '。</span>');
    } catch (e) {}
  }

  // ── 次元支配（至高支配・封 武器解放）、縫天★、阿納金的號角 ──
  var LIB = { en: [100, 150, 200, 250, 500], rate: [100, 80, 60, 40, 100] };
  var WTYPES = WT.map(function (w) { return w[0]; });
  var wpnOf = function (p) { var w = p && p.eq && p.eq.wpn; return w && DB.items[w.id] ? w : null; };
  var isSup = function (it) { var d = it && DB.items[it.id]; return !!(d && d.type === 'wpn' && d.relicEvo != null); };
  var libMats = function () {
    var used = {}, out = {};
    // 11-23 17:57 Ping：奇古獸遺物全部都算（原本只認目錄裡的曼陀羅之靈、阿茲特獻祭亡靈）。
    //   先用目錄裡的，再用其他奇古獸遺物，回響遺物（王的）排最後，免得先被拿去當材料。
    // 目錄外遺物武器的種類（11-24 03:20 Ping：具體分類，不再靠名稱猜）；『單手劍/武士刀』＝兩格都能填
    var REL_WT = {
      '單手劍': 'relic_goblin_blade relic_gladiator_scimitar relic_orc_cleaver relic_hobgoblin_grinder relic_orc_butcher relic_pirate_scimitar relic_boss_odi relic_boss_crypt18 relic_fill_m12 relic_fill_m69 relic_fill_b01 relic_echo_sanct_cursed_knight relic_echo_iv_deathsword relic_echo_iv_hatin relic_echo_de_elder_andis relic_echo_sanct_giltas relic_true_dk_flameblade relic_nemesis_runesword',
      '魔杖': 'relic_zombie_shin relic_beholder_gaze relic_boss_melo relic_boss_orcelder relic_boss_pan relic_boss_naga relic_boss_bast relic_boss_desire relic_fill_m14 relic_fill_m31 relic_fill_m42 relic_fill_m47 relic_fill_m70 relic_fill_b09 relic_fill_b19 relic_fill_b34 relic_fill_b40 relic_fill_b48 relic_fill_b74 relic_echo_flame_baless relic_echo_iv_blackelder relic_echo_iv_baless relic_echo_iv_baphomet relic_echo_de_elder_balos relic_echo_de_elder_balud',
      '匕首': 'relic_doberman_fang relic_orc_nail relic_boss_kajie relic_boss_sadtio relic_boss_rat relic_fill_m18 relic_fill_m29 relic_fill_m64 relic_fill_b37 relic_fill_b61 relic_echo_demon_assassin relic_echo_pride_phantom_boss relic_echo_ice_demon relic_echo_chaos_boss',
      '弓': 'relic_giantant_antenna relic_boss_red relic_boss_griffin relic_fill_m13 relic_fill_b33 relic_fill_b69 relic_fill_b76 relic_echo_phoenix',
      '雙手劍': 'relic_venom_fang relic_parrot_beak relic_elmore_greatsword relic_boss_skelwar relic_fill_m25 relic_fill_m43 relic_fill_b17 relic_fill_b22 relic_fill_b42 relic_fill_b66 relic_fill_b75 relic_echo_giant_ancient relic_echo_nm_034 relic_echo_de_elder_taimas',
      '奇古獸': 'relic_croc_soul relic_dream_mushroom_soul relic_dream_flamesoul relic_mini_darkelf relic_echo_ant_kama_king relic_echo_valakas',
      '十字弓': 'relic_whirlwind_xbow relic_modded_crossbow relic_echo_ant_queen',
      '矛': 'relic_bk_lance relic_boss_saka relic_boss_reaper relic_boss_necro relic_fill_m04 relic_fill_m24 relic_fill_m55 relic_fill_b07 relic_fill_b36 relic_fill_b56 relic_fill_b78 relic_echo_skel_spear',
      '鎖鏈劍': 'relic_boss_dela relic_boss_tamer relic_boss_warden relic_fill_b57 relic_echo_pride_marcus_vampire',
      '雙刀': 'relic_boss_scar relic_fill_m19 relic_fill_b15 relic_fill_b71 relic_echo_sanct_cursed_fighter relic_echo_de_elder_captain relic_echo_de_king_slayer relic_echo_iv_demonshadow relic_echo_pride_reaper_boss relic_echo_de_elder_batas',
      '鋼爪': 'relic_boss_wag relic_boss_ghoulking relic_fill_m16 relic_fill_m59 relic_fill_b18 relic_fill_b59 relic_echo_sanct_scavenger relic_echo_chaos_priest_beast relic_echo_flame_demon relic_echo_de_king_baranka relic_echo_pride_panther_boss relic_echo_de_elder_ramas relic_echo_ant_antharas_mad',
      '單手劍/武士刀': 'relic_boss_ronin relic_fill_m20 relic_fill_b77 relic_echo_pride_vander_mob relic_echo_pride_vander_boss',
      '雙手鈍器': 'relic_boss_dwarfgen relic_boss_dudama relic_boss_aruba relic_fill_m48 relic_fill_m71 relic_fill_b04 relic_fill_b30 relic_fill_b73 relic_echo_flame_avatar relic_echo_iv_imp',
      '單手鈍器': 'relic_echo_death_boss'
    }, REL_WT_BY = {};
    Object.keys(REL_WT).forEach(function (k) { REL_WT[k].split(' ').forEach(function (id) { REL_WT_BY[id] = k.split('/'); }); });
    relWtBy = REL_WT_BY;
    // 11-24 03:09：目錄裡沒有的遺物武器（日出版、王的、補充的…）照遊戲判定的武器種類算（原本完全不認）
    // 11-24 03:29 Ping：符合武器種類就可以——強化過、昇華過的也算（至高支配、次元遺物、GM 不算）；同一格先用強化值最低的、昇華的排最後
    var libBase = function (x) { var d = x && DB.items[x.id]; if (!d || d.type !== 'wpn' || !d.relic || d.relicEvo != null || d.gmOnly || d.dimRelic || d.dimDragon != null || x.dimV || x.dimLib) return null; return d.relicBase || String(x.id).split('~')[0]; };
    var libRank = function (x) { var d = DB.items[x.id] || {}; return (d.relicAsc != null ? 100 + (Number(d.relicAsc) || 0) : 0) + (Number(d.relicPlus) || 0); };
    var libSlots = function (x) {
      var bid = libBase(x); if (!bid || !DB.items[bid]) return [];
      var cs = catalogSlot(bid); if (cs) return [cs];
      if (REL_WT_BY[bid]) return REL_WT_BY[bid];
      var out = [], fam = null, tg = [];
      try { fam = typeof atkSpdFamily === 'function' ? atkSpdFamily(bid) : null; } catch (e) {}
      try { tg = typeof getWeaponTags === 'function' ? getWeaponTags(bid) : []; } catch (e) {}
      if (fam === '單手矛' || fam === '雙手矛') fam = '矛';
      if (fam && WTYPES.indexOf(fam) >= 0) out.push(fam);
      if (tg.indexOf('武士刀') >= 0 && out.indexOf('武士刀') < 0) out.push('武士刀');
      return out;
    };
    var qiguRank = function (x) { var bid = libBase(x), d = bid && DB.items[bid]; if (!d || !d.qigu) return 0; return (catalogSlot(bid) === '奇古獸' ? 1 : /^relic_echo_/.test(bid) ? 3 : 2) * 1000 + libRank(x); };
    WTYPES.forEach(function (t) {
      var c = inv().filter(function (x) { return x && !x.lock && !used[x.uid] && (libSlots(x).indexOf(t) >= 0 || (t === '奇古獸' && qiguRank(x) > 0)); });
      if (t === '奇古獸') c.sort(function (a, b) { return qiguRank(a) - qiguRank(b); });
      else c.sort(function (a, b) { return libRank(a) - libRank(b); });
      out[t] = c[0] || null; if (out[t]) used[out[t].uid] = 1;
    });
    return out;
  };
  function liberate() {
    var p = P(), w = wpnOf(p); if (!w || !isSup(w)) { sys('<span class="text-amber-300">要先裝備「至高支配・封」的武器。</span>'); return; }
    if (w.dimLib) { sys('<span class="text-amber-300">已經是次元支配了。</span>'); return; }
    var m = libMats(), miss = WTYPES.filter(function (t) { return !m[t]; }); if (miss.length) { sys('<span class="text-amber-300">還缺這些種類的遺物武器（背包裡、沒上鎖）：' + esc(miss.join('、')) + '。</span>'); return; }
    WTYPES.forEach(function (t) { var x = m[t], i = p.inv.indexOf(x); if (i >= 0) { if ((x.cnt || 1) > 1) x.cnt--; else p.inv.splice(i, 1); } });
    w.dimLib = 1; w.dimLibEn = 0; try { libUnseal(w); } catch (e) {}
    sys('<span class="font-bold" style="color:#67e8f9">✦ ' + esc(DB.items[w.id].n) + ' 掙開了封印——它成了「次元支配」。</span>'); syncFlags(); try { calcStats(); saveGame(); } catch (e) {}
  }
  function libEnhance() { if (W.__afkCraftLock && W.__afkCraftLock.stop()) return;   // 暫停次元裂縫材料的製作（afk-craftlock）
    var p = P(), w = wpnOf(p); if (!w || !w.dimLib) return; var n = w.dimLibEn || 0; if (n >= 5) return;
    var need = LIB.en[n]; if (cnt(DUST) < need) { sys('<span class="text-amber-300">異化星塵不夠（要 ' + need + '）。</span>'); return; }
    if (Math.random() * 100 >= LIB.rate[n]) { sys('<span class="text-amber-300">強化失敗了。（不降級、材料沒有被扣）</span>'); return; }
    take(DUST, need); w.dimLibEn = n + 1;
    sys('<span class="font-bold" style="color:#67e8f9">✦ 次元支配。縫天' + '★'.repeat(w.dimLibEn) + '</span>'); syncFlags(); try { calcStats(); saveGame(); } catch (e) {}
  }
  var HORN = { stone: 100, blood: 5000, max: 3, block: [30, 40, 45, 50] };
  var STONES = ['afk_asc_stone_wpn', 'afk_asc_stone_arm', 'afk_asc_stone_acc'];
  var stoneCnt = function () { return STONES.reduce(function (s, id) { return s + cnt(id); }, 0); };
  var takeStones = function (n) { STONES.forEach(function (id) { var c = Math.min(n, cnt(id)); if (c > 0) { take(id, c); n -= c; } }); };
  function hornUp() { if (W.__afkCraftLock && W.__afkCraftLock.stop()) return;   // 暫停次元裂縫材料的製作（afk-craftlock）
    var p = P(), r = drec(); if (!p || !r) return; if (cnt('afk_anakin_horn') < 1 && !(p.eq && p.eq.horn)) { sys('<span class="text-amber-300">你還沒有阿納金的號角。</span>'); return; }
    var lvh = r.hornLv || 0; if (lvh >= HORN.max) return;
    if (cnt(LSTONE) < HORN.stone || cnt(BLOOD) < HORN.blood) { sys('<span class="text-amber-300">要次元支配強化石 ×' + HORN.stone + '＋血龍鑽 ' + HORN.blood + '。</span>'); return; }
    take(LSTONE, HORN.stone); take(BLOOD, HORN.blood); r.hornLv = lvh + 1;
    sys('<span class="font-bold" style="color:#fde047">✦ 阿納金的號角 ' + r.hornLv + ' 級：次元裂縫裡聖十字之盾擋 ' + HORN.block[r.hornLv] + '%。</span>'); try { saveGame(); } catch (e) {}
  }
  function pickStone(k) { if (W.__afkCraftLock && W.__afkCraftLock.stop()) return;  if (cnt('afk_rd_pick') < 1 || STONES.indexOf(k) < 0) return; take('afk_rd_pick', 1); gainItem(k, 1, true, true); sys('<span style="color:#67e8f9">換到了 ' + esc(DB.items[k].n) + '。</span>'); }
  // 11-23 17:59 Ping：解放成次元支配的武器＝解除封印（跟「做成次元遺物就解除」同一條規則）；已經解放過、還在封印的，穿上時補解
  var libUnseal = function (w) { if (w && w.dimLib && W.__afkAcSealedItem && W.__afkAcStampFree && W.__afkAcSealedItem(w)) W.__afkAcStampFree(w); };
  function syncFlags() { var p = P(), r = drec(); if (!p || !r) return; var w = wpnOf(p); r.dimWpn = !!(w && w.dimLib); r.athena = r.dimWpn; r.dimWpn5 = !!(w && w.dimLib && (w.dimLibEn || 0) >= 5); r.supWpn = !!(w && isSup(w) && !w.dimLib); r.libEn = w && w.dimLib ? (w.dimLibEn || 0) : 0; }

  // ── 裂縫淬鍊：席琳遺骸（夢域效果 ×1.2）、之魂憶起（decisions-1107 1.8） ──
  var SAND = 'afk_rd_sand', WATER = 'afk_rd_water';
  var REF = { remain: { water: 0, sand: 0, crystal: 100 }, soul: { sand: 30, water: 30 } };
  var SD = function () { return W.__afkSherineDream; };
  var remainsList = function () { var p = P(), sd = SD(); if (!p || !sd) return []; var out = []; Object.keys(p.eq || {}).forEach(function (k) { var e = p.eq[k], d = e && DB.items[e.id]; if (d && d.remains && e.id !== sd.SOUL && sd.isDream(e)) out.push({ it: e, eq: true }); }); (p.inv || []).forEach(function (e) { var d = e && DB.items[e.id]; if (d && d.remains && e.id !== sd.SOUL && sd.isDream(e) && !e.lock) out.push({ it: e, eq: false }); }); return out; };
  async function riftRefine(uid) { if (W.__afkCraftLock && W.__afkCraftLock.stop()) return;   // 暫停次元裂縫材料的製作（afk-craftlock）
    if(W.LineageSherineForge){try{return await W.LineageSherineForge.refine(uid);}catch(e){alert(e.message);return false;}}
    var x = remainsList().filter(function (r) { return r.it.uid === uid; })[0], c = REF.remain; if (!x || x.it.riftRef) return;
    if (cnt(WATER) < c.water || cnt(SAND) < c.sand || cnt(CRYSTAL) < c.crystal) { sys('<span class="text-amber-300">要席琳的水之記憶 ' + c.water + '、凝結的時之沙 ' + c.sand + '、次元結晶 ' + c.crystal + '。</span>'); return; }
    take(WATER, c.water); take(SAND, c.sand); take(CRYSTAL, c.crystal); x.it.riftRef = 1;
    sys('<span class="font-bold" style="color:#f87171">✦ ' + esc(DB.items[x.it.id].n) + ' 在裂縫裡被重新淬鍊了。</span>'); try { calcStats(); saveGame(); } catch (e) {}
  }
  var soulItem = function () { var p = P(), sd = SD(); var e = p && sd && p.eq && p.eq[sd.SOUL]; return e && sd.soulRefined && sd.soulRefined(p) ? e : null; };
  function soulMem() { if (W.__afkCraftLock && W.__afkCraftLock.stop()) return;   // 暫停次元裂縫材料的製作（afk-craftlock）
    var e = soulItem(), c = REF.soul; if (!e) { sys('<span class="text-amber-300">要裝著粹煉過的之魂。</span>'); return; } if (e.soulMem) return;
    if (cnt(SAND) < c.sand || cnt(WATER) < c.water) { sys('<span class="text-amber-300">要凝結的時之沙 ' + c.sand + '、席琳的水之記憶 ' + c.water + '。</span>'); return; }
    take(SAND, c.sand); take(WATER, c.water); e.soulMem = 1;
    sys('<span class="font-bold" style="color:#f87171">✦ 之魂想起來了。</span>'); syncSoul(); try { calcStats(); saveGame(); } catch (e2) {}
  }
  function syncSoul() { var r = drec(); if (!r) return; var e = soulItem(); r.soulMem = !!(e && e.soulMem); }

  // ── 阿納金的號角：裝備視窗第二頁「聖紋下面、之鱗上面」那一格（底圖本來就有框，核心沒有欄位；這裡在畫完裝備格後補一顆） ──
  (function () {
    var HID = 'afk_anakin_horn', d = DB.items[HID]; if (!d) return;
    d.type = 'acc'; d.slot = 'horn'; d.req = 'all'; d.ac = 0; d.noEnhance = true; d.noSell = true; d.noTrade = true; d.safe = 0;
    d.d = '墮光天使 阿納金第一次被擊倒第五形態時留下的號角。裝在裝備視窗第二頁「聖紋下面、之鱗上面」那一格。在「次元的鍛造師」強化（最多 3 級）：次元裂縫裡聖十字之盾擋下的侵蝕 30% → 40／45／50%。';
    try { if (typeof ITEM_WEIGHTS !== 'undefined' && ITEM_WEIGHTS[d.n] == null) ITEM_WEIGHTS[d.n] = 0; } catch (e) {}
    var owns = function (p) { return !!(p && ((p.eq && p.eq.horn) || (p.inv || []).some(function (x) { return x && x.id === HID; }))); };
    var paint = function (host) {
      var p = P(); if (!p || p.classicMode || !host || host.querySelector('.afk-horn-slot')) return;
      var page2 = Array.prototype.some.call(host.children, function (c) { return /left:\s*80\.1%/.test(c.style.cssText) && /top:\s*15\.81%/.test(c.style.cssText); });
      if (!page2 || !owns(p)) return;
      var item = p.eq.horn, data = item && DB.items[item.id], b = document.createElement('button');
      b.type = 'button'; b.className = 'equipment-visual-slot afk-horn-slot ' + (item ? 'is-filled' : 'is-empty');
      b.style.cssText = 'left:50%;top:42.77%;width:19.67%;height:8.82%;';
      if (item && data) {
        var img = document.createElement('img'); img.src = typeof getIconUrl === 'function' ? getIconUrl(data) : data.img; img.alt = data.n; img.draggable = false; b.appendChild(img);
        var e = document.createElement('span'); e.className = 'equipment-slot-equipped'; e.textContent = 'E'; e.setAttribute('aria-hidden', 'true'); b.appendChild(e);
        var lv0 = (drec() || {}).hornLv || 0; if (lv0) { var bg = document.createElement('span'); bg.className = 'equipment-slot-enhance'; bg.textContent = '+' + lv0; b.appendChild(bg); }
        b.classList.add('tip-host'); b.setAttribute('data-tip-uid', item.uid); b.setAttribute('data-tip-src', 'eq');
        b.onclick = function () { try { openModal(item, true, 'horn'); } catch (er) {} };
      } else { var lb = document.createElement('span'); lb.className = 'equipment-slot-lbl'; lb.textContent = '號角'; b.appendChild(lb); b.title = '阿納金的號角'; }
      host.appendChild(b);
    };
    var watch = function () {
      var host = document.getElementById('equipment-window-slots'); if (!host || host.__afkHorn) return !!host;
      host.__afkHorn = true; new MutationObserver(function () { paint(host); }).observe(host, { childList: true }); paint(host); return true;
    };
    if (!watch()) { var iv = setInterval(function () { if (watch()) clearInterval(iv); }, 1000); }
  })();

  // ── 鍛造師 ──
  var inv = function () { var p = P(); return (p && p.inv) || []; };
  var findUid = function (uid) { var p = P(); if (!p) return null; var a = inv().filter(function (x) { return x && x.uid === uid; })[0]; if (a) return a; var e = p.eq || {}; return Object.keys(e).map(function (k) { return e[k]; }).filter(function (x) { return x && x.uid === uid; })[0] || null; };
  var catalogSlot = function (id) { var d = DB.items[id]; if (!d || !d.relic || d.relicPlus != null || d.relicAsc != null) return null; var c = (W.AFK_RELIC_CATALOG || []).filter(function (x) { return x.name === d.n; })[0]; return c ? c.slot : null; };
  var mySlot = function (row) { return row.slotName === '盾牌' ? /^(盾牌|臂甲)$/ : new RegExp('^' + row.slotName + '$'); };
  // 製作材料（第二版）：「至高的支配」遺物；武器要先在「次元支配」分頁解放（經過至高支配・封那一段）。背包與身上都算。
  // 11-25 Ping：目錄外的遺物（王的、補充的、回響…）做成至高支配後也能做次元遺物——防具、飾品照部位，武器照武器種類（同次元支配解放材料的分類）
  var relWtBy = null;
  var ARM_SLOT = { helm: '頭盔', armor: '盔甲', tshirt: '內衣', cloak: '斗篷', gloves: '手套', boots: '長靴', shin: '脛甲', amulet: '項鍊', ring: '戒指', ear: '耳環', belt: '腰帶' };
  var srcSlot = function (it) {
    var d = it && DB.items[it.id]; if (!d) return null;
    var bid = d.relicBase || String(it.id).split('~')[0], cs = catalogSlot(bid); if (cs) return cs;
    var bd = DB.items[bid] || d;
    if (bd.type === 'arm' || bd.type === 'acc') { if (bd.slot === 'shield') return /臂甲/.test(bd.n || '') ? '臂甲' : '盾牌'; return ARM_SLOT[bd.slot] || null; }
    if (bd.type !== 'wpn') return null;
    try { if (!relWtBy) libMats(); } catch (e) {}
    if (relWtBy && relWtBy[bid]) return relWtBy[bid][0];
    var fam = null, tg = [];
    try { fam = typeof atkSpdFamily === 'function' ? atkSpdFamily(bid) : null; } catch (e) {}
    try { tg = typeof getWeaponTags === 'function' ? getWeaponTags(bid) : []; } catch (e) {}
    if (fam === '單手矛' || fam === '雙手矛') fam = '矛';
    if (fam && WTYPES.indexOf(fam) >= 0) return fam;
    if (tg.indexOf('武士刀') >= 0) return '武士刀';
    return null;
  };
  var srcOk = function (it) { var d = it && DB.items[it.id]; if (!d || it.lock || it.dimV || BY[it.id] || d.relicEvo == null || !srcSlot(it)) return false; return d.type !== 'wpn' || !!it.dimLib; };
  var mats = function (uid) { var p = P(), all = inv().concat(p && p.eq ? Object.keys(p.eq).map(function (k) { return p.eq[k]; }) : []); var a = all.filter(srcOk); return uid ? a.filter(function (x) { return x.uid === uid; })[0] : a; };
  var supWpnNotLib = function () { var p = P(), all = inv().concat(p && p.eq ? Object.keys(p.eq).map(function (k) { return p.eq[k]; }) : []); return all.filter(function (x) { var d = x && DB.items[x.id]; return d && d.type === 'wpn' && d.relicEvo != null && !x.dimLib && !x.dimV; }); };
  var newInst = function (id) { var p = P(), before = inv().length; gainItem(id, 1, true, true); var it = inv()[inv().length - 1]; if (!it || it.id !== id) it = inv().filter(function (x) { return x && x.id === id && !x.dimEn && !x._dimNew; }).pop(); return it; };
  function craft(srcUid, dimId) { if (W.__afkCraftLock && W.__afkCraftLock.stop()) return;   // 暫停次元裂縫材料的製作（afk-craftlock）
    var src = mats(srcUid), row = BY[dimId]; if (!src || !row) return;
    var sl = srcSlot(src); if (!mySlot(row).test(sl)) { sys('<span class="text-amber-300">部位不同，不能用這個主題。</span>'); return; }
    if (cnt(XCRY) < COST.craft) { sys('<span class="text-amber-300">異化次元結晶不夠（要 ' + COST.craft + '）。</span>'); return; }
    take(XCRY, COST.craft);
    // 同一件遺物：強化、昇華、詞綴、屬性、符文孔、縫天★全部保留；「至高的支配」換成「次元」
    if ((src.cnt || 1) > 1) { var p0 = P(), cp = JSON.parse(JSON.stringify(src)); src.cnt--; cp.cnt = 1; cp.uid = 'dv' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36); p0.inv.push(cp); src = cp; }
    src.dimV = dimId; src.dimEn = 0; delete src.dimSet; delete src.dimUlt;
    try { if (W.__afkAcStampFree) W.__afkAcStampFree(src); } catch (e) {}   // 封印中的道具做成次元遺物＝解除封鎖
    sys('<span class="font-bold" style="color:#67e8f9">✦ ' + esc(DB.items[src.id].n) + ' 被裂縫的光照過——「至高的支配」成了「次元」（' + esc(row.ch[0]) + '）。</span>');
    try { calcStats(); saveGame(); } catch (e) {}
  }
  var pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
  function enhance(uid) { if (W.__afkCraftLock && W.__afkCraftLock.stop()) return;   // 暫停次元裂縫材料的製作（afk-craftlock）
    var it = findUid(uid); if (!it || !rowOf(it)) return; var n = lv(it); if (n >= 5) return;
    var need = COST.en[n], nm = COST.mir[n] || 0; if (cnt(DUST) < need) { sys('<span class="text-amber-300">異化星塵不夠（要 ' + need + '）。</span>'); return; }
    if (nm && cnt(TMIR) < nm) { sys('<span class="text-amber-300">強化到 +' + (n + 1) + ' 還要時光之鏡 ' + nm + ' 個。</span>'); return; }
    if (Math.random() * 100 >= COST.rate[n]) { sys('<span class="text-amber-300">強化失敗了。（不降級、材料沒有被扣）</span>'); return; }
    take(DUST, need); if (nm) take(TMIR, nm); it.dimEn = n + 1; try { if (W.__afkAcStampFree) W.__afkAcStampFree(it); else if (W.__afkAcStamp) W.__afkAcStamp(it); } catch (e) {}
    var msg = '「' + esc(DB.items[it.id].n) + '」強化到 +' + it.dimEn + '。';
    if (it.dimEn === 3 && !it.dimSet) { it.dimSet = pick(SETS).k; msg += '套裝：<b>' + esc(SETK[it.dimSet].n) + '</b>。'; }
    if (it.dimEn === 5 && !it.dimUlt) { it.dimUlt = pick(ULT[rowOf(it).cat]).k; msg += '遺物絕技：<b>' + esc(ULTK[it.dimUlt].n) + '</b>。'; }
    sys('<span class="font-bold" style="color:#67e8f9">✦ ' + msg + '</span>'); try { calcStats(); saveGame(); } catch (e) {}
  }
  function reroll(uid, what) { if (W.__afkCraftLock && W.__afkCraftLock.stop()) return;   // 暫停次元裂縫材料的製作（afk-craftlock）
    var it = findUid(uid); if (!it || !rowOf(it)) return;
    if (cnt(TMIR) < COST.reroll) { sys('<span class="text-amber-300">時光之鏡不夠。</span>'); return; }
    if (what === 'set' && lv(it) >= 3) { take(TMIR, COST.reroll); var o = it.dimSet; it.dimSet = pick(SETS.filter(function (s) { return s.k !== o; })).k; sys('<span style="color:#67e8f9">套裝重抽：<b>' + esc(SETK[it.dimSet].n) + '</b>。</span>'); }
    else if (false && what === 'ult' && lv(it) >= 5) { take(TMIR, 1); var o2 = it.dimUlt; it.dimUlt = pick(ULT[rowOf(it).cat].filter(function (u) { return u.k !== o2; })).k; sys('<span style="color:#67e8f9">遺物絕技重抽：<b>' + esc(ULTK[it.dimUlt].n) + '</b>。</span>'); }
    try { calcStats(); saveGame(); } catch (e) {}
  }
  function synth(n) { if (W.__afkCraftLock && W.__afkCraftLock.stop()) return;   // 暫停次元裂縫材料的製作（afk-craftlock）
    n = Math.max(1, n | 0); var s = COST.synth;
    var can = Math.min(n, Math.floor(cnt(STARDUST) / s.star), Math.floor(cnt(BLOOD) / s.blood)); if (can < 1) { sys('<span class="text-amber-300">要破碎星光塵埃 ' + s.star + '＋血龍鑽 ' + s.blood + '。</span>'); return; }
    take(STARDUST, s.star * can); take(BLOOD, s.blood * can); gainItem(DUST, can, true, true);
    sys('<span style="color:#67e8f9">合成了異化星塵 ×' + can + '。</span>');
  }
  function mergeSynth(n) { if (W.__afkCraftLock && W.__afkCraftLock.stop()) return;
    n = Math.max(1, n | 0); var c = COST.merge, can = Math.min(n, Math.floor(cnt('afk_split_dust') / c.split), Math.floor(cnt(BLOOD) / c.blood));
    if (can < 1) { sys('<span class="text-amber-300">要分裂的蔑視塵埃 ' + c.split + '＋血龍鑽 ' + c.blood + '。</span>'); return; }
    take('afk_split_dust', c.split * can); take(BLOOD, c.blood * can); gainItem(MERGE, can, true, true); sys('<span style="color:#c4b5fd">合成了聚合的蔑視塵埃 ×' + can + '。</span>');
  }
  function lstoneSwap(n) { if (W.__afkCraftLock && W.__afkCraftLock.stop()) return;
    n = Math.max(1, n | 0); var can = Math.min(n, Math.floor(stoneCnt() / COST.lstone));
    if (can < 1) { sys('<span class="text-amber-300">要昇華支配強化石 ' + COST.lstone + ' 顆（三種都算）。</span>'); return; }
    takeStones(COST.lstone * can); gainItem(LSTONE, can, true, true); sys('<span style="color:#fde047">換到了次元支配強化石 ×' + can + '。</span>');
  }
  function evolveDragon(uid) { if (W.__afkCraftLock && W.__afkCraftLock.stop()) return;   // 暫停次元裂縫材料的製作（afk-craftlock）
    var it = findUid(uid), d = it && DB.items[it.id]; if (!d || d.dimDragon == null || d.dimDragon >= 3) return;
    var need = DRG_EVO[d.dimDragon + 1]; if (cnt(MIRROR) < need.mirror || cnt(FRAG) < need.frag) { sys('<span class="text-amber-300">要倒影之鏡 ×' + need.mirror + '＋四龍的時空碎片 ×' + need.frag + '。</span>'); return; }
    take(MIRROR, need.mirror); take(FRAG, need.frag); it.id = 'dimr_dragon_' + (d.dimDragon + 1); try { if (W.__afkAcStampFree) W.__afkAcStampFree(it); else if (W.__afkAcStamp) W.__afkAcStamp(it); } catch (e) {}
    sys('<span class="font-bold" style="color:#f0abfc">✦ 次元時空進化成「' + esc(DB.items[it.id].n) + '」。</span>'); try { calcStats(); saveGame(); } catch (e) {}
  }
  var fxText = function (row, it) {
    var n = it ? lv(it) : 0, lines = [];
    [['+1', row.fx[0]], ['+2', row.fx[1]], ['+3', null], ['+4', row.fx[3]], ['+5', null]].forEach(function (x, i) {
      var on = n >= i + 1, txt;
      if (i === 2) txt = it && it.dimSet ? '套裝「' + SETK[it.dimSet].n + '」：' + SETK[it.dimSet].piece[0] : '隨機套裝';
      else if (i === 4) txt = it && it.dimUlt ? '遺物絕技「' + ULTK[it.dimUlt].n + '」：' + ULTK[it.dimUlt].d : '隨機遺物絕技';
      else txt = x[1][0];
      lines.push('<span style="color:' + (on ? '#a5f3fc' : '#64748b') + '">' + x[0] + '　' + esc(txt) + '</span>');
    });
    return lines.join('<br>');
  };
  var VIEW = { tab: 'mine', slot: '' };
  // 分頁：上排是次元遺物本身，下排是其他裂縫裝備
  var TABS = [
    ['次元遺物', [['mine', '我的次元遺物'], ['craft', '製作'], ['sets', '套裝與遺物絕技'], ['synth', '材料合成'], ['affix', '詞綴提升']]],
    ['裂縫裝備', [['lib', '次元支配'], ['ref', '裂縫淬鍊'], ['phantom', '幻聖紋'], ['horn', '阿納金的號角'], ['dragon', '次元時空'], ['sherine', '席琳共鳴']]]
  ];
  var TAB_INFO = {
    affix: ['解放、提升次元遺物的第二詞綴與第三詞綴。', '解放：第二詞綴要破碎詞綴的精華 100、第三詞綴要詞綴期望精華 100。之後一步步提升到 +5、+10、昇華支配、昇華支配 +5，詞綴繼承的特效改用原遺物在那個階段的版本。', ['afk_affix_shard_ess', 'afk_affix_hope_ess', 'afk_affix_shard', 'afk_affix_hope', BLOOD, XCRY, MERGE]],
    mine: ['強化、重抽你身上與背包裡的次元遺物。', '強化用異化星塵，失敗不降級、不扣材料；強化到 +3 另外要時光之鏡 1 個、+5 要 5 個。+3 隨機得到一種套裝，+5 隨機得到一招遺物絕技；+3 的套裝不喜歡可以用時光之鏡 1 個重抽（遺物絕技不能重抽）。', [DUST, TMIR]],
    craft: ['把一件「至高的支配」遺物做成次元遺物：同一件遺物，強化、昇華、詞綴、屬性、符文孔、縫天★全部保留，「至高的支配」換成「次元」。', '① 選一件至高的支配遺物（武器要先在「次元支配」分頁解放）　② 選一個主題（決定 +1、+2、+4 的特效與台詞）。每件異化次元結晶 ' + COST.craft + '。舊版（大小傷 5／5）的次元遺物保留，但不能再做新的。', [XCRY]],
    sets: ['次元遺物 +3 與 +5 會抽到的效果一覽。', '套裝看同一套的件數生效；遺物絕技每個部位類別各有一組可以抽。', []],
    synth: ['合成裂縫用的材料：異化星塵、聚合的蔑視塵埃、次元支配強化石。', '', [STARDUST, 'afk_split_dust', BLOOD, DUST, MERGE, LSTONE]],
    lib: ['把裝備中的「至高支配・封」武器解放成次元支配，再用縫天★強化。', '', [DUST]],
    ref: ['讓之魂與夢域淬鍊過的席琳遺骸，在次元裂縫裡更好用。', '', [SAND, WATER, CRYSTAL]],
    phantom: ['在次元裂縫裡，把裝備中的聖紋升成幻聖紋。', '', [MERGE, BLOOD]],
    horn: ['強化阿納金的號角，換自選的昇華支配強化石。', '', ['afk_anakin_horn', LSTONE, 'afk_rd_pick', BLOOD]],
    dragon: ['四龍副本・裂縫掉落的次元時空，在這裡進化。', '', [MIRROR, FRAG]],
    sherine: ['席琳共鳴：穿兩套以上席琳套裝的額外效果；舊系遺骸淬鍊成新系。', '共鳴規則可以展開下面的說明。', [CRYSTAL]]
  };
  var tabName = function (k) { var n = ''; TABS.forEach(function (g) { g[1].forEach(function (t) { if (t[0] === k) n = t[1]; }); }); return n; };
  var reqBtn = function (have, need, label) { return K.reqTxt(have, need, label); };
  var paint = function (div) {
    var box = div.querySelector('#afk-dimr'); if (!box) return; var p = P(); if (!p) return;
    var info = TAB_INFO[VIEW.tab] || TAB_INFO.mine;
    var h = '<p class="ax-lore">「裂縫裡的東西都記得自己是誰。」鍛造師的爐子裡沒有火，只有一道一直在呼吸的縫。</p>';
    h += TABS.map(function (g) { return '<div class="ax-filter" style="align-items:center"><span class="ax-where" style="min-width:4.5em">' + g[0] + '</span>' + g[1].map(function (t) { return '<button type="button" data-dr="tab:' + t[0] + '"' + (VIEW.tab === t[0] ? ' class="on"' : '') + '>' + t[1] + '</button>'; }).join('') + '</div>'; }).join('');
    h += '<div class="ax-h">' + esc(tabName(VIEW.tab)) + '</div><div class="ax-desc" style="margin-bottom:4px">' + esc(info[0]) + '</div>' + (info[1] ? '<div class="ax-note" style="margin-bottom:8px">' + esc(info[1]) + '</div>' : '');
    var ml = info[2].filter(function (id) { return DB.items[id]; });
    if (ml.length) h += '<div style="margin-bottom:10px">' + K.matBar(ml) + '</div>';
    if (VIEW.tab === 'sherine') { K.repaint(box,h);if(W.LineageSherineForge)W.LineageSherineForge.mount(box);return; }
    if (VIEW.tab === 'affix') { h += W.__afkAffixUp ? W.__afkAffixUp.html() : '<div class="ax-desc">詞綴提升目前關閉。</div>'; K.repaint(box, h); return; }
    if (VIEW.tab === 'mine') {
      var eqd = equipped(p), mine = eqd.concat(inv().filter(function (x) { return x && rowOf(x); }));
      if (!mine.length) h += '<div class="ax-row off"><div class="ax-main"><div class="ax-desc">你還沒有次元遺物。到「製作」分頁，用一件 +0 遺物＋異化次元結晶 ' + COST.craft + ' 做第一件。</div></div><div class="ax-act"><button type="button" data-dr="tab:craft">去製作</button></div></div>';
      mine.forEach(function (it) {
        var row = rowOf(it), n = lv(it), on = eqd.indexOf(it) >= 0, btns = [], req = '';
        if (n < 5) { var nm0 = COST.mir[n] || 0; btns.push(['en:' + it.uid, '強化 +' + (n + 1) + '（' + COST.rate[n] + '%）', cnt(DUST) >= COST.en[n] && cnt(TMIR) >= nm0]); req = reqBtn(cnt(DUST), COST.en[n], '異化星塵') + (nm0 ? '　' + reqBtn(cnt(TMIR), nm0, '時光之鏡') : ''); }
        if (n >= 3) btns.push(['rs:' + it.uid, '重抽套裝', cnt(TMIR) >= COST.reroll]);
        h += K.rowHtml({ key: it.uid, ico: K.invIco(it, on ? 'eq' : 'inv'), name: esc(DB.items[it.id].n) + '　<span style="color:#fde68a">+' + n + '</span>' + (on ? '　<span style="color:#86efac;font-size:13px">裝備中</span>' : ''), color: '#67e8f9', desc: esc(row.slotName) + '・' + esc(row.ch[2]), note: fxText(row, it), req: req, btns: btns }, 'data-dr');
      });
      var f = fx(), sets = Object.keys(f.setN);
      if (sets.length || f.ults.length) h += '<div class="ax-h">現在生效</div><div class="ax-sel" style="display:block">' + (sets.length ? '<ul>' + sets.map(function (k) { var s = SETK[k], c = f.setN[k], c9 = f.set9[k] || 0; return '<li><b style="color:#67e8f9">' + esc(s.n) + '</b> ' + c + ' 件' + (c >= 3 ? '・核心「' + esc(s.core.n) + '」' : '') + (c >= 6 ? '・六件' : '') + (c9 >= 9 ? '・九件' : '') + '</li>'; }).join('') + '</ul>' : '') + (f.ults.length ? '<div class="ax-desc" style="margin-top:4px">遺物絕技：' + f.ults.map(function (u) { return esc(u.n); }).join('、') + '</div>' : '') + '</div>';
    } else if (VIEW.tab === 'craft') {
      var ms = mats();
      h += '<div class="ax-h" style="margin-top:4px">① 選一件至高的支配遺物</div><div class="ax-list">';
      if (!ms.length) h += '<div class="ax-eq ax-where">背包和身上沒有可以用的至高的支配遺物（上鎖的不算）。</div>';
      var nl = supWpnNotLib(); if (nl.length) h += '<div class="ax-eq ax-where">' + nl.length + ' 把至高支配・封的武器還沒解放，先到「次元支配」分頁。</div>';
      ms.slice(0, 80).forEach(function (x) { var onEq = P() && P().eq && Object.keys(P().eq).some(function (k) { return P().eq[k] === x; }); h += '<div class="ax-eq' + (VIEW.src === x.uid ? ' on' : '') + '" data-dr="src:' + esc(x.uid) + '">' + K.invIco(x, onEq ? 'eq' : 'inv', true) + '<div style="min-width:0"><div>' + K.fullName(x) + '</div><div class="ax-where">' + esc(srcSlot(x)) + (onEq ? '・裝備中' : '') + '</div></div></div>'; });
      if (ms.length > 80) h += '<div class="ax-eq ax-where">還有 ' + (ms.length - 80) + ' 件沒列出（先用掉或上鎖不用的）。</div>';
      h += '</div>';
      var s0 = VIEW.src && mats(VIEW.src);
      if (s0) {
        var sl0 = srcSlot(s0);
        h += '<div class="ax-h">已選擇</div><div class="ax-sel">' + K.invIco(s0, 'inv') + '<div style="min-width:0"><div>' + K.fullName(s0) + '</div><div class="ax-where">' + esc(sl0) + '・做完還是這一件，「至高的支配」換成「次元」</div></div></div>';
        h += '<div class="ax-h">② 選一個主題</div>';
        LIST.filter(function (r) { return mySlot(r).test(sl0); }).forEach(function (r) { h += K.rowHtml({ key: r.id, ico: K.itemIco(r.id), name: '主題：' + esc(r.ch[0]), color: '#67e8f9', desc: esc(r.slotName) + '・' + esc(r.ch[2]), note: fxText(r, null), req: reqBtn(cnt(XCRY), COST.craft, '異化次元結晶'), btns: [['mk:' + s0.uid + ':' + r.id, '製作', cnt(XCRY) >= COST.craft]] }, 'data-dr'); });
      }
    } else if (VIEW.tab === 'sets') {
      h += '<div class="ax-h" style="margin-top:4px">套裝（+3 隨機一種）</div>';
      SETS.forEach(function (st) { h += K.rowHtml({ key: st.k, name: esc(st.n), color: '#67e8f9', desc: '每件：' + esc(st.piece[0]), note: '3 件・核心「' + esc(st.core.n) + '」：' + esc(st.core.d) + '<br>6 件：' + esc(st.six[0]) + '<br>9 件（都 +5）：' + esc(st.nine[0]), btns: [] }, 'data-dr'); });
      [['w', '武器'], ['a', '防具'], ['c', '飾品']].forEach(function (c) { h += '<div class="ax-h">遺物絕技・' + c[1] + '（+5 隨機一招）</div>' + ULT[c[0]].map(function (u) { return K.rowHtml({ key: u.k, name: esc(u.n), color: '#f0abfc', desc: esc(u.d), btns: [] }, 'data-dr'); }).join(''); });
    } else if (VIEW.tab === 'lib') {
      var w = wpnOf(p), mt = libMats();
      h += '<ul class="ax-note dr-ul"><li><b>解放材料</b>：14 種武器遺物各 1 件（符合該武器種類就可以，強化過、昇華過的也算，會先用強化值最低的；背包裡沒上鎖的才算，不想被用掉請上鎖）；不用龍鑽、金幣，100% 成功；保留強化值、星數、雅典娜的祝福。</li><li><b>次元裂縫裡</b>：次元支配武器效果完整、對裂縫敵人傷害 +30%，並得到雅典娜的祝福（抵銷裂縫傷害懲罰 15%）；沒解放的至高支配・封武器效果打折（造成的傷害 −10%）。</li><li><b>縫天★</b>：異化星塵 ' + LIB.en.join('／') + '，成功率 ' + LIB.rate.join('／') + '%（失敗不降級、不扣材料）；每一顆星打倒怪物恢復 5 點五屬性抗性，★5 侵蝕最低保留 +100。</li></ul>';
      if (!w) h += K.rowHtml({ key: 'lib', name: '沒有裝備武器', color: '#94a3b8', desc: '先裝上「至高支配・封」武器再來。', off: true, btns: [] }, 'data-dr');
      else if (!isSup(w)) h += K.rowHtml({ key: 'lib', ico: K.invIco(w, 'eq'), name: K.fullName(w), desc: '裝備中的這把不是「至高支配・封」，不能解放。', off: true, btns: [] }, 'data-dr');
      else if (!w.dimLib) {
        h += '<div class="ax-h">解放材料（14 種武器遺物）</div><div class="ax-socks" style="margin-bottom:10px">' + WTYPES.map(function (t) { return '<span class="ax-sock ' + (mt[t] ? 'filled' : '') + '"' + (mt[t] ? ' title="會用掉：' + esc((DB.items[mt[t].id] || {}).n || '') + '"' : '') + '>' + (mt[t] ? '✓ ' : '✗ ') + esc(t) + '</span>'; }).join('') + '</div>';
        var nOk = WTYPES.filter(function (t) { return mt[t]; }).length;
        h += K.rowHtml({ key: 'lib', ico: K.invIco(w, 'eq'), name: K.fullName(w), color: '#fde047', desc: '至高支配・封 → 次元支配', req: K.reqTxt(nOk, WTYPES.length, '種武器遺物'), btns: [['lib:', '解放', nOk === WTYPES.length]] }, 'data-dr');
      } else {
        var ln = w.dimLibEn || 0;
        h += K.rowHtml({ key: 'lib', ico: K.invIco(w, 'eq'), name: K.fullName(w), color: '#67e8f9', desc: '次元支配　縫天 ' + ('★'.repeat(ln) || '（無星）') + ('☆'.repeat(5 - ln)), req: ln < 5 ? K.reqTxt(cnt(DUST), LIB.en[ln], '異化星塵') : '', note: ln < 5 ? '下一顆星成功率 ' + LIB.rate[ln] + '%' : '已經是 ★5', btns: ln < 5 ? [['len:', '縫天 ★' + (ln + 1), cnt(DUST) >= LIB.en[ln]]] : [] }, 'data-dr');
      }
    } else if (VIEW.tab === 'ref') {
      var c1 = REF.remain, c2 = REF.soul, se = soulItem();
      h += '<div class="ax-h" style="margin-top:4px">之魂憶起</div>' + K.rowHtml({ key: 'soul', ico: se ? K.invIco(se, 'eq') : '', name: se ? esc(DB.items[se.id].n) + (se.soulMem ? '　<span style="color:#86efac;font-size:13px">已憶起</span>' : '') : '要裝著粹煉過的之魂', color: '#f87171', desc: '次元裂縫裡：裁決之光的門檻 −5%（HP 低於 45% 才會被打到剩 1）、侵蝕扣血每秒少 0.5%；跟太陽神凱布利一起有時，取回力量 +5%。', req: se && !se.soulMem ? K.reqTxt(cnt(SAND), c2.sand, '時之沙') + '　' + K.reqTxt(cnt(WATER), c2.water, '水之記憶') : '', off: !se, btns: se && !se.soulMem ? [['soul:', '憶起', cnt(SAND) >= c2.sand && cnt(WATER) >= c2.water]] : [] }, 'data-dr');
      h += '<div class="ax-h">席琳遺骸的裂縫淬鍊</div><div class="ax-note" style="margin-bottom:8px">夢域淬鍊過的遺骸才能做。同一組某一段的件數都裂縫淬鍊過，那一段的夢域效果 ×1.2。</div>';
      var rl = remainsList(); if (!rl.length) h += K.rowHtml({ key: 'nr', name: '沒有夢域淬鍊過的遺骸', color: '#94a3b8', off: true, btns: [] }, 'data-dr');
      var refReq = K.reqTxt(cnt(CRYSTAL), c1.crystal, '次元結晶') + (c1.water ? '　' + K.reqTxt(cnt(WATER), c1.water, '水之記憶') : '') + (c1.sand ? '　' + K.reqTxt(cnt(SAND), c1.sand, '時之沙') : '');
      rl.forEach(function (x) { h += K.rowHtml({ key: x.it.uid, ico: K.invIco(x.it, x.eq ? 'eq' : 'inv'), name: K.fullName(x.it), color: '#f87171', desc: (x.eq ? '裝備中' : '背包') + (x.it.riftRef ? '・<span style="color:#86efac">已裂縫淬鍊</span>' : ''), req: x.it.riftRef ? '' : refReq, btns: x.it.riftRef ? [] : [['rr:' + x.it.uid, '裂縫淬鍊', cnt(WATER) >= c1.water && cnt(SAND) >= c1.sand && cnt(CRYSTAL) >= c1.crystal]] }, 'data-dr'); });
    } else if (VIEW.tab === 'phantom') {
      var sg = sigilOf(p);
      h += K.rowHtml({ key: 'ph', ico: sg ? K.invIco(sg.it, 'eq') : '', name: sg ? '聖紋「' + sg.L + '」' + (sg.it.phantom ? '　<span style="color:#86efac;font-size:13px">已是幻聖紋</span>' : '') : '沒有裝備聖紋', color: '#c4b5fd', desc: sg ? '升成幻聖紋「' + PH[sg.L][0] + '」：' + esc(PH[sg.L][1]) : '先在裝備視窗第二頁裝上聖紋。', note: '原本的特效保留，再多一條新效果；只在次元裂縫裡生效。', req: sg && !sg.it.phantom ? K.reqTxt(cnt(MERGE), PHANTOM.merge, '聚合的蔑視塵埃') + '　' + K.reqTxt(cnt(BLOOD), PHANTOM.blood, '血龍鑽') : '', off: !sg, btns: sg && !sg.it.phantom ? [['ph:', '升成幻聖紋', cnt(MERGE) >= PHANTOM.merge && cnt(BLOOD) >= PHANTOM.blood]] : [] }, 'data-dr');
      h += '<div class="ax-h">各聖紋的幻聖紋效果</div><div class="dr-grid">' + Object.keys(PH).map(function (L) { return '<div class="dr-cell' + (sg && sg.L === L ? ' on' : '') + '"><b>' + L + '</b><span><i>' + esc(PH[L][0]) + '</i>' + esc(PH[L][1]) + '</span></div>'; }).join('') + '</div>';
    } else if (VIEW.tab === 'horn') {
      var hr = drec(), hl = (hr && hr.hornLv) || 0, hornHave = cnt('afk_anakin_horn') > 0 || !!(p.eq && p.eq.horn);
      h += '<ul class="ax-note dr-ul"><li>裝在裝備視窗第二頁「聖紋下面、之鱗上面」那一格才生效。</li><li>次元裂縫裡，聖十字之盾（聖十字禁衛軍）擋侵蝕：' + HORN.block.map(function (x, i) { return i ? i + ' 級 ' + x + '%' : '平常 ' + x + '%'; }).join('、') + '。</li><li>還沒有的話：墮光天使 阿納金第 5 形態第一次打倒時給。</li></ul>';
      h += K.rowHtml({ key: 'horn', ico: K.itemIco('afk_anakin_horn'), name: '阿納金的號角　' + hl + '／' + HORN.max + ' 級', color: '#fde047', desc: (p.eq && p.eq.horn) ? '裝備中' : cnt('afk_anakin_horn') ? '在背包裡（要裝上才生效）' : '還沒有', req: hl < HORN.max ? K.reqTxt(cnt(LSTONE), HORN.stone, '次元支配強化石') + '　' + K.reqTxt(cnt(BLOOD), HORN.blood, '血龍鑽') : '', off: !hornHave, btns: hl < HORN.max ? [['horn:', '強化', hornHave && cnt(LSTONE) >= HORN.stone && cnt(BLOOD) >= HORN.blood]] : [] }, 'data-dr');
      h += '<div class="ax-h">自選至高昇華支配強化石</div>';
      h += K.rowHtml({ key: 'pick', ico: K.itemIco('afk_rd_pick'), name: '換成一顆昇華支配強化石', color: '#67e8f9', desc: '持有 ' + cnt('afk_rd_pick') + ' 顆，選要換成哪一種。', btns: STONES.map(function (id) { return ['pk:' + id, ((DB.items[id] || {}).n || id).replace(/^.*強化石/, '強化石'), cnt('afk_rd_pick') > 0, (DB.items[id] || {}).n]; }) }, 'data-dr');
    } else if (VIEW.tab === 'dragon') {
      h += '<div class="ax-note" style="margin-bottom:8px">四龍副本・裂縫的龍會掉「' + esc(DB.items.dimr_dragon_0.n) + '」（10%）與四龍的時空碎片。只在四龍副本裡有效果。</div>';
      var mineD = inv().concat(equipped(p)).filter(function (x) { return x && DB.items[x.id] && DB.items[x.id].dimDragon != null; });
      h += '<div class="ax-h">我的四龍盟約</div>';
      if (!mineD.length) h += K.rowHtml({ key: 'nd', name: '還沒有', color: '#94a3b8', desc: '去四龍副本・裂縫打龍。', off: true, btns: [] }, 'data-dr');
      mineD.forEach(function (it) {
        var d = DB.items[it.id], nx = d.dimDragon < 3 ? DRG_EVO[d.dimDragon + 1] : null;
        h += K.rowHtml({ key: it.uid, ico: K.invIco(it, equipped(p).indexOf(it) >= 0 ? 'eq' : 'inv'), name: esc(d.n), color: '#f0abfc', desc: esc(DRG_FX[d.dimDragon]), req: nx ? K.reqTxt(cnt(MIRROR), nx.mirror, '倒影之鏡') + '　' + K.reqTxt(cnt(FRAG), nx.frag, '時空碎片') : '', note: nx ? '進化成「' + esc(DB.items['dimr_dragon_' + (d.dimDragon + 1)].n) + '」' : '已經是最高階', btns: nx ? [['dv:' + it.uid, '進化', cnt(MIRROR) >= nx.mirror && cnt(FRAG) >= nx.frag]] : [] }, 'data-dr');
      });
      h += '<div class="ax-h">四階一覽</div>';
      DRG.forEach(function (x, i) { h += K.rowHtml({ key: 'dg' + i, ico: K.itemIco('dimr_dragon_' + i, true), name: esc(DB.items['dimr_dragon_' + i].n), color: '#f0abfc', desc: esc(DRG_FX[i]), note: i ? '進化材料：倒影之鏡 ×' + DRG_EVO[i].mirror + '、四龍的時空碎片 ×' + DRG_EVO[i].frag : '四龍副本・裂縫的龍 10% 掉落', btns: [] }, 'data-dr'); });
    } else {
      var sy = COST.synth;
      h += K.rowHtml({ key: 'syn', ico: K.itemIco(DUST), name: '異化星塵', color: '#67e8f9', desc: '破碎星光塵埃 ' + sy.star + '＋血龍鑽 ' + sy.blood + ' → 異化星塵 1', req: reqBtn(cnt(STARDUST), sy.star, '破碎星光塵埃') + '　' + reqBtn(cnt(BLOOD), sy.blood, '血龍鑽'), btns: [['sy:1', '合成 1', cnt(STARDUST) >= sy.star && cnt(BLOOD) >= sy.blood], ['sy:10', '合成 10', cnt(STARDUST) >= sy.star * 10 && cnt(BLOOD) >= sy.blood * 10]] }, 'data-dr');
      var mg = COST.merge;
      h += K.rowHtml({ key: 'mg', ico: K.itemIco(MERGE), name: '聚合的蔑視塵埃', color: '#c4b5fd', desc: '分裂的蔑視塵埃 ' + mg.split.toLocaleString() + '＋血龍鑽 ' + mg.blood.toLocaleString() + ' → 聚合的蔑視塵埃 1（幻聖紋要用）', req: reqBtn(cnt('afk_split_dust'), mg.split, '分裂的蔑視塵埃') + '　' + reqBtn(cnt(BLOOD), mg.blood, '血龍鑽'), btns: [['mg:1', '合成 1', cnt('afk_split_dust') >= mg.split && cnt(BLOOD) >= mg.blood], ['mg:10', '合成 10', cnt('afk_split_dust') >= mg.split * 10 && cnt(BLOOD) >= mg.blood * 10]] }, 'data-dr');
      h += K.rowHtml({ key: 'ls', ico: K.itemIco(LSTONE), name: '次元支配強化石', color: '#fde047', desc: '昇華支配強化石 ' + COST.lstone + ' 顆（武器／防具／飾品都算）→ 次元支配強化石 1（阿納金的號角強化要用）', req: reqBtn(stoneCnt(), COST.lstone, '昇華支配強化石'), btns: [['ls:1', '換 1', stoneCnt() >= COST.lstone], ['ls:10', '換 10', stoneCnt() >= COST.lstone * 10]] }, 'data-dr');
    }
    K.repaint(box, h);
  };
  var render = function (div) {
    if (!div) return; K.css();
    if (!document.getElementById('afk-dimr-css')) { var st = document.createElement('style'); st.id = 'afk-dimr-css'; st.textContent = '#afk-dimr .ax-filter button{cursor:pointer}#afk-dimr .ax-filter button.on{background:#854d0e!important;border-color:#f59e0b!important;color:#fef3c7!important;font-weight:700}#afk-dimr .ax-filter button:not(.on):hover{background:#334155}#afk-dimr .dr-ul{margin:0 0 10px;padding-left:18px}#afk-dimr .dr-ul li{margin:3px 0}#afk-dimr .dr-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:6px}#afk-dimr .dr-cell{display:flex;gap:8px;align-items:flex-start;background:#1e293b;border:1px solid #334155;border-radius:6px;padding:6px 8px;font-size:12.5px;color:#cbd5e1}#afk-dimr .dr-cell.on{border-color:#a78bfa;background:#2e1065}#afk-dimr .dr-cell b{flex:0 0 1.4em;height:1.4em;border-radius:4px;background:#4c1d95;color:#ede9fe;text-align:center;line-height:1.4em}#afk-dimr .dr-cell i{font-style:normal;color:#c4b5fd;font-weight:700;margin-right:4px}'; document.head.appendChild(st); }
    div.innerHTML = '';
    var box = document.createElement('div'); box.className = 'afk-ax'; box.id = 'afk-dimr'; div.appendChild(box); paint(div);
    if (!div.__afkDimrBound) { div.__afkDimrBound = true; div.addEventListener('click', async function (ev) {
      var b = ev.target.closest('[data-dr]'); if (!b || b.disabled || !div.querySelector('#afk-dimr')) return; var k = (b.getAttribute('data-dr') || '').split(':');
      if (k[0] === 'af') { if (W.__afkAffixUp) W.__afkAffixUp.act(k.slice(1)); paint(div); return; }
      if (k[0] === 'tab') VIEW.tab = k[1]; else if (k[0] === 'src') VIEW.src = k[1]; else if (k[0] === 'mk') craft(k[1], k[2]); else if (k[0] === 'en') enhance(k[1]);
      else if (k[0] === 'rs') reroll(k[1], 'set'); else if (k[0] === 'dv') evolveDragon(k[1]); else if (k[0] === 'sy') synth(+k[1]); else if (k[0] === 'mg') mergeSynth(+k[1]); else if (k[0] === 'ls') lstoneSwap(+k[1]); else if (k[0] === 'lib') liberate(); else if (k[0] === 'len') libEnhance(); else if (k[0] === 'horn') hornUp(); else if (k[0] === 'pk') pickStone(k[1]); else if (k[0] === 'rr') await riftRefine(k[1]); else if (k[0] === 'soul') soulMem(); else if (k[0] === 'ph') phantomUp();
      paint(div);
    }); }
  };
  // ── 異化次元結晶：次元裂縫難度的副本頭目 1%（× 隊伍人數，最多 8）（Ping 11-18 19:18）──
  if (typeof W.killMob === 'function') {
    var oKillX = W.killMob;
    W.killMob = function (idx) {
      var m = typeof mapState !== 'undefined' && mapState.mobs ? mapState.mobs[idx] : null, was = !!(m && m._dead);
      var r = oKillX.apply(this, arguments);
      try {
        var p = P(), rift = !!(W.__afkDimRiftOn && W.__afkDimRiftOn());
        if (p && m && !was && m._dead && !m._train && (m._rd || (m._solo && rift)) && (m.boss || m._rdBoss || m._nzBoss)) {
          var pt = Math.min(8, 1 + ((p.allies || []).filter(function (a) { return a && !a._downed; }).length));
          if (Math.random() < 0.01 * pt) { gainItem(XCRY, 1, true, true); sys('<span class="font-bold" style="color:#a5f3fc">🌀 ' + esc(m.n) + ' 留下了異化次元結晶。</span>'); }
        }
      } catch (e) {}
      return r;
    };
    try { (0, eval)('killMob = window.killMob'); } catch (e) {}
  }
  // ── 道具資訊視窗：名稱帶 +N；說明照這一件實際的等級、套裝、遺物絕技寫（Ping 11-18 20:02）──
  // 縫天★（詞綴）：記在那把武器身上，做成次元遺物也保留
  var seamTxt = function (item) {
    if (!item || !item.dimLib) return '';
    var n = item.dimLibEn || 0;
    return '<div style="margin-top:6px;color:#fde047;font-weight:bold">次元支配　縫天' + ('★'.repeat(n) || '（無星）') + '☆'.repeat(5 - n) + '</div>'
      + '<span style="color:#a5f3fc">次元裂縫裡：對裂縫敵人傷害 +30%、雅典娜的祝福（抵銷裂縫傷害懲罰 15%）</span>'
      + (n ? '<br><span style="color:#a5f3fc">縫天★' + n + '：打倒怪物時取回被侵蝕的抗性 ' + (5 * n) + ' 點</span>' : '')
      + '<br><span style="color:' + (n >= 5 ? '#a5f3fc' : '#64748b') + '">縫天★5：侵蝕最低保留 +100</span>';
  };
  var descHook = function () {
    var oD = W.buildItemDescHTML; if (typeof oD === 'function' && !oD.__afkDimD) {
      var f = function (item) {
        var row = rowOf(item), d = item && DB.items[item.id];
        if (descHook.busy || !d) return oD.apply(this, arguments);
        if (!row) { var r1; descHook.busy = true; try { r1 = oD.apply(this, arguments); } finally { descHook.busy = false; } return r1 + seamTxt(item); }
        var full = String(d.d || ''), head = item.dimV ? full : full.split('\n')[0], r;
        d.d = head; descHook.busy = true; try { r = oD.apply(this, arguments); } finally { d.d = full; descHook.busy = false; }
        if (item.dimV) r = String(r).replace(/〔至高的支配〕/g, '〔次元〕');
        if (item.dimV) r += '<div style="margin-top:6px;color:#67e8f9">主題「' + esc(row.ch[0]) + '」' + esc(row.ch[2]) + '</div>';
        var n = lv(item), h = '<div style="margin:6px 0 2px;color:#67e8f9;font-weight:bold">次元遺物　+' + n + '／+5</div>' + fxText(row, item);
        if (item.dimSet && SETK[item.dimSet]) {
          var st = SETK[item.dimSet], f0 = fx(), cN = (f0.setN || {})[st.k] || 0, c9 = (f0.set9 || {})[st.k] || 0, on3 = n >= 3;
          h += '<div style="margin-top:6px;color:#67e8f9">套裝「' + esc(st.n) + '」' + (on3 ? '（身上 ' + cN + ' 件）' : '（+3 才生效）') + '</div>'
            + '<span style="color:' + (cN >= 3 ? '#a5f3fc' : '#64748b') + '">3 件・核心「' + esc(st.core.n) + '」：' + esc(st.core.d) + '</span><br>'
            + '<span style="color:' + (cN >= 6 ? '#a5f3fc' : '#64748b') + '">6 件：' + esc(st.six[0]) + '</span><br>'
            + '<span style="color:' + (c9 >= 9 ? '#a5f3fc' : '#64748b') + '">9 件（都 +5）：' + esc(st.nine[0]) + '</span>';
        }
        h += '<div style="margin-top:6px;color:#94a3b8;font-size:12px">在席琳神殿「次元的鍛造師」強化：異化星塵，+3 另要時光之鏡 1、+5 要 5；+3 的套裝可以用時光之鏡重抽。</div>';
        return r + h + seamTxt(item);
      };
      f.__afkDimD = true; W.buildItemDescHTML = f; try { (0, eval)('buildItemDescHTML = window.buildItemDescHTML'); } catch (e) {}
    }
    var oN = W.getItemFullName; if (typeof oN === 'function' && !oN.__afkDimN) {
      var g = function (item) { var r = oN.apply(this, arguments); try {
        if (item && item.dimV) r = String(r).replace(/至高的支配(【[^】]*】)?/, '<span style="color:#67e8f9">次元</span>');
        else if (item && item.dimLib) r = String(r).replace(/至高的支配/, '<span style="color:#67e8f9">次元支配</span>');
        if (item && rowOf(item)) { var n = lv(item); if (n > 0 && String(r).indexOf('+' + n + '<') < 0) r = r + ' <span style="color:#fde68a">+' + n + '</span>'; }
        if (item && item.dimLib && (item.dimLibEn || 0) > 0) r = r + ' <span style="color:#fde047">縫天' + '★'.repeat(item.dimLibEn) + '</span>';
      } catch (e) {} return r; };
      g.__afkDimN = true; W.getItemFullName = g; try { (0, eval)('getItemFullName = window.getItemFullName'); } catch (e) {}
    }
  };
  descHook(); W.addEventListener('load', function () { setTimeout(descHook, 0); setTimeout(descHook, 3000); });
  K.addNpc('town_sherine', { id: 'npc_afk_dimsmith', n: '次元的鍛造師', title: '次元遺物', type: 'quest', classicHide: true, d: '把遺物丟進裂縫裡重新鍛造的鍛造師。次元遺物的製作、強化、重抽都在這裡。' });
  K.hookNpc('npc_afk_dimsmith', '次元的鍛造師', '次元遺物', render);

  W.__afkDimRelic.libMats = libMats;  W.__afkDimRelic.srcSlot = srcSlot; W.__afkDimRelic.mats = mats; W.__afkDimRelic.craft = craft; W.__afkDimRelic.enhance = enhance; W.__afkDimRelic.reroll = reroll; W.__afkDimRelic.synth = synth; W.__afkDimRelic.evolveDragon = evolveDragon; W.__afkDimRelic.B = B; W.__afkDimRelic.build = build; W.__afkDimRelic.COST = COST; W.__afkDimRelic.liberate = liberate; W.__afkDimRelic.libEnhance = libEnhance; W.__afkDimRelic.hornUp = hornUp; W.__afkDimRelic.libMats = libMats;
  try { console.log('[AFK-dimrelic] 已載入：次元遺物 ' + LIST.length + ' 件'); } catch (e) {}
})();

}catch(e){try{console.error("[pack] afk-dimrelic.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
