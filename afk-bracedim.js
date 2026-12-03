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
    if (!W.__giranTester) return '次元階還在準備中';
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
    if (!W.__giranTester) return '次元階還在準備中';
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
    if (!W.__giranTester) { box.innerHTML = '<b style="color:#67e8f9">手環・次元階</b><div style="color:#94a3b8;font-size:12.5px">「縫線還不夠牢。再等等。」——次元階準備中。</div>'; host.appendChild(box); return; }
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
