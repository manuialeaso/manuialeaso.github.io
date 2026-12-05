/* 合併檔（發版時自動產生，原始檔在各自的 .js）：afk-bracedim.js, afk-soulstage.js, afk-wbwiki.js, afk-mobtags.js, afk-diagreport.js */
;try{/*@ afk-bracedim.js */
/* ============================================================================
 * afk-bracedim.js — 手環・次元階與織羽手環・次元（Ping 12-02 定案：每階數值 +20%，3 階另有次元效果）
 *
 *   六種手環 3 階 → 次元壹／貳／參：數值是 3 階的 1.2／1.4／1.6 倍。在席琳神殿 手環工匠 赫菲的面板最下面升階。
 *     材料（每階）：侵蝕龍鱗 20／40／80＋天空的縫線 5／10／20＋胤魂石 5／10／15。
 *   次元參另外的效果：
 *     抵抗：在次元裂縫裡，異常狀態持續時間 −15%
 *     元素：地圖侵蝕時，屬性抗性最低保留多 50
 *     負重：負重上限再 +1,000
 *     力量：在次元裂縫裡，最大 HP 至少保留 60%（原本跟著面板被壓到五成）
 *     馴獸：寵物與召喚物對世界王的傷害 +10%（12-03 14:13 Ping：設計）
 *     共鳴：抵抗、元素、負重、力量四項各拿一半
 *   織羽手環・次元：六種次元參各一個＋天空的縫線 30，在赫菲那裡合成；每個角色一個；跟織羽手環算同一種，不能一起裝。
 *     數值是織羽手環的 1.6 倍；上面四項次元效果全部生效；取回力量 10%（織羽手環是 5%）；對世界王傷害 +5%。
 *   只開給測試裝置（升階與合成的按鈕）；道具本身先登記好。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, B = W.__afkBracelet, K = W.__afkNpcKit;
  if (!B || !K || typeof DB === 'undefined' || !B.TYPES || !B.statsOf) return;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var esc = K.esc, DN = ['', '壹', '貳', '參'], MULT = [1, 1.2, 1.4, 1.6];
  var idOf = function (type, lv) { return 'afk_brace_' + type + '_' + lv; };
  var COST = [null, { scale: 20, thread: 5, yin: 5 }, { scale: 40, thread: 10, yin: 10 }, { scale: 80, thread: 20, yin: 15 }];
  var THREAD = 'afk_rd_thread', YIN = B.YIN, WEAVE_DIM = idOf('weave', 4), WEAVE_THREAD = 30;
  var scaleId = function () { for (var k in DB.items) if (DB.items[k] && DB.items[k].n === '侵蝕龍鱗') return k; return null; };
  var EXTRA = { pet: '寵物與召喚物對世界王的傷害 +10%', resist: '在次元裂縫裡，異常狀態持續時間 −15%', element: '地圖侵蝕時，屬性抗性最低保留多 50', weight: '負重上限再 +1,000', panel: '在次元裂縫裡，最大 HP 至少保留 60%', pet: '', combo: '抵抗、元素、負重、力量手環的次元效果各拿一半' };
  var txt = function (o) {
    var t = [];
    if (o.abnormalResist) t.push('異常狀態抵抗 +' + o.abnormalResist + '%');
    if (o.resFire && o.resNone && o.resNone !== o.resFire) { t.push('火水風地屬性抗性各 +' + o.resFire); t.push('無屬性抗性 +' + o.resNone); } else if (o.resFire) t.push('火水風地無屬性抗性各 +' + o.resFire);
    if (o.weightCap) t.push('負重上限 +' + o.weightCap.toLocaleString());
    if (o.mhp) t.push('最大 HP +' + o.mhp.toLocaleString()); if (o.mmp) t.push('最大 MP +' + o.mmp.toLocaleString()); if (o.dr) t.push('傷害減免 +' + o.dr);
    if (o.petDmg) t.push('寵物與召喚物傷害 +' + o.petDmg + '、命中 +' + o.petHit);
    return t.join('、');
  };
  var scaled = function (st, m) { var o = {}; Object.keys(st).forEach(function (k) { o[k] = Math.round(st[k] * m); }); return o; };
  var put = function (id, def, st) {
    if (DB.items[id]) return;
    DB.items[id] = Object.assign(def, st);
    ['petDmg', 'petHit'].forEach(function (k) { if (DB.items[id][k] != null) { DB.items[id]['_afk' + k] = DB.items[id][k]; delete DB.items[id][k]; } });
  };
  B.TYPES.forEach(function (t) {
    var base = DB.items[idOf(t[0], 3)]; if (!base) return;
    for (var k = 1; k <= 3; k++) {
      var st = scaled(B.statsOf(t[0], 3), MULT[k]);
      if (k === 3 && t[0] === 'weight') st.weightCap = (st.weightCap || 0) + 1000;
      if (k === 3 && t[0] === 'combo') st.weightCap = (st.weightCap || 0) + 500;
      put(idOf(t[0], 3 + k), { n: t[1] + '・次元' + DN[k], type: 'acc', slot: 'bracelet', req: 'all', safe: 0, p: 0, gachaWeight: 0, noEnhance: true, noTrade: true, c: t[2], img: base.img, afkBrace: { type: t[0], lv: 3 + k, dim: k },
        d: '裝在手環欄位（轉生後才開放；最多兩個，同一種只能裝一個）。次元' + DN[k] + '：' + txt(st) + '。' + (k === 3 && EXTRA[t[0]] ? '次元效果：' + EXTRA[t[0]] + '。' : k < 3 && EXTRA[t[0]] ? '升到次元參另有次元效果。' : '') + '席琳神殿的手環工匠 赫菲可以升階（最高次元參）。' }, st);
    }
  });
  var wBase = DB.items[B.WEAVE_ID];
  if (wBase && B.weaveStats) {
    var wst = scaled(B.weaveStats(), 1.6); wst.weightCap = (wst.weightCap || 0) + 1000;
    put(WEAVE_DIM, { n: '織羽手環・次元', type: 'acc', slot: 'bracelet', req: 'all', safe: 0, p: 0, gachaWeight: 0, noEnhance: true, noTrade: true, c: wBase.c, img: wBase.img, afkBrace: { type: 'weave', lv: 4, dim: 3, weaveDim: true },
      d: '把六種次元手環的力量再織一次。裝在手環欄位，可以和其他任一種手環一起裝（不能跟織羽手環一起裝）。效果：' + txt(wst) + '。次元效果：在次元裂縫裡異常狀態持續時間 −15%、最大 HP 至少保留 60%、取回力量 10%；地圖侵蝕時屬性抗性最低保留多 50；對世界王傷害 +5%，寵物與召喚物對世界王的傷害再 +10%。每個角色只能擁有一個。' }, wst);
  }

  // ── 次元效果 ──
  var worn = function (p) { var out = []; if (!p || !p.eq || p.classicMode) return out; (B.SLOTS || ['bracelet', 'bracelet2']).forEach(function (k) { var e = p.eq[k], d = e && DB.items[e.id]; if (d && d.afkBrace && d.afkBrace.dim === 3) out.push(d.afkBrace); }); return out; };
  var part = function (p, type) { var v = 0; worn(p).forEach(function (a) { if (a.weaveDim || a.type === type) v = Math.max(v, 1); else if (a.type === 'combo') v = Math.max(v, 0.5); }); return v; };
  var riftOn = function () { try { return !!(W.__afkDimRift && W.__afkDimRift.on()); } catch (e) { return false; } };
  var weaveDimOn = function (p) { return worn(p).some(function (a) { return a.weaveDim; }); };
  W.__afkBraceDim = {
    durCut: function (p) { return riftOn() ? 0.15 * part(p, 'resist') : 0; },                 // afk-carve 的 durParts 會來問
    hpFloor: function (p) { var v = part(p, 'panel'); return riftOn() && v ? (v >= 1 ? 0.6 : 0.55) : 0; },   // afk-dimrift 壓最大 HP 時會來問
    petBoss: function (p) { var v = 0; worn(p).forEach(function (a) { if (a.weaveDim || a.type === 'pet') v = 0.10; }); return v; },   // afk-worldboss 逐下判定時會來問
    worldBoss: function (p) { return weaveDimOn(p) ? 0.05 : 0; },                             // afk-worldboss 計分時會來問
    weaveDimOn: weaveDimOn, WEAVE_DIM: WEAVE_DIM, COST: COST
  };
  (function hookRift(n) {
    var D = W.__afkDimRift;
    if (!D || !D.FLOOR || !D.REDUCE || !D.RECOVER) { if ((n || 0) < 60) setTimeout(function () { hookRift((n || 0) + 1); }, 500); return; }
    if (D.__braceDim) return; D.__braceDim = 1;
    D.FLOOR.push(['元素之手環・次元參', 50, function (p) { return part(p, 'element') >= 1; }]);
    D.FLOOR.push(['共鳴之手環・次元參', 25, function (p) { return part(p, 'element') > 0 && part(p, 'element') < 1; }]);
    D.REDUCE.push(['織羽手環・次元', 0.5, function (p) { return weaveDimOn(p); }]);
    D.RECOVER.push(['織羽手環・次元', function (p) { return weaveDimOn(p) ? 10 : 0; }]);
  })(0);

  // ── 赫菲的面板最下面：升次元階、合成織羽手環・次元 ──
  var have = function (id) { return id ? K.have(id) : 0; };
  var list = function () { var p = P(), out = []; if (!p) return out; (p.inv || []).forEach(function (it) { var d = it && DB.items[it.id], a = d && d.afkBrace; if (a && !it.lock && a.type !== 'weave' && a.lv >= 3 && a.lv < 6) out.push(it); }); return out; };
  var upWhy = function (it) {
    var a = DB.items[it.id].afkBrace, c = COST[a.lv - 2], sc = scaleId();
    if (!sc) return '找不到侵蝕龍鱗';
    if (have(sc) < c.scale) return '侵蝕龍鱗不夠（需要 ' + c.scale + '）';
    if (have(THREAD) < c.thread) return '天空的縫線不夠（需要 ' + c.thread + '）';
    if (have(YIN) < c.yin) return '胤魂石不夠（需要 ' + c.yin + '）';
    return '';
  };
  var upgrade = function (uid) {
    var p = P(), it = list().filter(function (x) { return x.uid === uid; })[0]; if (!it) return '找不到這個手環（要放在背包裡、沒上鎖）';
    var w = upWhy(it); if (w) return w;
    var a = DB.items[it.id].afkBrace, c = COST[a.lv - 2], next = idOf(a.type, a.lv + 1); if (!DB.items[next]) return '這個手環不能再升了';
    K.take(scaleId(), c.scale); K.take(THREAD, c.thread); K.take(YIN, c.yin);
    if ((Number(it.cnt) || 1) > 1) it.cnt = Number(it.cnt) - 1; else p.inv.splice(p.inv.indexOf(it), 1);
    try { gainItem(next, 1, true, true); } catch (e) {}
    try { logSys('<span class="font-bold text-cyan-300">' + esc(DB.items[it.id].n) + ' 升成了 ' + esc(DB.items[next].n) + '。</span>'); calcStats(); updateUI(); renderTabs(true); saveGame(); } catch (e) {}
    return '';
  };
  var ownWeaveDim = function () { var p = P(); if (!p) return false; return (p.inv || []).some(function (i) { return i && i.id === WEAVE_DIM; }) || (p.eq && Object.keys(p.eq).some(function (k) { return p.eq[k] && p.eq[k].id === WEAVE_DIM; })); };
  var weaveWhy = function () {
    if (ownWeaveDim()) return '你已經有織羽手環・次元了';
    var miss = B.TYPES.filter(function (t) { return have(idOf(t[0], 6)) < 1; }).map(function (t) { return t[1] + '・次元參'; });
    if (miss.length) return '還缺：' + miss.join('、') + '（要放在背包裡、沒上鎖）';
    if (have(THREAD) < WEAVE_THREAD) return '天空的縫線不夠（需要 ' + WEAVE_THREAD + '）';
    return '';
  };
  var weave = function () {
    var w = weaveWhy(); if (w) return w;
    B.TYPES.forEach(function (t) { K.take(idOf(t[0], 6), 1); }); K.take(THREAD, WEAVE_THREAD);
    try { gainItem(WEAVE_DIM, 1, true, true); } catch (e) {}
    try { logSys('<span class="font-bold text-cyan-300">六種次元手環織成了織羽手環・次元。</span>'); calcStats(); updateUI(); renderTabs(true); saveGame(); } catch (e) {}
    return '';
  };
  var paint = function (host) {
    if (!host) return; var old = host.querySelector('#afk-bracedim'); if (old) old.remove();
    var p = P(); if (!p || p.classicMode) return;
    var box = document.createElement('div'); box.id = 'afk-bracedim'; box.style.cssText = 'border:1px solid #155e75;border-radius:8px;padding:8px 10px;margin-top:10px;color:#e2e8f0;font-size:13.5px;line-height:1.55';
    var sc = scaleId(), l = list(), ww = weaveWhy();
    box.innerHTML = '<b style="color:#67e8f9">手環・次元階</b>　侵蝕龍鱗 ' + have(sc).toLocaleString() + '　天空的縫線 ' + have(THREAD).toLocaleString() + '　胤魂石 ' + have(YIN).toLocaleString()
      + '<div style="color:#94a3b8;font-size:12.5px">3 階的手環可以再升三個次元階，數值是 3 階的 1.2／1.4／1.6 倍；次元參另有次元效果。每階要侵蝕龍鱗 20／40／80、天空的縫線 5／10／20、胤魂石 5／10／15。</div>'
      + (l.length ? l.map(function (it) { var a = DB.items[it.id].afkBrace, w = upWhy(it); return '<div style="display:flex;align-items:center;gap:8px;margin-top:6px">' + K.itemIco(it.id, true) + '<span style="flex:1">' + esc(DB.items[it.id].n) + (w ? '<br><span style="color:#fca5a5;font-size:12.5px">' + esc(w) + '</span>' : '') + '</span><button type="button" class="btn" data-bdup="' + esc(it.uid) + '"' + (w ? ' disabled style="opacity:.5"' : '') + '>升次元' + DN[a.lv - 2] + '</button></div>'; }).join('') : '<div style="color:#94a3b8;font-size:12.5px;margin-top:4px">背包裡沒有可以升次元階的手環（要 3 階以上、沒上鎖）。</div>')
      + '<div style="display:flex;align-items:center;gap:8px;margin-top:8px;border-top:1px solid #1e293b;padding-top:8px">' + K.itemIco(WEAVE_DIM, true) + '<span style="flex:1">織羽手環・次元<br><span style="color:#94a3b8;font-size:12.5px">六種手環的次元參各一個＋天空的縫線 ' + WEAVE_THREAD + '。' + (ww ? '<span style="color:#fca5a5">' + esc(ww) + '</span>' : '') + '</span></span><button type="button" class="btn" data-bdweave="1"' + (ww ? ' disabled style="opacity:.5"' : '') + '>合成</button></div>';
    box.onclick = function (e) {
      var t = e.target.closest && e.target.closest('[data-bdup],[data-bdweave]'); if (!t || t.disabled) return;
      var w = t.hasAttribute('data-bdweave') ? weave() : upgrade(t.getAttribute('data-bdup'));
      if (w) try { logSys('<span class="text-rose-300">' + esc(w) + '。</span>'); } catch (er) {}
      paint(host);
    };
    host.appendChild(box);
  };
  if (typeof W.interactNPC === 'function') {
    var oNpc = W.interactNPC;
    W.interactNPC = function (npcId) { var r = oNpc.apply(this, arguments); try { if (npcId === 'npc_afk_brace') setTimeout(function () { paint(document.getElementById('interaction-content')); }, 0); } catch (e) {} return r; };
    Object.keys(oNpc).forEach(function (k) { if (!(k in W.interactNPC)) W.interactNPC[k] = oNpc[k]; });
  }
  Object.assign(W.__afkBraceDim, { upgrade: upgrade, weave: weave, upWhy: upWhy, weaveWhy: weaveWhy, list: list, paint: paint, idOf: idOf });
  try { console.log('[AFK-bracedim] 已登記：手環・次元階、織羽手環・次元'); } catch (e) {}
})();

}catch(e){try{console.error("[pack] afk-bracedim.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-soulstage.js */
/* ============================================================================
 * afk-soulstage.js — 之魂・溯源（三階；Ping 12-02 定案、12-03 04:15 把第 2 階改成「席琳套裝需求 −1」）
 *
 *   前置：二轉，而且裝著粹煉過的之魂。地點：席琳神殿 伊奧的對話視窗最下面。只開給測試裝置。
 *   材料（每階）：之魂碎片 30／60／100＋席琳的水之記憶 20／40／60＋凝結的時之沙 10／20／30。
 *   效果（裝著粹煉之魂才算；記在角色身上，換之魂不會掉）：
 *     1 階：次元裂縫裡裁決之光的門檻 10% → 5%；地圖侵蝕扣血每秒少 0.1%
 *     2 階：席琳套裝的件數需求再 −1（跟之魂、魂之符文合計最多 −3）
 *     3 階：對世界王傷害 +5%
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, K = W.__afkNpcKit;
  if (!K || typeof DB === 'undefined') return;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var esc = K.esc, SHARD = 'afk_soul_shard', WATER = 'afk_rd_water', SAND = 'afk_rd_sand', NPC = 'npc_io';
  var COST = [null, [30, 20, 10], [60, 40, 20], [100, 60, 30]];
  var TXT = ['', '次元裂縫裡裁決之光的門檻從 10% 降到 5%；地圖侵蝕扣血每秒少 0.1%', '席琳套裝的件數需求再 −1（跟之魂、魂之符文合計最多 −3）', '對世界王傷害 +5%'];
  var refined = function (p) { try { var SD = W.__afkSherineDream; return !!(SD && SD.soulRefined && p && !p.classicMode && SD.soulRefined(p)); } catch (e) { return false; } };
  var raw = function (p) { return Math.max(0, Math.min(3, Math.floor(Number(p && p.afkSoulStage) || 0))); };
  var stage = function (p) { return refined(p) ? raw(p) : 0; };   // 沒裝粹煉之魂就不生效
  // 1 階
  (function hookRift(n) {
    var D = W.__afkDimRift, HK = W.__afkDimHooks;
    if (!D || !D.REDUCE || !HK || !HK.execPct) { if ((n || 0) < 60) setTimeout(function () { hookRift((n || 0) + 1); }, 500); return; }
    if (D.__soulStage) return; D.__soulStage = 1;
    D.REDUCE.push(['之魂・溯源 1 階', 0.1, function (p) { return stage(p) >= 1; }]);
    HK.execPct.push(function (x) { var p = P(); return p && x === p && stage(p) >= 1 ? 5 : null; });
  })(0);
  // 2 階：席琳套裝需求 −1（掛在魂之符文用的那個接點上；上限由 afk-sherine-dream 的 setCut 管，最多 −2）
  (function hookSet(n) {
    if (typeof W.__afkRuneSetCut !== 'function') { if ((n || 0) < 60) { setTimeout(function () { hookSet((n || 0) + 1); }, 500); return; } W.__afkRuneSetCut = function () { return 0; }; }
    if (W.__afkRuneSetCut.__soul) return;
    var o = W.__afkRuneSetCut;
    W.__afkRuneSetCut = function (p) { var v = 0; try { v = Number(o.apply(this, arguments)) || 0; } catch (e) {} return v + (stage(p) >= 2 ? 1 : 0); };
    W.__afkRuneSetCut.__soul = 1;
  })(0);
  // 升階
  var why = function () {
    var p = P(); if (!p) return '沒有角色';
    if (p.classicMode) return '經典模式沒有之魂';
    var s = raw(p); if (s >= 3) return '已經到 3 階';
    if (!(Number(p.rebirth) >= 2)) return '要二轉以上';
    if (!refined(p)) return '要先裝著粹煉過的之魂';
    var c = COST[s + 1];
    if (K.have(SHARD) < c[0]) return '之魂碎片不夠（需要 ' + c[0] + '）';
    if (K.have(WATER) < c[1]) return '席琳的水之記憶不夠（需要 ' + c[1] + '）';
    if (K.have(SAND) < c[2]) return '凝結的時之沙不夠（需要 ' + c[2] + '）';
    return '';
  };
  var up = function () {
    var p = P(), w = why(); if (w) return w;
    var s = raw(p), c = COST[s + 1];
    K.take(SHARD, c[0]); K.take(WATER, c[1]); K.take(SAND, c[2]);
    p.afkSoulStage = s + 1;
    try { logSys('<span class="font-bold text-sky-300">之魂溯源到了 ' + (s + 1) + ' 階：' + TXT[s + 1] + '。</span>'); calcStats(); updateUI(); renderTabs(true); saveGame(); } catch (e) {}
    return '';
  };
  var paint = function (host) {
    if (!host) return; var old = host.querySelector('#afk-soulstage'); if (old) old.remove();
    var p = P(); if (!p || p.classicMode) return;
    var box = document.createElement('div'); box.id = 'afk-soulstage'; box.style.cssText = 'border:1px solid #0369a1;border-radius:8px;padding:8px 10px;margin-top:10px;color:#e2e8f0;font-size:13.5px;line-height:1.55';
    var s = raw(p), w = why(), c = COST[Math.min(3, s + 1)];
    box.innerHTML = '<b style="color:#7dd3fc">之魂・溯源</b>　目前 ' + s + '／3 階' + (s && !refined(p) ? '<span style="color:#fca5a5">（沒有裝著粹煉之魂，效果暫停）</span>' : '')
      + '<div style="color:#94a3b8;font-size:12.5px">' + [1, 2, 3].map(function (i) { return '<span style="color:' + (s >= i ? '#86efac' : '#94a3b8') + '">' + i + ' 階：' + TXT[i] + '</span>'; }).join('<br>') + '</div>'
      + (s >= 3 ? '' : '<div style="margin-top:6px">升 ' + (s + 1) + ' 階：之魂碎片 ' + K.have(SHARD) + '／' + c[0] + '、席琳的水之記憶 ' + K.have(WATER) + '／' + c[1] + '、凝結的時之沙 ' + K.have(SAND) + '／' + c[2]
        + '　<button type="button" class="btn" data-soulup="1"' + (w ? ' disabled style="opacity:.5"' : '') + '>溯源</button>' + (w ? '<br><span style="color:#fca5a5;font-size:12.5px">' + esc(w) + '</span>' : '') + '</div>');
    box.onclick = function (e) { var t = e.target.closest && e.target.closest('[data-soulup]'); if (!t || t.disabled) return; var r = up(); if (r) try { logSys('<span class="text-rose-300">' + esc(r) + '。</span>'); } catch (er) {} paint(host); };
    host.appendChild(box);
  };
  if (typeof W.interactNPC === 'function') {
    var oNpc = W.interactNPC;
    W.interactNPC = function (npcId) { var r = oNpc.apply(this, arguments); try { if (npcId === NPC) setTimeout(function () { paint(document.getElementById('interaction-content')); }, 0); } catch (e) {} return r; };
    Object.keys(oNpc).forEach(function (k) { if (!(k in W.interactNPC)) W.interactNPC[k] = oNpc[k]; });
  }
  W.__afkSoulStage = { stage: stage, raw: raw, why: why, up: up, paint: paint, worldBoss: function (p) { return stage(p) >= 3 ? 0.05 : 0; }, COST: COST };
  try { console.log('[AFK-soulstage] 已登記：之魂・溯源'); } catch (e) {}
})();

}catch(e){try{console.error("[pack] afk-soulstage.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-wbwiki.js */
/* afk-wbwiki.js — 小百科「世界王與遠征」分頁（內容讀 afk-worldboss／afk-wbrelic／afk-wbraid／afk-bracedim／afk-soulstage 的資料，數字改了這裡自動跟上）
 *   只在測試裝置顯示（這些系統目前只開給測試裝置）。 */
(function (W) {
  'use strict';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var card = function (t, body) { return '<div class="m-wiki-card"><div class="m-wiki-name">' + esc(t) + '</div>' + body + '</div>'; };
  var li = function (x) { return '<div class="m-wiki-desc" style="margin-top:4px;">・' + x + '</div>'; };
  var big = function (n) { n = Number(n) || 0; return n >= 1e16 ? (n / 1e16).toLocaleString('en-US') + ' 京' : n >= 1e12 ? (n / 1e12).toLocaleString('en-US') + ' 兆' : n >= 1e8 ? (n / 1e8).toLocaleString('en-US') + ' 億' : n.toLocaleString(); };
  var WD = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
  var NOTE = ['七王計時戰：星期一到星期六的王各出場 35 秒，最後 90 秒是殷海薩的殘影，七隻削下的量合計；獎勵 ×1.5', '會呼喚眷屬；牠和眷屬出手快 3 倍', '每條命是目標的 10%，倒下 3 秒後重生並吸乾全隊的 MP；每 15 秒全隊失去 10% 生命', '我方出手的間隔變成 3 倍；會呼喚眷屬', '四隻一起上，物理防禦很高；你武器的屬性跟哪一隻相同，那一隻就免疫', '兩隻一起上，魔法防禦很高；會呼喚眷屬', '四隻一起上；你武器的屬性剋牠傷害 ×1.5、被牠剋 ×0.5（火剋地、地剋風、風剋水、水剋火）'];
  W.__afkWbWiki = function (H) {
    var A = W.__afkWorldBoss; if (!A) return '<div class="m-wiki-note">還沒開放。</div>';
    var tbl = (H && H.tbl) || function (head, rows) { return '<table class="m-wiki-tbl"><tr>' + head.map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr>' + rows.map(function (r) { return '<tr>' + r.map(function (x) { return '<td>' + x + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>'; };
    var h = '<div class="m-wiki-note">每天從時空裂口探出身來的世界王、每天一次的多人討伐，以及用牠們的戰利品打造的東西。</div>';
    h += card('世界王',
      li('從<b>多人會所</b>進場（自由走動按「多人」；固定站位在角色的「天賦・巔峰」旁邊；奇岩村的薇拉也可以）。瘋狂席琳、夢域鏡、次元裂縫的角色可以挑戰；受僱當傭兵的時候不能去。') +
      li('<b>一般挑戰</b>：每天一次、5 分鐘。王打不倒，看你在時間內削下多少。') +
      li('難度：二轉以上一律是次元難度；還沒二轉的角色照所在的世界，夢域鏡是次元目標的 30%、瘋狂席琳是 10%，開場 10 秒後會照你的輸出往上調整。目標不公開，場上會顯示你打出的傷害和達成率。') +
      li('徽章：進場 1 個、30% 給 2、60% 給 3、100% 給 5、150% 給 8、200% 給 10。每週最多 60 個，身上最多放 240 個。三種難度的徽章分開。') +
      li('<b>單人挑戰</b>：每天另外一次、5 分鐘。只有你自己上場，場邊夥伴的技藝和光環打出來的不算；寵物和召喚物可以帶。') +
      li('單人獎勵是巔峰點數藥水：30% 給 1 瓶、60% 給 2 瓶、100% 給 3 瓶（每週最多 15 瓶）；打滿之後累計 250%、300% 各再 1 瓶，不算在每週上限內。') +
      li('每一隻王都會：暈眩、相消（抹掉增益）、反彈一次傷害、全體傷害、追擊最虛弱的人、中毒、流血；最後一分鐘暴走。王不吃即死；照血量比例扣血的效果（例如背神者）一場只生效一次，最多算目標的 10%。'));
    var SKILLS = ['創世之光、時間倒流、萬象模仿、終焉審判、殘影', '產卵、急行軍、甲殼硬化（眷屬在場時削下的力量只算一半）、酸液噴吐、地道突襲', '涅槃重生、重生吸魔、星辰燃燒、烈焰俯衝、灰燼護盾', '永夜、呼喚眷屬、冰封、暴風雪、冰鏡', '屬性免疫、鋼鐵意志、四騎連斬、死亡宣告、黑焰', '魔力壁障、呼喚眷屬、業火、獄雷、吸魂', '屬性剋制、呼喚眷屬、龍息輪轉、龍威、龍鱗硬化'];
    var row = function (i) { var ct = esc(A.counterText ? A.counterText(A.BOSSES[i]) : ''); return '<div style="border-top:1px solid rgba(148,163,184,.25);padding:8px 0"><b style="color:#fcd34d">' + WD[i] + '　' + esc(A.BOSSES[i].n) + '</b><div>' + NOTE[i] + '。</div><div style="color:#cbd5e1">技能：' + SKILLS[i] + '。</div>' + (ct ? '<div style="color:#fde68a">相剋：' + ct + '。</div>' : '') + '</div>'; };
    h += card('七隻世界王', [1, 2, 3, 4, 5, 6, 0].map(row).join('') + li('相剋每一下各自判定，照<b>出手的人手上的武器</b>算（寵物和召喚物照你的武器）：每隻王各有有利和不利的武器種類，也看武器的屬性（火剋地、地剋風、風剋水、水剋火）。七天輪下來，每一種武器都有吃香和吃虧的日子。') + li('王的防禦和魔防很高，靠易傷、破甲、削魔防的效果可以打得更痛。'));
    try { if (A.fillShop) A.fillShop(); } catch (e) {}
    var boxTxt = function (id) { var bx = (A.BOX || {})[id]; if (!bx) return ''; var pool = bx.pool.map(function (e) { var k = DB.items[e[0]] ? e[0] : (A.byName ? A.byName(e[0]) : null); return k ? [DB.items[k].n, e[1], e[2]] : null; }).filter(Boolean); var tot = pool.reduce(function (n, e) { return n + e[2]; }, 0) || 1; return '<b>' + esc(bx.n) + '</b>：' + pool.map(function (e) { return esc(e[0]) + ' ×' + e[1] + '（' + Math.round(e[2] / tot * 1000) / 10 + '%）'; }).join('、'); };
    h += card('徽章兌換', tbl(['徽章', '可以換'], ['rift', 'dream', 'mad'].map(function (t) { return [esc(DB.items[A.BADGE[t]].n), (A.SHOP[t] || []).filter(function (e) { return DB.items[e.id]; }).map(function (e) { return esc(DB.items[e.id].n) + ' ×' + e.n + '（' + e.cost + ' 個' + (e.wk ? '，每週 ' + e.wk + ' 次' : '') + '）'; }).join('、') || '—']; })) + li('材料箱打開隨機得到一樣：' + ['afk_wb_box_rift', 'afk_wb_box_dream', 'afk_wb_box_mad'].map(boxTxt).filter(Boolean).join('；') + '。') + li('巔峰點數藥水：喝了巔峰等級 +1（要先開放巔峰；滿級不能喝）。') + li('另外，瘋狂席琳徽章 20 個可以換<b>守城戰免戰符</b>（這一週不會被攻城，每週 1 次）；夢域鏡徽章 60 個可以換<b>聖衣點亮</b>（替一件封印型態的聖衣解除封印，每週 1 次）。'));
    var R = W.__afkWbRelic;
    if (R) h += card('世界王遺物',
      li('共 ' + R.rows.length + ' 件，全部是武器，所有職業都能拿。來源是「世界王遺物袋子」（全服排行前三名）。') +
      li('袋子打開隨機得到一樣：世界王遺物 0.01%、頭目的遺物 0.1%、王者級遺物 1%、一般遺物 10%、次元材料 ×5～20（80%）、異化次元結晶 ×1～3（5%）、血龍鑽 500～50,000（3.89%）。') +
      li('不能強化、合成、昇華，只能在多人會所的世界王分頁用<b>魄魂</b>升 +1～+5：魄魂 ' + R.COST_SOUL.join('／') + '，每級另外要 ' + R.COST_BLOOD.toLocaleString() + ' 血龍鑽；升 +5 還要一把 +0 的同名武器。') +
      li('每升一級：所有傷害 +6%，說明裡帶 ★ 的數字 +8%；+5 另外解開「+5」那一項。') +
      li('每把另有 3 個隨機附加效果，第一次裝備時決定：' + R.RAND.map(esc).join('、') + '。') +
      tbl(['名稱', '效果'], R.rows.map(function (r) { return ['<b>' + esc(r.name) + '</b>', esc(r.txt.b)]; })));
    var RD = W.__afkWbRaid;
    if (RD) h += card('多人討伐',
      li('從<b>多人會所</b>的「多人討伐」分頁出發。巨人的遺跡週三、週六開放，雙王之間週一、週四，天空的裂口週二、週五；每天 1 次。') +
      li('你帶 2 名傭兵打 5 分鐘（出發前在多人討伐分頁選哪 2 名，其餘傭兵留在場邊），打出的傷害會跟另外兩位玩家的隊伍合計。守衛不能上場，寵物和召喚物可以。中途離開就以當下的傷害送出。') +
      li('每天 0:00 截止後結算，結果在多人會所看。不滿三隊時，空位由傭兵團補上。三隊合計越高獎勵越好，三個人拿的一樣。') +
      tbl(['王', '條件', '機制'], Object.keys(RD.RAIDS).map(function (k) { var c = RD.RAIDS[k]; return [esc(c.n), c.need, k === 'giant' ? '弱點每 2 分鐘露出、藏起一次：露出時傷害 ×2，藏起時 ×0.5' : k === 'twin' ? '兩隻王被削下的量差太多會狂暴，要平均地打' : '—']; })) +
      li('討伐點數：三隊合計 30% 給 8 點、60% 給 15 點、100% 給 25 點、150% 給 38 點、200% 給 50 點，每週最多 300 點；100% 以上另外給各隻王的材料。') +
      li('遺物自選卷：10／50／150 張可以指定換一件小怪掉的遺物（來源怪 40 級以下／40～64 級／65 級以上）。') +
      li('討伐點數可以換：' + (RD.SHOP || []).filter(function (e) { return DB.items[e.id]; }).map(function (e) { return esc(DB.items[e.id].n) + ' ×' + e.n + '（' + e.cost + ' 點）'; }).join('、') + '。') +
      li('特別兌換：<b>黃道十二宮再打一次</b>（100 點，每週 1 次）、<b>聖衣自選</b>（600 點，指定一件還沒有的聖衣，拿到的是封印型態）。') +
      li('個人材料（不給點數）：個人分＝自己這隊的傷害分（1 億 3 分、10 億 5、100 億 7、1 千億 9、1 兆 11、10 兆 13、100 兆 15）＋同組比例分（自己 ÷ 同組最強的玩家隊伍：10% 2 分、30% 4、60% 7、90% 以上或自己最強 10）。5／10／15／20／25 分各一級：巨人＝次元結晶（戒）5／10、破空石 1＋次元結晶（戒）10／15／20；雙王＝之魂碎片 1～5；天空＝天空的縫線 1／1／2／2、第五級另加異化次元結晶 1。數量照多人討伐的階段 ×1／×1.5／×2／×2.5／×3。'));
    var ST = W.__afkWbStage;
    if (ST) h += card('動態階段',
      li('世界王單人、世界王一般挑戰、多人討伐三種各自升階，全服共用，不會重置。目前：' + ['solo', 'team', 'raid'].map(function (m) { return { solo: '單人', team: '一般挑戰', raid: '多人討伐' }[m] + '第 ' + ST.get(m) + ' 階'; }).join('、') + '。') +
      li('第 1 階升第 2 階：最近 7 天的參加者（10 人以上）有 10% 打到最高級距（單人 300%，一般挑戰和多人討伐 200%）。之後每一階：只要有人在這一階打到 300%，就升下一階，最多第 5 階。') +
      tbl(['階段', '一般挑戰、多人討伐', '額外獎勵'], [
        ['1', '照原本', '—'],
        ['2', '目標 ×3', '150%／200%／300% 各多 1 個世界王遺物材料箱'],
        ['3', '目標 ×3、你的輸出 −30%', '30% 起就多 1 箱（最多 4 箱）'],
        ['4', '目標 ×3、你的輸出 −50%', '材料箱改成世界王自選材料箱'],
        ['5', '目標 ×20、你的輸出 −50%', '自選箱照給；100% 自選世界王遺物 1 把、150% 2 把、200% 3 把；300% 改給自選 +5 世界王遺物 1 把']
      ]) +
      li('世界王遺物材料箱：魄魂 50＋血龍鑽 250,000。自選材料箱可以選一樣：' + (ST.PICKS || []).filter(function (x) { return DB.items[x[0]]; }).map(function (x) { return esc(DB.items[x[0]].n) + ' ×' + x[1]; }).join('、') + '。') +
      li('單人挑戰：每升一階，目標 ×1.5、獎勵 ×1.5（第 2 階 ×1.5、第 3 階 ×2、第 4 階 ×2.5、第 5 階 ×3）。單人直接拿到的巔峰點數藥水、寵物材料包是<b>綁定版</b>：不能存倉庫、不能交易，效果相同；用徽章或討伐點數兌換的照舊是一般版。'));
    var BD = W.__afkBraceDim;
    if (BD) h += card('手環・次元階',
      li('3 階的手環可以在席琳神殿「手環工匠 赫菲」再升三個次元階，數值是 3 階的 1.2／1.4／1.6 倍。') +
      li('每階材料：侵蝕龍鱗 20／40／80、天空的縫線 5／10／20、胤魂石 5／10／15。') +
      li('次元參另有次元效果：抵抗——次元裂縫裡異常狀態持續時間 −15%；元素——地圖侵蝕時屬性抗性最低保留多 50；負重——負重上限再 +1,000；力量——次元裂縫裡最大 HP 至少保留 60%；馴獸——寵物與召喚物對世界王的傷害 +10%；共鳴——抵抗、元素、負重、力量四項各一半。') +
      li('<b>織羽手環・次元</b>：六種次元參各一個＋天空的縫線 30。數值是織羽手環的 1.6 倍，五項次元效果全部生效，取回力量 10%，對世界王傷害 +5%。跟織羽手環不能一起裝。'));
    var SS = W.__afkSoulStage;
    if (SS) h += card('之魂・溯源',
      li('二轉以上、裝著粹煉過的之魂，在席琳神殿「伊奧」那裡溯源，共 3 階。') +
      li('每階材料：之魂碎片 30／60／100、席琳的水之記憶 20／40／60、凝結的時之沙 10／20／30。之魂碎片來自多人副本「雙王之間」。') +
      li('1 階：次元裂縫裡裁決之光的門檻從 10% 降到 5%；地圖侵蝕扣血每秒少 0.1%。') +
      li('2 階：席琳套裝的件數需求再 −1（跟之魂、魂之符文合計最多 −3）。') +
      li('3 階：對世界王傷害 +5%。'));
    return h;
  };
})(window);

}catch(e){try{console.error("[pack] afk-wbwiki.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-mobtags.js */
/* ============================================================================
 * afk-mobtags.js — 怪物標籤（Ping 11-17：全部怪物貼標籤，之後用 RO 的方式「對某標籤增加傷害」）
 *
 *   標籤由怪物資料自動判斷（種族、體型、頭目旗標、名字），每隻怪可以有好幾個：
 *     頭目、神族、人形、不死、狼人、龍族、惡魔、動物、昆蟲、植物、元素、無生物、大型、小型
 *   對標籤增加傷害（RO 方式）：
 *     ‧裝備、遺物、卡片的資料寫 vsTag: { undead: 20 }（＝對不死 +20%），穿在身上就生效；不同來源相加
 *     ‧其他系統也可以掛：W.LineageMobTags.bonus.push(function (actor, target, tags) { return 百分比; })
 *     ‧算在打到怪物的最後一步（AFK_CARD_COMBAT.damage 之後），真實傷害也吃
 *   目前還沒有任何裝備帶 vsTag：這次只做標籤本身，哪些東西要加、加多少之後再定。
 *   查詢：W.LineageMobTags.of(怪物) → ['boss','god',…]；name(key) → 中文；isGod(怪物)；has(怪物, key)
 *   顯示：怪物／掉落查詢的怪物卡多一行「標籤」。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window;
  var TAGS = {
    boss: { n: '頭目' }, god: { n: '神族' }, human: { n: '人形' }, undead: { n: '不死' }, wolf: { n: '狼人' },
    dragon: { n: '龍族' }, demon: { n: '惡魔' }, beast: { n: '動物' }, insect: { n: '昆蟲' }, plant: { n: '植物' },
    element: { n: '元素' }, construct: { n: '無生物' }, large: { n: '大型' }, small: { n: '小型' }
  };
  var RACE = {
    god: ['神族'],
    human: ['人類', '人形', '亞人', '黑騎士', '強盜', '法師', '玩家', '妖魔', '食人妖精', '侏儒', '哥布林', '黑暗妖精', '黑暗精靈', '精靈', '歐吉', '拉斯塔巴德', '長老', '長者',
      '蜥蜴人', '邪惡蜥蜴', '歐姆', '思克巴', '蛇女', '人魚', '牛人', '鼠人', '巨人', '亞力安', '喀瑪', '提卡爾', '底比斯', '黑暗棲林者', '梅杜莎', '哈維', '潘', '安普', '多羅'],
    undead: ['不死', '殭屍', '吸血鬼', '巫妖', '死神', '幻影', '鬼火', '靈魂', '墳墓守護者'],
    wolf: ['狼人'],
    dragon: ['龍', '飛龍', '龍龜'],
    demon: ['惡魔', '魔族', '地獄犬', '異界生物', '眼魔', '妖怪', '裂縫'],
    beast: ['動物', '野獸', '魔狼', '格利芬', '奇美拉', '螃蟹', '鯊魚', '寄居蟹', '鮟鱇', '獨角獸', '不死鳥', '雪怪', '海星', '水生物', '卡司特', '阿西塔基奧', '變形怪'],
    insect: ['昆蟲', '蜘蛛', '毒蠍', '螞蟻', '蜈蚣'],
    plant: ['植物', '蘑菇', '爆彈花', '安特'],
    element: ['元素', '四色', '地靈'],
    construct: ['高崙', '星之守衛', '寶箱', '魔法生物', '史萊姆']
  };
  var BY = {}; Object.keys(RACE).forEach(function (k) { RACE[k].forEach(function (r) { (BY[r] = BY[r] || []).push(k); }); });
  var GOD_NAME = /女神|殷海薩|瑪普勒|帕格里奧|沙哈|葛蘭肯|伊娃|終焉的席琳|席琳伴身|席琳幻影|死亡女神/;
  var cache = typeof WeakMap === 'function' ? new WeakMap() : null;
  var of = function (m) {
    if (!m || typeof m !== 'object') return [];
    if (cache && cache.has(m)) return cache.get(m);
    var out = [], add = function (k) { if (out.indexOf(k) < 0) out.push(k); };
    var race = String(m.race || ''), n = String(m.n || '');
    if (m.boss) add('boss');
    (BY[race] || []).forEach(add);
    if (m.un) add('undead');
    if (m.isWolf || /狼人/.test(n)) add('wolf');
    if (m._afkDragonStage) add('dragon');
    if (race === '神族' || (m.boss && GOD_NAME.test(n))) add('god');
    if (m.s === 'L') add('large'); else if (m.s === 'S') add('small');
    if (cache) cache.set(m, out);
    return out;
  };
  var has = function (m, k) { return of(m).indexOf(k) >= 0; };
  var name = function (k) { return (TAGS[k] && TAGS[k].n) || k; };
  // ── 對標籤增加傷害 ──
  var bonus = [];
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var gearPct = function (actor, tags) {
    var s = 0, eq = actor && actor.eq; if (!eq || typeof DB === 'undefined') return 0;
    Object.keys(eq).forEach(function (k) { var it = eq[k], d = it && DB.items[it.id], v = d && d.vsTag; if (!v) return; tags.forEach(function (t) { s += Number(v[t]) || 0; }); });
    return s;
  };
  var hook = function () {
    var C = W.AFK_CARD_COMBAT; if (!C || typeof C.damage !== 'function' || C.damage.__afkTags || C.__hkTags) return;   // 只包一次（11-17 修：之前 load 後會被重複包好幾層）
    var o = C.damage;
    var f = function (actor, target, amount, opt) {
      var v = o.apply(this, arguments);
      try {
        if (!(v > 0) || !actor || !actor.cls || !target || target._isAlly) return v;
        var tags = of(target); if (!tags.length) return v;
        var pct = gearPct(actor, tags);
        for (var i = 0; i < bonus.length; i++) { try { pct += Number(bonus[i](actor, target, tags)) || 0; } catch (e) {} }
        if (pct) v = Math.max(0, Math.floor(v * (1 + pct / 100)));
      } catch (e) {}
      return v;
    };
    f.__afkTags = true; C.damage = f; C.__hkTags = true;
  };
  hook(); W.addEventListener('load', function () { hook(); setTimeout(hook, 3000); });
  W.LineageMobTags = { TAGS: TAGS, RACE: RACE, of: of, has: has, name: name, isGod: function (m) { return has(m, 'god'); }, bonus: bonus, names: function (m) { return of(m).map(name); } };
})();

}catch(e){try{console.error("[pack] afk-mobtags.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-diagreport.js */
/* ============================================================================
 * afk-diagreport.js — 回報角色狀態給管理員（Ping 11-17）
 *
 *   旅人頻道視窗下方多一顆「📮 回報狀態」：玩家按下、確認後才送。
 *   送出內容（不送整份存檔）：角色名、職業、等級、轉生、模式（席琳／瘋狂／夢域鏡／次元裂縫／經典）、所在地圖、
 *     面板數值、身上裝備（名稱＋強化）、傭兵人數、版本、最近打怪的統計（打中次數、平均與最高傷害）、戰鬥訊息最後 20 行。
 *   伺服器：POST /diag（要旅人身分；每人每小時 6 次；保留 7 天）；管理頁「狀態回報」分頁看。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var N = function (x) { var n = Number(x); return isFinite(n) ? n : 0; };
  // 最近 200 下打到怪的傷害（只記玩家自己）
  var hits = [];
  var hook = function () {
    var C = W.AFK_CARD_COMBAT; if (!C || typeof C.damage !== 'function' || C.damage.__afkDiag || C.__hkDiag) return;   // 只包一次（11-17 修：之前 load 後會被重複包好幾層）
    var o = C.damage;
    var f = function (actor, target, amount, opt) {
      var v = o.apply(this, arguments);
      try { if (actor && actor === P() && v >= 0) { hits.push([Math.floor(N(v)), (opt && opt.kind) || '', target && target.n || '']); if (hits.length > 200) hits.shift(); } } catch (e) {}
      return v;
    };
    f.__afkDiag = true; C.damage = f; C.__hkDiag = true;
  };
  hook(); W.addEventListener('load', function () { hook(); setTimeout(hook, 4000); });
  var nm = function (it) { if (!it || typeof it !== 'object') return ''; var d = (typeof DB !== 'undefined' && DB.items[it.id]) || {}; return ((it.en ? '+' + it.en + ' ' : '') + (d.n || it.id)).slice(0, 30); };
  function collect() {
    var p = P(); if (!p) throw new Error('請先進入遊戲（選好角色）。');
    var d = p.d || {}, eq = {};
    Object.keys(p.eq || {}).forEach(function (k) { var s = nm(p.eq[k]); if (s) eq[k] = s; });
    var pick = ['meleeDmg', 'meleeHit', 'rangedDmg', 'rangedHit', 'magicDmg', 'magicHit', 'extraMp', 'ac', 'mr', 'dr', 'er', 'meleeCrit', 'rangedCrit', 'magicCrit', 'resFire', 'resWater', 'resWind', 'resEarth', 'weightPct', 'atkSpeed'];
    var panel = {}; pick.forEach(function (k) { if (d[k] != null) panel[k] = Math.round(N(d[k]) * 100) / 100; });
    panel.mhp = N(p.mhp); panel.mmp = N(p.mmp); panel.hp = N(p.hp);
    var sum = 0, mx = 0; hits.forEach(function (h) { sum += h[0]; if (h[0] > mx) mx = h[0]; });
    var tail = [];
    if (window.__afkPerfFlushLogs) window.__afkPerfFlushLogs();
    try { var L = document.querySelectorAll('#combat-log > *, #log-combat > *'); for (var i = Math.max(0, L.length - 20); i < L.length; i++) tail.push(String(L[i].textContent || '').slice(0, 90)); } catch (e) {}
    var misses = tail.filter(function (s) { return /未命中|迴避/.test(s); }).length;
    var ver = ''; try { ver = String((document.querySelector('meta[name="afk-version"]') || {}).content || W.__AFK_VERSION || ''); } catch (e) {}
    return {
      v: 1, at: Date.now(), ver: ver, ua: String(navigator.userAgent || '').slice(0, 120),
      ch: { name: String(p.name || '').slice(0, 12), cls: p.cls, awk: p.awkFrom ? p.cls : '', lv: N(p.lv), rebirth: N(p.rebirth), art: p.rebirthArt || '' },
      mode: { sherine: !!p.sherineWorld, mad: !!p.sherineMad, dream: !!(W.__afkDreamHell && W.__afkDreamHell.on && W.__afkDreamHell.on()), rift: !!(W.__afkDimRiftOn && W.__afkDimRiftOn()), classic: !!p.classicMode, map: (typeof mapState !== 'undefined' && mapState.current) || '' },
      panel: panel, eq: eq, allies: (p.allies || []).length,
      recent: { hits: hits.length, avg: hits.length ? Math.round(sum / hits.length) : 0, max: mx, ones: hits.filter(function (h) { return h[0] <= 1; }).length, missLines: misses, last: hits.slice(-10) },
      log: tail
    };
  }
  W.__afkDiagReport = function (note) {
    var H = W.AFK_HEARTBEAT; if (!H || !H.api || !H.api()) return Promise.reject(new Error('旅人伺服器還沒開通。'));
    var data; try { data = collect(); } catch (e) { return Promise.reject(e); }
    return H.ensureId().then(function (id) {
      return fetch(H.api() + '/diag', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ uid: id.uid, token: id.token, name: data.ch.name, note: String(note || '').slice(0, 200), data: data }) });
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (r.status === 404) throw new Error('伺服器還沒更新到有這個功能，請告訴管理員。');
        if (!r.ok) throw new Error(d.error || ('送出失敗（' + r.status + '）'));
        return '已送給管理員，謝謝！（回報編號 #' + (d.id || '?') + '）';
      });
    });
  };
  W.__afkDiagCollect = collect;
})();

}catch(e){try{console.error("[pack] afk-diagreport.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
