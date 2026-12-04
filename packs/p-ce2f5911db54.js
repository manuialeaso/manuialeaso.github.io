/* 合併檔（發版時自動產生，原始檔在各自的 .js）：afk-affixup.js, afk-dimrelic24.js, afk-dimarts.js, afk-dimarts2.js, afk-mobmagic.js, afk-breakskills.js, afk-riftlock.js, afk-novel.js */
;try{/*@ afk-affixup.js */
/* ============================================================================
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
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'affixup', name: '詞綴解放與提升', group: '遊戲內容', desc: '次元遺物的第二、第三詞綴可以解放，再提升到 +5、+10、昇華支配、昇華支配 +5（次元的鍛造師）' });
  if (T && !T.enabled('affixup')) return;
  if (typeof DB === 'undefined' || !DB.items) return;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var S = function () { return (typeof state !== 'undefined' && state) ? state : {}; };
  var esc = function (x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var sys = function (h) { try { if (typeof logSys === 'function') logSys(h); } catch (e) {} };
  var cnt = function (id) { try { return typeof questCountId === 'function' ? questCountId(id) : 0; } catch (e) { return 0; } };
  var take = function (id, n) { try { questConsumeId(id, n); return true; } catch (e) { return false; } };
  var classic = function () { var p = P(); return !!(p && p.classicMode); };

  // ── 道具 ──
  var SHARD_ESS = 'afk_affix_shard_ess', HOPE_ESS = 'afk_affix_hope_ess', SHARD = 'afk_affix_shard', HOPE = 'afk_affix_hope';
  var PROOF = 'dimensional_hunt_proof', BLOOD = 'afk_blood_dia', MERGE = 'afk_merge_dust', XCRY = 'afk_dim_xcrystal';
  var TS_MATS = ['afk_ts_contempt_earth', 'afk_ts_contempt_water', 'afk_ts_contempt_wind', 'afk_ts_contempt_fire', 'afk_ts_dark_stardust', 'afk_ts_dream_dust'];
  var FATES = ['royal', 'knight', 'elf', 'mage', 'dark', 'dragon', 'illusion', 'warrior'].map(function (c) { return 'afk_fate_' + c; });
  var imgOf = function (id, alt) { var d = DB.items[id]; return (d && d.img) || alt || 'assets/icons/items/靈魂之球.png'; };
  var add = function (id, def) { if (!DB.items[id]) DB.items[id] = Object.assign({ type: 'etc', p: 0, weight: 0, gachaWeight: 0, noUse: true, noSell: true }, def); };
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
  var gdHere = function () { try { return !!(W.TwistedSpace && W.TwistedSpace.gdHere && W.TwistedSpace.gdHere()); } catch (e) { return false; } };
  if (typeof W.killMob === 'function') {
    var oKill = W.killMob;
    W.killMob = function (idx) {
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
    };
    try { (0, eval)('killMob = window.killMob'); } catch (e) {}
  }

  // ── 次元遺物 ──
  var RD = function () { return W.__afkRelicData; };
  var DR = function () { return W.__afkDimRelic; };
  var parse = function (it) { var R = RD(); return R && it ? R.parseId(it.id) : null; };
  var rowOf = function (it) { try { return DR().rowOf(it); } catch (e) { return null; } };
  var dimLv = function (it) { return Math.max(0, Math.min(5, Number(it && it.dimEn) || 0)); };
  var slotOf = function (it) { var r = rowOf(it); return r ? r.slotName : null; };
  var mineAll = function () {
    var p = P(); if (!p) return [];
    var eq = p.eq || {}, out = [];
    Object.keys(eq).forEach(function (k) { var it = eq[k]; if (it && rowOf(it) && out.indexOf(it) < 0) out.push(it); });
    (p.inv || []).forEach(function (it) { if (it && rowOf(it) && out.indexOf(it) < 0) out.push(it); });
    return out;
  };
  var equipped = function (it) { var p = P(), eq = (p && p.eq) || {}; return Object.keys(eq).some(function (k) { return eq[k] === it; }); };
  // 同部位、次元強化 +0、沒裝備、沒上鎖、不是本人
  var fodder = function (target) {
    var p = P(), sl = slotOf(target); if (!p || !sl) return [];
    return (p.inv || []).filter(function (x) { return x && x !== target && !x.lock && rowOf(x) && slotOf(x) === sl && dimLv(x) === 0; });
  };
  // 背包裡同種類、但不能當材料的：說出原因（12-03 Ping：看起來符合卻顯示 0）
  var fodderWhy = function (target) {
    var p = P(), sl = slotOf(target), out = []; if (!p || !sl) return out;
    var DRo = DR(), src = DRo && DRo.srcSlot;
    (p.inv || []).forEach(function (x) {
      if (!x || x === target || !DB.items[x.id]) return;
      var nm = DB.items[x.id].n || x.id;
      if (rowOf(x)) { if (slotOf(x) !== sl) return; if (x.lock) out.push(nm + '：上鎖了'); else if (dimLv(x) > 0) out.push(nm + '：次元強化 +' + dimLv(x) + '，要 +0'); }
      else if (x.dimLib) { var s0 = null; try { s0 = src ? src(x) : null; } catch (e) {} if (s0 === sl) out.push(nm + '：是次元支配，但還沒做成次元遺物'); }
    });
    return out.slice(0, 4);
  };
  var fodderCnt = function (target) { return fodder(target).reduce(function (s, x) { return s + Math.max(1, Number(x.cnt) || 1); }, 0); };
  var takeFodder = function (target, n) {
    var p = P(), list = fodder(target);
    for (var i = 0; i < list.length && n > 0; i++) {
      var x = list[i], c = Math.max(1, Number(x.cnt) || 1);
      if (c > n) { x.cnt = c - n; n = 0; } else { p.inv.splice(p.inv.indexOf(x), 1); n -= c; }
    }
    return n === 0;
  };
  var dimRunes = function () {
    var D = W.__afkRuneData; if (!D) return [];
    return (D.list || []).filter(function (r) { return D.starOk(r) && DB.items[D.starId(r.id, 3)]; }).map(function (r) { return D.starId(r.id, 3); });
  };

  // 下一步要什麼：[[id 或 'dim', 數量, 名稱], ...]
  var need = function (it, which) {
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
  };
  var haveOf = function (it, row) { return row[0] === 'dim' ? fodderCnt(it) : cnt(row[0]); };
  var nameOf = function (it, row) { return row[0] === 'dim' ? '同種類的次元遺物（次元強化 +0、沒上鎖、放在背包）' : ((DB.items[row[0]] || {}).n || row[0]); };
  var missing = function (it, L) { return L.filter(function (row) { return haveOf(it, row) < row[1]; }); };

  var apply = function (it, which) {
    var R = RD(), p = parse(it); if (!R || !p) return false;
    var u2 = p.u2, u3 = p.u3;
    if (which === 2) u2 = Math.min(5, (u2 || 0) + 1); else u3 = Math.min(5, (u3 || 0) + 1);
    var nid = R.makeId(p.base, p.n, p.fx, p.asc, p.evo, p.fx3, u2, u3);
    if (nid === it.id || !R.ensure(nid)) return false;
    try { if (W.__afkRelicPlus && W.__afkRelicPlus.remember) W.__afkRelicPlus.remember(nid); } catch (e) {}
    it.id = nid;
    return true;
  };
  var upgrade = function (uid, which) {
    if (W.__afkCraftLock && W.__afkCraftLock.stop()) return;
    var it = mineAll().filter(function (x) { return x.uid === uid; })[0]; if (!it) return;
    var p = parse(it); if (!p || (which === 2 ? !p.fx : !p.fx3)) return;
    var L = need(it, which); if (!L) return;
    var miss = missing(it, L); if (miss.length) { sys('<span class="text-amber-300">材料不夠：' + miss.map(function (r) { return esc(nameOf(it, r)) + ' ' + haveOf(it, r).toLocaleString() + '／' + r[1].toLocaleString(); }).join('、') + '。</span>'); return; }
    var st0 = which === 2 ? p.u2 : p.u3;
    L.forEach(function (row) { if (row[0] === 'dim') takeFodder(it, row[1]); else take(row[0], row[1]); });
    if (!apply(it, which)) { sys('<span class="text-rose-300">提升失敗（遺物資料不對），材料已經用掉，請回報。</span>'); return; }
    var lab = which === 2 ? '第二詞綴' : '第三詞綴';
    sys('<span class="font-bold" style="color:#67e8f9">✦ 「' + esc(DB.items[it.id].n) + '」的' + lab + (st0 === 0 ? '解放了。' : '提升到 ' + STAGE[st0 + 1] + '。') + '</span>');
    try { recomputeStats(); } catch (e) {} try { calcStats(); } catch (e) {}
    try { renderTabs(true); updateUI(); saveGame(); } catch (e) {}
  };
  var craft = function (ess, out, n) {
    if (W.__afkCraftLock && W.__afkCraftLock.stop()) return;
    var can = Math.min(n, Math.floor(cnt(ess) / C.essPer)); if (can < 1) { sys('<span class="text-amber-300">要 ' + DB.items[ess].n + ' ' + C.essPer.toLocaleString() + ' 個。</span>'); return; }
    take(ess, C.essPer * can); gainItem(out, can, true, true);
    sys('<span style="color:#c4b5fd">合成了' + DB.items[out].n + ' ×' + can + '。</span>');
    try { saveGame(); } catch (e) {}
  };

  // ── 次元的鍛造師「詞綴提升」分頁（afk-dimrelic 呼叫） ──
  var K = function () { return W.__afkNpcKit; };
  var reqLine = function (it, L) {
    return L.map(function (row) { var h = haveOf(it, row); return '<span class="ax-req"><span class="' + (h >= row[1] ? 'ok' : 'no') + '">' + h.toLocaleString() + '</span>/' + row[1].toLocaleString() + ' ' + esc(nameOf(it, row)) + '</span>'; }).join(' ');
  };
  var affixRow = function (it, which, p) {
    var key = which === 2 ? p.fx : p.fx3; if (!key) return '';
    var st = which === 2 ? p.u2 : p.u3, lab = which === 2 ? '第二詞綴' : '第三詞綴', donor = (DB.items[key] || {}).n || key;
    var L = need(it, which), act = st === 0 ? '解放' : '提升到 ' + (STAGE[st + 1] || '');
    var desc = lab + '：繼承「' + esc(donor) + '」　目前：<b>' + STAGE[st] + '</b>';
    if (!L) return '<div class="ax-note">' + desc + '（已經滿了）</div>';
    var ok = !missing(it, L).length;
    return '<div class="ax-note" style="margin-top:4px">' + desc + '</div><div style="font-size:12px;line-height:1.7">' + reqLine(it, L) + '</div>'
      + (L.some(function (row) { return row[0] === 'dim' && haveOf(it, row) < row[1]; }) && fodderWhy(it).length ? '<div style="font-size:12px;color:#fca5a5">不能當材料：' + fodderWhy(it).map(esc).join('；') + '</div>' : '')
      + '<div style="margin:4px 0 8px"><button type="button" data-dr="af:up:' + esc(it.uid) + ':' + which + '"' + (ok ? '' : ' disabled') + '>' + act + '</button></div>';
  };
  var html = function () {
    var k = K(); if (!k) return '';
    if (classic()) return '<div class="ax-desc">經典模式沒有這個功能。</div>';
    var h = '';
    h += k.rowHtml({ key: 'afs', ico: k.itemIco(SHARD), name: '破碎詞綴', color: '#f0abfc', desc: '破碎詞綴的精華 ' + C.essPer.toLocaleString() + ' 個 → 1 個', req: k.reqTxt(cnt(SHARD_ESS), C.essPer, '精華'), btns: [['af:cs:1', '做 1 個', cnt(SHARD_ESS) >= C.essPer], ['af:cs:10', '做 10 個', cnt(SHARD_ESS) >= C.essPer * 10]] }, 'data-dr');
    h += k.rowHtml({ key: 'afh', ico: k.itemIco(HOPE), name: '詞綴期望', color: '#a5f3fc', desc: '詞綴期望精華 ' + C.essPer.toLocaleString() + ' 個 → 1 個', req: k.reqTxt(cnt(HOPE_ESS), C.essPer, '精華'), btns: [['af:ch:1', '做 1 個', cnt(HOPE_ESS) >= C.essPer], ['af:ch:10', '做 10 個', cnt(HOPE_ESS) >= C.essPer * 10]] }, 'data-dr');
    var list = mineAll().filter(function (it) { var p = parse(it); return p && (p.fx || p.fx3); });
    if (!list.length) return h + '<div class="ax-row off"><div class="ax-main"><div class="ax-desc">你還沒有帶第二或第三詞綴的次元遺物。先到「製作」分頁，把有詞綴的至高的支配遺物做成次元遺物。</div></div></div>';
    list.forEach(function (it) {
      var p = parse(it), d = DB.items[it.id] || {};
      h += '<div class="ax-row"><div class="ax-main">' + k.itemIco(it.id) + '<div style="min-width:0"><div class="ax-name" style="color:#67e8f9">' + esc(d.n || it.id) + (equipped(it) ? '（裝備中）' : '') + '</div>'
        + affixRow(it, 2, p) + affixRow(it, 3, p) + '</div></div></div>';
    });
    return h;
  };
  var act = function (parts) {
    if (parts[0] === 'cs') craft(SHARD_ESS, SHARD, +parts[1] || 1);
    else if (parts[0] === 'ch') craft(HOPE_ESS, HOPE, +parts[1] || 1);
    else if (parts[0] === 'up') upgrade(parts[1], +parts[2]);
  };
  var wiki = function (wCard, wTbl) {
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
  };
  W.__afkAffixUp = { C: C, STAGE: STAGE, html: html, act: act, wiki: wiki, need: need, upgrade: upgrade, mats: [SHARD_ESS, HOPE_ESS, SHARD, HOPE] };
})();

}catch(e){try{console.error("[pack] afk-affixup.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-dimrelic24.js */
/* ============================================================================
 * afk-dimrelic24.js — 次元遺物 +2／+4 新特效（Ping 11-18 18:24；設計稿 Projects claude/dimension-relic-24-design.md）
 *
 *   +2＝原本的部位特性＋「部位特效」；+4＝原本的角色主題招牌＋「主題特效」。只算你本人。
 *   效果資料直接接到 afk-dimrelic 的效果表（fx().sum(...) 讀得到），說明欄同步改寫。
 *   新效果種類（d 開頭）：dSpell 攻擊施法、dRes 共鳴、dBurst 幻影衝擊、dChain 鎖鏈閃光、dBuff 受擊增益、dCleanse 異常抵抗、
 *   dCounter 迴避反擊、dReflMag 反彈魔法、dMs 魔擊、dHpHeal 受擊回血、dNoMp 不耗 MP、dMpShield 魔力護盾、
 *   dAoe 次元崩裂、dPartyHeal 全部治癒術、dJudge 審判、dBreak 破甲、dKillNext 擊殺後下一擊、dClone 鏡像分身、dInkAll 墨潮、dTimeStop 時停。
 *   內建冷卻：攻擊施法類每次觸發後 0.5 秒（同遺物攻擊施法）。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, DRX = W.__afkDimRelic;
  if (!DRX || !DRX.LIST || typeof DB === 'undefined') return;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var S = function () { return (typeof state !== 'undefined' && state) ? state : {}; };
  var now = function () { return Number(S().ticks) || 0; };
  var mobs = function () { return (typeof mapState !== 'undefined' && mapState.mobs) || []; };
  var live = function () { return mobs().filter(function (m) { return m && !m._dead && m.curHp > 0 && !m.isAlly && !m._isAlly; }); };
  var clog = function (h) { try { if (typeof logCombat === 'function' && !S().ff) logCombat(h, 'player-special'); } catch (e) {} };
  var tag = function (t) { return '<span class="font-bold" style="color:#67e8f9;">【' + t + '】</span>'; };

  // ── 資料 ──
  var NEW2 = {
    '匕首': ['命中時 8% 施放「暗影衝擊」', ['dSpell', 0.08, 'sk_dark_shadowstun', 'hit']],
    '單手劍': ['命中時 8% 施放「烈炎術」', ['dSpell', 0.08, 'sk_blaze', 'hit']],
    '雙手劍': ['命中時 6% 施放「火風暴」', ['dSpell', 0.06, 'sk_fire_storm', 'hit']],
    '武士刀': ['爆擊時 15% 施放「極道落雷」', ['dSpell', 0.15, 'sk_thunder', 'crit']],
    '單手鈍器': ['命中時 6% 施放「衝擊之暈」', ['dSpell', 0.06, 'sk_shock_stun', 'hit']],
    '雙手鈍器': ['命中時 6% 施放「地裂術」', ['dSpell', 0.06, 'sk_earthquake', 'hit']],
    '矛': ['命中時 8% 施放「冰錐」', ['dSpell', 0.08, 'sk_ice_spike', 'hit']],
    '弓': ['命中時 8% 施放「三重矢」', ['dSpell', 0.08, 'sk_elf_triple', 'hit']],
    '魔杖': ['共鳴（同共鳴魔杖，機率＝智力 ÷ 60）', ['dRes', 1]],
    '奇古獸': ['命中時 10% 「幻影衝擊」：再打該次傷害的 150%', ['dBurst', 0.10, 1.5, '幻影衝擊']],
    '十字弓': ['命中時 8% 施放「寒冰氣息」', ['dSpell', 0.08, 'sk_chill', 'hit']],
    '鋼爪': ['命中時 8% 施放「吸血鬼之吻」', ['dSpell', 0.08, 'sk_vampire', 'hit']],
    '雙刀': ['命中時 10% 「雙擊」再打一次', ['copy', 0.10]],
    '鎖鏈劍': ['命中時 8% 「鎖鏈閃光」：另外兩個敵人各受該次傷害 60%', ['dChain', 0.08, 0.6]],
    '頭盔': ['受到魔法傷害時 6% 「聖結界」：8 秒內受到的魔法傷害 −30%', ['dBuff', 0.06, 'holy', 'hurtMag']],
    '盔甲': ['受到傷害時 5% 「鋼鐵防護」：8 秒內傷害減免 +30', ['dBuff', 0.05, 'steel', 'hurt']],
    '內衣': ['陷入異常狀態時 20% 立刻解除', ['dCleanse', 0.2]],
    '斗篷': ['迴避成功時 15% 反擊（你一般攻擊的 100%）', ['dCounter', 0.15]],
    '手套': ['命中時 6% 施放「光箭」', ['dSpell', 0.06, 'sk_lightarrow', 'hit']],
    '長靴': ['受到傷害時 5% 「風之疾走＋神聖疾走」：8 秒攻擊速度 +50%', ['dBuff', 0.05, 'dash', 'hurt']],
    '脛甲': ['受到傷害時 5% 「大地屏障」：8 秒內受到的物理傷害 −30%', ['dBuff', 0.05, 'earth', 'hurt']],
    '盾牌': ['受到魔法傷害時 8% 反彈該次傷害 50%', ['dReflMag', 0.08, 0.5]],
    '戒指': ['命中時 5% 「魔擊」', ['dMs', 0.05]],
    '項鍊': ['受到傷害時 5% 回復最大 HP 5%（10 秒冷卻）', ['dHpHeal', 0.05, 0.05, 10]],
    '耳環': ['施法時 8% 不消耗 MP', ['dNoMp', 0.08]],
    '腰帶': ['受到傷害時 5% 「魔力護盾」：吸收最大 MP 30% 的傷害（8 秒）', ['dMpShield', 0.05, 0.3]]
  };
  var NEW4 = {
    rift: ['命中時 4% 「次元崩裂」：全體敵人受該次傷害 300%', ['dAoe', 0.04, 3]],
    crit: ['爆擊時 10% 施放「流星雨」', ['dSpell', 0.10, 'sk_meteor', 'crit']],
    heal: ['受到傷害時 5% 「全部治癒術」：全隊回復最大 HP 20%（10 秒冷卻）', ['dPartyHeal', 0.05, 0.2, 10]],
    true: ['命中時 3% 「審判」：目標最大 HP 1% 的真實傷害（頭目 0.1%）', ['dJudge', 0.03, 0.01, 0.001]],
    boss: ['打頭目時 5% 「破甲」：頭目 5 秒內受到的傷害 +10%', ['dBreak', 0.05, 0.10, 5]],
    stack: ['打倒怪物時 30% 讓下一擊 ×2', ['dKillNext', 0.30, 2]],
    mirror: ['受到傷害時 5% 召喚「鏡像分身」10 秒（每秒打一次你一般攻擊的 30%）', ['dClone', 0.05, 10, 0.3]],
    fire: ['命中時 5% 施放「火風暴」', ['dSpell', 0.05, 'sk_fire_storm', 'hit']],
    ink: ['命中時 5% 「墨潮」：全體敵人中墨汁 3 秒', ['dInkAll', 0.05, 3]],
    speed: ['每 60 秒「時停」：全體敵人停 1 秒（頭目無效）', ['dTimeStop', 60, 1]]
  };
  // 接到效果表（同部位／同主題共用同一個陣列，只加一次），說明欄同步
  var done = typeof WeakSet === 'function' ? new WeakSet() : null;
  var addTo = function (arr, nw) { if (!arr || !nw || (done && done.has(arr))) return; if (done) done.add(arr); arr[0] = arr[0] + '；' + nw[0]; arr.push(nw[1]); };
  DRX.LIST.forEach(function (row) {
    addTo(row.fx[1], NEW2[row.slotName]);
    addTo(row.fx[3], NEW4[row.ch && row.ch[1]]);
    var d = DB.items[row.id]; if (!d || !d.d) return;
    d.d = d.d.replace(/\n\+2：[^\n]*/, '\n+2：' + row.fx[1][0]).replace(/\n\+4：[^\n]*/, '\n+4：' + row.fx[3][0]);
  });

  // ── 執行 ──
  var fx = function () { try { return DRX.fx(); } catch (e) { return null; } };
  var sum = function (k) { var f = fx(); return f && f.sum ? f.sum(k) : []; };
  var B = { cd: {}, buf: {}, nextMul: 0, shield: 0, clone: 0, cloneK: 0 };
  var on = function (k) { return (B.buf[k] || 0) > now(); };
  var C = function () { return W.AFK_CARD_COMBAT; };
  var hurt = function (m, v, kind) {
    if (!m || m._dead || !(m.curHp > 0) || !(v > 0)) return;
    var p = P(), d = v;
    try { var c = C(); if (c) d = c.damage(p, m, v, { kind: kind || 'magic', _dimNested: true }); } catch (e) {}
    d = Math.max(0, Math.floor(Number(d) || 0)); if (!d) return;
    m.curHp -= d; m.justHit = kind === 'phys' ? true : 'magic';
    if (m.curHp <= 0 && typeof killMob === 'function') { var i = mobs().indexOf(m); if (i >= 0) killMob(i); }
  };
  var icd = function (k, sec) { var t = now(); if ((B.cd[k] || 0) > t) return false; B.cd[k] = t + sec * 10; return true; };
  var castOn = function (m, skId) { if (!DB.skills || !DB.skills[skId] || typeof W.procFreeMagicSkill !== 'function') return; try { W.procFreeMagicSkill(m, skId, 5, false, null); } catch (e) {} };
  var buff = function (k, sec, txt) { B.buf[k] = now() + sec * 10; if (k === 'dash') { try { calcStats(); } catch (e) {} setTimeout(function () { try { calcStats(); } catch (e) {} }, sec * 1000 + 50); } if (txt) clog(tag(txt) + '發動。'); };

  // 命中
  var onHit = function (p, m, v, crit) {
    if (!m || m._dead) return;
    sum('dSpell').forEach(function (e) { if ((e[3] === 'crit' ? crit : true) && Math.random() < e[1] && icd('sp' + e[2], 0.5)) castOn(m, e[2]); });
    sum('dBurst').forEach(function (e) { if (Math.random() < e[1]) { hurt(m, v * e[2], 'magic'); clog(tag(e[3]) + '再打一次。'); } });
    sum('dChain').forEach(function (e) { if (Math.random() < e[1]) live().filter(function (x) { return x !== m; }).slice(0, 2).forEach(function (x) { hurt(x, v * e[2], 'magic'); }); });
    sum('dMs').forEach(function (e) { if (Math.random() < e[1] && typeof W.procMagicStrike === 'function') { try { W.procMagicStrike(m); } catch (er) {} } });
    sum('dAoe').forEach(function (e) { if (Math.random() < e[1]) { live().forEach(function (x) { hurt(x, v * e[2], 'magic'); }); clog(tag('次元崩裂') + '全體受到 ' + Math.round(e[2] * 100) + '% 傷害。'); } });
    sum('dJudge').forEach(function (e) { if (Math.random() < e[1] && m.curHp > 0) { var d = Math.floor((m.hp || 0) * (m.boss ? e[3] : e[2])); if (d > 0) { m.curHp -= d; if (m.curHp <= 0 && typeof killMob === 'function') { var i = mobs().indexOf(m); if (i >= 0) killMob(i); } } } });
    if (m.boss) sum('dBreak').forEach(function (e) { if (Math.random() < e[1]) { m._dimBreak = now() + e[3] * 10; m._dimBreakK = e[2]; } });
    sum('dInkAll').forEach(function (e) { if (Math.random() < e[1]) { var t = now(); live().forEach(function (x) { x._dimInk = t + e[2] * 10; x._dimInkK = Math.max(x._dimInkK || 0, 0.3); }); clog(tag('墨潮') + '全體敵人中了墨汁。'); } });
  };
  var hookOut = function () {
    var c = C(); if (!c || typeof c.damage !== 'function' || c.__afkDim24) return; c.__afkDim24 = true;
    var o = c.damage;
    c.damage = function (actor, target, amount, opt) {
      var p = P();
      try {
        if (p && actor === p && target && amount > 0 && !(opt && opt._dimNested) && target.curHp > 0) {
          if ((target._dimBreak || 0) > now()) amount *= 1 + (target._dimBreakK || 0);
          if (B.nextMul && opt && opt.packet) { amount *= B.nextMul; B.nextMul = 0; }
        }
      } catch (e) {}
      var r = o.call(this, actor, target, amount, opt);
      try {
        if (p && actor === p && target && r > 0 && !(opt && opt._dimNested) && !target._isAlly) {
          var crit = !!(opt && opt.packet && opt.packet.crit), v = r;
          if (sum('dSpell').length || sum('dBurst').length || sum('dChain').length || sum('dMs').length || sum('dAoe').length || sum('dJudge').length || sum('dBreak').length || sum('dInkAll').length)
            setTimeout(function () { try { onHit(p, target, v, crit); } catch (e) {} }, 0);
        }
      } catch (e) {}
      return r;
    };
  };
  // 受擊
  var hookIn = function () {
    var R = W.AFK_RELIC_RUNTIME; if (!R || typeof R.incoming !== 'function' || R.__afkDim24) return; R.__afkDim24 = true;
    var o = R.incoming;
    R.incoming = function (target, damage, attacker, opts) {
      var out = o.apply(this, arguments);
      try {
        var p = P(); if (!p || target !== p || typeof out !== 'number' || !(out > 0)) return out;
        var mag = !!(opts && /mag/.test(String(opts.kind || opts.type || ''))), t = now();
        if (mag && on('holy')) out *= 0.7;
        if (!mag && on('earth')) out *= 0.7;
        if (on('steel')) out = Math.max(0, out - 30);
        if (B.shield > 0 && on('mpshield')) { var a = Math.min(B.shield, out); B.shield -= a; out -= a; }
        sum('dBuff').forEach(function (e) { if ((e[3] === 'hurtMag' ? mag : true) && !on(e[2]) && Math.random() < e[1]) buff(e[2], 8, { holy: '聖結界', steel: '鋼鐵防護', dash: '風之疾走＋神聖疾走', earth: '大地屏障' }[e[2]]); });
        if (mag && attacker && attacker !== p && mobs().indexOf(attacker) >= 0) sum('dReflMag').forEach(function (e) { if (Math.random() < e[1]) hurt(attacker, out * e[2], 'magic'); });
        sum('dHpHeal').forEach(function (e) { if (Math.random() < e[1] && icd('hpheal', e[3])) p.hp = Math.min(p.mhp, p.hp + Math.floor(p.mhp * e[2])); });
        sum('dMpShield').forEach(function (e) { if (!on('mpshield') && Math.random() < e[1]) { B.shield = Math.floor((p.mmp || 0) * e[2]); buff('mpshield', 8, '魔力護盾'); } });
        sum('dPartyHeal').forEach(function (e) { if (Math.random() < e[1] && icd('pheal', e[3])) { p.hp = Math.min(p.mhp, p.hp + Math.floor(p.mhp * e[2])); GiranPartyView.combatAllies(p).forEach(function (a) { if (a && !a._downed && a.curHp > 0) a.curHp = Math.min(a.mhp || a.curHp, a.curHp + Math.floor((a.mhp || 0) * e[2])); }); clog(tag('全部治癒術') + '全隊回復 ' + Math.round(e[2] * 100) + '% HP。'); } });
        sum('dClone').forEach(function (e) { if (!on('clone') && Math.random() < e[1]) { B.cloneK = e[3]; buff('clone', e[2], '鏡像分身'); } });
      } catch (e) {}
      return out;
    };
  };
  // 異常：內衣 20% 抵抗
  var hookRes = function () {
    if (typeof W.playerStatusResisted !== 'function' || W.__afkDim24Res) return; W.__afkDim24Res = true;
    var o = W.playerStatusResisted;
    W.playerStatusResisted = function () { try { var c = 0; sum('dCleanse').forEach(function (e) { c = Math.max(c, e[1]); }); if (c && Math.random() < c) return true; } catch (e) {} return o.apply(this, arguments); };
    try { (0, eval)('playerStatusResisted = window.playerStatusResisted'); } catch (e) {}
  };
  // 迴避反擊、擊殺
  var hookProc = function () {
    var H = W.__afkProc; if (!H || !H.on || hookProc.done) return; hookProc.done = true;
    H.on('evade', function (mob) { var p = P(); if (!p || !mob || mob._dead) return; sum('dCounter').forEach(function (e) { if (Math.random() < e[1]) { var d = Number(p.d && (p.d.meleeDmg || p.d.dmg)) || 50; hurt(mob, d * 3, 'phys'); clog(tag('反擊') + '閃開之後順勢還擊。'); } }); });
  };
  if (typeof W.killMob === 'function' && !W.__afkDim24Kill) {
    W.__afkDim24Kill = true;
    var oK = W.killMob;
    W.killMob = function (idx) { var m = mobs()[idx], was = !!(m && m._dead), r = oK.apply(this, arguments); try { if (m && !was && m._dead && P()) sum('dKillNext').forEach(function (e) { if (Math.random() < e[1]) B.nextMul = Math.max(B.nextMul, e[2]); }); } catch (e) {} return r; };
  }
  // 不耗 MP（耳環）
  if (typeof W.castSkill === 'function' && !W.__afkDim24Cast) {
    W.__afkDim24Cast = true;
    var oC = W.castSkill;
    W.castSkill = function () { var p = P(), mp0 = p ? p.mp : 0, r = oC.apply(this, arguments); try { if (p && r && p.mp < mp0) { var c = 0; sum('dNoMp').forEach(function (e) { c = Math.max(c, e[1]); }); if (c && Math.random() < c) p.mp = mp0; } } catch (e) {} return r; };
    try { (0, eval)('castSkill = window.castSkill'); } catch (e) {}
  }
  // 攻擊速度（長靴）
  if (typeof W.recomputeStats === 'function' && !W.__afkDim24Re) {
    W.__afkDim24Re = true;
    var oR = W.recomputeStats;
    W.recomputeStats = function () { var r = oR.apply(this, arguments); try { var p = P(); if (p && p.d && on('dash')) { var o0 = Number(p.d.atkSpdPct) || 0; p.d.atkSpdPct = o0 + 50; if (p.d.aspd > 0) p.d.aspd *= (1 + o0 / 100) / (1 + (o0 + 50) / 100); } } catch (e) {} return r; };
  }
  // 每秒：鏡像分身、時停
  if (typeof W.tick === 'function' && !W.__afkDim24Tick) {
    W.__afkDim24Tick = true;
    var oT = W.tick;
    W.tick = function () {
      var t0 = now(), r = oT.apply(this, arguments);
      try {
        var t = now(), p = P(); if (!p || p.dead || t === t0 || t % 10) return r;
        if (on('clone')) { var m = live()[0]; if (m) hurt(m, (Number(p.d && (p.d.meleeDmg || p.d.dmg)) || 50) * 3 * B.cloneK, 'phys'); }
        sum('dTimeStop').forEach(function (e) { if (live().length && icd('tstop', e[1])) { live().forEach(function (x) { if (!x.boss) { var st = x.st || (x.st = {}); st.stun = Math.max(st.stun || 0, e[2] * 10); } }); clog(tag('時停') + '敵人的時間停了一秒。'); } });
      } catch (e) {}
      return r;
    };
  }
  // 魔杖 +2 共鳴（afk-relicmix 的 isResonanceWeapon 看這個）
  W.__afkDimRes = function (id) { try { var p = P(), it = p && p.eq && p.eq.wpn; if (!it || it.id !== id || !(DRX.BY[id] || DRX.BY[it.dimV]) || (Number(it.dimEn) || 0) < 2) return false; return sum('dRes').length > 0; } catch (e) { return false; } };
  var hookAll = function () { hookOut(); hookIn(); hookRes(); hookProc(); };
  hookAll(); W.addEventListener('load', function () { hookAll(); setTimeout(hookAll, 3000); });
})();

}catch(e){try{console.error("[pack] afk-dimrelic24.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-dimarts.js */
/* ============================================================================
 * afk-dimarts.js — 次元藝能（次元精通；Ping 11-18，設計稿 Projects claude/dim-arts-design.md v2）
 *
 *   席琳神殿「藝能的守門人」：
 *     ‧入場六個單人副本（副本本體在 afk-riftdungeons 的 art_*；六種材料各 50 個（11-18 由 100 降））→ 打倒「你的倒影」必掉失落的次元藝能
 *     ‧解放：失落的次元藝能 1＋次元精華 10＋次元至暗星塵 5（每個角色永久）
 *     ‧升星：同名失落的次元藝能 ★1 3、★2 5、★3 8，另付次元精華 10＋次元至暗星塵 5；效果 ×1.25／×1.5／×2
 *     ‧次元精通欄：第一格 解命石 5,000、第二格 破空石 5,000；最多兩格、不能放同一個；村莊免費切換
 *     ‧兌換：地獄精華 100 → 次元精華 1；至暗星塵 50 → 次元至暗星塵 1
 *   只算你本人（傭兵沒有）。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, K = W.__afkNpcKit;
  if (typeof DB === 'undefined' || !DB.items || !K) return;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var S = function () { return (typeof state !== 'undefined' && state) ? state : {}; };
  var now = function () { return Number(S().ticks) || 0; };
  var esc = K.esc || function (s) { return String(s); };
  var sys = function (h) { try { if (typeof logSys === 'function') logSys(h); } catch (e) {} };
  var clog = function (h) { try { if (typeof logCombat === 'function' && !S().ff) logCombat(h, 'player-special'); } catch (e) {} };
  var cnt = function (id) { try { return typeof questCountId === 'function' ? questCountId(id) : 0; } catch (e) { return 0; } };
  var take = function (id, n) { try { questConsumeId(id, n); return true; } catch (e) { return false; } };
  var nm = function (id) { return (DB.items[id] && DB.items[id].n) || id; };

  var ART = {
    horn: { n: '號角', perm: '造成的傷害 +12%', act: '每 45 秒吹響號角：15 秒內全隊造成的傷害 +25%、你的攻擊速度 +15%' },
    light: { n: '殘光', perm: '受到的傷害 −15%、受到的治療 +30%', act: '每 45 秒清除光蝕 5 層；次元裂縫裡侵蝕扣血每秒少 1.5%' },
    ember: { n: '熾燼', perm: '對燃燒中的目標傷害 +15%', act: '命中時 20% 點燃（每秒該次傷害 25%，6 秒，最多疊 3 層）' },
    ink: { n: '深淵墨', perm: '對有減益的目標傷害 +15%', act: '命中時 15% 讓目標中墨汁（造成的傷害 −40%、受到的傷害 +10%，6 秒）；受到中墨汁的敵人傷害再 −20%' },
    sea: { n: '海神', perm: '火水風地抗性各 +150、受到的魔法傷害與屬性傷害 −20%', act: '武器屬性詞綴給的額外傷害 +60%；次元裂縫裡抗性被侵蝕時最低保留 +200' },
    hardin: { n: '哈汀', perm: '技能傷害 +30%、施法間隔 −15%', act: '每 15 秒下一個攻擊技能傷害 ×3' }
  };
  var KEYS = Object.keys(ART), MULT = [1, 1.3, 1.6, 2.2]   /* 11-18 20:30：兩格 ★3 目標曲線 155（原 1.25／1.5／2） */, STAR_NEED = [0, 3, 5, 8];
  var ESS = 'afk_dim_essence', STD = 'afk_dim_stardust', SLOT_COST = [['afk_fate_unlock', 5000], ['afk_void_stone', 5000]];
  // ── 道具 ──
  var item = function (id, n, c, d) { if (!DB.items[id]) DB.items[id] = { n: n, type: 'etc', p: 0, gachaWeight: 0, weight: 0, noUse: true, noSell: true, c: c, img: 'assets/icons/items/原石碎片.png', d: d }; };
  item(ESS, '次元精華', 'text-fuchsia-300', '把一百份地獄精華熬成一滴的次元精華。解放、升星次元藝能要用（席琳神殿「藝能的守門人」用地獄精華 100 換 1）。');
  item(STD, '次元至暗星塵', 'text-violet-300', '比至暗星塵更暗的塵。解放、升星次元藝能要用（席琳神殿「藝能的守門人」用至暗星塵 50 換 1）。');
  KEYS.forEach(function (k) { item('afk_art_' + k, '失落的次元藝能・' + ART[k].n, 'text-cyan-200', '在藝能賦予副本裡從你的倒影身上取回的藝能。常駐：' + ART[k].perm + '；' + ART[k].act + '。交給席琳神殿「藝能的守門人」解放（再加次元精華 10、次元至暗星塵 5）；同名的可以拿來升星。'); });

  // ── 資料 ──
  var rec = function (p) { p = p || P(); if (!p) return null; var r = p.afkArts; if (!r || typeof r !== 'object') r = p.afkArts = { un: {}, slot: [null, null], open: 0 }; r.un = r.un || {}; r.slot = r.slot || [null, null]; return r; };
  var act = function (p, k) { var r = p && p.afkArts; if (!r || !r.slot) return 0; for (var i = 0; i < Math.min(2, r.open || 0); i++) if (r.slot[i] === k && r.un[k] != null) return MULT[r.un[k]] || 1; return 0; };   // 回傳倍數（0＝沒裝）

  // ── 動作 ──
  var A = {
    swap: function (kind) {
      if (kind === 'ess') { if (cnt('afk_hell_essence') < 100) return '地獄精華不夠 100 個。'; take('afk_hell_essence', 100); gainItem(ESS, 1, true, true); return null; }
      if (cnt('afk_dark_stardust') < 50) return '至暗星塵不夠 50 個。'; take('afk_dark_stardust', 50); gainItem(STD, 1, true, true); return null;
    },
    unlock: function (k) {
      var r = rec(); if (!ART[k]) return '沒有這個藝能。'; if (r.un[k] != null) return '已經解放了。';
      if (cnt('afk_art_' + k) < 1 || cnt(ESS) < 10 || cnt(STD) < 5) return '需要失落的次元藝能・' + ART[k].n + ' 1、次元精華 10、次元至暗星塵 5。';
      take('afk_art_' + k, 1); take(ESS, 10); take(STD, 5); r.un[k] = 0; sys('<span class="text-cyan-200 font-bold">次元藝能「' + ART[k].n + '」解放了。</span>'); return null;
    },
    star: function (k) {
      var r = rec(), s = r.un[k]; if (s == null) return '先解放。'; if (s >= 3) return '已經是 ★3。';
      var need = STAR_NEED[s + 1]; if (cnt('afk_art_' + k) < need || cnt(ESS) < 10 || cnt(STD) < 5) return '需要失落的次元藝能・' + ART[k].n + ' ' + need + '、次元精華 10、次元至暗星塵 5。';
      take('afk_art_' + k, need); take(ESS, 10); take(STD, 5); r.un[k] = s + 1; sys('<span class="text-cyan-200 font-bold">次元藝能「' + ART[k].n + '」升到 ★' + (s + 1) + '。</span>'); try { calcStats(); } catch (e) {} return null;
    },
    open: function () {
      var r = rec(), i = r.open || 0; if (i >= 2) return '已經開滿兩格。'; var c = SLOT_COST[i];
      if (cnt(c[0]) < c[1]) return '需要' + nm(c[0]) + ' ' + c[1].toLocaleString() + '。'; take(c[0], c[1]); r.open = i + 1; return null;
    },
    set: function (i, k) {
      var r = rec(); if (!(i >= 0 && i < (r.open || 0))) return '這一格還沒開。';
      if (typeof mapState !== 'undefined' && !/^town_/.test(String(mapState.current || ''))) return '只能在村莊切換。';
      if (k && r.un[k] == null) return '還沒解放。'; if (k && r.slot[1 - i] === k) return '兩格不能放同一個。';
      r.slot[i] = k || null; try { calcStats(); } catch (e) {} return null;
    }
  };

  // ── 介面（席琳神殿「藝能的守門人」）──
  var NPC = 'npc_afk_artgate', NPC_N = '藝能的守門人';
  var render = function (div) {
    if (!div) return; var p = P(), r = rec(p); if (!r) return; var RD = W.__afkRiftDg, K = W.__afkNpcKit;
    if (!K) return;
    // 11-18 Ping「介面改一下 讓他跟其他 npc 介面相同」：改用裂縫之門同一套列（名稱、說明、需求、右側按鈕）
    K.css();
    var h = '<div class="afk-ax"><div class="ax-lore">「你在裂縫裡丟掉的東西，有些會變成你自己的樣子，在這裡等你。」</div>';
    h += '<div class="ax-h">次元精通欄</div>';
    [0, 1].forEach(function (i) {
      var opened = i < (r.open || 0), c = SLOT_COST[i];
      h += K.rowHtml({ key: 'slot' + i, name: '第 ' + (i + 1) + ' 格' + (opened ? '：' + (r.slot[i] ? esc(ART[r.slot[i]].n) + '　<span style="color:#86efac">★' + (r.un[r.slot[i]] || 0) + '</span>' : '<span style="color:#94a3b8">空</span>') : '　<span style="color:#94a3b8">未開</span>'),
        color: '#fde68a', note: opened ? '只算你本人；在村莊裡免費切換。' : '開啟：' + nm(c[0]) + ' ' + c[1].toLocaleString() + '（持有 ' + cnt(c[0]).toLocaleString() + '）',
        why: !opened && i > (r.open || 0) ? '先開第 ' + i + ' 格' : '', btns: opened ? (r.slot[i] ? [['set:' + i + ':', '拿下', true]] : []) : [['open', '開啟', cnt(c[0]) >= c[1]]] }, 'data-art');
    });
    h += '<div class="ax-h">次元藝能</div>';
    KEYS.forEach(function (k) {
      var a = ART[k], s = r.un[k], d = RD && RD.BYID['art_' + k], why = d && RD.canEnter ? RD.canEnter(d) : '';
      var res = (function () { var R2 = W.__afkArtRes, L = R2 ? R2.txt(p, k) : []; return L.map(function (x) { return '<br><span style="color:#67e8f9">職業共鳴・' + esc(x.cls) + '「' + esc(x.n) + '」' + (x.k !== 1 ? '（×' + x.k + '）' : '') + '：</span>' + esc(x.d); }).join(''); })();
      var btns = [['go:' + k, '進入', !why, why]];
      if (s == null) btns.push(['unlock:' + k, '解放', true]); else if (s < 3) btns.push(['star:' + k, '升到 ★' + (s + 1), true]);
      if (s != null) [0, 1].filter(function (i) { return i < (r.open || 0); }).forEach(function (i) { btns.push(['set:' + i + ':' + (r.slot[i] === k ? '' : k), r.slot[i] === k ? '拿下第 ' + (i + 1) + ' 格' : '放第 ' + (i + 1) + ' 格', true]); });
      h += K.rowHtml({ key: 'art' + k, name: esc(a.n) + (s != null ? '　<span style="color:#86efac">★' + s + '</span>' : '　<span style="color:#94a3b8">未解放</span>'), color: '#67e8f9',
        desc: '常駐：' + a.perm + '<br>主動：' + a.act + res,
        note: '副本「' + (d ? esc(d.n) : '') + '」入場：' + (d ? nm(d.fee.items[0][0]) + ' ×' + d.fee.items[0][1] : '') + '　失落的次元藝能・' + a.n + '：' + cnt('afk_art_' + k) + (s == null ? '（解放要 1）' : s < 3 ? '（★' + (s + 1) + ' 要 ' + STAR_NEED[s + 1] + '）' : ''),
        btns: btns }, 'data-art');
    });
    h += '<div class="ax-h">材料交換</div>';
    h += K.rowHtml({ key: 'swess', name: '次元精華', color: '#fde68a', note: '地獄精華 100 → 次元精華 1（持有 ' + cnt('afk_hell_essence').toLocaleString() + '／' + cnt(ESS).toLocaleString() + '）', btns: [['swap:ess', '交換', true]] }, 'data-art');
    h += K.rowHtml({ key: 'swstd', name: '次元至暗星塵', color: '#fde68a', note: '至暗星塵 50 → 次元至暗星塵 1（持有 ' + cnt('afk_dark_stardust').toLocaleString() + '／' + cnt(STD).toLocaleString() + '）', btns: [['swap:std', '交換', true]] }, 'data-art');
    h += '</div>';
    var top = div.scrollTop; div.innerHTML = h; div.scrollTop = top;
  };
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-art]'); if (!b) return;
    var a = String(b.dataset.art).split(':'), err = null;
    if (a[0] === 'go') { if (W.__afkRiftDg) W.__afkRiftDg.enter('art_' + a[1]); return; }
    if (a[0] === 'swap') err = A.swap(a[1]); else if (a[0] === 'unlock') err = A.unlock(a[1]); else if (a[0] === 'star') err = A.star(a[1]); else if (a[0] === 'open') err = A.open(); else if (a[0] === 'set') err = A.set(Number(a[1]), a[2] || null);
    if (err) sys('<span class="text-amber-300">' + esc(NPC_N) + '：' + esc(err) + '</span>');
    try { render(document.getElementById('interaction-content')); } catch (e2) {}
  }, true);
  var addNpc = function () { try { var tw = DB.towns && DB.towns.town_sherine; if (!tw || (tw.npcs || []).some(function (x) { return x && x.id === NPC; })) return; K.addNpc('town_sherine', { id: NPC, n: NPC_N, title: '次元藝能', type: 'quest', classicHide: true, d: '六個藝能賦予副本的入口；解放、升星次元藝能，開次元精通欄。' }); if (K.hookNpc && !addNpc.h) { addNpc.h = 1; K.hookNpc(NPC, NPC_N, '次元藝能', render); } } catch (e) {} };
  addNpc(); W.addEventListener('load', function () { addNpc(); setTimeout(addNpc, 2000); });

  // ── 效果 ──
  // 11-19 01:47 Ping「偏低的黑暗妖精、暗黑騎士、幻術士 可以提升 約比最強的弱 0.9」：裝著次元藝能時，這三個職業自己的出手傷害 ×CF（實測校正）
  var CF = { dark: 1, darkknight: 1, illusion: 1 };
  var anyArt = function (p) { var r = p && p.afkArts; if (!r || !r.slot) return false; for (var i = 0; i < r.slot.length; i++) if (r.slot[i] && act(p, r.slot[i])) return true; return false; };
  var B = { horn: 0, hornCd: 0, lightCd: 0, hardinCd: 0, hardin: false };
  var debuffed = function (m) { if (!m) return false; var t = now(); if ((m._dimInk || 0) > t || (m._artBurn && m._artBurn.until > t) || (m._dimBurn && m._dimBurn.until > t)) return true; var st = m.st || {}; return Object.keys(st).some(function (k) { return Number(st[k]) > 0 && k !== 'mrhalf'; }); };
  var hookOut = function () {
    var C = W.AFK_CARD_COMBAT; if (!C || typeof C.damage !== 'function' || C.__afkArts) return; C.__afkArts = true;
    var o = C.damage, depth = 0;
    C.damage = function (actor, target, amount, opt) {
      if (depth > 0) return o.apply(this, arguments);   // 巢狀（追擊、連鎖、觸發）不再乘一次
      depth++; try { return outerD.apply(this, arguments); } finally { depth--; }
    };
    var outerD = function (actor, target, amount, opt) {
      var p = P();
      try {
        if (p && amount > 0 && target && !target._isAlly && target !== p && !(target.cls && target.eq)) {
          var t = now();
          if (actor === p) {
            var mul = 1, m;
            if ((m = act(p, 'horn'))) mul += 0.12 * m;
            if ((m = act(p, 'ember')) && ((target._artBurn && target._artBurn.until > t) || (target._dimBurn && target._dimBurn.until > t))) mul += 0.15 * m;
            if ((m = act(p, 'ink')) && debuffed(target)) mul += 0.15 * m;
            var skill = opt && !opt.packet && (opt.kind === 'magic' || opt.kind === 'mag' || opt.skillId);
            if ((m = act(p, 'hardin')) && skill) { mul += 0.30 * m; if (B.hardin) { B.hardin = false; mul *= 3; clog('<span class="font-bold" style="color:#a78bfa">【哈汀】</span>這一招 ×3。'); } }
            if ((target._artInk || 0) > t) mul += 0.10;
            var cf = CF[p.cls]; if (cf && cf !== 1 && anyArt(p)) mul *= cf;   // 11-19 Ping：偏低職業的藝能補正
            amount *= mul;
          }
          if (B.horn > t && (actor === p || (p.allies || []).indexOf(actor) >= 0) && act(p, 'horn')) amount *= 1 + 0.25 * act(p, 'horn');
        }
      } catch (e) {}
      var r = o.call(this, actor, target, amount, opt);
      try {
        if (p && actor === p && r > 0 && target && !target._isAlly && !(opt && opt._dimNested)) {
          var t2 = now(), m2;
          if ((m2 = act(p, 'ember')) && Math.random() < 0.20) { var b = target._artBurn && target._artBurn.until > t2 ? target._artBurn : (target._artBurn = { n: 0, per: 0, until: 0 }); b.n = Math.min(3, b.n + 1); var cap = 0; try { cap = W.__afkArtRes && W.__afkArtRes.S.ema > 0 ? W.__afkArtRes.S.ema * 2 : 0; } catch (e8) {} b.per = Math.max(b.per, (cap > 0 ? Math.min(r, cap) : r) * 0.25 * m2);   /* 11-18 21:04 調到兩格 ★3 ≈ ×3：50%／5 層 → 25%／3 層；燃燒以「那一擊」算，但一擊最多算平均傷害的 2 倍（大招、觸發魔法不會讓燃燒爆掉） */ b.until = t2 + 60; }
          if ((m2 = act(p, 'ink')) && Math.random() < 0.15) { target._dimInk = t2 + 60; target._dimInkK = Math.max(target._dimInkK || 0, 0.4); target._artInk = t2 + 60; }
        }
      } catch (e) {}
      return r;
    };
  };
  (W.__afkTakenMods = W.__afkTakenMods || []).push(function (ent, mob) {
    var p = P(); if (!p || ent !== p) return 1; var k = 1, m;
    if ((m = act(p, 'light'))) k -= 0.15 * m;
    if ((m = act(p, 'ink')) && mob && (mob._dimInk || 0) > now()) k -= 0.20 * m;
    return Math.max(0, k);
  });
  var hookIn = function () {
    var R = W.AFK_RELIC_RUNTIME; if (!R || typeof R.incoming !== 'function' || R.__afkArts) return; R.__afkArts = true;
    var o = R.incoming;
    R.incoming = function (target, damage, attacker, opts) { var out = o.apply(this, arguments); try { var p = P(), m; if (p && target === p && typeof out === 'number' && (m = act(p, 'sea')) && opts && /mag/.test(String(opts.kind || opts.type || ''))) out *= 1 - Math.min(0.9, 0.20 * m); } catch (e) {} return out; };
  };
  if (typeof W.foulWaterHealMult === 'function') {
    var oF = W.foulWaterHealMult;
    W.foulWaterHealMult = function (t) { var v = oF.apply(this, arguments); try { var m; if (t === P() && (m = act(t, 'light'))) v *= 1 + 0.30 * m; } catch (e) {} return v; };
    try { (0, eval)('foulWaterHealMult = window.foulWaterHealMult'); } catch (e) {}
  }
  if (typeof W.recomputeStats === 'function') {
    var oR = W.recomputeStats;
    W.recomputeStats = function () {
      var r = oR.apply(this, arguments);
      try {
        var p = P(), m; if (!p || !p.d) return r;
        if ((m = act(p, 'sea'))) {
          ['resFire', 'resWater', 'resWind', 'resEarth'].forEach(function (k) { p.d[k] = (Number(p.d[k]) || 0) + Math.round(150 * m); });
          var ad = 0; try { ['wpn', 'offwpn'].forEach(function (sl) { var e = p.eq && p.eq[sl], a = e && typeof getAttrAffix === 'function' ? getAttrAffix(e.attr) : null; if (a) ad += Number(a.dmg) || 0; }); } catch (e3) {}
          if (ad > 0) p.d.extraDmg = (Number(p.d.extraDmg) || 0) + Math.round(ad * 0.6 * m);   // 屬性段（屬性詞綴的額外傷害）+50%
        }
        if ((m = act(p, 'horn')) && B.horn > now()) { var o0 = Number(p.d.atkSpdPct) || 0, add = 15 * m; p.d.atkSpdPct = o0 + add; if (p.d.aspd > 0) p.d.aspd *= (1 + o0 / 100) / (1 + (o0 + add) / 100); }
      } catch (e) {}
      return r;
    };
  }
  // 施法間隔（哈汀）：走新特效引擎的「施法速度」
  var regNew = function () { if (regNew.done || !W.__afkNewFx || !W.__afkNewFx.add) return; regNew.done = true; W.__afkNewFx.add(function (ent) { var m = act(ent, 'hardin'); return m && ent === P() ? [['cast', 0.15 * m]] : []; }); };
  regNew(); W.addEventListener('load', regNew);
  // 次元裂縫：侵蝕扣血減免（殘光）、抗性最低保留（海神）
  var riftHook = function () {
    var DR = W.__afkDimRift; if (!DR || !DR.REDUCE || DR.REDUCE.__afkArts) return; DR.REDUCE.__afkArts = true;
    var st = function (p) { var r = p && p.afkArts; return r && r.un ? r.un.light : null; };
    DR.REDUCE.push(['次元藝能・殘光', 1.5, function (p) { return act(p, 'light') > 0; }]);
    DR.REDUCE.push(['次元藝能・殘光★1', 0.45, function (p) { return act(p, 'light') > 0 && st(p) >= 1; }]);
    DR.REDUCE.push(['次元藝能・殘光★2', 0.45, function (p) { return act(p, 'light') > 0 && st(p) >= 2; }]);
    DR.REDUCE.push(['次元藝能・殘光★3', 0.9, function (p) { return act(p, 'light') > 0 && st(p) >= 3; }]);
  };
  W.addEventListener('load', riftHook); setTimeout(riftHook, 3000);
  var oFloor = W.__afkEroFloorEle;
  W.__afkSeaEleCut = function (ent) { try { var m = ent === P() ? act(ent, 'sea') : 0; return m ? Math.min(0.9, 0.20 * m) : 0; } catch (e) { return 0; } };   // 受到的屬性傷害 −15%（afk-mobmagic 的屬性段用）
  W.__afkEroFloorEle = function (p, k) { var v = 0; try { v = typeof oFloor === 'function' ? Number(oFloor(p, k)) || 0 : 0; var m = act(p, 'sea'); if (m && /^res(Fire|Water|Wind|Earth)$/.test(k)) v += 200 * m; } catch (e) {} return v; };
  // 每秒：號角、殘光、熾燼燃燒、哈汀
  if (typeof W.tick === 'function') {
    var oT = W.tick;
    W.tick = function () {
      var t0 = now(), r = oT.apply(this, arguments);
      try {
        var t = now(), p = P(); if (!p || p.dead || t === t0 || t % 10) return r;
        var fight = (typeof mapState !== 'undefined' && !/^town_/.test(String(mapState.current || ''))) && (mapState.mobs || []).some(function (m) { return m && !m._dead && m.curHp > 0; });
        if (act(p, 'horn') && fight && t >= B.hornCd) { B.hornCd = t + 450; B.horn = t + 150; try { if (W.__afkArtsHorn) W.__afkArtsHorn(p, t); } catch (e9) {} try { calcStats(); } catch (e) {} setTimeout(function () { try { calcStats(); } catch (e) {} }, 15100); clog('<span class="font-bold" style="color:#fbbf24">【號角】</span>15 秒內全隊造成的傷害 +' + Math.round(25 * act(p, 'horn')) + '%。'); }
        if (act(p, 'light') && t >= B.lightCd) { B.lightCd = t + 450; var dr = p.afkDimRift; if (dr && dr.light > 0) { dr.light = Math.max(0, dr.light - 5); try { calcStats(); } catch (e) {} } }
        if (act(p, 'hardin') && !B.hardin && t >= B.hardinCd) { B.hardin = true; B.hardinCd = t + 150; }
        (mapState.mobs || []).forEach(function (m, i) {
          var b = m && !m._dead && m.curHp > 0 && m._artBurn; if (!b || b.until <= t) return;
          var d = Math.floor(b.per * b.n); if (d <= 0) return;
          try { var C = W.AFK_CARD_COMBAT; if (C) d = Math.floor(C.damage(p, m, d, { kind: 'magic', _dimNested: true })) || d; } catch (e) {}
          m.curHp -= d; if (m.curHp <= 0 && typeof killMob === 'function') killMob(i);
        });
      } catch (e) {}
      return r;
    };
  }
  var hookAll = function () { hookOut(); hookIn(); };
  hookAll(); W.addEventListener('load', function () { hookAll(); setTimeout(hookAll, 3000); });
  W.__afkDimArts = { ART: ART, act: act, rec: rec, A: A, render: render, B: B, MULT: MULT, CF: CF };
})();

}catch(e){try{console.error("[pack] afk-dimarts.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-dimarts2.js */
/* ============================================================================
 * afk-dimarts2.js — 次元藝能 第三版「職業共鳴」（Ping 11-18 20:30 開始製作；設計稿 Projects claude/dim-arts-v3-design.md）
 *
 *   每個藝能除了共通效果（afk-dimarts），再依職業多一條共鳴（8 本職＋5 覺醒職業）。
 *   倍數：藝能星數（afk-dimarts MULT）×職業倍數：
 *     職業進化（同職業路線）×1.25；職業轉職（融合外職）本職、外職兩條都有，各 ×0.9；職業覺醒 ×1.15；都沒有 ×1。
 *   機率、冷卻、次數上限不跟著乘；只算你本人。
 *   「攻擊力 N%」＝你最近打出的傷害（移動平均）× N%。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window;
  if (typeof DB === 'undefined') return;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var S0 = function () { return (typeof state !== 'undefined' && state) ? state : {}; };
  var now = function () { return Number(S0().ticks) || 0; };
  var rnd = function () { return Math.random(); };
  var mobs = function () { return ((typeof mapState !== 'undefined' && mapState.mobs) || []).filter(function (m) { return m && !m._dead && m.curHp > 0 && !m._isAlly && !m.isAlly; }); };
  var tgt = function () { var t = null; try { t = typeof getTarget === 'function' ? getTarget() : null; } catch (e) {} return t && !t._dead && t.curHp > 0 ? t : mobs()[0] || null; };
  var clog = function (h) { try { if (typeof logCombat === 'function' && !S0().ff) logCombat(h, 'player-special'); } catch (e) {} };
  var tag = function (n, t) { return '<span class="font-bold" style="color:#67e8f9">【' + n + '】</span>' + (t || ''); };
  var R = function () { return W.AFK_RELIC_RUNTIME && W.AFK_RELIC_RUNTIME.api; };
  var X = function () { return W.__afkProc; };
  var DA = function () { return W.__afkDimArts; };

  // ── 職業與倍數 ──
  var CN = { '王族': 'royal', '騎士': 'knight', '妖精': 'elf', '法師': 'mage', '黑暗妖精': 'dark', '龍騎士': 'dragon', '幻術士': 'illusion', '戰士': 'warrior' };
  var AWK = { thunder: 1, berserker: 1, paladin: 1, darkknight: 1, runeblade: 1 };
  var routeOf = function (p) { try { var r = p.classPath && p.classPath.route, C = W.LineageClassCore; return r && C && C.trees ? C.trees.get(r) : null; } catch (e) { return null; } };
  var RK = null, RKp = null, RKt = -1;
  var resList = function (p) {   // [[職業, 倍數], …]
    var t = now(); if (RK && RKp === p && RKt === t) return RK;
    var c = p.cls, out;
    if (AWK[c]) out = [[c, 1.15]];
    else {
      var tr = routeOf(p);
      if (tr && tr.requiresFusionTransfer && CN[tr.partner]) out = [[c, 0.9], [CN[tr.partner], 0.9]];
      else if (tr && (p.classPath.stage || 0) > 0) out = [[c, 1.25]];
      else out = [[c, 1]];
    }
    RK = out; RKp = p; RKt = t; return out;
  };
  // 共鳴倍數：沒裝這個藝能、或職業不符 → 0
  var M = function (art, cls) {
    var p = P(), D = DA(); if (!p || !D || p.classicMode) return 0; var a = D.act(p, art); if (!a) return 0;
    var k = 0; resList(p).forEach(function (x) { if (x[0] === cls) k = x[1]; }); return a * k * RS * (CK[cls] || 1);
  };

  // 11-19 01:47 Ping：偏低的黑暗妖精、暗黑騎士、幻術士提升到「約比最強的弱 0.9」→ 各自的共鳴倍數（實測校正）
  var CK = { dark: 1, darkknight: 1, illusion: 1 };
  var RS = 0.6;   // 11-18 21:04 Ping：兩格 ★3＝目前輸出 ×3 → 共鳴的數值整體 ×0.6（說明文字照 ★0 設計值）
  // ── 狀態 ──
  var S = { ema: 0, mapAt: '', once: {}, cd: {}, horn: 0, hornEnd: 0 };
  var resetFight = function () { var cur = (typeof mapState !== 'undefined' && mapState.current) || ''; if (cur !== S.mapAt) { S.mapAt = cur; S.once = {}; } };
  var cdOk = function (k, ticks) { var t = now(); if ((S.cd[k] || 0) > t) return false; S.cd[k] = t + ticks; return true; };
  var atk = function (p) { var v = S.ema; if (!(v > 0)) { var d = p.d || {}; v = (Number(d.meleeDmg) || 0) + (Number(d.extraDmg) || 0) + 20; } return v; };
  var inner = 0;
  var hurt = function (m, amt, type) {   // 直接打（不再觸發共鳴）
    var p = P(), api = R(); if (!p || !m || m._dead || !(m.curHp > 0) || !(amt > 0)) return 0;
    inner++;
    try {
      // 直接扣血：不走出手流程（不會觸發武器特效、遺物追擊、轉生技藝的追加），只套魔防（魔法）或傷害減免（物理）
      var d = Math.floor(amt);
      if (type === 'magic') { try { d = Math.floor(d * ((W.mrMult || function () { return 1; })(Number(m.mr) || 0))); } catch (e) {} }
      else if (type !== 'true') d = Math.max(1, d - (Number(m.dr) || 0));
      return X() ? X().hitMob(m, d) : 0;
    } catch (e) { return 0; } finally { inner--; }
  };
  var stun = function (m, sec) { var api = R(); if (!api || !m || m.boss) return; try { api.status(m, 'stun', sec, 1); } catch (e) {} };
  var heal = function (e, n) { if (!e || !(n > 0)) return; var p = P(); if (e === p) p.hp = Math.min(p.mhp, (p.hp || 0) + Math.floor(n)); else if (!e._downed && e.curHp > 0) e.curHp = Math.min(e.mhp, e.curHp + Math.floor(n)); };
  var party = function (p) { return [p].concat(GiranPartyView.combatAllies(p).filter(function (a) { return a && !a._downed && a.curHp > 0; })); };
  var allyOf = function (a) { var p = P(); return !!(p && a && (p.allies || []).indexOf(a) >= 0); };
  var burning = function (m) { var t = now(); return !!(m && ((m._artBurn && m._artBurn.until > t) || (m._dimBurn && m._dimBurn.until > t) || (m._art2Fire || 0) > t)); };
  var inked = function (m) { return !!(m && ((m._artInk || 0) > now() || (m._dimInk || 0) > now())); };
  var ignite = function (m, per) { var t = now(), b = m._artBurn && m._artBurn.until > t ? m._artBurn : (m._artBurn = { n: 0, per: 0, until: 0 }); b.n = Math.min(5, b.n + 1); b.per = Math.max(b.per, per); b.until = t + 60; };
  var ink = function (m) { m._artInk = now() + 60; m._dimInk = now() + 60; m._dimInkK = Math.max(m._dimInkK || 0, 0.4); };
  var isNight = function () { var h = new Date(Date.now() + 8 * 3600000).getUTCHours(); return h >= 18 || h < 6; };
  var moving = function (p) { try { var mv = W.AFK_RELIC_RUNTIME.state(p, '_movement'); return !!(mv && mv.moving); } catch (e) { return false; } };
  var skillHit = function (opt) { return !!(opt && !opt.packet && (opt.kind === 'magic' || opt.kind === 'mag' || opt.skillId || opt.kind === 'skill')); };
  var holyEnt = function (m) { return m && /不死|惡魔|黑暗/.test(String(m.race || '')) || (m && m.un); };
  var classSkill = function (opt, re) { var id = (opt && (opt.skillId || opt.skill)) || S.lastSk; var sk = id && DB.skills[id]; return !!(sk && re.test(String(sk.n || ''))); };

  // ── 號角吹響（afk-dimarts 呼叫）──
  W.__afkArtsHorn = function (p, t) {
    S.horn = t; S.hornEnd = t + 150; S.drum = 0; var ms = mobs(), x;
    if ((x = M('horn', 'royal'))) { S.guard = t + 150; clog(tag('王者凱旋', '三名亡靈近衛從你的傭兵影子裡站起來。')); }
    if ((x = M('horn', 'knight'))) { ms.forEach(function (m) { stun(m, 2); hurt(m, Math.min((m.boss || m._train ? 0.015 : 0.15) * (m.hp || m.curHp), atk(p) * 10) * x, 'physical'); }); clog(tag('衝鋒號', '一路衝過整個戰場。')); }
    if ((x = M('horn', 'mage'))) S.chant = 3;
    if ((x = M('horn', 'dark'))) { S.assassin = x; clog(tag('暗殺號令', '你消失在陰影裡。')); }
    if ((x = M('horn', 'illusion'))) { S.confuse = t + 50; ms.forEach(function (m) { if (!m.boss) stun(m, 5); }); clog(tag('幻聽', '敵人開始互相攻擊。')); }
    if ((x = M('horn', 'thunder'))) { for (var i = 0; i < 10 && ms.length; i++) { var m0 = ms[Math.floor(rnd() * ms.length)]; hurt(m0, atk(p) * 2 * x, 'magic'); m0._art2Mark = (m0._art2Mark || 0) + 1; } clog(tag('雷鳴', '十道雷落下。')); }
    if ((x = M('horn', 'berserker'))) { if (p.hp > p.mhp * 0.3) p.hp = Math.floor(p.mhp * 0.3); S.howl = t + 150; clog(tag('狂嚎')); }
    if ((x = M('horn', 'paladin'))) { S.angel = t + 150; clog(tag('天使之號', '三名光之天使降下。')); }
    if ((x = M('horn', 'darkknight'))) { var n = (S.deaths || []).filter(function (d) { return d > t - 100; }).length; S.ghost = { n: Math.min(10, n), until: t + 150 }; if (n) clog(tag('亡者號角', n + ' 隻亡靈站了起來。')); }
    if ((x = M('horn', 'runeblade'))) { S.swords = t + 150; clog(tag('劍之號令', '六把飛劍環繞在你身邊。')); }
    if (M('horn', 'dragon')) S.dragonForm = t + 150;
  };

  // ── 造成傷害 ──
  var hookOut = function () {
    var C = W.AFK_CARD_COMBAT; if (!C || typeof C.damage !== 'function' || C.__afkArts2) return; C.__afkArts2 = true;
    var o = C.damage, depth = 0;
    C.damage = function (actor, target, amount, opt) {
      var p = P(); opt = opt || {};
      if (depth > 0) return o.apply(this, arguments);   // 巢狀（追擊、連鎖、觸發）不再乘一次，免得倍率疊上去
      depth++; try { return outer.apply(this, arguments); } finally { depth--; }
    };
    var outer = function (actor, target, amount, opt) {
      var p = P(); opt = opt || {};
      if (inner || opt._dimNested || !p || !(amount > 0) || !target || target === p || target._isAlly || (target.cls && target.eq)) {
        // 傭兵、亡靈近衛類：王族密詔／燃燒中焦土／王冠
        if (!inner && p && actor && allyOf(actor) && amount > 0 && target && !target._isAlly) {
          var t0 = now(), mm = 1;
          if ((S.crown || 0) > t0) mm *= 2;
          if ((S.scorch || 0) > t0 && M('ember', 'royal')) mm *= 1 + 0.3 * M('ember', 'royal');
          if (S.envoy && S.envoy.a === actor && S.envoy.until > t0) mm *= 1.6;
          amount *= mm;
        }
        var r0 = o.apply(this, [actor, target, amount, opt]);
        try { if (!inner && p && actor && allyOf(actor) && r0 > 0 && S.envoy && S.envoy.a === actor && S.envoy.until > now()) heal(p, r0 * 0.3 * (M('ink', 'royal') || 1)); } catch (e) {}
        return r0;
      }
      var t = now(), x, mul = 1, add = 0, normal = !!opt.packet, skill = skillHit(opt) || (!normal && (S.lastSkAt || -9) === t);
      try {
        if (actor === p) {
          if ((x = M('horn', 'dark')) && S.assassin && normal) { mul *= 1 + 3 * S.assassin; S.assassin = 0; clog(tag('暗殺號令', '背後一擊。')); }
          if ((x = M('ink', 'dark')) && S.inkHideEnd && t >= S.inkHideEnd && normal) { mul *= 1 + 2 * x; S.inkHideEnd = 0; }
          if ((x = M('hardin', 'berserker'))) { var lo = S.minHp == null ? 1 : S.minHp; mul *= 1 + Math.min(0.9, Math.max(0, 1 - lo)) * x; }
          if ((x = M('horn', 'berserker')) && (S.howl || 0) > t) mul *= 1 + 0.5 * x;   /* 測試後下修：×2 → ×(1＋0.5×倍數) */
          if ((x = M('ember', 'berserker')) && S.bloodStack) mul *= 1 + Math.min(0.6 * x, S.bloodStack * 0.03 * x);
          if ((x = M('hardin', 'warrior'))) mul *= 1 + Math.min(0.3, Math.floor((S.kills || 0) / 100) * 0.01) * x;
          if ((x = M('horn', 'warrior')) && (S.hornEnd || 0) > t && normal) { S.drum = Math.min(20, (S.drum || 0) + 1); mul *= 1 + S.drum * 0.02 * x; }
          if ((x = M('ink', 'warrior')) && (target._art2Armor || 0) > t && !skill) mul *= 1 + 0.3 * x;
          if ((x = M('ember', 'illusion')) && (target._art2Fire || 0) > t) mul *= 1 + 0.15 * x;
          if ((x = M('light', 'paladin'))) { var lt = (p.afkDimRift && p.afkDimRift.light) || 0; if (lt > 0) mul *= 1 + 0.03 * lt * x; }
          if ((x = M('hardin', 'paladin')) && (S.blessing || 0) > t) mul *= 1 + 0.3 * x;
          if ((x = M('hardin', 'darkknight')) && target._art2Grim && target._art2Grim.until > t) mul *= 1 + Math.min(0.5, target._art2Grim.n * 0.05) * x;
          if ((x = M('sea', 'runeblade')) && target.e && target.e !== 'none') mul *= 1 + 0.2 * x;
          if ((x = M('hardin', 'runeblade')) && normal) { var nm = (p.skills || []).filter(function (id) { var k = DB.skills[id]; return k && k.reqM != null && k.type === 'atk'; }).length; mul *= 1 + Math.min(0.4, nm * 0.01) * x; if (S.runeNext) { add += S.runeNext; S.runeNext = 0; } }
          if ((x = M('sea', 'mage')) && S.ebb && skill) { mul *= 1 + x; S.ebb = false; clog(tag('潮汐魔力', '退潮——這一招 ×' + (1 + x).toFixed(1) + '。')); }
          if ((x = M('hardin', 'thunder'))) { S.tCount = (S.tCount || 0) + 1; if (S.tCount >= 10) { S.tCount = 0; mul *= 1 + 4 * x; clog(tag('審判之雷')); } }
          if ((x = M('ink', 'mage')) && (target._art2Seal || 0) > t) mul *= 1 + (target.boss ? 0.25 : 0.5) * x;
          if ((x = M('ink', 'thunder')) && (target._art2Black || 0) > t) mul *= 1 + 0.3 * x;
          if ((x = M('ink', 'dragon')) && (target._art2DragonInk || 0) > t) mul *= 1 + 0.3 * x;
          if (target._art2Dream && target._art2Dream.until > t && M('ink', 'illusion')) target._art2Dream.acc += amount * 0.5 * M('ink', 'illusion');
        }
      } catch (e) {}
      var r = o.apply(this, [actor, target, amount * mul + add, opt]);
      if (!(r > 0) || actor !== p) return r;
      try {
        var mm2 = mobs().filter(function (m) { return m !== target; });
        if (normal || skill) S.ema = S.ema ? S.ema * 0.95 + r * 0.05 : r;
        if (skill) S.castAt = now();
        if (normal && opt.packet.crit) { S.crits = (S.crits || []).concat([r]).slice(-5); }
        // 騎士：破浪
        if ((x = M('sea', 'knight')) && normal) { var w = r * 0.2 * x; mm2.slice(0, 3).forEach(function (m) { hurt(m, w); w *= 0.7; }); }
        // 妖精：森林迴聲、元素譜系
        if ((x = M('horn', 'elf')) && normal) { S.arrows = (S.arrows || 0) + 1; if (S.arrows >= 11) { S.arrows = 0; var all = mobs(); for (var i = 0; i < 10 && all.length; i++) hurt(all[Math.floor(rnd() * all.length)], r * 0.4 * x); clog(tag('森林迴聲', '第 11 箭分裂成 10 支追蹤箭。')); } }
        var skE = S.lastSk && DB.skills[S.lastSk] ? (DB.skills[S.lastSk].ele || DB.skills[S.lastSk].reqEle || '') : '';
        if ((x = M('hardin', 'elf')) && skill && (opt.element || skE)) { S.ele = S.ele || {}; S.ele[opt.element || skE] = 1; if (['fire', 'water', 'wind', 'earth'].every(function (e) { return S.ele[e]; })) { S.ele = {}; for (var j = 0; j < 4; j++) mobs().forEach(function (m) { hurt(m, atk(p) * 3 * x, 'magic'); }); clog(tag('四元素合奏')); } }
        if ((x = M('ink', 'elf')) && isNight()) target._art2Blind = now() + 30;
        // 法師
        if ((x = M('horn', 'mage')) && S.chant > 0 && skill) { S.chant--; mm2.forEach(function (m) { hurt(m, r, 'magic'); }); }
        if ((x = M('light', 'mage')) && skill && (S.echoAt || 0) !== now()) { S.echoAt = now(); (S.echo = S.echo || []).push({ at: now() + 60, m: target, v: r * 0.4 * x }); }
        if ((x = M('ink', 'mage')) && skill && rnd() < 0.15) { target._art2Seal = now() + 30; stun(target, 3); }
        // 黑暗妖精：殘影
        if ((x = M('light', 'dark')) && normal && S.shadows) { S.shadows = S.shadows.filter(function (u) { return u > now(); }); S.shadows.forEach(function () { hurt(target, r * 0.5 * x); }); }
        // 龍騎士：龍吼
        if ((x = M('horn', 'dragon')) && normal && (S.dragonForm || 0) > now()) mm2.slice(0, 2).forEach(function (m) { hurt(m, r * x); });
        if ((x = M('sea', 'dragon')) && (S.waterDragon || 0) > now()) hurt(target, r * 2 * x, 'magic');
        if ((x = M('hardin', 'dragon')) && skill && classSkill(opt, /龍|屠宰|血之渴望|奪命|岩漿|護衛毀滅|恐懼|驚悚/)) { S.words = (S.words || 0) + 1; if (S.words >= 4) { S.words = 0; mobs().forEach(function (m) { stun(m, 2); m._art2DragonInk = now() + 100; }); clog(tag('真龍語', '全場暈眩 2 秒。')); } }
        // 幻術士：幻火
        if ((x = M('ember', 'illusion'))) target._art2Fire = now() + 60;
        // 戰士：熔鐵斧、墨甲破碎
        if ((x = M('ember', 'warrior')) && normal && p.eq && p.eq.offwpn) { target._art2Alt = (target._art2Alt || 0) + 1; if (target._art2Alt >= 6) { target._art2Alt = 0; hurt(target, atk(p) * 6 * x, 'magic'); clog(tag('熔鐵斧')); } }
        if ((x = M('ink', 'warrior')) && normal && opt.packet.crit && rnd() < 0.3) target._art2Armor = now() + 100;
        if ((x = M('sea', 'warrior')) && normal && S.wave) { S.wave = false; mobs().forEach(function (m) { hurt(m, atk(p) * 3 * x); }); clog(tag('怒濤')); }
        // 雷神：雷火、黑雷、雷雨
        if ((x = M('ember', 'thunder')) && skill && target._artBurn && target._artBurn.until > now() && (target._art2Boom || 0) <= now()) { target._art2Boom = now() + 100; var b = target._artBurn, left = Math.max(0, (b.until - now()) / 10); hurt(target, b.per * b.n * left, 'magic');   /* 測試後下修：剩下的燃燒一次打完（不再 ×1.5） */ target._artBurn = null; clog(tag('雷火', '燃燒一次引爆。')); }
        if ((x = M('ink', 'thunder'))) { target._art2Mark = (target._art2Mark || 0) + 1; if (target._art2Mark >= 5) { target._art2Mark = 0; target._art2Black = now() + 50; if (!target.boss) { try { R().status(target, 'silence', 3, 1); } catch (e) {} } } }
        if ((x = M('sea', 'thunder')) && (S.rain || 0) > now() && skill) mm2.slice(0, 2).forEach(function (m) { hurt(m, r * 0.5 * x, 'magic'); });
        // 狂戰士、熾燼：燃血；吸血
        if ((x = M('horn', 'berserker')) && (S.howl || 0) > now()) heal(p, r * 0.1 * x);
        if ((x = M('light', 'berserker')) && p.hp < p.mhp * 0.2) heal(p, r * 0.5 * x);
        if ((x = M('light', 'warrior')) && (S.unfall || 0) > now()) heal(p, r * 0.3 * x);
        // 神聖劍士：聖火
        if ((x = M('ember', 'paladin')) && holyEnt(target) && burning(target)) hurt(target, r * 0.5 * x, 'magic');
        if ((x = M('hardin', 'paladin')) && skill) { S.pages = (S.pages || 0) + 1; if (S.pages >= 7) { S.pages = 0; S.blessing = now() + 100; clog(tag('聖典', '神的祝福降在全隊身上。')); } }
        // 暗黑騎士：深淵契約
        if ((x = M('ink', 'darkknight')) && S.abyss && S.abyss.until > now() && normal && S.abyss.pool > 0) { var a1 = Math.min(S.abyss.pool, S.abyss.per); S.abyss.pool -= a1; hurt(target, a1, 'magic'); }
        // 魔劍士：飛劍、熔劍、墨刃、魔劍典籍
        if ((x = M('horn', 'runeblade')) && (S.swords || 0) > now() && normal) for (var s1 = 0; s1 < 6; s1++) hurt(target, r * 0.3 * x);
        if ((x = M('ember', 'runeblade')) && skill) (S.melt = S.melt || []).push({ at: now() + 30, m: target, v: atk(p) * 0.8 * x });
        if ((x = M('ink', 'runeblade')) && S.inkBlade > 0) { S.inkBlade--; ink(target); }
        if ((x = M('hardin', 'runeblade')) && skill) S.runeNext = Math.min(r, (S.ema || r) * 2) * 0.5 * x;   /* 一招最多算平均傷害 2 倍 */
        // 號角：王族亡靈近衛（每次你打中都跟著打）
        if ((x = M('horn', 'royal')) && (S.guard || 0) > now() && normal) for (var g = 0; g < 3; g++) hurt(target, r * 0.5 * x);
        // 亡者號角
        if ((x = M('horn', 'darkknight')) && S.ghost && S.ghost.until > now() && normal) for (var g2 = 0; g2 < S.ghost.n; g2++) hurt(target, r * 0.3 * x);
      } catch (e) { console.warn('[AFK-dimarts2] out', e); }
      return r;
    };
  };

  // ── 受到傷害 ──
  (W.__afkTakenMods = W.__afkTakenMods || []).push(function (ent, mob) {
    var p = P(); if (!p || !ent) return 1; var t = now(), k = 1, x;
    try {
      if (ent === p) {
        if ((S.unfall || 0) > t) return 0;
        if ((S.waterDragon || 0) > t) return 0;
        if ((S.inkHide || 0) > t) return 0;
        if (mob && (mob._art2Mute || 0) > t) return 0;
        if (mob && (mob._art2Blind || 0) > t && isNight() && M('ink', 'elf')) return mob.boss ? 0.5 : 0;
        if (mob && (S.confuse || 0) > t && mob.boss && M('horn', 'illusion')) return 0;
        if ((x = M('sea', 'elf')) && (S.song || 0) > t && moving(p)) k *= 1 - 0.3 * x;
        if ((x = M('horn', 'dragon')) && (S.dragonForm || 0) > t) k *= 1 - Math.min(0.6, 0.2 * x);
        if ((x = M('light', 'dragon')) && S.scales) k *= 1 - Math.min(0.6, S.scales * 0.02 * x);
        if ((x = M('sea', 'darkknight'))) k *= 1 - Math.min(0.5, 0.2 * x);
        if ((x = M('hardin', 'knight')) && mob) { var key = (mob.n || '') + '|' + (mob._lastKind || ''); if (S.book && S.book[key]) k *= 0.5; }
        if ((x = M('hardin', 'paladin')) && (S.blessing || 0) > t) k *= 1 - Math.min(0.6, 0.3 * x);
      } else if (allyOf(ent)) {
        if ((S.crown || 0) > t) return 0;
        if ((x = M('hardin', 'paladin')) && (S.blessing || 0) > t) k *= 1 - Math.min(0.6, 0.3 * x);
      }
    } catch (e) {}
    return Math.max(0, k);
  });
  var hookX = function () {
    var x0 = X(); if (!x0 || hookX.done) return; hookX.done = true;
    x0.on('taken', function (ent, dmg, mob, kind) {
      var p = P(); if (!p || ent !== p || !(dmg > 0)) return dmg; var t = now(), x;
      try {
        if (mob) mob._lastKind = kind || '';
        if ((x = M('light', 'darkknight')) && mob && (mob.e === 'light' || /光|神聖|天使/.test(String(mob.n || '')))) { heal(p, dmg); return 0; }
        if ((x = M('hardin', 'knight')) && mob) { S.book = S.book || {}; var key = (mob.n || '') + '|' + (kind || ''); if (!S.book[key] && Object.keys(S.book).length < 5) S.book[key] = 1; }
        if ((x = M('ember', 'knight'))) { S.heat = (S.heat || 0) + dmg * 0.2; if (S.heat >= p.mhp * 0.5) { var h = S.heat; S.heat = 0; mobs().forEach(function (m) { hurt(m, h * 3 * x, 'magic'); }); clog(tag('熔爐盾', '熱量爆開。')); } }
        if ((x = M('ink', 'knight')) && mob && rnd() < 0.15) { mob._art2InkN = (mob._art2InkN || 0) + 1; if (mob._art2InkN >= 5) { mob._art2InkN = 0; mob._art2Mute = t + 50; clog(tag('黑盾', esc0(mob.n) + ' 5 秒內打不出傷害。')); } }
        if ((x = M('light', 'illusion')) && rnd() < 0.2) { S.shards = (S.shards || 0) + 1; if (S.shards >= 10) { S.shards = 0; S.phantom = t + 200; clog(tag('夢的碎片', '幻影的你站了起來。')); } }
        if ((x = M('sea', 'illusion')) && mob && /mag/.test(String(kind || ''))) hurt(mob, dmg * 0.15 * x, 'magic');
        if ((x = M('light', 'dragon'))) S.scales = Math.min(10, (S.scales || 0) + 1);
        if ((x = M('light', 'thunder'))) { S.charge = (S.charge || 0) + dmg * 0.2; if (S.charge >= p.mhp * 0.5) { var c = S.charge; S.charge = 0; mobs().forEach(function (m) { hurt(m, c * 2 * x, 'magic'); }); clog(tag('導雷針', '電荷放出。')); } }
        if ((x = M('ink', 'berserker'))) mobs().slice(0, 4).forEach(function (m) { hurt(m, dmg * 0.5 * x); ink(m); });
        if ((x = M('sea', 'warrior'))) { S.waveAcc = (S.waveAcc || 0) + dmg; if (S.waveAcc >= p.mhp * 0.25) { S.waveAcc = 0; S.wave = true; } }
        if ((x = M('light', 'runeblade')) && mob && S.runeLight) { S.runeLight = false; hurt(mob, dmg * 2 * x, 'magic'); clog(tag('符文之光', '反彈。')); }
        if ((S.oath || 0) > t) S.oathAcc = (S.oathAcc || 0) + dmg;
        S.tookAt = t; S.takenSum = (S.takenSum || 0) + dmg;
      } catch (e) {}
      return dmg;
    });
    x0.on('death', function () {
      var p = P(); if (!p) return false; resetFight(); var t = now(), x;
      if ((x = M('light', 'knight')) && !S.once.oath) { S.once.oath = 1; S.oath = t + 120; S.oathAcc = 0; p.hp = 1; clog(tag('不滅誓言', '你化成了光之騎士。')); return true; }
      if ((S.oath || 0) > t) { p.hp = 1; return true; }
      if ((x = M('light', 'warrior')) && cdOk('unfall', 900)) { S.unfall = t + 50; p.hp = 1; clog(tag('不倒者')); return true; }
      if ((S.unfall || 0) > t) { p.hp = 1; return true; }
      if ((x = M('light', 'royal')) && !S.once.crown) { S.once.crown = 1; S.crown = t + 100; S.crownKills = 0; p.hp = 1; clog(tag('王冠的餘暉', '王冠留在原地——10 秒內傭兵打倒 5 隻怪，你就回來。')); return true; }
      if ((S.crown || 0) > t) { p.hp = 1; return true; }
      return false;
    });
    x0.on('evade', function (mob) {
      var p = P(); if (!p) return; var x;
      if ((x = M('light', 'dark'))) { S.shadows = (S.shadows || []).filter(function (u) { return u > now(); }); if (S.shadows.length < 3) S.shadows.push(now() + 50); }
      if ((x = M('hardin', 'darkknight')) && mob) { var g = mob._art2Grim && mob._art2Grim.until > now() ? mob._art2Grim : (mob._art2Grim = { n: 0, until: 0 }); g.n = Math.min(10, g.n + 1); g.until = now() + 100; }
    });
    x0.on('kill', function (m) {
      var p = P(); if (!p || !m) return; var t = now(), x;
      S.kills = (S.kills || 0) + 1; (S.deaths = S.deaths || []).push(t); if (S.deaths.length > 30) S.deaths.shift();
      if ((S.crown || 0) > t) { S.crownKills = (S.crownKills || 0) + 1; if (S.crownKills >= 5) { S.crown = 0; p.hp = Math.max(p.hp, Math.floor(p.mhp * 0.5)); clog(tag('王冠的餘暉', '你重新戴上王冠。')); } }
      if ((x = M('ember', 'royal'))) S.scorch = t + 80;
      if ((x = M('ember', 'mage')) && m._artBurn && m._artBurn.until > t) { var b = m._artBurn; mobs().filter(function (y) { return y !== m; }).slice(0, 2).forEach(function (y) { y._artBurn = { n: b.n, per: b.per, until: t + 60 }; }); }
      if ((x = M('ember', 'dark')) && m.st && m.st.poison > 0) mobs().slice(0, 3).forEach(function (y) { try { R().status(y, 'poison', 5, 1); } catch (e) {} });
      if ((x = M('ink', 'paladin')) && inked(m)) party(p).forEach(function (e) { heal(e, e.mhp * 0.03 * x); });
      if ((x = M('ink', 'dragon')) && m.st && (m.st.expose || 0) > 0) { var y0 = mobs()[0]; if (y0) { y0.st = y0.st || {}; y0.st.expose = Math.min(3, (y0.st.expose || 0) + m.st.expose); } }
      if ((x = M('sea', 'berserker'))) { heal(p, p.mhp * 0.05 * x); S.streak = (S.lastKill && t - S.lastKill <= 50) ? (S.streak || 0) + 1 : 1; S.lastKill = t; if (S.streak >= 10) { S.streak = 0; party(p).forEach(function (e) { heal(e, e.mhp * 0.3 * x); }); clog(tag('血潮')); } }
      if ((x = M('ember', 'paladin')) && holyEnt(m)) party(p).forEach(function (e) { heal(e, e.mhp * 0.02 * x); });
    });
  };

  // ── 每秒 ──
  var tickSec = function () {
    var p = P(); if (!p || p.dead || p.classicMode) return; resetFight(); var t = now(), x, ms = mobs(), fight = ms.length > 0, T = tgt();
    // 狂戰士之書：最低 HP
    if (M('hardin', 'berserker')) { var r0 = p.hp / Math.max(1, p.mhp); S.minHp = S.minHp == null || !fight ? r0 : Math.min(S.minHp, r0); }
    if (!fight) return;
    // 王族
    if ((x = M('ember', 'royal')) && (S.scorch || 0) > t) ms.forEach(function (m) { hurt(m, p.mhp * 0.03 * x, 'magic'); });
    if ((x = M('ink', 'royal')) && cdOk('envoy', 300)) { var al = party(p).slice(1); if (al.length) { S.envoy = { a: al[Math.floor(rnd() * al.length)], until: t + 100 }; clog(tag('密詔', '密使出發了。')); } }
    if ((x = M('sea', 'royal')) && cdOk('tide', 600)) { party(p).forEach(function (e) { if (e !== p) { e.curHp = e.mhp; e.statuses = {}; } }); p.statuses = {}; S.immune = t + 50; clog(tag('潮汐徵召', '漲潮了。')); }
    if ((x = M('hardin', 'royal')) && T && cdOk('library', 100)) { var sks = []; GiranPartyView.combatAllies(p).forEach(function (a) { (a.skills || []).forEach(function (id) { var k = DB.skills[id]; if (k && k.type === 'atk' && k.dmgDice) sks.push(k); }); }); if (sks.length) { var k0 = sks[Math.floor(rnd() * sks.length)]; hurt(T, atk(p) * 2 * x, 'magic'); clog(tag('王室藏書', '你施放了「' + esc0(k0.n) + '」。')); } }
    if ((S.crown || 0) && S.crown <= t && S.crown > t - 10 && S.crownKills < 5) { S.crown = 0; p.hp = 0; try { if (typeof killPlayer === 'function') killPlayer(); } catch (e) {} }
    // 騎士：不滅誓言結束
    if (S.oath && S.oath <= t && S.oathAcc != null) { var acc = Math.min(S.oathAcc, p.mhp * 3) * (M('light', 'knight') || 1); S.oathAcc = null; S.oath = 0; if (T && acc > 0) { hurt(T, acc); clog(tag('不滅誓言', '光之騎士的一擊。')); } }
    // 妖精
    if ((x = M('light', 'elf')) && cdOk('sprout', 200)) { S.sprout = t + 100; var st0 = ms.find(function (m) { return !m.boss; }); if (st0) stun(st0, 2); }
    if ((x = M('light', 'elf')) && (S.sprout || 0) > t) party(p).forEach(function (e) { heal(e, e.mhp * 0.03 * x); });
    if ((x = M('ember', 'elf')) && cdOk('fireSpirit', 300)) { ms.forEach(function (m) { hurt(m, atk(p) * 3 * x, 'magic'); }); clog(tag('火之契約', '精靈爆開，又以火精靈重生。')); }
    if ((x = M('sea', 'elf')) && cdOk('song', 300)) S.song = t + 60;
    if ((x = M('sea', 'elf')) && (S.song || 0) > t) party(p).forEach(function (e) { heal(e, e.mhp * 0.02 * x); });
    // 法師
    if ((x = M('light', 'mage')) && S.echo && S.echo.length) S.echo = S.echo.filter(function (e) { if (e.at > t) return true; if (e.m && !e.m._dead) hurt(e.m, e.v, 'magic'); return false; });
    if ((x = M('sea', 'mage'))) { if (p.mp < p.mmp * 0.5) p.mp = Math.min(p.mmp, p.mp + Math.floor(p.mmp * 0.05 * x)); else if (p.mp >= p.mmp) S.ebb = true; }
    if ((x = M('hardin', 'mage')) && cdOk('forbid', 600)) { S.forbid = t + 300; clog(tag('禁書', '你翻開了一頁禁書。')); }
    if ((x = M('hardin', 'mage')) && (S.forbid || 0) > t && t % 30 === 0 && T) hurt(T, atk(p) * 2 * x, 'magic');
    // 黑暗妖精
    if ((x = M('ember', 'dark'))) ms.forEach(function (m) { if (m.st && m.st.poison > 0) hurt(m, atk(p) * 0.3 * x, 'magic'); });
    if ((x = M('ink', 'dark')) && cdOk('inkHide', 200)) { S.inkHide = t + 40; S.inkHideEnd = t + 40; }
    if ((x = M('sea', 'dark')) && cdOk('undertow', 100)) ms.slice(0, 3).forEach(function (m) { hurt(m, atk(p) * x); });
    if ((x = M('hardin', 'dark')) && cdOk('shadowBook', 300) && S.crits && S.crits.length && T) { var avg = S.crits.reduce(function (a, b) { return a + b; }, 0) / S.crits.length; for (var i = 0; i < 5; i++) hurt(T, avg * x, 'true'); clog(tag('影之書')); }
    // 龍騎士
    if ((x = M('light', 'dragon')) && S.scales && cdOk('scales', 300) && T) { for (var j = 0; j < S.scales; j++) hurt(T, atk(p) * x); S.scales = 0; clog(tag('光龍的鱗', '光鱗全部射出。')); }
    if ((x = M('ember', 'dragon')) && (S.castAt || -99) >= t - 10) { var drop = (S.lastHp != null ? S.lastHp - p.hp : 0) - (S.takenSum || 0); if (drop > 0) ms.forEach(function (m) { hurt(m, drop * 3 * x, 'magic'); }); }
    if ((x = M('sea', 'dragon')) && p.hp < p.mhp * 0.3 && cdOk('waterDragon', 600)) { S.waterDragon = t + 60; clog(tag('水龍的記憶', '水龍的幻影擋在你前面。')); }
    // 幻術士
    if ((x = M('light', 'illusion')) && (S.phantom || 0) > t && T) hurt(T, atk(p) * 0.6 * x);
    if ((x = M('ink', 'illusion')) && cdOk('inkDream', 50) && T) { if (T._art2Dream && T._art2Dream.until <= t) { hurt(T, T._art2Dream.acc, 'magic'); T._art2Dream = null; } else if (!T._art2Dream) T._art2Dream = { until: t + 30, acc: 0 }; }
    ms.forEach(function (m) { if (m._art2Dream && m._art2Dream.until <= t) { hurt(m, m._art2Dream.acc, 'magic'); m._art2Dream = null; } });
    if ((x = M('hardin', 'illusion')) && cdOk('fiction', 250)) {
      var pick = Math.floor(rnd() * 4);
      if (pick === 0) ms.forEach(function (m) { hurt(m, atk(p) * 4 * x, 'magic'); });
      else if (pick === 1) S.inkHide = t + 20;
      else if (pick === 2) ms.forEach(function (m) { stun(m, 3); });
      else { try { var cd = p.cds || {}; Object.keys(cd).forEach(function (k) { if (typeof cd[k] === 'number') cd[k] = 0; }); } catch (e) {} }
      clog(tag('虛構的魔法', ['全場 400%', '全隊無敵 2 秒', '全場定身 3 秒', '冷卻全部歸零'][pick]));
    }
    // 戰士
    if ((x = M('horn', 'warrior')) && S.drum && (S.hornEnd || 0) <= t) { var dn = S.drum; S.drum = 0; ms.forEach(function (m) { hurt(m, atk(p) * dn * 0.5 * x); }); clog(tag('戰鼓', '震地 ×' + dn + '。')); }
    // 雷神
    if ((x = M('sea', 'thunder')) && cdOk('rain', 600)) { S.rain = t + 200; clog(tag('雷雨', '下雨了。')); }
    // 狂戰士：燃血
    if ((x = M('ember', 'berserker'))) { if (p.hp >= p.mhp) S.bloodStack = 0; else { var c1 = Math.floor(p.mhp * 0.01); if (p.hp > c1 + 1) { p.hp -= c1; S.bloodStack = Math.min(20, (S.bloodStack || 0) + 1); } } }
    // 神聖劍士
    if ((x = M('horn', 'paladin')) && (S.angel || 0) > t && t % 30 === 0) for (var a2 = 0; a2 < 3; a2++) { var lowest = party(p).sort(function (a, b) { return a.curHp / a.mhp - b.curHp / b.mhp; })[0]; if (lowest) heal(lowest, lowest.mhp * 0.05 * x); if (T) hurt(T, atk(p) * 1.5 * x, 'magic'); }
    if ((x = M('sea', 'paladin')) && cdOk('baptism', 400)) { party(p).forEach(function (e) { e.statuses = {}; }); S.immune = t + 50; clog(tag('洗禮')); }
    // 暗黑騎士
    if ((x = M('ink', 'darkknight')) && cdOk('abyss', 300)) { var sac = Math.floor(p.hp * 0.1); p.hp -= sac; S.abyss = { until: t + 100, pool: sac * 3 * x, per: sac * 3 * x / 10 }; clog(tag('深淵契約', '你獻祭了 ' + sac.toLocaleString() + ' HP。')); }
    if ((x = M('ember', 'darkknight'))) ms.forEach(function (m) { if (burning(m)) { if (m._art2Hp != null && m.curHp > m._art2Hp) { var up = Math.min(m.curHp - m._art2Hp, atk(p) * 2 * x); m.curHp -= up; hurt(m, up, 'magic'); } m._art2Hp = m.curHp; } });
    // 魔劍士
    if ((x = M('light', 'runeblade')) && cdOk('runeLight', 150)) S.runeLight = true;
    if ((x = M('ember', 'runeblade')) && S.melt && S.melt.length) S.melt = S.melt.filter(function (e) { if (e.at > t) return true; if (e.m && !e.m._dead) hurt(e.m, e.v, 'magic'); return false; });
    if ((x = M('ink', 'runeblade'))) { var ele = ''; try { ele = typeof getWpnEle === 'function' ? getWpnEle(p) : ''; } catch (e) {} if (S.lastEle != null && ele !== S.lastEle) S.inkBlade = 5; S.lastEle = ele; }
    S.lastHp = p.hp; S.takenSum = 0;
  };
  // 異常免疫（潮汐徵召、洗禮）
  var hookResist = function () {
    var o = W.playerStatusResisted; if (typeof o !== 'function' || o.__afkArts2) return;
    var f = function () { if ((S.immune || 0) > now()) return true; return o.apply(this, arguments); };
    f.__afkArts2 = true; W.playerStatusResisted = f; try { (0, eval)('playerStatusResisted = window.playerStatusResisted'); } catch (e) {}
  };
  // 瀕死之光：HP 低於 20% 受到的治療 ×3
  if (typeof W.foulWaterHealMult === 'function') {
    var oF = W.foulWaterHealMult;
    W.foulWaterHealMult = function (t) { var v = oF.apply(this, arguments); try { var p = P(), x; if (t === p && (x = M('light', 'berserker')) && p.hp < p.mhp * 0.2) v *= 1 + 2 * x; } catch (e) {} return v; };
    try { (0, eval)('foulWaterHealMult = window.foulWaterHealMult'); } catch (e) {}
  }
  var esc0 = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  if (typeof W.tick === 'function') {
    var oT = W.tick;
    W.tick = function () {
      var t0 = now(), r = oT.apply(this, arguments);
      try { var t = now(); if (t !== t0 && t % 10 === 0) tickSec(); } catch (e) { console.warn('[AFK-dimarts2] tick', e); }
      return r;
    };
  }
  // 施放技能：記下是哪一招（核心的傷害結算沒有帶技能名稱）
  var hookCast = function () {
    var o = W.castSkill; if (typeof o !== 'function' || o.__afkArts2) return;
    var f = function (id) { try { S.lastSk = id; S.lastSkAt = now(); var k = DB.skills[id]; if (k && k.type === 'atk') S.castAt = now(); } catch (e) {} return o.apply(this, arguments); };
    f.__afkArts2 = true; W.castSkill = f; try { (0, eval)('castSkill = window.castSkill'); } catch (e) {}
  };
  var hookAll = function () { hookOut(); hookX(); hookResist(); hookCast(); };
  hookAll(); W.addEventListener('load', function () { hookAll(); setTimeout(hookAll, 3000); });

  // ── 說明文字（設計稿第四節）──
  var CLS_N = { royal: '王族', knight: '騎士', elf: '妖精', mage: '法師', dark: '黑暗妖精', dragon: '龍騎士', illusion: '幻術士', warrior: '戰士', thunder: '雷神', berserker: '狂戰士', paladin: '神聖劍士', darkknight: '暗黑騎士', runeblade: '魔劍士' };
  var TXT = {
    royal: { horn: ['王者凱旋', '號角響起時，三名亡靈近衛跟著你出手 15 秒（每名你那一擊的 50%）'], light: ['王冠的餘暉', '倒下時王冠留在原地 10 秒，傭兵全員無敵、傷害 ×2；10 秒內傭兵打倒 5 隻怪你就復活（每場一次）'], ember: ['焦土詔令', '打倒的怪留下 8 秒焦土：傭兵傷害 +30%，敵人每秒受到你最大 HP 3% 的傷害'], ink: ['密詔', '每 30 秒指定一名傭兵當密使 10 秒：傷害 ×1.6，傷害的 30% 轉成你的 HP'], sea: ['潮汐徵召', '每 60 秒漲潮：傭兵 HP 回滿、減益全部清除，你 5 秒免疫異常'], hardin: ['王室藏書', '每 10 秒施放一招傭兵會的攻擊魔法（攻擊力 200%）'] },
    knight: { horn: ['衝鋒號', '號角響起時全場暈眩 2 秒，受到最大 HP 15%（頭目 1.5%）的傷害'], light: ['不滅誓言', '每場第一次受到致命傷時化成光之騎士 12 秒：不會倒下，受到的傷害累積成下一擊（最多你最大 HP 300%）'], ember: ['熔爐盾', '受到傷害的 20% 存成熱量，存滿你最大 HP 50% 時爆炸，全場受到熱量 ×3'], ink: ['黑盾', '被打中時 15% 留墨痕，滿 5 層時那隻怪 5 秒打不出傷害'], sea: ['破浪', '一般攻擊的傷害 20% 傳給後面 3 隻怪（每傳一隻 −30%）'], hardin: ['戰術手冊', '記住打中你的招式（每場最多 5 招），之後同一招傷害 −50%'] },
    elf: { horn: ['森林迴聲', '每第 11 次一般攻擊分裂成 10 支追蹤箭（各 40%）'], light: ['世界樹的露', '每 20 秒種下光芽 10 秒：全隊每秒回 3% HP，一隻怪暈眩 2 秒'], ember: ['火之契約', '每 30 秒精靈爆開，全場攻擊力 300%，再以火精靈重生'], ink: ['夜影弓', '夜晚（台灣時間 18:00～06:00）命中的目標 3 秒內打不到你（頭目 −50%）'], sea: ['水精靈之歌', '每 30 秒唱 6 秒：全隊每秒回 2% HP，移動中受到的傷害 −30%'], hardin: ['元素譜系', '放過火水風地四種魔法後，全場 4 段各 300%'] },
    mage: { horn: ['詠唱號角', '號角響起後 3 個攻擊魔法同時打全場'], light: ['光之殘響', '施法 6 秒後同一個魔法再打一次（40%）'], ember: ['餘燼法典', '燃燒中的敵人死亡時，燃燒跳到最近 2 隻（層數保留）'], ink: ['黑墨封咒', '攻擊魔法 15% 把目標封進墨裡 3 秒：暈眩、受到的傷害 +50%（頭目只有 +25%）'], sea: ['潮汐魔力', 'MP 低於 50% 每秒回 5% MP；MP 滿時下一個魔法 ×2'], hardin: ['禁書', '每 60 秒翻開禁書 30 秒：每 3 秒多放一招他職業的攻擊（攻擊力 200%）'] },
    dark: { horn: ['暗殺號令', '號角響起時下一次一般攻擊 ×4'], light: ['殘影', '迴避成功留下殘影（最多 3 個，5 秒），跟著你的一般攻擊（50%）'], ember: ['燼毒', '中毒的敵人每秒受到攻擊力 30% 火傷，死亡時把毒傳給周圍 3 隻'], ink: ['墨隱', '每 20 秒墨隱 4 秒：不受傷害，結束後第一擊 ×3'], sea: ['暗流', '每 10 秒穿過 3 隻怪，各打一次攻擊力 100%'], hardin: ['影之書', '每 30 秒用最近 5 次爆擊的平均打 5 下真實傷害'] },
    dragon: { horn: ['龍吼', '號角期間一般攻擊同時打 2 隻、受到的傷害 −20%'], light: ['光龍的鱗', '每受到一次傷害長一片光鱗（最多 10 片，每片受傷 −2%），每 30 秒全部射出（每片攻擊力 100%）'], ember: ['熔岩之血', '技能消耗的 HP ×300% 變成全場火傷'], ink: ['闇龍之契', '打倒有弱點的怪時，弱點層數轉給下一隻'], sea: ['水龍的記憶', 'HP 低於 30% 時水龍替你擋 6 秒（每 60 秒一次），期間每擊附加 200% 水傷'], hardin: ['龍語辭典', '每 4 次龍語技能發動真龍語：全場暈眩 2 秒、10 秒內受到的傷害 +30%'] },
    illusion: { horn: ['幻聽', '號角響起時一般怪暈眩 5 秒，頭目 5 秒打不中你'], light: ['夢的碎片', '受到傷害 20% 掉碎片，10 片召出幻影的你 20 秒（每秒攻擊力 60%）'], ember: ['幻火', '你打過的敵人算燃燒中 6 秒，受到的傷害 +15%'], ink: ['墨夢', '每 5 秒把目標拉進墨夢 3 秒，期間受到的傷害醒來時再加 50% 一次結算'], sea: ['鏡湖', '受到的魔法 15% 照回施法者'], hardin: ['虛構的魔法', '每 25 秒隨機一種：全場 400%、無敵 2 秒、全場定身 3 秒、冷卻全部歸零'] },
    warrior: { horn: ['戰鼓', '號角期間每次一般攻擊疊一層（最多 20，每層傷害 +2%），結束時震地（每層 50%）'], light: ['不倒者', 'HP 歸零時改成留 1 點、5 秒不受傷害，期間傷害的 30% 回成 HP（每 90 秒一次）'], ember: ['熔鐵斧', '雙持時對同一目標每 6 次一般攻擊爆發 600% 火傷'], ink: ['墨甲破碎', '一般攻擊爆擊時 30% 讓目標 10 秒受到的物理傷害 +30%'], sea: ['怒濤', '每受到最大 HP 25% 的傷害，下一擊變成全場 300%'], hardin: ['戰史', '每打倒 100 隻怪傷害 +1%（最多 30%，這次登入期間）'] },
    thunder: { horn: ['雷鳴', '號角響起時落下 10 道雷（每道攻擊力 200%）'], light: ['導雷針', '受到傷害的 20% 存成電荷，存滿最大 HP 50% 時全場雷擊（電荷 ×2）'], ember: ['雷火', '技能打中燃燒中的目標時，剩下的燃燒一次打完（同一隻每 10 秒一次）'], ink: ['黑雷', '同一目標打中 5 次時沉默 3 秒（頭目改成受到的傷害 +30%）'], sea: ['雷雨', '每 60 秒下雨 20 秒：技能連鎖 2 隻（50%）'], hardin: ['雷霆經典', '每第 10 次攻擊 ×5'] },
    berserker: { horn: ['狂嚎', '號角響起時 HP 扣到 30%，15 秒傷害 ×1.5、吸血 10%'], light: ['瀕死之光', 'HP 低於 20% 時受到的治療 ×3、傷害的 50% 回成 HP'], ember: ['燃血', '沒滿血時每秒扣 1% HP，換傷害 +3%（最多 +60%）'], ink: ['黑血', '被打中時周圍 4 隻受到這次傷害的 50% 並中墨汁'], sea: ['血潮', '打倒怪回 5% HP，連續 10 隻時全隊回 30%'], hardin: ['狂戰士之書', '這場戰鬥 HP 最低到多少，傷害就加多少（最多 +90%）'] },
    paladin: { horn: ['天使之號', '號角期間每 3 秒三名天使各治療 HP 最低的隊友 5%、打 150%'], light: ['殷海薩的殘光', '每層光蝕傷害 +3%'], ember: ['聖火', '對燃燒中的不死、惡魔再打 50%；燒死牠們時全隊回 2% HP'], ink: ['贖罪', '中墨汁的敵人被打倒時全隊回 3% HP'], sea: ['洗禮', '每 40 秒全隊清除減益、你 5 秒免疫異常'], hardin: ['聖典', '每 7 次技能全隊「神的祝福」10 秒：傷害 +30%、受到的傷害 −30%'] },
    darkknight: { horn: ['亡者號角', '號角響起時，最近 10 秒死掉的怪化成亡靈，跟著你一般攻擊 15 秒（每隻 30%）'], light: ['墮光', '受到光屬性、神聖的傷害改成回血'], ember: ['黑焰', '燃燒中的敵人回的血改成傷害'], ink: ['深淵契約', '每 30 秒獻祭 10% HP，10 秒內一般攻擊附加獻祭量 ×3'], sea: ['死海', '受到的傷害 −20%'], hardin: ['黑魔導書', '迴避一次，10 秒內對那隻怪傷害 +5%（最多 +50%）'] },
    runeblade: { horn: ['劍之號令', '號角期間每次一般攻擊六把飛劍一起打（各 30%）'], light: ['符文之光', '每 15 秒下一次受到的傷害反彈 200%'], ember: ['熔劍', '技能命中留熔痕，3 秒後爆炸（攻擊力 80%）'], ink: ['墨刃', '換武器屬性時接下來 5 擊附帶墨汁'], sea: ['水之刃', '對有屬性的目標傷害 +20%'], hardin: ['魔劍典籍', '每個攻擊魔法讓一般攻擊 +1%（最多 40%）；放魔法後下一次一般攻擊附帶它的 50%'] }
  };
  W.__afkArtRes = { CK: CK, M: M, resList: resList, TXT: TXT, CLS_N: CLS_N, S: S, txt: function (p, art) {
    p = p || P(); if (!p) return []; return resList(p).map(function (x) { var t = TXT[x[0]] && TXT[x[0]][art]; return t ? { cls: CLS_N[x[0]], k: x[1], n: t[0], d: t[1] } : null; }).filter(Boolean);
  } };
})();

}catch(e){try{console.error("[pack] afk-dimarts2.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-mobmagic.js */
/* ============================================================================
 * afk-mobmagic.js — 夢域鏡、次元裂縫的怪物：放魔法＋一般攻擊附帶屬性傷害（Ping 11-18 18:47 提出、18:50 確認數字）
 *
 *   範圍：席琳夢域鏡、次元裂縫世界裡的怪物（含副本）；村莊、木人場、女神戰不算。經典模式沒有。
 *   放魔法：每隻怪每 15 秒放一次，從可用的階數裡抽，放過的不重複、全部放完再洗牌。
 *     一般怪 Lv50 以下只放 1 階、Lv50 以上 1～3 階；頭目 1～10 階。法術池＝法師各階的攻擊魔法。
 *     傷害＝法術基礎傷害（平均骰＋固定值）× 怪物等級 ÷ 10，算魔法傷害（吃魔防），再乘夢域鏡、次元裂縫原本的怪物傷害倍率（__afkTakenMods）。
 *   屬性攻擊：怪物的一般攻擊另外多一段屬性傷害＝該次傷害 30%；屬性用怪物本身的屬性，沒有的出生時隨機一種；
 *     吃對應屬性抗性（每 1 點 −0.5%，最多 −85%）。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'mobmagic', name: '夢域鏡／次元裂縫的怪物放魔法', group: '遊戲玩法', desc: '夢域鏡、次元裂縫的怪物每 15 秒放一次魔法（依等級 1～10 階），一般攻擊多 30% 屬性傷害' });
  if (T && !T.enabled('mobmagic')) return;
  if (typeof DB === 'undefined' || !DB.skills) return;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var S = function () { return (typeof state !== 'undefined' && state) ? state : {}; };
  var now = function () { return Number(S().ticks) || 0; };
  var CFG = { every: 150, lvSplit: 50, lvDiv: 10, ele: 0.30, resPer: 0.005, resMax: 0.85 };
  var ELE = ['fire', 'water', 'wind', 'earth'], RESK = { fire: 'resFire', water: 'resWater', wind: 'resWind', earth: 'resEarth' };
  // 法術池：法師各階攻擊魔法（有傷害骰的）
  var POOL = null;
  var pool = function () {
    if (POOL) return POOL; POOL = {};
    Object.keys(DB.skills).forEach(function (id) { var k = DB.skills[id]; if (!k || k.type !== 'atk' || k.reqM == null || !k.dmgDice || k.procOnly) return; var t = Number(k.tier) || 0; if (t >= 1 && t <= 10) (POOL[t] = POOL[t] || []).push(id); });
    return POOL;
  };
  var scope = function () {
    var p = P(); if (!p || p.classicMode) return false;
    var cur = (typeof mapState !== 'undefined' && mapState.current) || '';
    if (!cur || /^town_/.test(cur) || (DB.towns && DB.towns[cur]) || cur === 'afk_dummy') return false;
    try { if (W.__afkFinalBoss && cur === W.__afkFinalBoss.MAP) return false; } catch (e) {}
    var rift = false; try { rift = !!(W.__afkDimRiftOn && W.__afkDimRiftOn()); } catch (e) {}
    return rift || !!(p.sherineDream && p.sherineMad);
  };
  var foe = function (m) { return !!(m && !m._dead && m.curHp > 0 && !m._isAlly && !m.isAlly && !m._train && m.race !== '建築' && !m.siegeEnemy && !m.pledgeEnemy); };
  var tiersOf = function (m) { if (m.boss) return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]; return (Number(m.lv) || 1) < CFG.lvSplit ? [1] : [1, 2, 3]; };
  var bag = function (m) {
    if (m._mmBag && m._mmBag.length) return m._mmBag;
    var P0 = pool(), a = []; tiersOf(m).forEach(function (t) { (P0[t] || []).forEach(function (id) { a.push(id); }); });
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; }
    return (m._mmBag = a);
  };
  var mods = function (ent, m) { var k = 1; (W.__afkTakenMods || []).forEach(function (f) { try { var v = Number(f(ent, m)); if (isFinite(v)) k *= v; } catch (e) {} }); return k; };
  var hurt = function (t, dmg) { try { if (W.__afkLore && W.__afkLore.boss) return W.__afkLore.boss.hurt(t, dmg, false); } catch (e) {} return 0; };
  var cast = function (m) {
    var b = bag(m), id = b.shift(); if (!id) return; var k = DB.skills[id], p = P(); if (!k || !p || p.dead) return;
    var avg = k.dmgDice[0] * (k.dmgDice[1] + 1) / 2 + (Number(k.dmgBase) || 0);
    var dmg = avg * (Number(m.lv) || 1) / CFG.lvDiv;
    var mrk = 1; try { mrk = (W.mrMultTaken || W.mrMult)(Number(p.d && p.d.mr) || 0); } catch (e) {}
    dmg = dmg * mrk * mods(p, m);
    var got = hurt(p, dmg);
    try { if (got && typeof logCombat === 'function' && !S().ff) logCombat('<span class="text-purple-300">' + m.n + ' 施放「' + k.n + '」，你受到 ' + Math.floor(got).toLocaleString() + ' 點魔法傷害。</span>', 'enemy'); } catch (e) {}
  };
  if (typeof W.tick === 'function') {
    var oT = W.tick;
    W.tick = function () {
      var t0 = now(), r = oT.apply(this, arguments);
      try {
        var t = now(); if (t === t0 || t % 10 || !scope()) return r;
        ((typeof mapState !== 'undefined' && mapState.mobs) || []).forEach(function (m) {
          if (!foe(m)) return;
          if (!m._mmNext) { m._mmNext = t + Math.floor(Math.random() * CFG.every); return; }
          if (t >= m._mmNext) { m._mmNext = t + CFG.every; cast(m); }
        });
      } catch (e) {}
      return r;
    };
  }
  // 屬性攻擊：怪物一般攻擊（非魔法）打中你或隊友時，多一段 30% 屬性傷害
  var eleOf = function (m) { if (ELE.indexOf(m.e) >= 0) return m.e; if (!m._mmEle) m._mmEle = ELE[Math.floor(Math.random() * 4)]; return m._mmEle; };
  var resOf = function (x, e) { var d = x === P() ? x.d : (x.d || x); return Number((d && d[RESK[e]]) || x[RESK[e]] || 0); };
  var hookIn = function () {
    var R = W.AFK_RELIC_RUNTIME; if (!R || typeof R.incoming !== 'function' || R.__afkMobMagic) return; R.__afkMobMagic = true;
    var o = R.incoming;
    R.incoming = function (target, damage, attacker, opts) {
      var out = o.apply(this, arguments);
      try {
        if (typeof out === 'number' && out > 0 && attacker && foe(attacker) && scope() && !(opts && (/mag/.test(String(opts.kind || opts.type || '')) || opts.origin === 'reflection'))) {
          var p = P(); if (target === p || (p && (p.allies || []).indexOf(target) >= 0)) {
            var e = eleOf(attacker), cut = Math.min(CFG.resMax, Math.max(0, resOf(target, e)) * CFG.resPer);
            var sc = 0; try { sc = W.__afkSeaEleCut ? Number(W.__afkSeaEleCut(target)) || 0 : 0; } catch (e3) {}
            var add = out * CFG.ele * (1 - cut) * (1 - sc); if (add >= 1) out += add;
          }
        }
      } catch (e2) {}
      return out;
    };
  };
  hookIn(); W.addEventListener('load', function () { hookIn(); setTimeout(hookIn, 3000); });
  W.__afkMobMagic = { CFG: CFG, pool: pool, scope: scope };
})();

}catch(e){try{console.error("[pack] afk-mobmagic.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-breakskills.js */
/* ============================================================================
 * afk-breakskills.js — 破防技能（Ping 11-07 18:54）
 *
 *   幻術士「粉碎能量」：一定命中；打中的目標魔防 −150（30 秒，再打中刷新時間；魔防最低到 0）。你和傭兵施放都算。
 *   妖精「污濁之水」：一定命中（原本就是 force）；狀態維持期間目標 AC +150（AC 越高越好打）。
 *   經典模式沒有；外掛開關 breakskills。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'breakskills', name: '破防技能：粉碎能量、污濁之水', group: '遊戲平衡',
    desc: '粉碎能量打中的目標魔防 −150（30 秒）；污濁之水維持期間目標 AC +150；兩招都一定命中' });
  if (T && !T.enabled('breakskills')) return;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var tk = function () { return (typeof state !== 'undefined' && state && state.ticks) || 0; };
  var classic = function () { var p = P(); return !!(p && p.classicMode); };
  var CRUSH = { mr: 150, ticks: 300 }, MUDDY = { ac: 150 };
  W.__afkBreakSkills = { CRUSH: CRUSH, MUDDY: MUDDY };
  try { var c0 = DB.skills.sk_illu_crush; if (c0 && !/魔防 −150/.test(c0.d || '')) c0.d = (c0.d || '') + '打中的目標魔防 −150（30 秒）。'; } catch (e) {}
  try { var m0 = DB.skills.sk_elf_muddywater; if (m0 && !/AC \+150/.test(m0.d || '')) m0.d = (m0.d || '') + '一定命中；狀態維持期間目標 AC +150。'; } catch (e) {}

  var crushHit = function (t) {
    if (!t || t._dead || !(t.curHp > 0) || classic()) return;
    if (!(t._crushUntil > tk())) { var cut = Math.min(CRUSH.mr, Math.max(0, Number(t.mr) || 0)); t._crushMr = cut; t.mr = (Number(t.mr) || 0) - cut; }
    t._crushUntil = tk() + CRUSH.ticks;
  };
  var tgt = function () { try { return typeof getTarget === 'function' ? getTarget() : null; } catch (e) { return null; } };
  if (typeof W.castSkill === 'function') {
    var oCast = W.castSkill;
    W.castSkill = function (skId) {
      if (skId !== 'sk_illu_crush') return oCast.apply(this, arguments);
      var p = P(), t = tgt(), mp0 = p ? p.mp : 0, hp0 = t ? t.curHp : 0;
      var r = oCast.apply(this, arguments);
      try { if (p && t && (p.mp < mp0 || t.curHp < hp0)) crushHit(t); } catch (e) {}
      return r;
    };
  }
  if (typeof W.allyCastCrush === 'function') {
    var oAlly = W.allyCastCrush;
    W.allyCastCrush = function (ally, sk) { var t = tgt(), r = oAlly.apply(this, arguments); try { if (r) crushHit(t); } catch (e) {} return r; };
    try { (0, eval)('allyCastCrush = window.allyCastCrush'); } catch (e) {}
  }
  if (typeof W.tick === 'function') {
    var oTick = W.tick;
    W.tick = function () {
      var r = oTick.apply(this, arguments);
      try {
        var t = tk(); if (t % 5) return r;
        ((typeof mapState !== 'undefined' && mapState.mobs) || []).forEach(function (m) {
          if (!m) return;
          if (m._crushMr && !(m._crushUntil > t)) { m.mr = (Number(m.mr) || 0) + m._crushMr; m._crushMr = 0; }
          var mw = !!(m.st && (m.st.muddywater || 0) > 0 && !m._dead);
          if (mw && !m._mwAc && !classic()) { m.ac = (Number(m.ac) || 0) + MUDDY.ac; m._mwAc = true; }
          else if (!mw && m._mwAc) { m.ac = (Number(m.ac) || 0) - MUDDY.ac; m._mwAc = false; }
        });
      } catch (e) {}
      return r;
    };
  }
  try { console.log('[AFK-breakskills] 已載入：粉碎能量魔防 −150、污濁之水 AC +150'); } catch (e) {}
})();

}catch(e){try{console.error("[pack] afk-breakskills.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-riftlock.js */
/* afk-riftlock.js — 次元裂縫相關 NPC 的資格鎖（Ping 11-07 21:08）
 *   還沒達到開放條件（完成二次轉生、打贏終焉第三階層）時：
 *   席琳神殿的「裂縫之門」「次元的鍛造師」顯示成灰色，點了只會看到開放條件。
 *   聖衣修練改版：星鑄師只要求二轉，避免終焉失敗後無法回收碎衣。
 *   條件跟席琳的祈禱介面「踏進次元裂縫」按鈕共用 __afkDimRift.canOpen（afk-dimrift.js）。
 *   載入順序：放在 afk-zodiac / afk-riftdungeons / afk-dimrelic 之後，才能最先攔到 interactNPC。
 */
(function () {
  'use strict';
  var W = window;
  var LOCK = { npc_afk_riftgate: 1, npc_afk_dimsmith: 1, npc_afk_elena: 1 };
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var why = function (id) {
    var p = P(), DR = W.__afkDimRift;
    // 回收破碎聖衣不能被「第三階層必須獲勝」封死；黃道副本本身仍檢查二轉。
    if(id==='npc_afk_elena')return !p||p.classicMode?'經典模式沒有聖衣修練。':Math.floor(p.rebirth||0)<2?'要完成二次轉生。':'';
    if (!p || !DR || typeof DR.canOpen !== 'function') return '';
    try { return DR.canOpen(p) || ''; } catch (e) { return ''; }
  };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var npcDef = function (id) {
    try { var t = DB.towns || {}; for (var k in t) { var l = (t[k] && t[k].npcs) || []; for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; } } catch (e) {}
    return null;
  };
  W.__afkRiftLocked = why;

  // 點 NPC：沒資格就只顯示開放條件
  if (typeof W.interactNPC === 'function') {
    var oI = W.interactNPC;
    W.interactNPC = function (id) {
      var w = LOCK[id] ? why(id) : '';
      if (w) {
        var n = npcDef(id) || { n: '', title: '' };
        var html = '<div class="p-3 text-sm leading-relaxed text-slate-300">'
          + '<div class="font-bold text-slate-400 mb-2">🔒 尚未開放</div>'
          + '<div>達到開放條件後才能使用。</div>'
          + '<div class="mt-2 text-amber-300">開放條件：'+(id==='npc_afk_elena'?'完成二次轉生。':'完成二次轉生，並打贏終焉第三階層。')+'</div>'
          + '<div class="mt-1 text-slate-400">目前：' + esc(w) + '</div>'
          + '<div class="mt-2 text-slate-500 text-xs">詳細內容可以先在小百科查看。</div></div>';
        if (typeof W.openTownFloatWindow === 'function') { try { W.openTownFloatWindow(n.n, '尚未開放', function (div) { if (div) div.innerHTML = html; }); return; } catch (e) {} }
        try { var box = document.getElementById('interaction-content'); if (box) box.innerHTML = html; } catch (e) {}
        return;
      }
      return oI.apply(this, arguments);
    };
    try { (0, eval)('interactNPC = window.interactNPC'); } catch (e) {}
  }

  // 城鎮地圖：沒資格的 NPC 顯示灰色
  if (typeof W.renderTownNPCMap === 'function') {
    var oT = W.renderTownNPCMap;
    W.renderTownNPCMap = function (townId) {
      var r = oT.apply(this, arguments);
      try {
        {
          var names = {};
          ((DB.towns[townId] && DB.towns[townId].npcs) || []).forEach(function (n) { if (LOCK[n.id]&&why(n.id)) names[n.n + '|' + n.title] = why(n.id); });
          document.querySelectorAll('#town-npc-map .town-npc').forEach(function (el) {
            var nm = el.querySelector('.tn-name'), tt = el.querySelector('.tn-title');
            if (nm && names[nm.textContent + '|' + (tt ? tt.textContent : '')]) { el.style.filter = 'grayscale(1)'; el.style.opacity = '.45'; el.title = '尚未開放：'+names[nm.textContent + '|' + (tt ? tt.textContent : '')]; if (tt) tt.textContent = '尚未開放'; }
          });
        }
      } catch (e) {}
      return r;
    };
    try { (0, eval)('renderTownNPCMap = window.renderTownNPCMap'); } catch (e) {}
  }
})();

}catch(e){try{console.error("[pack] afk-riftlock.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-novel.js */
/* afk-novel.js — 📖 小說《放置天堂 - 次元裂縫》閱讀器（Ping 11-07 23:37：放在設定分頁「🔌 外掛」列）
 *   內容：assets/novel/novel.md（用到才下載）。依「# 」切章；記住讀到哪一章、捲到哪裡（localStorage）。
 *   外掛開關 novel（查詢與資訊，預設開）。
 */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'novel', name: '小說《次元裂縫》', desc: '設定分頁「🔌 外掛」列多一個「📖 小說」：線上閱讀連載小說，記住讀到哪一章', group: '查詢與資訊', seal: true });
  if (T && !T.enabled('novel')) return;
  var SRC = 'assets/novel/novel.md?v=1107c', LS = 'afk_novel_pos';
  var el = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var inl = function (s) { return esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>'); };
  var chapters = null, loading = null;

  function load() {
    if (chapters) return Promise.resolve(chapters);
    if (loading) return loading;
    loading = fetch(SRC).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); }).then(function (t) {
      t = t.replace(/^﻿/, '');
      var lines = t.split(/\r?\n/), out = [], cur = null;
      lines.forEach(function (ln, i) {
        if (/^# /.test(ln)) {
          if (i === 0) { cur = { t: '簡介', l: [] }; out.push(cur); return; }
          cur = { t: ln.slice(2).trim(), l: [] }; out.push(cur); return;
        }
        if (!cur) { cur = { t: '簡介', l: [] }; out.push(cur); }
        cur.l.push(ln);
      });
      chapters = out; return out;
    });
    loading.catch(function () { loading = null; });
    return loading;
  }

  function md(lines) {
    var h = '', para = [], i = 0;
    var flush = function () { if (para.length) { h += '<p>' + para.map(inl).join('<br>') + '</p>'; para = []; } };
    while (i < lines.length) {
      var ln = lines[i];
      if (/^\s*$/.test(ln)) { flush(); i++; continue; }
      if (/^---+\s*$/.test(ln)) { flush(); h += '<hr>'; i++; continue; }
      var m = ln.match(/^(#{2,4}) (.*)$/);
      if (m) { flush(); h += '<h' + (m[1].length + 1) + '>' + inl(m[2]) + '</h' + (m[1].length + 1) + '>'; i++; continue; }
      if (/^>/.test(ln)) {
        flush(); var q = [];
        while (i < lines.length && /^>/.test(lines[i])) { q.push(lines[i].replace(/^>\s?/, '')); i++; }
        h += '<blockquote>' + q.map(function (x) { return x ? inl(x) : ''; }).join('<br>') + '</blockquote>'; continue;
      }
      if (/^\|/.test(ln)) {
        flush(); var rows = [];
        while (i < lines.length && /^\|/.test(lines[i])) { rows.push(lines[i]); i++; }
        h += '<table>' + rows.filter(function (r) { return !/^\|[\s:|-]+\|\s*$/.test(r); }).map(function (r, k) {
          var cells = r.replace(/^\||\|\s*$/g, '').split('|');
          return '<tr>' + cells.map(function (c) { return (k ? '<td>' : '<th>') + inl(c.trim()) + (k ? '</td>' : '</th>'); }).join('') + '</tr>';
        }).join('') + '</table>'; continue;
      }
      if (/^[-*] /.test(ln)) { flush(); var li = []; while (i < lines.length && /^[-*] /.test(lines[i])) { li.push('<li>' + inl(lines[i].slice(2)) + '</li>'); i++; } h += '<ul>' + li.join('') + '</ul>'; continue; }
      para.push(ln); i++;
    }
    flush(); return h;
  }

  function css() {
    if (el('afk-novel-css')) return;
    var s = document.createElement('style'); s.id = 'afk-novel-css';
    s.textContent = '#afk-novel{position:fixed;inset:0;z-index:10000;background:rgba(2,6,23,.92);display:flex;flex-direction:column;color:#e2e8f0}'
      + '#afk-novel .nv-head{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid #334155;background:#0f172a}'
      + '#afk-novel .nv-head b{flex:1;color:#fcd34d;font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '#afk-novel button{background:#334155;border:1px solid #475569;color:#e2e8f0;border-radius:8px;padding:6px 10px;font-size:14px}'
      + '#afk-novel select{background:#1e293b;color:#e2e8f0;border:1px solid #475569;border-radius:8px;padding:6px;max-width:46vw;font-size:14px}'
      + '#afk-novel .nv-body{flex:1;overflow-y:auto;padding:16px 18px 40px;max-width:760px;width:100%;margin:0 auto;font-size:17px;line-height:1.95;-webkit-overflow-scrolling:touch}'
      + '#afk-novel .nv-body h1{font-size:22px;color:#fde68a;margin:4px 0 14px;font-weight:bold}'
      + '#afk-novel .nv-body h3,#afk-novel .nv-body h4,#afk-novel .nv-body h5{color:#fcd34d;margin:18px 0 8px;font-weight:bold}'
      + '#afk-novel .nv-body p{margin:0 0 14px;text-indent:2em}'
      + '#afk-novel .nv-body blockquote{border-left:3px solid #a78bfa;padding:4px 12px;color:#c4b5fd;margin:0 0 14px;font-size:15px}'
      + '#afk-novel .nv-body hr{border:0;border-top:1px solid #334155;margin:18px 0}'
      + '#afk-novel .nv-body table{border-collapse:collapse;font-size:14px;line-height:1.5;margin:0 0 14px;width:100%}'
      + '#afk-novel .nv-body td,#afk-novel .nv-body th{border:1px solid #334155;padding:4px 6px;text-align:left;vertical-align:top}'
      + '#afk-novel .nv-foot{display:flex;justify-content:space-between;gap:8px;max-width:760px;margin:10px auto 0}';
    document.head.appendChild(s);
  }

  var pos = function () { try { return JSON.parse(localStorage.getItem(LS)) || { c: 0, y: 0 }; } catch (e) { return { c: 0, y: 0 }; } };
  var savePos = function (c, y) { try { localStorage.setItem(LS, JSON.stringify({ c: c, y: y })); } catch (e) {} };

  function show(ci, y) {
    var box = el('afk-novel'); if (!box || !chapters) return;
    ci = Math.max(0, Math.min(chapters.length - 1, ci | 0));
    var ch = chapters[ci], body = box.querySelector('.nv-body');
    box.querySelector('select').value = String(ci);
    body.innerHTML = '<h1>' + esc(ch.t) + '</h1>' + md(ch.l)
      + '<div class="nv-foot">' + (ci > 0 ? '<button type="button" data-nv="prev">◀ 上一章</button>' : '<span></span>')
      + (ci < chapters.length - 1 ? '<button type="button" data-nv="next">下一章 ▶</button>' : '<span>（全書完）</span>') + '</div>';
    body.scrollTop = y || 0; box.dataset.ci = ci; savePos(ci, y || 0);
  }

  function open() {
    css();
    var box = el('afk-novel');
    if (!box) {
      box = document.createElement('div'); box.id = 'afk-novel';
      box.innerHTML = '<div class="nv-head"><b>📖 放置天堂 - 次元裂縫</b><select aria-label="章節"></select><button type="button" data-nv="close" aria-label="關閉">✕</button></div><div class="nv-body">讀取中…</div>';
      document.body.appendChild(box);
      box.addEventListener('click', function (e) {
        var b = e.target.closest('[data-nv]'); if (!b) return;
        var a = b.getAttribute('data-nv'), ci = +box.dataset.ci || 0;
        if (a === 'close') close(); else if (a === 'prev') show(ci - 1, 0); else if (a === 'next') show(ci + 1, 0);
      });
      box.querySelector('select').addEventListener('change', function (e) { show(+e.target.value, 0); });
      var t = 0; box.querySelector('.nv-body').addEventListener('scroll', function (e) { clearTimeout(t); var y = e.target.scrollTop; t = setTimeout(function () { savePos(+box.dataset.ci || 0, y); }, 300); });
    }
    box.style.display = 'flex';
    load().then(function (cs) {
      var sel = box.querySelector('select');
      if (!sel.options.length) sel.innerHTML = cs.map(function (c, i) { return '<option value="' + i + '">' + esc(c.t) + '</option>'; }).join('');
      var p = pos(); show(p.c, p.y);
    }).catch(function () { box.querySelector('.nv-body').textContent = '小說讀取失敗，請確認網路後再試一次。'; });
  }
  function close() { var b = el('afk-novel'); if (b) b.style.display = 'none'; }

  var tries = 0;
  function injectNav() {
    if (!el('tab-automation')) return false;
    if (el('m-afk-nav-novel')) return true;
    var row = el('m-afk-navrow');
    if (!row) {
      row = document.createElement('div'); row.id = 'm-afk-navrow'; row.className = 'bg-slate-800 p-3 rounded-lg border border-slate-700';
      row.innerHTML = '<div class="text-sm text-amber-400 mb-2 border-b border-slate-700 pb-1 font-bold">🔌 外掛</div><div id="m-afk-navrow-btns" style="display:flex;gap:8px;flex-wrap:wrap;"></div>';
      el('tab-automation').appendChild(row);
    }
    var b = document.createElement('button');
    b.id = 'm-afk-nav-novel'; b.type = 'button';
    b.className = 'btn py-2 text-sm bg-slate-700 hover:bg-slate-600 border-slate-500';
    b.style.width = '100%'; b.style.marginTop = '8px';
    b.textContent = '📖 小說《次元裂縫》';
    b.addEventListener('click', open);
    var gh = el('m-afk-nav-gamehall');
    if (gh && gh.parentNode === row) row.insertBefore(b, gh); else row.appendChild(b);
    return true;
  }
  (function tryNav() { if (injectNav() && tries > 6) return; if (++tries < 40) setTimeout(tryNav, 500); })();
  W.__afkNovel = { open: open, close: close, load: load };
})();

}catch(e){try{console.error("[pack] afk-novel.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
