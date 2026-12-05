/* ============================================================================
 * afk-wbstage.js — 世界王、多人討伐的動態階段（Ping 2026-12-05 16:07～16:18 定規則）
 *
 *   三種各自升階：世界王單人（solo）、世界王傭兵模式（team）、多人討伐（raid）。全服共用、不重置。
 *   升階（伺服器 lineage-wbraid 判斷）：
 *     第 1 → 2 階：最近 7 天的參加者（10 人以上）有 10% 打到最高級距（單人 300%、傭兵與多人討伐 200%）。
 *     之後每一階：有人在這一階打到 300% 就升下一階，最多第 5 階。
 *   傭兵模式、多人討伐：
 *     第 2 階 血量 ×3；150%／200%／300% 各多 1 個世界王遺物材料箱。
 *     第 3 階 血量不變、玩家輸出 −30%；第一個獎勵級距（30%）起就多給 1 箱。
 *     第 4 階 玩家輸出 −50%；材料箱改成自選箱。
 *     第 5 階 血量＝第 1 階的 20 倍（輸出照第 4 階 −50%、自選箱照給）；
 *            100% 自選世界王遺物 1 把、150% 2 把、200% 3 把、300% 改給自選 +5 世界王遺物 1 把。
 *     多人討伐的個人材料照階段 ×1／×1.5／×2／×2.5／×3。
 *   單人：每升一階 血量 ×1.5、獎勵 ×1.5（第 2 階 ×1.5、第 3 階 ×2……）。
 *     單人直接拿到的巔峰點數藥水、寵物材料包改成綁定版（不能存倉庫、不能交易）；兌換來的照舊是一般版。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window; if (typeof DB === 'undefined' || !DB.items) return;
  var API = 'https://lineage-wbraid.manuialeaso.workers.dev', KEY = 'afk_wbs_cache', MODES = { solo: 1, team: 1, raid: 1 };
  var MODE_N = { solo: '世界王單人', team: '世界王', raid: '多人討伐' };
  var LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var sys = function (h) { try { if (typeof logSys === 'function') logSys(h); } catch (e) {} };

  // ── 目前階段（伺服器為準；本機記一份，連不上時照最後一次）──
  var cache = { stages: { solo: 1, team: 1, raid: 1 }, at: 0 };
  try { var c0 = JSON.parse(localStorage.getItem(KEY) || 'null'); if (c0 && c0.stages) cache = c0; } catch (e) {}
  var clamp = function (n) { n = Math.floor(Number(n) || 1); return Math.max(1, Math.min(5, n)); };
  var keep = function (st) { if (!st) return; Object.keys(MODES).forEach(function (m) { if (st[m]) cache.stages[m] = clamp(st[m]); }); cache.at = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch (e) {} };
  var get = function (mode) {
    if (LOCAL && W.__wbsTest && W.__wbsTest[mode]) return clamp(W.__wbsTest[mode]);   // 測試站：主控台設 __wbsTest = { team: 3 } 之類
    return clamp(cache.stages[mode]);
  };
  var busy = false;
  var refresh = function () {
    if (busy) return; busy = true;
    try { fetch(API + '/stage').then(function (r) { return r.json(); }).then(function (j) { if (j && j.ok) keep(j.stages); }).catch(function () {}).then(function () { busy = false; }); } catch (e) { busy = false; }
  };
  refresh(); setInterval(refresh, 10 * 60000);
  var uidOf = function () { try { var k = 'afk_wbr_uid', v = localStorage.getItem(k); if (!v || !/^[a-z0-9]{16,40}$/.test(v)) { v = ''; var a = new Uint8Array(12); crypto.getRandomValues(a); for (var i = 0; i < a.length; i++) v += ('0' + a[i].toString(16)).slice(-2); localStorage.setItem(k, v); } return v; } catch (e) { return ''; } };
  var report = function (mode, pct, stage) {
    if (!MODES[mode] || !(pct > 0) || LOCAL || !uidOf()) return;
    var p = P(), before = get(mode);
    try {
      fetch(API + '/stage/report', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ uid: uidOf(), hb: (function () { try { return (JSON.parse(localStorage.getItem('afk_hb_id') || 'null') || {}).uid || ''; } catch (x) { return ''; } })(), name: (p && p.name) || '', mode: mode, pct: Math.floor(pct * 10) / 10, stage: clamp(stage) }) })
        .then(function (r) { return r.json(); }).then(function (j) {
          if (!j || !j.ok) return; keep(j.stages);
          if (j.up && clamp(j.stage) > before) sys('<span class="font-bold" style="color:#f472b6">⚠️ ' + MODE_N[mode] + '進入第 ' + clamp(j.stage) + ' 階：' + esc(rule(mode, clamp(j.stage))) + '</span>');
        }).catch(function () {});
    } catch (e) {}
  };

  // ── 規則 ──
  var hp = function (mode, s) { s = clamp(s); if (mode === 'solo') return Math.pow(1.5, s - 1); return s === 1 ? 1 : s <= 4 ? 3 : 20; };
  var sup = function (mode, s) { s = clamp(s); if (mode === 'solo') return 1; return s === 3 ? 0.7 : s >= 4 ? 0.5 : 1; };
  var rewardMul = function (s) { return 1 + 0.5 * (clamp(s) - 1); };   // 單人
  var matMul = function (s) { return [1, 1.5, 2, 2.5, 3][clamp(s) - 1]; };   // 多人討伐的個人材料
  var boxes = function (s, pct) {
    s = clamp(s); if (s < 2) return 0;
    var n = (pct >= 150 ? 1 : 0) + (pct >= 200 ? 1 : 0) + (pct >= 300 ? 1 : 0);
    if (s >= 3 && pct >= 30) n++;
    return n;
  };
  var rule = function (mode, s) {
    s = clamp(s);
    if (mode === 'solo') return s === 1 ? '目標照原本' : '目標 ×' + (+hp(mode, s).toFixed(3)) + '，獎勵 ×' + rewardMul(s);
    return ['目標照原本', '目標 ×3；150%／200%／300% 各多 1 個材料箱', '目標 ×3、輸出 −30%；30% 起就多 1 個材料箱', '目標 ×3、輸出 −50%；材料箱改成自選箱', '目標 ×20、輸出 −50%；100% 起給自選世界王遺物，300% 給自選 +5 世界王遺物'][s - 1];
  };

  // ── 道具 ──
  var L = W.__afkLore, ICON = 'world/art/wb/icons/mat_box_rift.png';
  var add = function (id, def) { if (!DB.items[id]) DB.items[id] = Object.assign({ type: 'misc', p: 0, gachaWeight: 0, weight: 0, img: ICON }, def); };
  var BOX = 'afk_wbs_box', PICK = 'afk_wbs_pick', RELIC = 'afk_wbs_relic', RELIC5 = 'afk_wbs_relic5', SOUL = 'afk_wb_soul', BLOOD = 'afk_blood_dia';
  var BOX_SOUL = 50, BOX_BLOOD = 250000;
  add(BOX, { n: '世界王遺物材料箱', c: 'text-fuchsia-300', eff: 'afk_wbs_box', d: '世界王、多人討伐升階之後的額外獎勵。打開得到魄魂 ' + BOX_SOUL + ' 個、血龍鑽 ' + BOX_BLOOD.toLocaleString() + '（世界王遺物升級用）。' });
  add(PICK, { img: 'world/art/wb/icons/mat_box_dream.png', n: '世界王自選材料箱', c: 'text-fuchsia-200', eff: 'afk_wbs_pick', d: '世界王、多人討伐第 4 階以後的獎勵。打開時從清單裡選一樣：魄魂，或是難取得的強化材料。' });
  add(RELIC, { img: 'world/art/wb/icons/afk_wb_bag.png', n: '自選世界王遺物', c: 'text-fuchsia-300', eff: 'afk_wbs_relic', d: '世界王、多人討伐第 5 階的獎勵。打開時從 16 把世界王遺物裡選一把（+0）。' });
  add(RELIC5, { img: 'world/art/wb/icons/afk_wb_bag.png', n: '自選 +5 世界王遺物', c: 'text-fuchsia-200', eff: 'afk_wbs_relic5', d: '世界王、多人討伐第 5 階打到 300% 的獎勵。打開時從 16 把世界王遺物裡選一把，直接是 +5。' });
  //   自選箱的選項：[id, 數量]（身上沒有這個道具資料的會自動略過）
  var PICKS = [[SOUL, 100], ['afk_alien_dust', 5], ['afk_time_mirror', 1], ['afk_dim_essence', 3], ['afk_dim_stardust', 3], ['afk_rd_dfrag', 3], ['afk_rd_pick', 1],
    ['afk_myth_codex', 1], ['afk_legend_codex', 2], ['afk_rd_sand', 10], ['afk_rd_mirror', 5], ['afk_rd_eclipse', 1], ['afk_merge_dust', 5], ['afk_dimlib_stone', 3]];
  //   綁定版（單人直接拿到的）
  var BIND = { afk_paragon_potion: 'afk_paragon_potion_b', afk_pet_pack: 'afk_pet_pack_b' };
  var defBound = function () {
    Object.keys(BIND).forEach(function (src) {
      var d = DB.items[src], id = BIND[src]; if (!d || DB.items[id]) return;
      DB.items[id] = Object.assign({}, d, { n: d.n + '（綁定）', noTrade: true, noSell: true, gachaWeight: 0, d: String(d.d || '') + '\n世界王單人挑戰直接拿到的綁定版：不能存倉庫、不能交易，效果相同。' });
      try { if (typeof WH_NO_STORE !== 'undefined' && WH_NO_STORE.indexOf(id) < 0) WH_NO_STORE.push(id); } catch (e) {}
    });
  };
  defBound(); W.addEventListener('load', defBound);
  var bound = function (id) { return BIND[id] && DB.items[BIND[id]] ? BIND[id] : id; };

  var give = function (id, n) { if (!(n > 0) || !DB.items[id]) return 0; try { gainItem(id, n, true, true); return n; } catch (e) { return 0; } };
  var take = function (id, n) { try { return !!(W.__afkNpcKit && W.__afkNpcKit.take(id, n)); } catch (e) { return false; } };
  var nameOf = function (id) { return (DB.items[id] && DB.items[id].n) || id; };
  var openBox = function () {
    if (!take(BOX, 1)) return '身上沒有世界王遺物材料箱';
    give(SOUL, BOX_SOUL); give(BLOOD, BOX_BLOOD);
    sys('<span class="text-fuchsia-300">打開世界王遺物材料箱：魄魂 ×' + BOX_SOUL + '、血龍鑽 ×' + BOX_BLOOD.toLocaleString() + '。</span>');
    try { saveGame(); } catch (e) {} return '';
  };
  var newRelic = function (id, lv) {
    var p = P(); if (!p || !DB.items[id]) return false;
    try { if (typeof registerEquipObtained === 'function') registerEquipObtained(id); } catch (e) {}
    try { if (typeof registerRelicObtained === 'function') registerRelicObtained(id); } catch (e) {}
    if (!lv) { give(id, 1); return true; }
    p.inv.push({ id: id, uid: uid(), cnt: 1, en: 0, bless: false, anc: false, attr: false, seteff: false, lock: false, junk: false, wbLv: lv });   // +5 的不跟 +0 疊在一起
    return true;
  };
  //   選單（手機也能點）：rows＝[{ label, act }]
  var chooser = function (title, rows) {
    try { var old = document.getElementById('afk-wbs-pick'); if (old) old.remove(); } catch (e) {}
    var ov = document.createElement('div'); ov.id = 'afk-wbs-pick';
    ov.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:12px';
    ov.innerHTML = '<div style="background:#0f172a;border:1px solid #a21caf;border-radius:10px;max-width:420px;width:100%;max-height:82vh;overflow:auto;padding:12px;color:#e2e8f0;font-size:14px">'
      + '<div style="font-weight:bold;color:#f0abfc;margin-bottom:8px">' + esc(title) + '</div>'
      + rows.map(function (r, i) { return '<button type="button" data-i="' + i + '" class="btn" style="display:block;width:100%;text-align:left;margin:4px 0;padding:6px 10px;white-space:normal">' + esc(r.label) + '</button>'; }).join('')
      + '<button type="button" data-x="1" class="btn" style="display:block;width:100%;margin-top:8px;padding:6px 10px;opacity:.8">取消</button></div>';
    ov.addEventListener('click', function (ev) {
      var b = ev.target.closest('button'); if (ev.target === ov || (b && b.dataset.x)) { ov.remove(); return; }
      if (!b || b.dataset.i == null) return; var r = rows[Number(b.dataset.i)]; ov.remove();
      var w = r && r.act(); if (w) sys('<span class="text-rose-300">' + esc(w) + '。</span>');
      try { updateUI(); renderTabs(true); saveGame(); } catch (e) {}
    });
    document.body.appendChild(ov);
  };
  var openPick = function () {
    var rows = PICKS.filter(function (x) { return DB.items[x[0]]; }).map(function (x) {
      return { label: nameOf(x[0]) + ' ×' + x[1], act: function () { if (!take(PICK, 1)) return '身上沒有世界王自選材料箱'; give(x[0], x[1]); sys('<span class="text-fuchsia-300">打開世界王自選材料箱：' + esc(nameOf(x[0])) + ' ×' + x[1] + '。</span>'); return ''; } };
    });
    chooser('世界王自選材料箱：選一樣', rows);
  };
  var openRelic = function (plus5) {
    var R = W.__afkWbRelic, list = (R && R.rows) || [];
    if (!list.length) return '世界王遺物還沒有準備好';
    var src = plus5 ? RELIC5 : RELIC;
    chooser(plus5 ? '自選 +5 世界王遺物：選一把' : '自選世界王遺物：選一把', list.map(function (r) {
      return { label: nameOf(r.id) + (plus5 ? '（+5）' : ''), act: function () { if (!take(src, 1)) return '身上沒有' + nameOf(src); newRelic(r.id, plus5 ? 5 : 0); sys('<span class="font-bold text-fuchsia-300">得到 ' + esc(nameOf(r.id)) + (plus5 ? ' +5' : '') + '！</span>'); try { calcStats(); } catch (e) {} return ''; } };
    }));
    return '';
  };
  if (typeof W.useItem === 'function') {
    var oUse = W.useItem;
    W.useItem = function (uid0) {
      var p = P(), it = p && (p.inv || []).find(function (x) { return x && x.uid === uid0; }), d = it && DB.items[it.id], w = null;
      if (d && d.eff === 'afk_wbs_box') w = openBox();
      else if (d && d.eff === 'afk_wbs_pick') { if (!it.lock) openPick(); w = ''; }
      else if (d && d.eff === 'afk_wbs_relic') w = openRelic(false);
      else if (d && d.eff === 'afk_wbs_relic5') w = openRelic(true);
      if (w == null) return oUse.apply(this, arguments);
      if (w) sys('<span class="text-rose-300">' + esc(w) + '。</span>');
      try { if (typeof closeModal === 'function') closeModal(); } catch (e) {}
    };
    Object.keys(oUse).forEach(function (k) { if (!(k in W.useItem)) W.useItem[k] = oUse[k]; });
    try { (0, eval)('useItem = window.useItem'); } catch (e) {}
  }

  // ── 發獎（世界王傭兵模式、多人討伐共用）：回傳寫進結算訊息的字串陣列 ──
  var stageRewards = function (s, pct) {
    var out = [], n = boxes(s, pct), id = clamp(s) >= 4 ? PICK : BOX;
    if (give(id, n)) out.push(nameOf(id) + ' ×' + n);
    if (clamp(s) >= 5) {
      if (pct >= 300) { if (give(RELIC5, 1)) out.push(nameOf(RELIC5) + ' ×1'); }
      else { var r = pct >= 200 ? 3 : pct >= 150 ? 2 : pct >= 100 ? 1 : 0; if (give(RELIC, r)) out.push(nameOf(RELIC) + ' ×' + r); }
    }
    return out;
  };
  var stageLine = function (mode) { var s = get(mode); return '目前第 ' + s + ' 階（' + rule(mode, s) + '）'; };

  W.__afkWbStage = { get: get, refresh: refresh, report: report, hp: hp, sup: sup, rewardMul: rewardMul, matMul: matMul, boxes: boxes, rule: rule, stageRewards: stageRewards, stageLine: stageLine, bound: bound, BIND: BIND, PICKS: PICKS, BOX: BOX, PICK: PICK, RELIC: RELIC, RELIC5: RELIC5, openPick: openPick, openRelic: openRelic };
  try { console.log('[AFK-wbstage] 已載入：世界王、多人討伐動態階段'); } catch (e) {}
})();
