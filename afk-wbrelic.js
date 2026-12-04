/* ============================================================================
 * afk-wbrelic.js — 世界王遺物 16 件（Ping 12-02 定規則、12-03 01:07 照草案動工）
 *
 *   全部是武器、全職業可拿；不能走一般遺物的強化、合成、昇華，只能到多人會所用「魄魂」升 +1～+5。
 *   每升一級：所有傷害 +6%，帶 ★ 的數字 +8%；+5 另外解開「+5」那一項。
 *   升級費用：魄魂 100／200／300／400／500＋每級 50 萬血龍鑽；+5 另外要一把 +0 的同名世界王遺物。
 *   每把另有 3 個隨機附加效果（第一次裝備時決定，之後不變）。
 *   來源：世界王遺物袋子（全服排行前 3 名；0.01%）。
 *   掛在 afk-relic126 的機制引擎上（把 16 筆資料加進 __afkRelic126Rows，效果加進 __afkRelic126SpecFn）。
 *   ※ 效果是照設計表用現有的機制引擎能表達的方式做的；跟設計表文字不同的地方，遊戲內說明以實際做出來的為準。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window; if (typeof DB === 'undefined' || !W.__afkRelic126Rows || !W.__afkRelic126SpecFn) return;
  var N = function (v) { v = Number(v); return isFinite(v) ? v : 0; };
  var lvOf = function (a) { try { var w = a && a.eq && a.eq.wpn; return w && DB.items[w.id] && DB.items[w.id].wbRelic ? Math.max(0, Math.min(5, Math.floor(N(w.wbLv)))) : 0; } catch (e) { return 0; } };
  var randOf = function (a) { try { var w = a && a.eq && a.eq.wpn; return (w && w.wbRand) || []; } catch (e) { return []; } };
  var RAND = ['所有傷害 +6%', '物理傷害 +10%', '魔法傷害 +10%', '對頭目傷害 +8%', '受到的傷害 −5%', '寵物與召喚物的傷害 +12%', '傭兵的傷害 +6%', '全隊受到的傷害 −4%', 'HP 全滿時傷害 +10%', '爆擊時追加一次傷害', '戰鬥中每 10 秒回復 3% HP', '命中時 2% 機率波及全場'];
  //   [名稱, 王, 武器種類（WEAPON_TAGS）, 找不到同類遺物時用名字找, 五個效果的說明, +5 的說明]
  var LIST = [
    ['女皇的千卵之顎', '次元異變巨蟻女皇', '鋼爪', /鋼爪/, ['命中時 20% 機率喚出兵蟻追咬，追加一次傷害並讓目標中毒', '所有傷害 +8%★', '打倒敵人時兵蟻撲向全場', '對頭目以外的敵人傷害 +50%', '攻擊中毒的目標傷害 +15%★'], '兵蟻追咬的機率變成 40%'],
    ['蟻巢之母的權杖', '次元異變巨蟻女皇', '魔杖', /魔杖|法杖|之杖/, ['施法命中時 25% 機率召喚蟻群啃咬全場', '蟻群啃咬讓全場敵人受到的傷害 +10%（5 秒）', '魔法傷害 +15%★', '寵物與召喚物的傷害 +25%★', '戰鬥中每 20 秒追加一次重擊'], '蟻群啃咬的易傷變成 +25%'],
    ['星燼重生之弓', '星辰不死鳥', '弓', /弓/, ['命中時讓目標燃燒 5 秒（可疊 5 層）', '戰鬥中每 12 秒引爆星火：全場受到傷害，自己回復 5% MP', '倒下時原地重生並回復 50% HP（每 300 秒一次）', 'HP 低於 50% 時傷害 +20%★，低於 30% 時再 +20%', '物理傷害 +15%★'], '重生時回復全部 HP'],
    ['涅槃之羽', '星辰不死鳥', '奇古獸', /奇古獸/, ['命中時 15% 機率落下星辰，對目標與周圍造成傷害', '魔法傷害 +20%★', '戰鬥中每 15 秒補上護盾（最大 HP 的 10%）', 'HP 全滿時傷害 +15%', '受到的傷害 −8%★'], '星辰落下的機率變成 30%'],
    ['永夜的冰晶長槍', '永夜冰之女王', '矛', /長槍|之槍|矛/, ['命中時緩速目標 5 秒', '對被緩速的目標傷害 +35%★', '每第 5 下必定冰凍目標 1.5 秒；對頭目改成追加一次重擊', '受到的傷害 −10%★', '物理傷害 +12%★'], '冰凍或重擊時波及周圍 2 個敵人'],
    ['極夜女王的冰冠短杖', '永夜冰之女王', '單手鈍器', /鎚|鈍器|短杖/, ['命中時 12% 機率喚出冰魔衝撞，追加傷害並暈眩 1 秒', '全隊受到的傷害 −8%', '戰鬥中每 30 秒降下暴風雪：全場受到傷害並緩速 4 秒', '對暈眩中的目標傷害 +25%★', '物理傷害 +12%★'], '冰魔衝撞的機率變成 24%'],
    ['四騎士的審判大劍', '至高死亡騎士', '雙手劍', /雙手劍|巨劍|大劍/, ['每次命中追加一次屬性斬擊', '打中弱點屬性時傷害 +40%★', '命中時削減目標的防禦（最多 10 層）', '連續命中同一個目標，每下傷害 +3%（最多 +30%）', '命中時 10% 機率落下煉獄火，全場受到傷害'], '屬性斬擊的傷害加倍'],
    ['無主之王的斷罪劍', '至高死亡騎士', '單手劍', /之劍|長劍/, ['格擋成功時反擊一次', '反擊後 5 秒內受到的傷害 −10%', '對頭目傷害 +20%★', '受到致命傷時免死一次並回復 30% HP（每 120 秒）', '物理傷害 +12%★'], '反擊的傷害加倍'],
    ['巴風特的業火雙刀', '地獄使者巴風特', '雙刀', /雙刀/, ['命中時 15% 機率追加一擊，並讓目標燃燒 4 秒', '對燃燒中的目標傷害 +25%★', '打倒敵人時 30% 機率喚出鐮刀死神斬擊全場', '所有傷害 +10%★', '命中時削減目標的防禦（最多 5 層）'], '鐮刀死神出現的機率變成 60%'],
    ['巴列斯的獄雷雙斧', '地獄使者巴風特', '雙手鈍器', /雙斧|斧/, ['命中時 15% 機率落下獄雷，連鎖 3 個目標', '被獄雷打中的目標 4 秒內受到的傷害 +15%', '每 10 下攻擊追加一次重擊', '所有傷害 +10%★', '受到的傷害 −6%★'], '獄雷連鎖 6 個目標'],
    ['四龍之息鎖鏈劍', '裂縫四龍', '鎖鏈劍', /鎖鏈劍/, ['戰鬥中每 8 秒吐出龍息：全場受到傷害、防禦下降', '打中弱點屬性時傷害 +30%★', '對龍傷害 +50%', '受到的傷害 −12%★', '物理傷害 +10%★'], '每次龍息連吐兩次'],
    ['時空龍牙匕首', '裂縫四龍', '匕首', /匕首|之刺|短劍/, ['爆擊時追加一次傷害，並回復自己 1% MP', '所有傷害 +12%★', '迴避成功後，下一擊追加一次重擊', '戰鬥中每 25 秒進入時空錯位 3 秒：受到的傷害 −80%', '對頭目傷害 +10%★'], '時空錯位期間傷害 +60%'],
    ['殷海薩的創世之杖', '殷海薩的殘影', '魔杖', /魔杖|法杖|之杖/, ['魔法傷害 +20%★', '施法命中時 10% 機率再打一次同樣的傷害，並回復 2% MP', '魔法爆擊時追加一次傷害', '戰鬥中每 30 秒施放創世之光：全場受到傷害，全隊回復 10% HP', '對世界王傷害 +5%'], '創世之光的回復量變成 20%'],
    ['殷海薩的終焉之刃', '殷海薩的殘影', '雙手劍', /雙手劍|巨劍|大劍/, ['物理傷害 +20%★', '目標 HP 高於一半時傷害 +25%★', '每 8 下攻擊追加一次終焉斬', '命中時削減目標的防禦（最多 10 層）', '對世界王傷害 +5%'], '終焉斬的傷害加倍'],
    ['殷海薩的永恆之弓', '殷海薩的殘影', '弓', /弓/, ['物理傷害 +20%★', '命中時 20% 機率分裂，波及 2 個敵人', '每第 4 箭再打一次同樣的傷害', '命中時回復自己 0.5% MP', '對世界王傷害 +5%'], '分裂的機率變成 40%'],
    ['殷海薩的萬象之爪', '殷海薩的殘影', '鋼爪', /鋼爪/, ['寵物與召喚物的傷害 +20%★', '傭兵的傷害 +10%', '命中時夥伴追擊一次（每 2 秒最多一次）', '全隊受到的傷害 −10%', '對世界王傷害 +5%'], '夥伴追擊不再有間隔限制']
  ];
  //   相剋（12-03 12:39 Ping）：每隻王留下的武器專剋「下一隻」王，對牠的傷害 +20%；殷海薩的四件對所有世界王 +5%
  var COUNTER = { '次元異變巨蟻女皇': ['不死鳥', '星辰不死鳥'], '星辰不死鳥': ['冰之女王', '永夜冰之女王'], '永夜冰之女王': ['死亡騎士', '至高死亡騎士'], '至高死亡騎士': ['地獄使者', '地獄使者巴風特與巴列斯'], '地獄使者巴風特': ['被侵蝕的', '裂縫四龍'], '裂縫四龍': ['巨蟻女皇', '次元異變巨蟻女皇'] };
  var tags = function (id) { try { return (typeof WEAPON_TAGS !== 'undefined' && WEAPON_TAGS[id]) || []; } catch (e) { return []; } };
  var refOf = function (kind, re) {
    var best = null, score = -1;
    Object.keys(DB.items).forEach(function (k) {
      var d = DB.items[k]; if (!d || !d.relic || d.type !== 'wpn' || d.wbRelic) return;
      var hit = tags(k).indexOf(kind) >= 0 || (kind === '弓' && d.isBow) || (re && re.test(d.n || ''));
      if (!hit) return; var sc = N(d.dmgS) + N(d.dmgL) + (tags(k).indexOf(kind) >= 0 ? 1000 : 0);
      if (sc > score) { score = sc; best = k; }
    });
    return best;
  };
  var ROWS = [];
  LIST.forEach(function (x, i) {
    var id = 'relic_wb_' + ('0' + (i + 1)).slice(-2), ref = refOf(x[2], x[3]), src = ref ? JSON.parse(JSON.stringify(DB.items[ref])) : { type: 'wpn', dmgS: 30, dmgL: 30, hit: 10 };
    ['n', 'd', 'img', 'p', 'r126', 'gachaWeight'].forEach(function (k) { delete src[k]; });
    ['dmgS', 'dmgL'].forEach(function (k) { if (src[k]) src[k] = Math.round(Math.max(40, N(src[k]) * 1.6)); });
    src.hit = Math.round(Math.max(15, N(src.hit) * 1.5)); src.req = 'all'; src.wbRelic = true; src.noEnhance = true; src.noSell = true;
    var body = x[4].map(function (t, j) { return '①②③④⑤'.charAt(j) + t; }).join('　') + (COUNTER[x[1]] ? '　⑥相剋：對' + COUNTER[x[1]][1] + '傷害 +20%' : '');
    ROWS.push({ id: id, name: x[0], mob: '世界王遺物・' + x[0], code: 'WB', tag: 'WB', param: '', item: src, wtag: tags(ref)[0] || x[2], img: ref, _polished: 1,
      desc: '【世界王遺物】' + x[1] + '留下的武器，所有職業都能拿。' + body + '　〔+5〕' + x[5] + '。用魄魂升級：每級所有傷害 +6%，帶 ★ 的數字 +8%。另有 3 個隨機附加效果，第一次裝備時決定。',
      txt: { b: body + '　〔+5〕' + x[5], st: ['', '', '', ''], a: '', q: '' } });
  });
  ROWS.forEach(function (r) { W.__afkRelic126Rows.push(r); });

  var oSpec = W.__afkRelic126SpecFn;
  W.__afkRelic126SpecFn = function (K) {
    var X = oSpec.apply(this, arguments) || {};
    var A = K.A, E = K.E, H = K.H, tk = K.tk;
    var L5 = function (a) { return lvOf(a) >= 5; }, not5 = function (a) { return lvOf(a) < 5; };
    var both = function (c1, c2) { return function (a, c, S) { return (typeof c1 === 'string' ? c1.split('&').every(function (k) { var f = W.__afkRelic126 && W.__afkRelic126.COND[k]; return f ? !!f(a, c || {}) : true; }) : !c1 || c1(a, c, S)) && (!c2 || c2(a, c, S)); }; };
    //   帶 ★ 的數字：本身一筆，加上每級 +8% 各一筆（條件是等級到了）
    var S5 = function (ev, v, cond) { var l = [E(ev, { v: v, cond: cond })]; for (var k = 1; k <= 5; k++) (function (k) { l.push(E(ev, { v: v * 0.08, cond: both(cond, function (a) { return lvOf(a) >= k; }) })); })(k); return l; };
    var ALL = function () { var l = []; for (var k = 1; k <= 5; k++) (function (k) { l.push(E('dmg', { v: 6, cond: function (a) { return lvOf(a) >= k; } })); })(k); return l; };   // 每級所有傷害 +6%
    var hits = function (key, n) { return function (a, c, S) { S[key] = N(S[key]) + 1; if (S[key] >= n) { S[key] = 0; return true; } return false; }; };
    var onF = function (key) { return function (a, c, S) { return N(S[key]) > tk(); }; };
    var setF = function (key, sec) { return function (a, c, S) { S[key] = tk() + sec * 10; }; };
    var isWb = function (a, c) { return !!(c && c.tgt && c.tgt.afkWorldBoss); };
    var has = function (i) { return function (a) { return randOf(a).indexOf(i) >= 0; }; };
    var stunned = function (a, c) { var s = c && c.tgt && c.tgt.st; return !!(s && N(s.stun) > 0); };
    var dragon = function (a, c) { var m = c && c.tgt; return !!(m && /龍/.test((m.race || '') + (m.n || ''))); };
    var notBoss = function (a, c) { return !!(c && c.tgt && !c.tgt.boss); };
    var hiHp = function (a, c) { var m = c && c.tgt; return !!m && N(m.curHp) / Math.max(1, N(m.hp)) > 0.5; };
    var combo = function (a, c, S) { var t = c.tgt; if (S.cT !== t) { S.cT = t; S.c = 0; } S.c = Math.min(10, N(S.c) + 1); };
    var comboL = []; for (var q = 1; q <= 10; q++) (function (q) { comboL.push(E('dmg', { v: 3, cond: function (a, c, S) { return S.cT === c.tgt && N(S.c) >= q; } })); })(q);
    //   三個隨機附加效果＋第一次裝備時決定
    var roll3 = E('tick', { cd: 1, act: function (a) { try { var w = a.eq && a.eq.wpn; if (!w || !DB.items[w.id] || !DB.items[w.id].wbRelic || (w.wbRand && w.wbRand.length === 3)) return; var p = RAND.map(function (_, i) { return i; }), out = []; while (out.length < 3) out.push(p.splice(Math.floor(Math.random() * p.length), 1)[0]); w.wbRand = out; if (typeof logSys === 'function') logSys('<span class="text-fuchsia-300">' + DB.items[w.id].n + ' 的附加效果浮現了：' + out.map(function (i) { return RAND[i]; }).join('、') + '。</span>'); } catch (e) {} } });
    var COMMON = ALL().concat([roll3,
      E('dmg', { v: 6, cond: has(0) }), E('dmg', { v: 10, cond: both('phys', has(1)) }), E('dmg', { v: 10, cond: both('magic', has(2)) }), E('dmg', { v: 8, cond: both('boss', has(3)) }),
      E('cut', { v: 5, cond: has(4) }), E('comp', { v: 12, cond: has(5) }), E('allyDmg', { v: 6, cond: has(6) }), E('allyCut', { v: 4, cond: has(7) }), E('dmg', { v: 10, cond: both('full', has(8)) }),
      E('hit', { cond: both('crit', has(9)), act: A.xpanel(30) }), E('tick', { cd: 10, cond: both('fight', has(10)), act: A.heal(3) }), E('hit', { ch: 2, cond: has(11), act: A.aoeAll(80) })]);
    var bite = A.seq(A.xpanel(40), A.dot('poison', 5, 4, 1)), star = A.seq(A.xpanel(120), A.aoe(2, 60)), imp = A.seq(A.xpanel(100), A.st('stun', 1));
    var D = {};
    D['女皇的千卵之顎'] = [E('hit', { ch: 20, cond: not5, act: bite }), E('hit', { ch: 40, cond: L5, act: bite })].concat(S5('dmg', 8), [E('kill', { act: A.aoeAll(60) }), E('dmg', { v: 50, cond: notBoss })], S5('dmg', 15, 'poisoned'));
    D['蟻巢之母的權杖'] = [E('hit', { ch: 25, cond: both('magic', not5), act: A.seq(A.aoeAll(40), A.vul(10, 5, true)) }), E('hit', { ch: 25, cond: both('magic', L5), act: A.seq(A.aoeAll(40), A.vul(25, 5, true)) })].concat(S5('dmg', 15, 'magic'), S5('comp', 25), [E('tick', { cd: 20, cond: 'fight', act: A.xpanel(300) })]);
    D['星燼重生之弓'] = [E('hit', { act: A.dot('burn', 4, 5, 5) }), E('tick', { cd: 12, cond: 'fight', act: A.seq(A.aoeAll(150), A.mp(5)) }), E('death', { cd: 300, act: function (a, c, S) { A.heal(lvOf(a) >= 5 ? 100 : 50)(a, c, S); } })].concat(S5('dmg', 20, 'low50'), [E('dmg', { v: 20, cond: 'low30' })], S5('dmg', 15, 'phys'));
    D['涅槃之羽'] = [E('hit', { ch: 15, cond: not5, act: star }), E('hit', { ch: 30, cond: L5, act: star })].concat(S5('dmg', 20, 'magic'), [E('tick', { cd: 15, cond: 'fight', act: A.shield(10) }), E('dmg', { v: 15, cond: 'full' })], S5('cut', 8));
    D['永夜的冰晶長槍'] = [E('hit', { act: A.st('slowAtk', 5) })].concat(S5('dmg', 35, 'slowed'), [E('hit', { cond: hits('f', 5), act: function (a, c, S) { var m = c.tgt; if (!m) return; if (m.boss) A.xpanel(200)(a, c, S); else A.st('freeze', 1.5)(a, c, S); if (lvOf(a) >= 5) A.aoe(2, 100)(a, c, S); } })], S5('cut', 10), S5('dmg', 12, 'phys'));
    D['極夜女王的冰冠短杖'] = [E('hit', { ch: 12, cond: not5, act: imp }), E('hit', { ch: 24, cond: L5, act: imp }), E('allyCut', { v: 8 }), E('cut', { v: 8 }), E('tick', { cd: 30, cond: 'fight', act: A.aoeAll(80, 'slowAtk', 4) })].concat(S5('dmg', 25, stunned), S5('dmg', 12, 'phys'));
    D['四騎士的審判大劍'] = [E('hit', { act: A.xpanel(25) }), E('hit', { cond: L5, act: A.xpanel(25) })].concat(S5('dmg', 40, 'elemWeak'), [E('hit', { act: A.ac(1, 10) }), E('hit', { act: combo })], comboL, [E('hit', { ch: 10, act: A.aoeAll(120) })]);
    D['無主之王的斷罪劍'] = [E('block', { act: A.seq(A.xpanel(150), setF('gd', 5)) }), E('block', { cond: L5, act: A.xpanel(150) }), E('cut', { v: 10, cond: onF('gd') })].concat(S5('dmg', 20, 'boss'), [E('death', { cd: 120, act: A.heal(30) })], S5('dmg', 12, 'phys'));
    D['巴風特的業火雙刀'] = [E('hit', { ch: 15, act: A.seq(A.xpanel(100), A.dot('burn', 4, 4, 1)) })].concat(S5('dmg', 25, 'burning'), [E('kill', { ch: 30, cond: not5, act: A.aoeAll(200) }), E('kill', { ch: 60, cond: L5, act: A.aoeAll(200) })], S5('dmg', 10), [E('hit', { act: A.ac(1, 5) })]);
    D['巴列斯的獄雷雙斧'] = [E('hit', { ch: 15, act: function (a, c, S) { A.xpanel(120)(a, c, S); A.vul(15, 4)(a, c, S); A.aoe(lvOf(a) >= 5 ? 6 : 3, 80)(a, c, S); } }), E('hit', { cond: hits('h', 10), act: A.xpanel(250) })].concat(S5('dmg', 10), S5('cut', 6));
    D['四龍之息鎖鏈劍'] = [E('tick', { cd: 8, cond: 'fight', act: function (a, c, S) { var f = A.seq(A.aoeAll(150), A.ac(2, 10, true)); f(a, c, S); if (lvOf(a) >= 5) f(a, c, S); } })].concat(S5('dmg', 30, 'elemWeak'), [E('dmg', { v: 50, cond: dragon })], S5('cut', 12), S5('dmg', 10, 'phys'));
    D['時空龍牙匕首'] = [E('hit', { cond: 'crit', act: A.seq(A.xpanel(60), A.mp(1)) })].concat(S5('dmg', 12), [E('evade', { act: setF('ev', 10) }), E('hit', { cond: onF('ev'), act: function (a, c, S) { S.ev = 0; A.xpanel(200)(a, c, S); } }), E('tick', { cd: 25, cond: 'fight', act: setF('ts', 3) }), E('cut', { v: 80, cond: onF('ts') }), E('dmg', { v: 60, cond: both(onF('ts'), L5) })], S5('dmg', 10, 'boss'));
    D['殷海薩的創世之杖'] = S5('dmg', 20, 'magic').concat([E('hit', { ch: 10, cond: 'magic', act: A.seq(A.xdmg(100), A.mp(2)) }), E('hit', { cond: 'crit&magic', act: A.xpanel(80) }), E('tick', { cd: 30, cond: 'fight', act: function (a, c, S) { A.aoeAll(250)(a, c, S); A.healTeam(lvOf(a) >= 5 ? 20 : 10)(a, c, S); } }), E('dmg', { v: 5, cond: isWb })]);
    D['殷海薩的終焉之刃'] = S5('dmg', 20, 'phys').concat(S5('dmg', 25, hiHp), [E('hit', { cond: hits('h', 8), act: function (a, c, S) { A.xpanel(lvOf(a) >= 5 ? 600 : 300)(a, c, S); } }), E('hit', { act: A.ac(1, 10) }), E('dmg', { v: 5, cond: isWb })]);
    D['殷海薩的永恆之弓'] = S5('dmg', 20, 'phys').concat([E('hit', { ch: 20, cond: not5, act: A.aoe(2, 80) }), E('hit', { ch: 40, cond: L5, act: A.aoe(2, 80) }), E('hit', { cond: hits('h', 4), act: A.xdmg(100) }), E('hit', { act: A.mp(0.5) }), E('dmg', { v: 5, cond: isWb })]);
    D['殷海薩的萬象之爪'] = S5('comp', 20).concat([E('allyDmg', { v: 10 }), E('hit', { cd: 2, cond: not5, act: A.xpanel(60) }), E('hit', { cond: L5, act: A.xpanel(60) }), E('allyCut', { v: 10 }), E('cut', { v: 10 }), E('dmg', { v: 5, cond: isWb })]);
    LIST.forEach(function (x) { var ct = COUNTER[x[1]]; if (ct && D[x[0]]) D[x[0]].push(E('dmg', { v: 20, cond: function (a, c) { var m = c && c.tgt; return !!(m && m.afkWorldBoss && String(m.n || '').indexOf(ct[0]) >= 0); } })); });
    Object.keys(D).forEach(function (n) { X['世界王遺物・' + n] = { b: D[n].concat(COMMON) }; });
    return X;
  };

  // 升過級或已經抽出附加效果的世界王遺物，不跟別把疊在一起（不然新拿到的 +0 會併進 +5 那一疊）
  if (typeof W.itemSig === 'function' && !W.itemSig.__wb) {
    var oSig = W.itemSig;
    W.itemSig = function (it) { var s = oSig.apply(this, arguments); try { if (it && (it.wbLv || it.wbRand)) s += '|wb' + (Number(it.wbLv) || 0) + ':' + (it.wbRand || []).join('.'); } catch (e) {} return s; };
    W.itemSig.__wb = 1;
    try { (0, eval)('itemSig = window.itemSig'); } catch (e) {}
  }
  // ── 升級（由 afk-worldboss 的諾恩面板呼叫）──
  var SOUL = 'afk_wb_soul', COST_SOUL = [100, 200, 300, 400, 500], COST_BLOOD = 500000;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var cnt = function (id) { var p = P(); return p ? (p.inv || []).reduce(function (n, i) { return n + (i && i.id === id && !i.lock ? (Number(i.cnt) || 1) : 0); }, 0) : 0; };
  var blood = function () { try { return W.__afkBloodAcct ? W.__afkBloodAcct.get() : 0; } catch (e) { return 0; } };
  var owned = function () {
    var p = P(), out = []; if (!p) return out;
    if (p.eq && p.eq.wpn && DB.items[p.eq.wpn.id] && DB.items[p.eq.wpn.id].wbRelic) out.push({ it: p.eq.wpn, where: '裝備中' });
    (p.inv || []).forEach(function (it) { if (it && DB.items[it.id] && DB.items[it.id].wbRelic) out.push({ it: it, where: '背包' }); });
    return out;
  };
  var fodder = function (it) { var p = P(); return (p.inv || []).filter(function (x) { return x && x !== it && x.id === it.id && !x.lock && !(N(x.wbLv) > 0); })[0] || null; };
  var upWhy = function (it) {
    var lv = Math.floor(N(it && it.wbLv)); if (!it) return '找不到這件武器'; if (lv >= 5) return '已經升到 +5';
    if (cnt(SOUL) < COST_SOUL[lv]) return '魄魂不夠（需要 ' + COST_SOUL[lv] + '）';
    if (blood() < COST_BLOOD) return '血龍鑽不夠（需要 ' + COST_BLOOD.toLocaleString() + '）';
    if ((Number(it.cnt) || 1) > 1) return '同名的武器疊在一起了，先把要升的那一把裝備起來';
    if (lv === 4 && !fodder(it)) return '升 +5 還要一把 +0 的' + DB.items[it.id].n;
    return '';
  };
  var upgrade = function (uid) {
    var p = P(), o = owned().filter(function (x) { return x.it.uid === uid; })[0], it = o && o.it, w = upWhy(it); if (w) return w;
    var lv = Math.floor(N(it.wbLv)), K = W.__afkNpcKit;
    if (lv === 4) { var f = fodder(it); if ((Number(f.cnt) || 1) > 1) f.cnt = Number(f.cnt) - 1; else p.inv.splice(p.inv.indexOf(f), 1); }
    if (!K.take(SOUL, COST_SOUL[lv])) return '魄魂不夠';
    try { W.__afkBloodAcct.adjust(-COST_BLOOD); if (W.__afkBloodSync) W.__afkBloodSync(); } catch (e) {}
    it.wbLv = lv + 1;
    try { calcStats(); updateUI(); renderTabs(true); saveGame(); } catch (e) {}
    try { logSys('<span class="font-bold text-fuchsia-300">' + DB.items[it.id].n + ' 升到了 +' + it.wbLv + '。</span>'); } catch (e) {}
    return '';
  };
  // ── 世界王遺物袋子 ──
  var BAG = 'afk_wb_bag';
  if (!DB.items[BAG]) DB.items[BAG] = { n: '世界王遺物袋子', type: 'misc', p: 0, gachaWeight: 0, weight: 0, c: 'text-fuchsia-300', img: 'assets/icons/items/品質鑽石.png', eff: 'afk_wb_bag', d: '全服排行前三名才拿得到的袋子。打開後隨機得到一樣：世界王遺物、頭目的遺物、遺物、次元材料或血龍鑽。' };
  var pickId = function (fn) { var l = Object.keys(DB.items).filter(function (k) { var d = DB.items[k]; return d && d.relic && !d.wbRelic && fn(k, d); }); return l.length ? l[Math.floor(Math.random() * l.length)] : null; };
  var openBag = function () {
    var K = W.__afkNpcKit, r = Math.random() * 100, id = null, n = 1;
    if (!K || !K.take(BAG, 1)) return '身上沒有世界王遺物袋子';
    if (r < 0.01) id = ROWS[Math.floor(Math.random() * ROWS.length)].id;
    else if (r < 0.11) id = pickId(function (k, d) { return /^relic_echo_/.test(k) && !/王者/.test(d.n || ''); });
    else if (r < 1.11) id = pickId(function (k, d) { return /王者/.test(d.n || ''); }) || pickId(function (k) { return /^relic_echo_/.test(k); });
    else if (r < 11.11) id = pickId(function (k, d) { return !/^relic_echo_/.test(k) && !/王者/.test(d.n || ''); });
    else if (r < 91.11) { id = ['afk_dim_crystal', 'afk_rift_shard', 'afk_rd_sand', 'afk_rd_water'][Math.floor(Math.random() * 4)]; n = 5 + Math.floor(Math.random() * 16); }
    else if (r < 96.11) { id = 'afk_dim_xcrystal'; n = 1 + Math.floor(Math.random() * 3); }
    else { id = 'afk_blood_dia'; n = 500 + Math.floor(Math.random() * 49501); }
    try { if (DB.items.afk_egg_king && W.__afkPet3 && W.__afkPet3.on2 && W.__afkPet3.on2() && Math.random() < 0.01) { id = 'afk_egg_king'; n = 1; } } catch (e) {}   // 裂縫龍王幼體的蛋：1%（寵物第三版）
    if (!id || !DB.items[id]) { id = 'afk_blood_dia'; n = 500; }
    try { gainItem(id, n, true, true); } catch (e) {}
    try { logSys('<span class="text-fuchsia-300">打開世界王遺物袋子：' + DB.items[id].n + (n > 1 ? ' ×' + n.toLocaleString() : '') + '。</span>'); saveGame(); } catch (e) {}
    return '';
  };
  if (typeof W.useItem === 'function') {
    var oUse = W.useItem;
    W.useItem = function (uid) {
      var p = P(), it = p && (p.inv || []).find(function (x) { return x && x.uid === uid; }), d = it && DB.items[it.id];
      if (d && d.eff === 'afk_wb_bag') { openBag(); try { if (typeof closeModal === 'function') closeModal(); } catch (e) {} return; }
      return oUse.apply(this, arguments);
    };
    Object.keys(oUse).forEach(function (k) { if (!(k in W.useItem)) W.useItem[k] = oUse[k]; });
    try { (0, eval)('useItem = window.useItem'); } catch (e) {}
  }
  W.__afkWbRelic = { rows: ROWS, RAND: RAND, lvOf: lvOf, owned: owned, upWhy: upWhy, upgrade: upgrade, openBag: openBag, BAG: BAG, COST_SOUL: COST_SOUL, COST_BLOOD: COST_BLOOD };
  try { console.log('[AFK-wbrelic] 已登記：世界王遺物 ' + ROWS.length + ' 件'); } catch (e) {}
})();
