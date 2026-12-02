var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* ============================================================================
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
  'use strict';var __pi=__P.e(11169);try{
  var W = window, T = W.AFK_TOGGLES;
  var RD = W.__afkRuneData;
  if (!RD) return;
  var on = function () { return !T || T.enabled('runes'); };
  var S = function () {var __pi=__P.e(11082);try{ return typeof state !== 'undefined' ? state : {}; }finally{__P.x(__pi)}};
  var P = function () {var __pi=__P.e(11083);try{ return (typeof player !== 'undefined' && player && player.cls) ? player : null; }finally{__P.x(__pi)}};
  var KEY = {}; RD.list.forEach(function (r) { KEY[r.ch] = r; });
  var LINE_ARMOR = ['armor', 'helm', 'cloak', 'gloves', 'boots', 'shin', 'tshirt', 'shield'];
  var ARMOR = ['armor', 'shield', 'helm', 'cloak', 'gloves', 'boots', 'shin', 'tshirt'], ACC = ['ring1', 'ring2', 'ring3', 'ring4', 'ear1', 'ear2', 'amulet', 'belt'];
  var runeOf = function (id) { return id ? RD.byId[id] : null; };
  var matchSeq = function (ids, seq) {var __pi=__P.e(11084);try{
    if (ids.length !== seq.length) return false;
    for (var i = 0; i < seq.length; i++) { var r = runeOf(ids[i]); if (!r) return false; if (seq[i] === '職' ? r.cat !== 'class' : r.ch !== seq[i]) return false; }
    return true;
  }finally{__P.x(__pi)}};
  // 一件裝備上成立的符文之語
  var wordsOn = function (socks, where) {var __pi=__P.e(11093);try{
    var out = [], s = socks || [];
    out.st = [];   // 11-12 次元模式：每個符文之語的星數＝組成它的符文裡最低的星
    out.sd = [];   // 11-21：只算「次元 X之符文」的星（一般升星的算 0）——沒開次元模式時用這個
    var lo = function (ids) {var __pi=__P.e(11086);try{ var m = 99; ids.forEach(function (id) {var __pi=__P.e(11085);try{ var r = runeOf(id); m = Math.min(m, r ? (Number(r.star) || 0) : 0); }finally{__P.x(__pi)}}); return m === 99 ? 0 : m; }finally{__P.x(__pi)}};
    var loD = function (ids) {var __pi=__P.e(11088);try{ var m = 99; ids.forEach(function (id) {var __pi=__P.e(11087);try{ var r = runeOf(id); m = Math.min(m, r && r.dim ? (Number(r.star) || 0) : 0); }finally{__P.x(__pi)}}); return m === 99 ? 0 : m; }finally{__P.x(__pi)}};
    if (where === 'weapon') {
      var used = {};
      if (s.length >= 3) RD.WORDS.forEach(function (w) {var __pi=__P.e(11089);try{ if (w.where === 'weapon' && w.seq.length === 3 && matchSeq(s.slice(0, 3), w.seq)) { out.push(w); out.st.push(lo(s.slice(0, 3))); out.sd.push(loD(s.slice(0, 3))); used[0] = used[1] = used[2] = true; } }finally{__P.x(__pi)}});
      [[0, 1], [1, 2]].forEach(function (pr) {var __pi=__P.e(11091);try{
        if (used[pr[0]] && used[pr[1]]) return;
        RD.WORDS.forEach(function (w) {var __pi=__P.e(11090);try{ if (w.where === 'weapon' && w.seq.length === 2 && s.length > pr[1] && matchSeq([s[pr[0]], s[pr[1]]], w.seq)) { out.push(w); out.st.push(lo([s[pr[0]], s[pr[1]]])); out.sd.push(loD([s[pr[0]], s[pr[1]]])); } }finally{__P.x(__pi)}});
      }finally{__P.x(__pi)}});
    } else if (where === 'armor') {
      RD.WORDS.forEach(function (w) {var __pi=__P.e(11092);try{ if (w.where === 'armor' && s.length >= 2 && matchSeq([s[0], s[1]], w.seq)) { out.push(w); out.st.push(lo([s[0], s[1]])); out.sd.push(loD([s[0], s[1]])); } }finally{__P.x(__pi)}});
    }
    return out;
  }finally{__P.x(__pi)}};
  var wordsOf = function (it) {var __pi=__P.e(11094);try{
    var d = it && DB.items[it.id], kd = W.__afkRunes && W.__afkRunes.kindOf ? W.__afkRunes.kindOf(d) : null;
    return kd === 'weapon' || kd === 'armor' ? wordsOn(it.sockets, kd) : [];
  }finally{__P.x(__pi)}};
  // 一個角色身上的符文（每下快取）
  var cache = typeof WeakMap === 'function' ? new WeakMap() : null, ver = 0;
  var bump = function () { ver++; };
  var stateOf = function (a) {var __pi=__P.e(11105);try{
    if (!a || !a.eq || !on()) return { n: {}, w: {}, wk: {}, cls: null, ss: {}, sm: {} };
    var t = S().ticks || 0, c = cache && cache.get(a);
    if (c && c.t === t && c.v === ver) return c;
    var n = {}, w = {}, cls = null, ss = {}, sm = {};
    var add = function (id) {var __pi=__P.e(11095);try{ var r = runeOf(id); if (!r) return; if (r.cat === 'class') { if (!cls) cls = r; return; } var k = r.nk || r.ch, lim = r.unique ? 1 : 2; if ((n[k] || 0) >= lim) return; n[k] = (n[k] || 0) + 1; var st = Number(r.star) || 0; ss[k] = (ss[k] || 0) + st; sm[k] = Math.max(sm[k] || 0, st); }finally{__P.x(__pi)}};   // 傳說符文全身只算 1 顆；ss＝算進去的符文星數合計、sm＝最高星（升星，2026-10-30）
    var dim = !!a.afkRuneDim, wk = {}, STARK = starK(a);   // 次元模式（次元符文石，每個角色各自開）：符文之語每星 +10%（同名取最高）
    var addW = function (list) {var __pi=__P.e(11097);try{ list.forEach(function (x, i) {var __pi=__P.e(11096);try{ w[x.id] = Math.min(2, (w[x.id] || 0) + 1); var stv = dim ? ((list.st && list.st[i]) || 0) : ((list.sd && list.sd[i]) || 0); if (stv) wk[x.id] = Math.max(wk[x.id] || 1, 1 + STARK * Math.min(STARMAX, stv)); }finally{__P.x(__pi)}}); }finally{__P.x(__pi)}};
    var wp = a.eq.wpn; if (wp && Array.isArray(wp.sockets)) { wp.sockets.forEach(add); addW(wordsOn(wp.sockets, 'weapon')); }
    ARMOR.forEach(function (k) {var __pi=__P.e(11098);try{ var it = a.eq[k]; if (it && Array.isArray(it.sockets)) { it.sockets.forEach(add); addW(wordsOn(it.sockets, 'armor')); } }finally{__P.x(__pi)}});
    ACC.forEach(function (k) {var __pi=__P.e(11099);try{ var it = a.eq[k]; if (it && Array.isArray(it.sockets)) it.sockets.forEach(add); }finally{__P.x(__pi)}});
    // 三符文連線（防具、飾品）：依固定順序把孔排成一列，連續三孔照順序就成立；同名連線全身算一次
    var line = function (slots) {var __pi=__P.e(11101);try{ var out = []; slots.forEach(function (k) {var __pi=__P.e(11100);try{ var it = a.eq[k]; if (it && Array.isArray(it.sockets)) it.sockets.forEach(function (x) { out.push(x || null); }); }finally{__P.x(__pi)}}); return out; }finally{__P.x(__pi)}};
    [['armorline', line(LINE_ARMOR)], ['accline', line(ACC)]].forEach(function (pr) {var __pi=__P.e(11104);try{
      var arr = pr[1]; if (arr.length < 3) return;
      RD.WORDS.forEach(function (wd) {var __pi=__P.e(11103);try{ if (wd.where !== pr[0] || w[wd.id]) return; for (var i = 0; i + 3 <= arr.length; i++) if (matchSeq(arr.slice(i, i + 3), wd.seq)) { w[wd.id] = 1; { var m3 = 99; arr.slice(i, i + 3).forEach(function (id) {var __pi=__P.e(11102);try{ var r = runeOf(id); m3 = Math.min(m3, r && (dim || r.dim) ? (Number(r.star) || 0) : 0); }finally{__P.x(__pi)}}); if (m3 > 0 && m3 < 99) wk[wd.id] = 1 + STARK * Math.min(STARMAX, m3); } break; } }finally{__P.x(__pi)}});
    }finally{__P.x(__pi)}});
    c = { t: t, v: ver, n: n, w: w, wk: wk, cls: cls, ss: ss, sm: sm };
    if (cache) cache.set(a, c);
    return c;
  }finally{__P.x(__pi)}};
  // 12-01 Ping：跨件符文之語要看得到——哪幾件裝備組成了哪個連線
  var SLOT_N = { armor: '盔甲', helm: '頭盔', cloak: '斗篷', gloves: '手套', boots: '長靴', shin: '脛甲', tshirt: 'T恤', shield: '盾（臂甲）',
    ring1: '戒指 1', ring2: '戒指 2', ring3: '戒指 3', ring4: '戒指 4', ear1: '耳環 1', ear2: '耳環 2', amulet: '項鍊', belt: '腰帶' };
  var lineWords = function (a) {var __pi=__P.e(11109);try{
    var out = []; if (!a || !a.eq || !on()) return out;
    [['armorline', LINE_ARMOR], ['accline', ACC]].forEach(function (pr) {var __pi=__P.e(11108);try{
      var arr = [], own = [];
      pr[1].forEach(function (k) {var __pi=__P.e(11106);try{ var it = a.eq[k]; if (it && Array.isArray(it.sockets)) it.sockets.forEach(function (x) { arr.push(x || null); own.push(k); }); }finally{__P.x(__pi)}});
      RD.WORDS.forEach(function (wd) {var __pi=__P.e(11107);try{
        if (wd.where !== pr[0]) return;
        for (var i = 0; i + 3 <= arr.length; i++) if (matchSeq(arr.slice(i, i + 3), wd.seq)) {
          var sl = []; own.slice(i, i + 3).forEach(function (k) { if (sl.indexOf(k) < 0) sl.push(k); });
          out.push({ w: wd, slots: sl, names: sl.map(function (k) { return SLOT_N[k] || k; }) }); break;
        }
      }finally{__P.x(__pi)}});
    }finally{__P.x(__pi)}});
    return out;
  }finally{__P.x(__pi)}};
  var N = function (a, ch) { return stateOf(a).n[ch] || 0; };
  var Wd = function (a, id) { return stateOf(a).w[id] || 0; };
  var STARK = 0.10, STARMAX = 3;   // 每星 +10%；★4、★5 還沒開放
  // Ping 11-21 11:57：次元符文之語升級 ★1／★2／★3 → 每星 +13%／+16%／+20%（每個角色各自、永久）
  var DIM_LV_K = [0.10, 0.13, 0.16, 0.20];
  function starK(a) {var __pi=__P.e(11110);try{ var d = a && a.afkRuneDim, lv = d ? Math.max(0, Math.min(3, Number(d.lv) || 0)) : 0; return DIM_LV_K[lv]; }finally{__P.x(__pi)}}
  var WK = function (a, id) { return stateOf(a).wk[id] || 1; };   // 符文之語的星級倍數（沒開次元模式＝1）
  var WM = function (a, id, m) {var __pi=__P.e(11111);try{ return Math.min(2, 1 + (m - 1) * WK(a, id)); }finally{__P.x(__pi)}};   // 倍率類：增加的部分照比例放大，最多 ×2
  var WL = function (a, id, m) {var __pi=__P.e(11112);try{ return Math.max(0, 1 - (1 - m) * WK(a, id)); }finally{__P.x(__pi)}};   // 減少類倍率（×0.95 這種）
  var SS = function (a, ch) { return stateOf(a).ss[ch] || 0; };   // 星數合計（每顆各算自己的星）
  var SM = function (a, ch) { return stateOf(a).sm[ch] || 0; };   // 最高星（只算一顆的效果用）
  var BY = function (arr, a, ch) { return arr[Math.min(3, SM(a, ch))]; };
  var inRift = function () {var __pi=__P.e(11113);try{ return !!(W.__afkRift2 && W.__afkRift2.rule && W.__afkRift2.rule()); }finally{__P.x(__pi)}};
  var floor = Math.floor;

  // ── 減傷 ──
  (W.__afkTakenMods = W.__afkTakenMods || []).push(function (ent, mob, kind) {var __pi=__P.e(11114);try{
    if (!ent || !ent.eq) return 1;
    var m = 1;
    var vj = 0.04 * Wd(ent, 'vajra') * WK(ent, 'vajra');
    if (kind === 'magic') { m *= 1 - 0.06 * N(ent, '罩') - 0.03 * SS(ent, '罩') - 0.03 * Wd(ent, 'bulwark') * WK(ent, 'bulwark') - vj; m *= 1 - 0.08 * N(ent, '淨') - 0.03 * SS(ent, '淨') - 0.05 * Wd(ent, 'pure') * WK(ent, 'pure'); }   // 2026-10-31：金剛在魔法只算一次（原本扣兩次）
    else m *= 1 - 0.06 * N(ent, '盾') - 0.03 * SS(ent, '盾') - 0.03 * Wd(ent, 'bulwark') * WK(ent, 'bulwark') - vj;
    if (Wd(ent, 'soulreturn')) m *= WL(ent, 'soulreturn', 0.95);
    if (N(ent, '冥')) m *= 1 - (0.05 + 0.01 * SM(ent, '冥'));
    if (Wd(ent, 'grace')) m *= WL(ent, 'grace', 0.95);
    return Math.max(0.05, m);
  }finally{__P.x(__pi)}});
  // 真實傷害（時空裂痕暴走／崩塌、最終頭目的百分比傷害…）由各處呼叫
  W.__afkTrueCut = function (ent, dmg) {var __pi=__P.e(11115);try{ if (!ent || !ent.eq || !(dmg > 0)) return dmg; var m = 1 - 0.10 * N(ent, '骸') - 0.03 * SS(ent, '骸') - 0.05 * Wd(ent, 'pure') * WK(ent, 'pure') - 0.08 * Wd(ent, 'adamant') * WK(ent, 'adamant'); return Math.max(1, floor(dmg * Math.max(0.5, m))); }finally{__P.x(__pi)}};
  W.__afkRuneImmune = function (t, k) {var __pi=__P.e(11116);try{ if (!t || !t.eq) return false; if (k === 'pot') return N(t, '逆') > 0; if (k === 'heal') return Wd(t, 'uncurse') > 0; return false; }finally{__P.x(__pi)}};
  W.__afkRuneHalfHeal = function (t) {var __pi=__P.e(11117);try{ return Math.min(1, (Wd(t, 'sanct') > 0 ? Math.min(1, 0.5 + 0.25 * WK(t, 'sanct')) : 0.5) + 0.05 * SS(t, '逆')); }finally{__P.x(__pi)}};   // 逆每顆星：減少治療的效果再 −5%

  // ── 寵物 ──
  W.__afkPetInheritRate = function (r0) {var __pi=__P.e(11118);try{ var p = P(); return r0 + 0.10 * (p ? N(p, '契') : 0) + 0.03 * (p ? SS(p, '契') : 0) + 0.05 * (p ? Wd(p, 'menagerie') * WK(p, 'menagerie') : 0); }finally{__P.x(__pi)}};
  if (typeof W.petDerive === 'function') {
    var oDerive = W.petDerive;
    W.petDerive = function () {var __pi=__P.e(11120);try{
      var d = oDerive.apply(this, arguments);
      try {
        var p = P(), k = p ? 0.15 * N(p, '鬃') + 0.03 * SS(p, '鬃') + 0.15 * Wd(p, 'menagerie') * WK(p, 'menagerie') : 0;
        if (k > 0 && d) { d.dice = Math.max(1, Math.round((Number(d.dice) || 1) * (1 + k))); var s = d._afkInherit || {}; ['hit', 'flat', 'skillFlat', 'dr', 'er', 'mr'].forEach(function (f) {var __pi=__P.e(11119);try{ var own = (Number(d[f]) || 0) - (Number(s[f === 'flat' ? 'dmg' : f === 'skillFlat' ? 'mdmg' : f]) || 0); d[f] = (Number(d[f]) || 0) + floor(own * k); }finally{__P.x(__pi)}}); }
      } catch (e) {}
      return d;
    }finally{__P.x(__pi)}};
  }

  // 鬃／百獸：寵物 HP 上限也 +15%（2026-10-31：原本只加命中、傷害、減傷、迴避、魔防；基本攻擊骰在上面一起加）
  if (typeof W.petMhpEff === 'function') {
    var oPetHp = W.petMhpEff;
    W.petMhpEff = function (pt) {var __pi=__P.e(11121);try{
      var v = oPetHp.apply(this, arguments);
      try { var p = P(), k = p ? 0.15 * N(p, '鬃') + 0.03 * SS(p, '鬃') + 0.15 * Wd(p, 'menagerie') * WK(p, 'menagerie') : 0; if (k > 0) v = Math.floor(v * (1 + k)); } catch (e) {}
      return v;
    }finally{__P.x(__pi)}};
    try { (0, eval)('petMhpEff = window.petMhpEff'); } catch (e) {}
  }

  // ── 套裝 ──
  W.__afkRuneSetCut = function (p) { return N(p, '魂') > 0 ? 1 : 0; };
  if (typeof W.recomputeStats === 'function') {
    var oRe = W.recomputeStats;
    W.recomputeStats = function () {var __pi=__P.e(11126);try{
      bump();
      var r = oRe.apply(this, arguments);
      try {
        var p = P(); if (!p) return r;
        var fx = p._sdreamFx; if (!fx) return r;
        var boost = BY([0.2, 0.25, 0.30, 0.40], p, '夢') * Math.min(1, N(p, '夢')) + 0.1 * Math.min(1, Wd(p, 'nightmare')) * WK(p, 'nightmare') + 0.15 * Math.min(1, Wd(p, 'eternal')) * WK(p, 'eternal');
        if (boost > 0) {
          Object.keys(fx.out).forEach(function (k) {var __pi=__P.e(11122);try{ fx.out[k] = 1 + (fx.out[k] - 1) * (1 + boost); }finally{__P.x(__pi)}});
          fx.taken = 1 - (1 - fx.taken) * (1 + boost);
          fx.leech = fx.leech * (1 + boost);
        }
        var lm = 1; if (N(p, '冥')) lm *= BY([1.5, 1.6, 1.7, 2.0], p, '冥'); if (Wd(p, 'pact')) lm *= WM(p, 'pact', 1.3); if (Wd(p, 'soulreturn')) lm *= WM(p, 'soulreturn', 1.3); if (Wd(p, 'grace')) lm *= 2;   // 2026-10-31：席琳的眷顧照設計「吸血 ×2」疊乘（原本取 max，跟冥 ★3 不疊）
        fx.leech *= lm;
        // 魘：夢域套裝的能力加成（固定數值）×1.5
        if (N(p, '魘') && W.__afkSherineDream) {
          var SD = W.__afkSherineDream, tiers = SD.dreamTiers(p), d = p.d, ym = BY([0.5, 0.6, 0.7, 0.8], p, '魘');
          Object.keys(tiers).forEach(function (g) {var __pi=__P.e(11125);try{ (tiers[g] || []).forEach(function (t) {var __pi=__P.e(11124);try{ var e = SD.DREAM[g] && SD.DREAM[g][t]; if (e && e.s) Object.keys(e.s).forEach(function (k) {var __pi=__P.e(11123);try{ d[k] = (Number(d[k]) || 0) + e.s[k] * ym; }finally{__P.x(__pi)}}); }finally{__P.x(__pi)}}); }finally{__P.x(__pi)}});
        }
      } catch (e) { console.warn('[AFK-runefx] recompute', e); }
      return r;
    }finally{__P.x(__pi)}};
  }

  // ── 攻擊 ──
  var DRAGON = /安塔瑞斯|法利昂|巴拉卡斯|林德拜爾/;
  var C = W.AFK_CARD_COMBAT, extra = false, poCd = new WeakMap(), PO_CD = 30;
  if (C && typeof C.damage === 'function') {
    var oDmg = C.damage;
    C.damage = function (actor, target, amount, opt) {var __pi=__P.e(11128);try{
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
        var bal = RD.BAL || {}; Object.keys(bal).forEach(function (k) {var __pi=__P.e(11127);try{ var c = N(actor, k); if (c && bal[k]) mult *= Math.max(0, 1 + bal[k] / 100 * c); }finally{__P.x(__pi)}});   // 平衡點數：每點 ±1%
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
    }finally{__P.x(__pi)}};
  }
  // 濺射 A／B／C（afk-caps 的 W.__afkSplashRule）
  W.__afkSplashRule = function (actor, rc, base) {var __pi=__P.e(11129);try{
    var b = base(actor, rc);
    if (rc >= 80) { if (b && Wd(actor, 'skyfall')) b.keep = true; return b; }
    if (Wd(actor, 'shatter')) return { pct: Math.min(1, 0.35 * WK(actor, 'shatter')), keep: false };
    if (N(actor, '濺')) return { pct: BY([0.20, 0.25, 0.30, 0.35], actor, '濺'), keep: false, deduct: SM(actor, '濺') >= 3 ? 0.5 : 1 };
    return b;
  }finally{__P.x(__pi)}};
  // 冥河：擊殺時回復 3% 最大 HP（全隊有這個符文之語的人）
  if (typeof W.killMob === 'function') {
    var oKill = W.killMob;
    W.killMob = function (idx) {var __pi=__P.e(11131);try{
      var p = P(), m = mapState.mobs ? mapState.mobs[idx] : null, alive = !!(m && !m._dead);
      var g0 = p ? Number(p.gold) || 0 : 0, rift = inRift();
      var r = oKill.apply(this, arguments);
      try {
        if (alive && m && m._dead && p) {
          [p].concat(GiranPartyView.combatAllies(p)).forEach(function (a) {var __pi=__P.e(11130);try{ if (a && Wd(a, 'styx')) { var sx = 0.03 * WK(a, 'styx'); if (a === p) p.hp = Math.min(p.mhp, p.hp + floor(p.mhp * sx)); else if (!a._downed) a.curHp = Math.min(a.mhp, (a.curHp || 0) + floor(a.mhp * sx)); } }finally{__P.x(__pi)}});
          if (!rift) { var gk = 0.25 * N(p, '豐') + 0.05 * SS(p, '豐') + 0.10 * Wd(p, 'harvest') * WK(p, 'harvest'); var dg = (Number(p.gold) || 0) - g0; if (gk && dg > 0) p.gold += floor(dg * gk); }
        }
      } catch (e) {}
      return r;
    }finally{__P.x(__pi)}};
  }
  if (typeof W.__afkTtmiExpMult === 'function') {
    var oExp = W.__afkTtmiExpMult;
    W.__afkTtmiExpMult = function (p) {var __pi=__P.e(11132);try{ var v = oExp.apply(this, arguments); try { if (p && !inRift()) v *= 1 + 0.10 * N(p, '豐') + 0.05 * SS(p, '豐') + 0.10 * Wd(p, 'gleaner') * WK(p, 'gleaner'); } catch (e) {} return v; }finally{__P.x(__pi)}};
  }
  // 掉落：擊殺期間拿到的材料／遺物，依符文多給（期望值 +15%／+25%；時空裂痕裡不算）
  var DREAM_MATS = { afk_dream_dust: 1, afk_reverie_incense: 1, afk_dres_shard: 1, rem_soul: 1 };
  var isMat = function (d, id) {var __pi=__P.e(11133);try{ return d && !d.relic && (d.type === 'etc' || d.type === 'mat' || /^mat_/.test(id)) && !RD.byId[id] && !d.eff; }finally{__P.x(__pi)}};
  if (typeof W.gainItem === 'function') {
    var oGain = W.gainItem, depth = 0;
    W.gainItem = function (id, qty) {var __pi=__P.e(11134);try{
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
    }finally{__P.x(__pi)}};
  }
  // ── 藥水（玩家自己喝的治癒藥水）──
  var HEAL_POT = function (id) {var __pi=__P.e(11135);try{ return !!id && (id.indexOf('potion_heal') >= 0 || id === 'potion_strong' || id === 'potion_ult'); }finally{__P.x(__pi)}};
  if (typeof W.useItem === 'function') {
    var oUse = W.useItem;
    W.useItem = function (u) {var __pi=__P.e(11136);try{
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
    }finally{__P.x(__pi)}};
  }
  // ── 職業符文（2026-10-30 21:46）：指定技能（傷害格／冷卻格，記在 p.afkRuneSkill）──
  //   增益技能：到期就自動重放（常駐），MP 照扣（★1 −30%、★2 −60%、★3 不扣，而且也套用到全部傭兵）
  //   攻擊技能：每 8 秒自動施放一次（★1 7 秒、★2 6 秒、★3 5 秒＋傷害 +20%），MP 照扣、不吃掉自動攻擊技能的冷卻
  //   職業不符（例：騎士的「誓」鑲在法師身上）沒有效果。傭兵也會用（2026-10-30 22:21，見 allyClassTick）。
  var classRune = function (p) {var __pi=__P.e(11137);try{ var c = stateOf(p).cls; return c && c.cls === p.cls ? c : null; }finally{__P.x(__pi)}};
  var skillsOf = function (p) {var __pi=__P.e(11138);try{ var r = p.afkRuneSkill; if (!r || typeof r !== 'object') r = p.afkRuneSkill = { main: '', cd: '' }; return r; }finally{__P.x(__pi)}};
  var cast = null, CLS_IV = [80, 70, 60, 50];
  var support = function (sk) {var __pi=__P.e(11139);try{ try { return typeof isSupportSkill === 'function' ? !!isSupportSkill(sk) : sk.type === 'buff'; } catch (e) { return false; } }finally{__P.x(__pi)}};
  var inTown = function () {var __pi=__P.e(11140);try{ var m = (typeof mapState !== 'undefined' && mapState.current) || ''; return /^town_/.test(m); }finally{__P.x(__pi)}};
  var castAs = function (p, skId, star) {var __pi=__P.e(11141);try{
    var snap = p.cds && p.cds.atkSk !== undefined ? p.cds.atkSk : undefined, r = false;
    cast = { actor: p, sk: skId, star: star };
    // 11-20 玩家回報：自動攻擊技能（例：屠宰者）的施法間隔幾乎一直在跑，職業符文到點時被 atkSk 擋下＝指定技能（例：驚悚死神）放不出來。
    //   符文施放本來就不吃也不佔自動攻擊技能的冷卻 → 施放當下暫時歸零，放完還原。
    if (snap !== undefined && p.cds) p.cds.atkSk = 0;
    try { r = (typeof castSkill === 'function') ? castSkill(skId) : false; }
    finally { cast = null; if (snap !== undefined && p.cds) p.cds.atkSk = snap; }
    return r;
  }finally{__P.x(__pi)}};
  var classTick = function () {var __pi=__P.e(11143);try{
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
      if (star >= 3 && t % 10 === 0 && (p.buffs || {})[skId] > 0) GiranPartyView.combatAllies(p).forEach(function (a) {var __pi=__P.e(11142);try{ if (!a || a._downed) return; a.buffs = a.buffs || {}; var had = (a.buffs[skId] || 0) > 0; a.buffs[skId] = Math.max(a.buffs[skId] || 0, p.buffs[skId]); if (!had) try { if (typeof _allyLevelRecompute === 'function') _allyLevelRecompute(a); } catch (e) {} }finally{__P.x(__pi)}});
      return;
    }
    if (inTown() || !(typeof getTarget === 'function' && getTarget())) return;
    if (!p._afkClsAt) p._afkClsAt = t;
    if (t - p._afkClsAt < CLS_IV[Math.min(3, star)]) return;
    if (castAs(p, skId, star) !== false) p._afkClsAt = t;   // 沒放出去（目標已有同狀態、MP 不足…）下一輪再試，不白等一整個間隔
  }finally{__P.x(__pi)}};
  // 傭兵的職業符文（玩家 2026-10-30 22:21）：傭兵自己存檔裡指定的技能（他那一格在佐爾頓設定的 afkRuneSkill）
  //   增益：到期自動重放（MP 照扣，★1 −30%、★2 −60%、★3 不扣）；攻擊：每 8／7／6／5 秒自動施放（MP 照扣）
  var allyClassTick = function () {var __pi=__P.e(11145);try{
    var p = P(); if (!p || p.dead) return;
    var t = S().ticks || 0;
    GiranPartyView.combatAllies(p).forEach(function (a) {var __pi=__P.e(11144);try{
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
    }finally{__P.x(__pi)}});
  }finally{__P.x(__pi)}};
  // 指定技能（傷害格）不論怎麼放（手動、自動攻擊技能、職業符文自動施放）都吃專精／王道／極意／職業符文 ★3（2026-10-31：原本只有職業符文自動施放才吃）
  var designated = function (a, skId) {var __pi=__P.e(11146);try{ var sel = a === P() ? skillsOf(a) : (a.afkRuneSkill || {}); return !!(skId && sel.main === skId); }finally{__P.x(__pi)}};
  var starOf = function (a) {var __pi=__P.e(11147);try{ var c = classRune(a); return c ? Number(c.star) || 0 : 0; }finally{__P.x(__pi)}};
  ['castSkill', 'manualCast'].forEach(function (fn) {var __pi=__P.e(11149);try{
    var o = W[fn]; if (typeof o !== 'function') return;
    W[fn] = function (skId) {var __pi=__P.e(11148);try{
      var p = P(); if (cast || !p || !designated(p, skId)) return o.apply(this, arguments);
      cast = { actor: p, sk: skId, star: starOf(p) };
      try { return o.apply(this, arguments); } finally { cast = null; }
    }finally{__P.x(__pi)}};
    try { (0, eval)(fn + ' = window.' + fn); } catch (e) {}
  }finally{__P.x(__pi)}});
  ['allyCastPhysicalSkill', 'allyCastMagic'].forEach(function (fn) {var __pi=__P.e(11151);try{
    var o = W[fn]; if (typeof o !== 'function') return;
    W[fn] = function (a, sk) {var __pi=__P.e(11150);try{
      var id = null; try { if (a && sk && a.afkRuneSkill && a.afkRuneSkill.main && DB.skills[a.afkRuneSkill.main] === sk) id = a.afkRuneSkill.main; } catch (e) {}
      if (cast || !id) return o.apply(this, arguments);
      cast = { actor: a, sk: id, star: starOf(a) };
      try { return o.apply(this, arguments); } finally { cast = null; }
    }finally{__P.x(__pi)}};
    try { (0, eval)(fn + ' = window.' + fn); } catch (e) {}
  }finally{__P.x(__pi)}});
  // 覺醒：指定技能（冷卻格）施放後冷卻 −30%
  var awakenAfter = function (skId) {var __pi=__P.e(11152);try{
    var p = P(); if (!p || !Wd(p, 'awaken')) return;
    var sel = skillsOf(p); if (!sel.cd || sel.cd !== skId) return;
    if (p.manualCd && p.manualCd[skId] > 0) p.manualCd[skId] = Math.ceil(p.manualCd[skId] * 0.7);
    try { var auto = document.getElementById('sel-atk-skill'); if (auto && auto.value === skId && p.cds && p.cds.atkSk > 0) p.cds.atkSk = Math.ceil(p.cds.atkSk * 0.7); } catch (e) {}
  }finally{__P.x(__pi)}};
  ['castSkill', 'manualCast'].forEach(function (fn) {var __pi=__P.e(11154);try{
    var o = W[fn]; if (typeof o !== 'function') return;
    W[fn] = function (skId) {var __pi=__P.e(11153);try{ var r = o.apply(this, arguments); try { if (r !== false) awakenAfter(skId); } catch (e) {} return r; }finally{__P.x(__pi)}};
  }finally{__P.x(__pi)}});
  if (typeof W.tick === 'function') {
    var oTickC = W.tick;
    W.tick = function () {var __pi=__P.e(11155);try{ var t0 = S().ticks, r = oTickC.apply(this, arguments); if (S().ticks !== t0 && !S().ff) { try { classTick(); } catch (e) {} try { allyClassTick(); } catch (e) {} } return r; }finally{__P.x(__pi)}};
  }

  // ── 牙（寵物多學技能）、牙的星數與獸王（觸發率）、同心（寵物受到的傷害 −30%）──
  var PET_POOL = null;
  var petPool = function () {var __pi=__P.e(11158);try{
    if (PET_POOL) return PET_POOL; PET_POOL = [];
    try { Object.keys(PET_BOOK).forEach(function (f) {var __pi=__P.e(11157);try{ (PET_BOOK[f].sk || []).forEach(function (sk) {var __pi=__P.e(11156);try{ if (sk && sk.kind === 'magic' && (sk.d || sk.dmg)) PET_POOL.push({ form: f, sk: sk }); }finally{__P.x(__pi)}}); }finally{__P.x(__pi)}}); } catch (e) {}
    return PET_POOL;
  }finally{__P.x(__pi)}};
  var hash = function (str) {var __pi=__P.e(11159);try{ var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }finally{__P.x(__pi)}};
  var extraSkills = function (pet, n) {var __pi=__P.e(11160);try{
    var pool = petPool().filter(function (x) { return x.form !== pet.form; }); if (!pool.length || n <= 0) return [];
    var out = [], h = hash(String(pet.uid || pet.form));
    for (var i = 0; i < n && i < pool.length; i++) { var k = (h + i * 7919) % pool.length; if (out.indexOf(pool[k].sk) >= 0) k = (k + 1) % pool.length; out.push(pool[k].sk); }
    return out;
  }finally{__P.x(__pi)}};
  if (typeof W.petCastSkill === 'function') {
    var oPCS = W.petCastSkill;
    var petCast = function (pet, d, target) {var __pi=__P.e(11161);try{
      var p = P(), n = p ? N(p, '牙') : 0, def = (typeof PET_BOOK !== 'undefined') ? PET_BOOK[pet.form] : null;
      if (!n || !def || !Array.isArray(def.sk)) return oPCS.apply(this, arguments);
      var orig = def.sk; def.sk = orig.concat(extraSkills(pet, n));
      try { return oPCS.apply(this, arguments); } finally { def.sk = orig; }
    }finally{__P.x(__pi)}};
    W.petCastSkill = function (pet, d, target) {var __pi=__P.e(11162);try{
      var r = petCast.apply(this, arguments);
      try {
        var p = P(), more = p ? 0.03 * SS(p, '牙') + 0.30 * Math.min(1, Wd(p, 'beastking')) * WK(p, 'beastking') : 0;
        if (r && more > 0 && Math.random() < more && target && target.curHp > 0) petCast.apply(this, arguments);
      } catch (e) {}
      return r;
    }finally{__P.x(__pi)}};
    try { petCastSkill = W.petCastSkill; } catch (e) {}
  }
  ['enemyAttackPet', 'applyMobMagicToPet'].forEach(function (fn) {var __pi=__P.e(11164);try{
    var o = W[fn]; if (typeof o !== 'function') return;
    W[fn] = function () {var __pi=__P.e(11163);try{
      var p = P(), pet = arguments[fn === 'enemyAttackPet' ? 1 : 2], h0 = pet ? Number(pet.hp) || 0 : 0;
      var r = o.apply(this, arguments);
      try { if (pet && p && Wd(p, 'bond') && pet.hp > 0 && pet.hp < h0) pet.hp += Math.floor((h0 - pet.hp) * Math.min(1, 0.3 * WK(p, 'bond'))); } catch (e) {}
      return r;
    }finally{__P.x(__pi)}};
  }finally{__P.x(__pi)}});

  // 能力的狀態：列出全身成立的符文之語（單件、跨件都列）
  var escH = function (s) {var __pi=__P.e(11166);try{ return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {var __pi=__P.e(11165);try{ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }finally{__P.x(__pi)}}); }finally{__P.x(__pi)}};
  var wordById = {}; RD.WORDS.forEach(function (x) { wordById[x.id] = x; });
  if (typeof W.renderStatusEffects === 'function') {
    var oRSE = W.renderStatusEffects;
    W.renderStatusEffects = function () {var __pi=__P.e(11168);try{
      var r = oRSE.apply(this, arguments);
      try {
        if (S().ff) return r;
        var p = P(), el = W.__afkBuffTextTarget || document.getElementById('dt-buffs');
        if (!p || !el || !on()) return r;
        var old = el.querySelector('.afk-rw-status'); if (old) old.remove();
        var st = stateOf(p), ids = Object.keys(st.w || {}).filter(function (id) { return wordById[id]; });
        if (!ids.length) return r;
        var cross = {}; lineWords(p).forEach(function (x) { cross[x.w.id] = x.names.join('→'); });
        var rows = ids.map(function (id) {var __pi=__P.e(11167);try{
          var wd = wordById[id], n = st.w[id];
          return '<div><span class="text-amber-300 font-bold">「' + escH(wd.n) + '」</span>' + (n > 1 ? '<span class="text-amber-200">×' + n + '</span>' : '')
            + (cross[id] ? '<span class="text-slate-400">（跨件：' + escH(cross[id]) + '）</span>' : '')
            + ' <span class="text-slate-300 text-xs">' + escH(wd.d) + '</span></div>';
        }finally{__P.x(__pi)}}).join('');
        var box = document.createElement('div'); box.className = 'mt-2 border-t border-slate-700 pt-1 afk-rw-status';
        box.innerHTML = '<div class="font-bold text-violet-300">符文之語</div>' + rows;
        el.appendChild(box);
      } catch (e) {}
      return r;
    }finally{__P.x(__pi)}};
    try { (0, eval)('renderStatusEffects = window.renderStatusEffects'); } catch (e) {}
  }
  W.__afkRuneFx = { lineWords: lineWords, SLOT_N: SLOT_N, WK: WK, STARK: STARK, DIM_LV_K: DIM_LV_K, starK: starK, bump: bump, stateOf: stateOf, wordsOf: wordsOf, wordsOn: wordsOn, N: N, Wd: Wd, SS: SS, SM: SM, classRune: classRune, skillsOf: skillsOf, classTick: classTick, allyClassTick: allyClassTick, extraSkills: extraSkills, castAs: castAs };
}finally{__P.x(__pi)}})();
