/* ============================================================================
 * afk-soulstage.js — 之魂・溯源（三階；Ping 12-02 定案、12-03 04:15 把第 2 階改成「席琳套裝需求 −1」）
 *
 *   前置：二轉，而且裝著粹煉過的之魂。地點：席琳神殿 伊奧的對話視窗最下面。只開給測試裝置。
 *   材料（每階）：之魂碎片 30／60／100＋席琳的水之記憶 20／40／60＋凝結的時之沙 10／20／30。
 *   效果（裝著粹煉之魂才算；記在角色身上，換之魂不會掉）：
 *     1 階：次元裂縫裡裁決之光的門檻 10% → 5%；地圖侵蝕扣血每秒少 0.1%
 *     2 階：席琳套裝的件數需求再 −1（跟之魂、魂之符文合計最多 −2）
 *     3 階：對世界王傷害 +5%
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, K = W.__afkNpcKit;
  if (!K || typeof DB === 'undefined') return;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var esc = K.esc, SHARD = 'afk_soul_shard', WATER = 'afk_rd_water', SAND = 'afk_rd_sand', NPC = 'npc_io';
  var COST = [null, [30, 20, 10], [60, 40, 20], [100, 60, 30]];
  var TXT = ['', '次元裂縫裡裁決之光的門檻從 10% 降到 5%；地圖侵蝕扣血每秒少 0.1%', '席琳套裝的件數需求再 −1（跟之魂、魂之符文合計最多 −2）', '對世界王傷害 +5%'];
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
    if (!W.__giranTester) return '之魂・溯源還在準備中';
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
    if (!W.__giranTester) { box.innerHTML = '<b style="color:#7dd3fc">之魂・溯源</b><div style="color:#94a3b8;font-size:12.5px">「魂還記得更早以前的事。等牠願意說。」——準備中。</div>'; host.appendChild(box); return; }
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
