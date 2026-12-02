/* ============================================================================
 * afk-worldboss.js — 世界王（第一段：骨架；Ping 12-02 定規則、12-03 01:07／01:26 定單人模式）
 *
 *   奇岩村「時空觀測者 諾恩」。目前只開給測試裝置（W.__giranTester）；其他裝置看到的是「準備中」。
 *   一般模式：每個角色每天一次、每場 5 分鐘、當天隨時可以打。
 *     資格：次元裂縫／夢域鏡／瘋狂席琳三種角色，只能打自己所在的難度。
 *     血量：次元裂縫 10 億、夢域鏡 3 億、瘋狂席琳 1 億。王打不死，記這一場打掉多少（傭兵、寵物、召喚物都算）。
 *     徽章：100% → 5、150% → 8（1.5 倍）、200% → 10（2 倍）；沒到 100% 給 1 個參加獎。每週最多 60 個、身上最多 240 個。
 *     星期日 ×1.5。
 *   單人模式：跟一般模式分開，每天另外一次；只有本尊上場（傭兵不出手），寵物、召喚物可以帶。
 *     血量 1 億；獎勵只有巔峰點數藥水：30% → 1、60% → 2、100% → 3（一天最多 3、每週最多 15）。
 *     打滿 100% 才開啟挑戰：累計 250% 再 1 瓶、累計 300% 再 1 瓶（這兩瓶不算在每週 15 瓶內）。
 *   還沒做（下一段）：七隻王各自的技能與機制、星期一／星期三的速度規則、星期日的六王計時戰、
 *     全服排行與遺物袋子、徽章商店、世界王遺物、巔峰點數藥水的使用效果。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, L = W.__afkLore, K = W.__afkNpcKit, T = W.AFK_TOGGLES;
  if (!L || !K || typeof DB === 'undefined') return;
  if (T && T.register) T.register({ id: 'worldboss', name: '世界王', group: '遊戲內容', desc: '奇岩村的時空觀測者 諾恩：每天一場世界王（另有單人模式）。目前只開給測試裝置。' });
  var on = function () { return !T || T.enabled('worldboss'); };
  var MAP = 'afk_worldboss', MAP_N = '時空的裂口', TOWN = 'town_giran', NPC_ID = 'afk_npc_worldboss', NPC_N = '時空觀測者 諾恩';
  var BOSS = 'afk_worldboss_boss', FIGHT_MS = 5 * 60 * 1000, REAL_HP = 2e13;
  var TIER_N = { rift: '次元裂縫', dream: '夢域鏡', mad: '瘋狂席琳' }, TIER_HP = { rift: 1e9, dream: 3e8, mad: 1e8 }, SOLO_HP = 1e8;
  var BADGE = { rift: 'afk_wb_badge_rift', dream: 'afk_wb_badge_dream', mad: 'afk_wb_badge_mad' }, POTION = 'afk_paragon_potion';
  var WK_BADGE = 60, HOLD_BADGE = 240, WK_POTION = 15;
  // 星期日=0 … 星期六=6（台灣時間）
  var BOSSES = [
    { n: '殷海薩的殘影', proto: ['殷海薩', '巴風特'], mult: 1.5 },
    { n: '次元異變巨蟻女皇', proto: ['巨蟻女皇', '巴風特'] },
    { n: '星辰不死鳥', proto: ['不死鳥', '巴風特'] },
    { n: '永夜冰之女王', proto: ['冰之女王', '巴風特'] },
    { n: '至高死亡騎士', proto: ['死亡騎士', '巴風特'] },
    { n: '地獄使者巴風特', proto: ['巴風特'] },
    { n: '裂縫四龍', proto: ['安塔瑞斯', '巴風特'] }
  ];
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var esc = K.esc, sys = L.sys;
  var fmt = function (n) { return Math.floor(Number(n) || 0).toLocaleString(); };
  var big = function (n) { n = Number(n) || 0; return n >= 1e8 ? (Math.floor(n / 1e6) / 100) + ' 億' : n >= 1e4 ? (Math.floor(n / 100) / 100) + ' 萬' : fmt(n); };
  var mmss = function (ms) { var s = Math.max(0, Math.ceil(ms / 1000)), m = Math.floor(s / 60); s %= 60; return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s; };
  var tw = function () { return new Date(Date.now() + 8 * 3600000); };   // 用 getUTC* 讀＝台灣時間
  var dayKey = function () { return tw().toISOString().slice(0, 10); };
  var weekKey = function () { var d = tw(), wd = (d.getUTCDay() + 6) % 7; d.setUTCDate(d.getUTCDate() - wd); return d.toISOString().slice(0, 10); };   // 週一為一週的開始
  var today = function () { return BOSSES[tw().getUTCDay()]; };
  var tierOf = function (p) {
    if (!p || p.classicMode) return '';
    try { if (W.__afkDimRift && W.__afkDimRift.on()) return 'rift'; } catch (e) {}
    if (p.sherineMad && p.sherineDream) return 'dream';
    if (p.sherineWorld && p.sherineMad) return 'mad';
    return '';
  };

  // ── 道具 ──
  L.addItem(BADGE.mad, { n: '瘋狂席琳徽章', type: 'misc', c: 'text-rose-300', img: 'assets/icons/items/品質鑽石.png', noUse: true, d: '在瘋狂席琳的世界擊退世界王的證明。可以向時空觀測者 諾恩換取獎勵。' });
  L.addItem(BADGE.dream, { n: '夢域鏡徽章', type: 'misc', c: 'text-sky-300', img: 'assets/icons/items/品質鑽石.png', noUse: true, d: '在夢域鏡擊退世界王的證明。可以向時空觀測者 諾恩換取獎勵。' });
  L.addItem(BADGE.rift, { n: '次元裂縫徽章', type: 'misc', c: 'text-violet-300', img: 'assets/icons/items/品質鑽石.png', noUse: true, d: '在次元裂縫擊退世界王的證明。可以向時空觀測者 諾恩換取獎勵。' });
  L.addItem(POTION, { n: '巔峰點數藥水', type: 'misc', c: 'text-yellow-300', img: 'assets/icons/items/品質鑽石.png', noUse: true, d: '凝著世界王殘響的藥水，能讓巔峰等級提升 1 級。' });

  // ── 怪物與戰場 ──
  var protoOf = function (b) { for (var i = 0; i < b.proto.length; i++) for (var k in DB.mobs) if (DB.mobs[k] && DB.mobs[k].n === b.proto[i]) return k; return null; };
  var defineBoss = function () {
    var b = today(), pk = protoOf(b), base = pk ? JSON.parse(JSON.stringify(DB.mobs[pk])) : {};
    ['n', 'afkTtmi', 'hard', 'img', 'transformTo', 'regenHp', 'regenFix', 'regenEvery'].forEach(function (k) { delete base[k]; });
    DB.mobs[BOSS] = Object.assign(base, { n: b.n, boss: true, s: 'L', e: 'none', lv: 100, hp: REAL_HP, ac: -80, mr: 100, exp: 0, goldMin: 0, goldMax: 0, noGold: true, beh: '主動', afkWorldBoss: true });
    if (pk && DB.mobs[pk].img) DB.mobs[BOSS].img = DB.mobs[pk].img;
    try { L.aliasAnim(b.n, DB.mobs[pk] ? DB.mobs[pk].n : b.proto[0]); } catch (e) {}
    return b;
  };
  (function () {
    defineBoss();
    DB.maps[MAP] = [BOSS];
    try { W.__afkNoOfflineMaps = (W.__afkNoOfflineMaps || []).concat([MAP]); } catch (e) {}
    try { SPECIAL_AREA_BG[MAP] = 'assets/area/1920x1080/rift_endless.jpg'; } catch (e) {}
    try { if (typeof SANCTUARY_MAP_NAMES !== 'undefined') SANCTUARY_MAP_NAMES[MAP] = MAP_N; } catch (e) {}
    try { if (typeof MAP_DESC !== 'undefined') MAP_DESC[MAP] = '世界王從這道裂口探出身來。牠打不倒，只能在時間內盡量削下牠的力量。'; } catch (e) {}
  })();
  var here = function () { return typeof mapState !== 'undefined' && mapState.current === MAP; };

  // ── 紀錄（存在角色上）──
  var store = function () {
    var p = P(); if (!p) return null;
    var s = p.afkWb; if (!s || typeof s !== 'object') s = p.afkWb = {};
    var d = dayKey(), w = weekKey();
    if (s.day !== d) { s.day = d; s.normal = 0; s.solo = 0; }
    if (s.week !== w) { s.week = w; s.wkBadge = 0; s.wkPotion = 0; }
    s.wkBadge = Math.max(0, Math.floor(Number(s.wkBadge) || 0)); s.wkPotion = Math.max(0, Math.floor(Number(s.wkPotion) || 0));
    return s;
  };
  var run = function () { var p = P(), s = p && p.afkWb; return s && s.run && !s.run.done ? s.run : null; };
  var soloNow = function () { var r = run(); return !!(r && r.mode === 'solo' && here()); };
  var bosses = function () { return (mapState.mobs || []).filter(function (m) { return m && m.afkWorldBoss; }); };
  var dealt = function () { return bosses().reduce(function (s, m) { return s + Math.max(0, (Number(m.hp) || 0) - Math.max(0, Number(m.curHp) || 0)); }, 0); };
  var holding = function (id) { var p = P(); return p ? (p.inv || []).reduce(function (n, i) { return n + (i && i.id === id ? (Number(i.cnt) || 1) : 0); }, 0) : 0; };

  var showBattle = function () {
    try {
      var mapPanel = document.getElementById('town-view').parentElement;
      document.getElementById('battle-view').classList.remove('hidden');
      document.getElementById('combat-log-panel').classList.remove('hidden');
      document.getElementById('town-view').classList.add('hidden');
      document.getElementById('town-view').classList.remove('flex');
      mapPanel.classList.remove('flex-1', 'overflow-hidden');
    } catch (e) {}
    try { if (typeof applyAreaBackground === 'function') applyAreaBackground(); } catch (e) {}
    try { renderMobs(); syncMapSelectors(); updateUI(); renderTabs(true); saveGame(); } catch (e) {}
  };
  var placeBoss = function () {
    var p = P(), base = JSON.parse(JSON.stringify(DB.mobs[BOSS])), lv = Math.max(80, Number(p && p.lv) || 80), k = lv / 100;
    base.lv = lv;
    if (Array.isArray(base.dmg)) base.dmg = [base.dmg[0], Math.max(2, Math.round(base.dmg[1] * k * 1.2))];
    base.hit = Math.round((base.hit || 60) * k * 1.2); base.db = Math.round((base.db || 0) * k);
    mapState.mobs = [null, null, null, null, null]; mapState.spawnAt = [null, null, null, null, null];
    L.boss.place(2, base, { mobId: BOSS, afkWorldBoss: true });
    try { mapState.targetIdx = 2; } catch (e) {}
  };
  var why = function (mode) {
    var p = P(), s = store(); if (!p || !s) return '沒有角色';
    if (!on()) return '世界王目前關閉中';
    if (!W.__giranTester) return '世界王還在準備中';
    if (p.classicMode) return '經典模式沒有世界王';
    if (p.dead) return '倒下的時候不能挑戰';
    if (run()) return '這一場還沒結束';
    try { if (typeof currentRoleMercenaryEmployer === 'function' && currentRoleMercenaryEmployer()) return '受僱當傭兵的時候不能挑戰，先解散傭兵契約'; } catch (e) {}
    if (!tierOf(p)) return '只有瘋狂席琳、夢域鏡、次元裂縫的角色可以挑戰';
    if (mode === 'solo' ? s.solo : s.normal) return '今天已經打過了，明天再來';
    return '';
  };
  var enter = function (mode) {
    var p = P(), s = store(), w = why(mode); if (w) { sys('<span class="text-rose-300">' + esc(w) + '。</span>'); return false; }
    var b = defineBoss(), tier = tierOf(p);
    try { if (typeof closeNpcInteraction === 'function') closeNpcInteraction(); } catch (e) {}
    try { if (typeof closeTownFloatWindow === 'function') closeTownFloatWindow(); } catch (e) {}
    if (mode === 'solo') s.solo = 1; else s.normal = 1;   // 進場就算用掉今天這一次
    s.run = { mode: mode === 'solo' ? 'solo' : 'normal', tier: tier, boss: b.n, mult: b.mult || 1, cap: mode === 'solo' ? SOLO_HP : TIER_HP[tier], start: Date.now(), until: Date.now() + FIGHT_MS, dmg: 0, done: false };
    mapState.current = MAP; p.lastBattleMap = MAP; mapState.forceBoss = false;
    placeBoss();
    sys('<span class="font-bold" style="color:#fcd34d">⚔️ 世界王「' + esc(b.n) + '」現身！' + (mode === 'solo' ? '單人挑戰：只有你自己上場，傭兵在場邊等候。' : TIER_N[tier] + '難度。') + '5 分鐘內盡量削下牠的力量（目標 ' + big(s.run.cap) + '）。</span>');
    try { if (typeof _vfxClearAll === 'function') _vfxClearAll(); } catch (e) {}
    showBattle(); hud();
    return true;
  };
  var give = function (id, n) { if (!(n > 0)) return 0; try { gainItem(id, n, true, true); return n; } catch (e) { console.warn('[AFK-worldboss] 發獎', e); return 0; } };
  var settle = function (r) {
    var s = store(), pct = r.dmg / r.cap * 100, out = [];
    if (r.mode === 'solo') {
      var base = pct >= 100 ? 3 : pct >= 60 ? 2 : pct >= 30 ? 1 : 0, got = Math.min(base, Math.max(0, WK_POTION - s.wkPotion));
      var extra = (pct >= 250 ? 1 : 0) + (pct >= 300 ? 1 : 0);
      s.wkPotion += got;
      var n = give(POTION, got + extra);
      if (n) out.push('巔峰點數藥水 ×' + n + (extra ? '（含挑戰獎勵 ' + extra + ' 瓶）' : ''));
      if (base > got) out.push('這週的藥水已達上限 ' + WK_POTION + ' 瓶');
    } else {
      var want = pct >= 200 ? 10 : pct >= 150 ? 8 : pct >= 100 ? 5 : 1;
      want = Math.round(want * (r.mult || 1));
      var id = BADGE[r.tier], room = Math.max(0, Math.min(WK_BADGE - s.wkBadge, HOLD_BADGE - holding(id))), g = Math.min(want, room);
      s.wkBadge += g;
      if (give(id, g)) out.push(DB.items[id].n + ' ×' + g);
      if (want > g) out.push(s.wkBadge >= WK_BADGE ? '這週的徽章已達上限 ' + WK_BADGE + ' 個' : '身上的徽章已達上限 ' + HOLD_BADGE + ' 個');
    }
    r.pct = Math.floor(pct * 10) / 10; r.reward = out.join('；');
    return out;
  };
  var finish = function (reason) {
    var r = run(); if (!r) return;
    if (here()) r.dmg = Math.max(r.dmg || 0, dealt());
    r.done = true; r.why = reason;
    var p = P(), out = [];
    try { out = settle(r); } catch (e) { console.warn('[AFK-worldboss] 結算', e); }
    sys('<span class="font-bold" style="color:#fcd34d">⚔️ 世界王挑戰結束（' + (reason === 'time' ? '時間到' : reason === 'dead' ? '你倒下了' : '離開戰場') + '）：削下 ' + big(r.dmg) + '，達成 ' + r.pct + '%。' + (out.length ? '獲得：' + esc(out.join('；')) + '。' : '這次沒有拿到獎勵。') + '</span>');
    if (here()) { try { if (p && !p.dead) { setMapSelectors(TOWN); changeMap(true); } } catch (e) {} }
    hud(); try { saveGame(); } catch (e) {}
  };

  // ── 戰鬥中 ──
  if (typeof W.spawnMob === 'function') {
    var oSpawn = W.spawnMob;
    W.spawnMob = function () { if (here()) return; return oSpawn.apply(this, arguments); };
    try { (0, eval)('spawnMob = window.spawnMob'); } catch (e) {}
  }
  // 單人模式：傭兵、守衛不出手（不解散、不離隊，離開戰場就恢復）
  ['alliesTick', 'castleGuardTick'].forEach(function (name) {
    var o = W[name]; if (typeof o !== 'function') return;
    var f = function () { if (soloNow()) return; return o.apply(this, arguments); };
    Object.keys(o).forEach(function (k) { if (!(k in f)) f[k] = o[k]; });
    W[name] = f; try { (0, eval)(name + ' = window.' + name); } catch (e) {}
  });
  if (typeof W.tick === 'function') {
    var oTick = W.tick;
    W.tick = function () {
      var r0 = oTick.apply(this, arguments);
      try {
        var r = run(), p = P();
        if (r && p) {
          if (!here()) finish('leave');
          else {
            if (!bosses().some(function (m) { return !m._dead && m.curHp > 0; })) { r.banked = (r.banked || 0) + dealt(); placeBoss(); }
            r.dmg = Math.max(r.dmg || 0, (r.banked || 0) + dealt());
            if (p.dead) finish('dead');
            else if (Date.now() >= r.until) finish('time');
          }
        }
        if (Date.now() - (hud.at || 0) > 500) hud();
      } catch (e) {}
      return r0;
    };
  }
  var hud = function () {
    hud.at = Date.now();
    var box = document.getElementById('afk-wb-hud'), r = run();
    if (!r || !here()) { if (box) box.remove(); return; }
    var bv = document.getElementById('battle-view'); if (!bv) return;
    if (!box) { box = document.createElement('div'); box.id = 'afk-wb-hud'; box.style.cssText = 'position:absolute;top:8px;right:8px;z-index:30;min-width:190px;max-width:46%;background:rgba(30,20,5,.84);border:1px solid #d97706;border-radius:10px;padding:8px 10px;color:#e2e8f0;font-size:13px;line-height:1.5;pointer-events:none'; if (getComputedStyle(bv).position === 'static') bv.style.position = 'relative'; bv.appendChild(box); }
    var pct = r.dmg / r.cap * 100, next = '';
    if (r.mode === 'solo') next = pct < 30 ? '30% → 1 瓶' : pct < 60 ? '60% → 2 瓶' : pct < 100 ? '100% → 3 瓶' : pct < 250 ? '挑戰：250% 再 1 瓶' : pct < 300 ? '挑戰：300% 再 1 瓶' : '全部達成';
    else next = pct < 100 ? '100% → 徽章 5' : pct < 150 ? '150% → 徽章 8' : pct < 200 ? '200% → 徽章 10' : '全部達成';
    box.innerHTML = '<div style="color:#fcd34d;font-weight:700">⚔️ ' + esc(r.boss) + (r.mode === 'solo' ? '・單人' : '') + ' <span style="float:right;color:#fde68a">' + mmss(r.until - Date.now()) + '</span></div>'
      + '<div>已削下 <b style="color:#fde68a">' + big(r.dmg) + '</b>／' + big(r.cap) + '</div>'
      + '<div style="height:6px;background:#1e293b;border-radius:3px;overflow:hidden;margin:3px 0"><i style="display:block;height:100%;width:' + Math.min(100, pct).toFixed(1) + '%;background:#f59e0b"></i></div>'
      + '<div><b>' + (Math.floor(pct * 10) / 10) + '%</b><span style="float:right;color:#94a3b8">' + next + '</span></div>';
  };
  // 重新整理：還在戰場上就把這一場結算掉
  if (typeof W.loadGame === 'function') {
    var oLoad = W.loadGame;
    W.loadGame = function () {
      var r0 = oLoad.apply(this, arguments);
      try { var r = run(); if (r) setTimeout(function () { finish(Date.now() >= r.until ? 'time' : 'leave'); }, 500); } catch (e) {}
      return r0;
    };
    Object.keys(oLoad).forEach(function (k) { if (!(k in W.loadGame)) W.loadGame[k] = oLoad[k]; });
  }

  // ── 諾恩的面板 ──
  var paint = function (div) {
    if (!div) return; K.css();
    var p = P(), s = store();
    if (!on() || !W.__giranTester || !p || !s) { div.innerHTML = '<div class="afk-ax"><p class="ax-lore">「裂口還沒完全張開。等牠探出頭來，我會第一個告訴你。」</p><p style="font-size:15px;color:#fde68a;margin-top:10px">🚧 世界王準備中，敬請期待。</p></div>'; return; }
    var b = today(), tier = tierOf(p), wn = why('normal'), ws = why('solo');
    var btn = function (mode, label, w) { return '<button type="button" class="btn" data-wb="' + mode + '"' + (w ? ' disabled style="opacity:.5"' : '') + '>' + label + '</button>' + (w ? '<span style="color:#fca5a5;font-size:12.5px;margin-left:8px">' + esc(w) + '</span>' : ''); };
    div.innerHTML = '<div class="afk-ax">'
      + '<p class="ax-lore">「今天從裂口探出身的是' + esc(b.n) + '。牠打不倒，但削下多少力量，我都看在眼裡。」</p>'
      + '<p style="margin-top:8px">今天的世界王：<b style="color:#fcd34d">' + esc(b.n) + '</b>' + (b.mult > 1 ? '（獎勵 ×' + b.mult + '）' : '') + '　你的難度：<b>' + (tier ? TIER_N[tier] : '不符資格') + '</b></p>'
      + '<div style="border:1px solid #334155;border-radius:8px;padding:8px 10px;margin-top:8px"><b style="color:#fde68a">一般挑戰</b>　每天一次、5 分鐘' + (tier ? '、目標 ' + big(TIER_HP[tier]) : '') + '<br>'
      + '<span style="color:#94a3b8;font-size:12.5px">達成 100% 給徽章 5、150% 給 8、200% 給 10；未達 100% 給 1。這週已拿 ' + s.wkBadge + '／' + WK_BADGE + '，身上最多 ' + HOLD_BADGE + ' 個。</span><div style="margin-top:6px">' + btn('normal', '進場', wn) + '</div></div>'
      + '<div style="border:1px solid #334155;border-radius:8px;padding:8px 10px;margin-top:8px"><b style="color:#fde68a">單人挑戰</b>　每天另外一次、5 分鐘、目標 ' + big(SOLO_HP) + '<br>'
      + '<span style="color:#94a3b8;font-size:12.5px">只有你自己上場，寵物和召喚物可以帶。獎勵是巔峰點數藥水：30% 給 1 瓶、60% 給 2 瓶、100% 給 3 瓶（這週已拿 ' + s.wkPotion + '／' + WK_POTION + '）。打滿 100% 後開啟挑戰：累計 250% 再 1 瓶、300% 再 1 瓶，不算在每週上限內。</span><div style="margin-top:6px">' + btn('solo', '單人進場', ws) + '</div></div>'
      + '</div>';
    div.onclick = function (e) { var t = e.target.closest && e.target.closest('[data-wb]'); if (!t || t.disabled) return; enter(t.getAttribute('data-wb')); };
  };
  K.addNpc(TOWN, { id: NPC_ID, n: NPC_N, title: '世界王', type: 'quest', classicHide: true, d: '守著時空裂口的觀測者。她記下每一個從裂口探出身來的世界王，也記下每一位挑戰者。' });
  K.hookNpc(NPC_ID, NPC_N, '世界王', paint);
  W.__afkWorldBoss = { enter: enter, finish: finish, run: run, why: why, tierOf: tierOf, today: today, store: store, MAP: MAP, BOSS: BOSS, TIER_HP: TIER_HP, SOLO_HP: SOLO_HP, BADGE: BADGE, POTION: POTION };
  try { console.log('[AFK-worldboss] 已啟用：世界王（奇岩 時空觀測者 諾恩；目前只開給測試裝置）'); } catch (e) {}
})();
