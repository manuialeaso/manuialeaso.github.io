var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* ============================================================================
 * afk-affixup.js — 次元遺物的詞綴解放與提升（Ping 2026-11-30 01:35～02:23 定案）
 *
 *   對象：次元遺物（做成次元遺物的那一件），有第二詞綴的可以解放、提升第二詞綴；有第三詞綴的可以解放、提升第三詞綴。
 *   階段：未解放 → 已解放（+0）→ +5 → +10 → 昇華支配 → 昇華支配 +5。
 *         詞綴繼承的特效改用原遺物在那個階段的版本（afk-relicplus 的 ~uXY）；新機制也跟著升到第二～四階。
 *   解放：第二詞綴＝破碎詞綴的精華 ×100；第三詞綴＝詞綴期望精華 ×100。
 *   第二詞綴提升（倍數 1／2／3／5）：同部位、次元強化 +0 的次元遺物 ×倍數、六種時空材料各 50×倍數、
 *         八職業的不屈的命運各 5×倍數、聚合的蔑視塵埃 100×倍數、異化次元結晶 100×倍數、血龍鑽 100 萬／200 萬／300 萬／400 萬。
 *   第三詞綴提升：每種次元符文 ★3 各 1 顆＋破碎詞綴與詞綴期望各 10／100／300／500。
 *   材料：破碎詞綴的精華（扭亂時空每次擊殺 0.1%）、詞綴期望精華（GD之子的期待每隻頭目 0.1%）；
 *         各 1,000 個在次元的鍛造師換 1 個破碎詞綴／詞綴期望。
 *   另外（同一批）：次元獵殺證明改在時光屋掉（每次擊殺 1%，扭亂時空不再掉）。
 *   經典模式沒有。
 * ========================================================================== */
(function () {
  'use strict';var __pi=__P.e(16508);try{
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'affixup', name: '詞綴解放與提升', group: '遊戲內容', desc: '次元遺物的第二、第三詞綴可以解放，再提升到 +5、+10、昇華支配、昇華支配 +5（次元的鍛造師）' });
  if (T && !T.enabled('affixup')) return;
  if (typeof DB === 'undefined' || !DB.items) return;
  var P = function () {var __pi=__P.e(16464);try{ return (typeof player !== 'undefined' && player && player.cls) ? player : null; }finally{__P.x(__pi)}};
  var S = function () {var __pi=__P.e(16465);try{ return (typeof state !== 'undefined' && state) ? state : {}; }finally{__P.x(__pi)}};
  var esc = function (x) {var __pi=__P.e(16467);try{ return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) {var __pi=__P.e(16466);try{ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }finally{__P.x(__pi)}}); }finally{__P.x(__pi)}};
  var sys = function (h) {var __pi=__P.e(16468);try{ try { if (typeof logSys === 'function') logSys(h); } catch (e) {} }finally{__P.x(__pi)}};
  var cnt = function (id) {var __pi=__P.e(16469);try{ try { return typeof questCountId === 'function' ? questCountId(id) : 0; } catch (e) { return 0; } }finally{__P.x(__pi)}};
  var take = function (id, n) {var __pi=__P.e(16470);try{ try { questConsumeId(id, n); return true; } catch (e) { return false; } }finally{__P.x(__pi)}};
  var classic = function () {var __pi=__P.e(16471);try{ var p = P(); return !!(p && p.classicMode); }finally{__P.x(__pi)}};

  // ── 道具 ──
  var SHARD_ESS = 'afk_affix_shard_ess', HOPE_ESS = 'afk_affix_hope_ess', SHARD = 'afk_affix_shard', HOPE = 'afk_affix_hope';
  var PROOF = 'dimensional_hunt_proof', BLOOD = 'afk_blood_dia', MERGE = 'afk_merge_dust', XCRY = 'afk_dim_xcrystal';
  var TS_MATS = ['afk_ts_contempt_earth', 'afk_ts_contempt_water', 'afk_ts_contempt_wind', 'afk_ts_contempt_fire', 'afk_ts_dark_stardust', 'afk_ts_dream_dust'];
  var FATES = ['royal', 'knight', 'elf', 'mage', 'dark', 'dragon', 'illusion', 'warrior'].map(function (c) { return 'afk_fate_' + c; });
  var imgOf = function (id, alt) {var __pi=__P.e(16472);try{ var d = DB.items[id]; return (d && d.img) || alt || 'assets/icons/items/靈魂之球.png'; }finally{__P.x(__pi)}};
  var add = function (id, def) {var __pi=__P.e(16473);try{ if (!DB.items[id]) DB.items[id] = Object.assign({ type: 'etc', p: 0, weight: 0, gachaWeight: 0, noUse: true, noSell: true }, def); }finally{__P.x(__pi)}};
  add(SHARD_ESS, { n: '破碎詞綴的精華', c: 'text-violet-300', img: imgOf('afk_rune_dim'),
    d: '被扭亂的時空撕下來的詞綴碎屑。扭亂時空每次擊殺 0.1% 掉 1 個。次元的鍛造師：100 個解放次元遺物的第二詞綴；1,000 個合成 1 個破碎詞綴。' });
  add(HOPE_ESS, { n: '詞綴期望精華', c: 'text-sky-300', img: imgOf('afk_rune_dim2', imgOf('afk_rune_dim')),
    d: 'GD 之子留在裂痕裡的期待，凝成了一點微光。GD之子的期待每隻頭目 0.1% 掉 1 個。次元的鍛造師：100 個解放次元遺物的第三詞綴；1,000 個合成 1 個詞綴期望。' });
  add(SHARD, { n: '破碎詞綴', c: 'text-fuchsia-300', img: imgOf('afk_rune_dim3', imgOf('afk_rune_dim')),
    d: '1,000 個破碎詞綴的精華壓成的碎片。提升次元遺物第三詞綴的材料。' });
  add(HOPE, { n: '詞綴期望', c: 'text-cyan-200', img: imgOf('afk_time_mirror', imgOf('afk_rune_dim')),
    d: '1,000 個詞綴期望精華凝成的結晶。提升次元遺物第三詞綴的材料。' });
  try { if (DB.items[PROOF]) DB.items[PROOF].d = '次元模式的時光屋每次擊殺有 1% 機會掉落 1 張（自由模式不掉）。在席琳神殿的裂縫之門，用證明和血龍鑽可兌換每日次元副本的額外入場。'; } catch (e) {}

  // ── 數值 ──
  var C = {
    essUnlock: 100, essPer: 1000,
    mult: [1, 2, 3, 5], blood: [1000000, 2000000, 3000000, 4000000],
    ts: 50, fate: 5, merge: 100, xcry: 100, dim: 1,
    third: [10, 100, 300, 500],
    dropShard: 0.001, dropHope: 0.001, dropProof: 0.01
  };
  var STAGE = ['未解放', '已解放（+0）', '+5', '+10', '昇華支配', '昇華支配 +5'];

  // ── 掉落：GD之子的期待的頭目、時光屋的次元獵殺證明 ──
  var gdHere = function () {var __pi=__P.e(16474);try{ try { return !!(W.TwistedSpace && W.TwistedSpace.gdHere && W.TwistedSpace.gdHere()); } catch (e) { return false; } }finally{__P.x(__pi)}};
  if (typeof W.killMob === 'function') {
    var oKill = W.killMob;
    W.killMob = function (idx) {var __pi=__P.e(16475);try{
      var m = typeof mapState !== 'undefined' && mapState.mobs ? mapState.mobs[idx] : null, was = !!(m && m._dead);
      var r = oKill.apply(this, arguments);
      try {
        if (m && !was && m._dead && !m._afxRolled && P() && !classic()) {
          m._afxRolled = true;
          if (m.boss && gdHere() && Math.random() < C.dropHope) {
            gainItem(HOPE_ESS, 1, true, true);
            if (!S().ff) sys('<span class="font-bold" style="color:#7dd3fc">✦ ' + esc(m.n) + ' 留下了詞綴期望精華。</span>');
          }
          if (mapState.current === 'time_room' && document.documentElement.dataset.playMode === 'dimension' && DB.items[PROOF] && Math.random() < C.dropProof) gainItem(PROOF, 1, true, true);
        }
      } catch (e) {}
      return r;
    }finally{__P.x(__pi)}};
    try { (0, eval)('killMob = window.killMob'); } catch (e) {}
  }

  // ── 次元遺物 ──
  var RD = function () { return W.__afkRelicData; };
  var DR = function () { return W.__afkDimRelic; };
  var parse = function (it) {var __pi=__P.e(16476);try{ var R = RD(); return R && it ? R.parseId(it.id) : null; }finally{__P.x(__pi)}};
  var rowOf = function (it) {var __pi=__P.e(16477);try{ try { return DR().rowOf(it); } catch (e) { return null; } }finally{__P.x(__pi)}};
  var dimLv = function (it) {var __pi=__P.e(16478);try{ return Math.max(0, Math.min(5, Number(it && it.dimEn) || 0)); }finally{__P.x(__pi)}};
  var slotOf = function (it) {var __pi=__P.e(16479);try{ var r = rowOf(it); return r ? r.slotName : null; }finally{__P.x(__pi)}};
  var mineAll = function () {var __pi=__P.e(16482);try{
    var p = P(); if (!p) return [];
    var eq = p.eq || {}, out = [];
    Object.keys(eq).forEach(function (k) {var __pi=__P.e(16480);try{ var it = eq[k]; if (it && rowOf(it) && out.indexOf(it) < 0) out.push(it); }finally{__P.x(__pi)}});
    (p.inv || []).forEach(function (it) {var __pi=__P.e(16481);try{ if (it && rowOf(it) && out.indexOf(it) < 0) out.push(it); }finally{__P.x(__pi)}});
    return out;
  }finally{__P.x(__pi)}};
  var equipped = function (it) {var __pi=__P.e(16483);try{ var p = P(), eq = (p && p.eq) || {}; return Object.keys(eq).some(function (k) { return eq[k] === it; }); }finally{__P.x(__pi)}};
  // 同部位、次元強化 +0、沒裝備、沒上鎖、不是本人
  var fodder = function (target) {var __pi=__P.e(16485);try{
    var p = P(), sl = slotOf(target); if (!p || !sl) return [];
    return (p.inv || []).filter(function (x) {var __pi=__P.e(16484);try{ return x && x !== target && !x.lock && rowOf(x) && slotOf(x) === sl && dimLv(x) === 0; }finally{__P.x(__pi)}});
  }finally{__P.x(__pi)}};
  var fodderCnt = function (target) {var __pi=__P.e(16487);try{ return fodder(target).reduce(function (s, x) {var __pi=__P.e(16486);try{ return s + Math.max(1, Number(x.cnt) || 1); }finally{__P.x(__pi)}}, 0); }finally{__P.x(__pi)}};
  var takeFodder = function (target, n) {var __pi=__P.e(16488);try{
    var p = P(), list = fodder(target);
    for (var i = 0; i < list.length && n > 0; i++) {
      var x = list[i], c = Math.max(1, Number(x.cnt) || 1);
      if (c > n) { x.cnt = c - n; n = 0; } else { p.inv.splice(p.inv.indexOf(x), 1); n -= c; }
    }
    return n === 0;
  }finally{__P.x(__pi)}};
  var dimRunes = function () {var __pi=__P.e(16490);try{
    var D = W.__afkRuneData; if (!D) return [];
    return (D.list || []).filter(function (r) {var __pi=__P.e(16489);try{ return D.starOk(r) && DB.items[D.starId(r.id, 3)]; }finally{__P.x(__pi)}}).map(function (r) { return D.starId(r.id, 3); });
  }finally{__P.x(__pi)}};

  // 下一步要什麼：[[id 或 'dim', 數量, 名稱], ...]
  var need = function (it, which) {var __pi=__P.e(16491);try{
    var p = parse(it); if (!p) return null;
    var st = which === 2 ? p.u2 : p.u3;
    if (st >= 5) return null;
    if (st === 0) return [[which === 2 ? SHARD_ESS : HOPE_ESS, C.essUnlock]];
    var i = st - 1;
    if (which === 2) {
      var m = C.mult[i], L = [['dim', C.dim * m]];
      TS_MATS.forEach(function (id) { L.push([id, C.ts * m]); });
      FATES.forEach(function (id) { L.push([id, C.fate * m]); });
      L.push([MERGE, C.merge * m], [XCRY, C.xcry * m], [BLOOD, C.blood[i]]);
      return L;
    }
    var L3 = dimRunes().map(function (id) { return [id, 1]; });
    L3.push([SHARD, C.third[i]], [HOPE, C.third[i]]);
    return L3;
  }finally{__P.x(__pi)}};
  var haveOf = function (it, row) {var __pi=__P.e(16492);try{ return row[0] === 'dim' ? fodderCnt(it) : cnt(row[0]); }finally{__P.x(__pi)}};
  var nameOf = function (it, row) {var __pi=__P.e(16493);try{ return row[0] === 'dim' ? '同部位的次元遺物（+0）' : ((DB.items[row[0]] || {}).n || row[0]); }finally{__P.x(__pi)}};
  var missing = function (it, L) {var __pi=__P.e(16494);try{ return L.filter(function (row) { return haveOf(it, row) < row[1]; }); }finally{__P.x(__pi)}};

  var apply = function (it, which) {var __pi=__P.e(16495);try{
    var R = RD(), p = parse(it); if (!R || !p) return false;
    var u2 = p.u2, u3 = p.u3;
    if (which === 2) u2 = Math.min(5, (u2 || 0) + 1); else u3 = Math.min(5, (u3 || 0) + 1);
    var nid = R.makeId(p.base, p.n, p.fx, p.asc, p.evo, p.fx3, u2, u3);
    if (nid === it.id || !R.ensure(nid)) return false;
    try { if (W.__afkRelicPlus && W.__afkRelicPlus.remember) W.__afkRelicPlus.remember(nid); } catch (e) {}
    it.id = nid;
    return true;
  }finally{__P.x(__pi)}};
  var upgrade = function (uid, which) {var __pi=__P.e(16498);try{
    if (W.__afkCraftLock && W.__afkCraftLock.stop()) return;
    var it = mineAll().filter(function (x) { return x.uid === uid; })[0]; if (!it) return;
    var p = parse(it); if (!p || (which === 2 ? !p.fx : !p.fx3)) return;
    var L = need(it, which); if (!L) return;
    var miss = missing(it, L); if (miss.length) { sys('<span class="text-amber-300">材料不夠：' + miss.map(function (r) {var __pi=__P.e(16496);try{ return esc(nameOf(it, r)) + ' ' + haveOf(it, r).toLocaleString() + '／' + r[1].toLocaleString(); }finally{__P.x(__pi)}}).join('、') + '。</span>'); return; }
    var st0 = which === 2 ? p.u2 : p.u3;
    L.forEach(function (row) {var __pi=__P.e(16497);try{ if (row[0] === 'dim') takeFodder(it, row[1]); else take(row[0], row[1]); }finally{__P.x(__pi)}});
    if (!apply(it, which)) { sys('<span class="text-rose-300">提升失敗（遺物資料不對），材料已經用掉，請回報。</span>'); return; }
    var lab = which === 2 ? '第二詞綴' : '第三詞綴';
    sys('<span class="font-bold" style="color:#67e8f9">✦ 「' + esc(DB.items[it.id].n) + '」的' + lab + (st0 === 0 ? '解放了。' : '提升到 ' + STAGE[st0 + 1] + '。') + '</span>');
    try { recomputeStats(); } catch (e) {} try { calcStats(); } catch (e) {}
    try { renderTabs(true); updateUI(); saveGame(); } catch (e) {}
  }finally{__P.x(__pi)}};
  var craft = function (ess, out, n) {var __pi=__P.e(16499);try{
    if (W.__afkCraftLock && W.__afkCraftLock.stop()) return;
    var can = Math.min(n, Math.floor(cnt(ess) / C.essPer)); if (can < 1) { sys('<span class="text-amber-300">要 ' + DB.items[ess].n + ' ' + C.essPer.toLocaleString() + ' 個。</span>'); return; }
    take(ess, C.essPer * can); gainItem(out, can, true, true);
    sys('<span style="color:#c4b5fd">合成了' + DB.items[out].n + ' ×' + can + '。</span>');
    try { saveGame(); } catch (e) {}
  }finally{__P.x(__pi)}};

  // ── 次元的鍛造師「詞綴提升」分頁（afk-dimrelic 呼叫） ──
  var K = function () { return W.__afkNpcKit; };
  var reqLine = function (it, L) {var __pi=__P.e(16501);try{
    return L.map(function (row) {var __pi=__P.e(16500);try{ var h = haveOf(it, row); return '<span class="ax-req"><span class="' + (h >= row[1] ? 'ok' : 'no') + '">' + h.toLocaleString() + '</span>/' + row[1].toLocaleString() + ' ' + esc(nameOf(it, row)) + '</span>'; }finally{__P.x(__pi)}}).join(' ');
  }finally{__P.x(__pi)}};
  var affixRow = function (it, which, p) {var __pi=__P.e(16502);try{
    var key = which === 2 ? p.fx : p.fx3; if (!key) return '';
    var st = which === 2 ? p.u2 : p.u3, lab = which === 2 ? '第二詞綴' : '第三詞綴', donor = (DB.items[key] || {}).n || key;
    var L = need(it, which), act = st === 0 ? '解放' : '提升到 ' + (STAGE[st + 1] || '');
    var desc = lab + '：繼承「' + esc(donor) + '」　目前：<b>' + STAGE[st] + '</b>';
    if (!L) return '<div class="ax-note">' + desc + '（已經滿了）</div>';
    var ok = !missing(it, L).length;
    return '<div class="ax-note" style="margin-top:4px">' + desc + '</div><div style="font-size:12px;line-height:1.7">' + reqLine(it, L) + '</div>'
      + '<div style="margin:4px 0 8px"><button type="button" data-dr="af:up:' + esc(it.uid) + ':' + which + '"' + (ok ? '' : ' disabled') + '>' + act + '</button></div>';
  }finally{__P.x(__pi)}};
  var html = function () {var __pi=__P.e(16505);try{
    var k = K(); if (!k) return '';
    if (classic()) return '<div class="ax-desc">經典模式沒有這個功能。</div>';
    var h = '';
    h += k.rowHtml({ key: 'afs', ico: k.itemIco(SHARD), name: '破碎詞綴', color: '#f0abfc', desc: '破碎詞綴的精華 ' + C.essPer.toLocaleString() + ' 個 → 1 個', req: k.reqTxt(cnt(SHARD_ESS), C.essPer, '精華'), btns: [['af:cs:1', '做 1 個', cnt(SHARD_ESS) >= C.essPer], ['af:cs:10', '做 10 個', cnt(SHARD_ESS) >= C.essPer * 10]] }, 'data-dr');
    h += k.rowHtml({ key: 'afh', ico: k.itemIco(HOPE), name: '詞綴期望', color: '#a5f3fc', desc: '詞綴期望精華 ' + C.essPer.toLocaleString() + ' 個 → 1 個', req: k.reqTxt(cnt(HOPE_ESS), C.essPer, '精華'), btns: [['af:ch:1', '做 1 個', cnt(HOPE_ESS) >= C.essPer], ['af:ch:10', '做 10 個', cnt(HOPE_ESS) >= C.essPer * 10]] }, 'data-dr');
    var list = mineAll().filter(function (it) {var __pi=__P.e(16503);try{ var p = parse(it); return p && (p.fx || p.fx3); }finally{__P.x(__pi)}});
    if (!list.length) return h + '<div class="ax-row off"><div class="ax-main"><div class="ax-desc">你還沒有帶第二或第三詞綴的次元遺物。先到「製作」分頁，把有詞綴的至高的支配遺物做成次元遺物。</div></div></div>';
    list.forEach(function (it) {var __pi=__P.e(16504);try{
      var p = parse(it), d = DB.items[it.id] || {};
      h += '<div class="ax-row"><div class="ax-main">' + k.itemIco(it.id) + '<div style="min-width:0"><div class="ax-name" style="color:#67e8f9">' + esc(d.n || it.id) + (equipped(it) ? '（裝備中）' : '') + '</div>'
        + affixRow(it, 2, p) + affixRow(it, 3, p) + '</div></div></div>';
    }finally{__P.x(__pi)}});
    return h;
  }finally{__P.x(__pi)}};
  var act = function (parts) {var __pi=__P.e(16506);try{
    if (parts[0] === 'cs') craft(SHARD_ESS, SHARD, +parts[1] || 1);
    else if (parts[0] === 'ch') craft(HOPE_ESS, HOPE, +parts[1] || 1);
    else if (parts[0] === 'up') upgrade(parts[1], +parts[2]);
  }finally{__P.x(__pi)}};
  var wiki = function (wCard, wTbl) {var __pi=__P.e(16507);try{
    var rows = [
      ['對象', '次元遺物。有第二詞綴的可以解放、提升第二詞綴；有第三詞綴的可以解放、提升第三詞綴。在席琳神殿「次元的鍛造師」的「詞綴提升」分頁'],
      ['階段', '未解放 → 已解放（+0）→ +5 → +10 → 昇華支配 → 昇華支配 +5。詞綴繼承的特效改用原遺物在那個階段的版本（新機制也跟著升階）；強化、昇華的基本成長不會跟過來'],
      ['解放', '第二詞綴：破碎詞綴的精華 ×' + C.essUnlock + '；第三詞綴：詞綴期望精華 ×' + C.essUnlock],
      ['第二詞綴提升', '每一步（+5／+10／昇華支配／昇華支配 +5 的倍數是 1／2／3／5）：同部位、次元強化 +0 的次元遺物 ×倍數、六種時空材料各 ' + C.ts + '×倍數、八職業的不屈的命運各 ' + C.fate + '×倍數、聚合的蔑視塵埃 ' + C.merge + '×倍數、異化次元結晶 ' + C.xcry + '×倍數；血龍鑽 100 萬／200 萬／300 萬／400 萬'],
      ['第三詞綴提升', '每一步：每種次元符文 ★3 各 1 顆，破碎詞綴與詞綴期望各 ' + C.third.join('／') + ' 個'],
      ['材料', '破碎詞綴的精華：扭亂時空每次擊殺 0.1%。詞綴期望精華：GD之子的期待每隻頭目 0.1%。各 ' + C.essPer.toLocaleString() + ' 個在次元的鍛造師換 1 個破碎詞綴／詞綴期望'],
      ['重抽', '重抽第二或第三詞綴時，那一條詞綴回到未解放']
    ];
    return wCard('✨ 詞綴解放與提升', wTbl(['項目', '說明'], rows));
  }finally{__P.x(__pi)}};
  W.__afkAffixUp = { C: C, STAGE: STAGE, html: html, act: act, wiki: wiki, need: need, upgrade: upgrade, mats: [SHARD_ESS, HOPE_ESS, SHARD, HOPE] };
}finally{__P.x(__pi)}})();
