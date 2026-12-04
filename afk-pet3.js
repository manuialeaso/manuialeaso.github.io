/* ============================================================================
 * afk-pet3.js — 寵物系統第三版・第一批（Ping 2026-12-04 14:00～14:33 定案；設計稿：專案文件 pet-system-v3-design-1204）
 *
 * 這一批做的：
 *   一、攻擊附加（跟傷口撕咬分開算，各疊各的；同一隻怪身上同一種由多隻寵物共用 10 層；持續 5 秒，打中重新計時）
 *       削物防 高 −5%／中 −3%（AC 與傷害減免）    削魔防 高 −5%／中 −3%（魔防）    削雙防 低 −2%（AC、傷害減免、魔防）
 *       削單屬性 −10／削全屬性 −5（火水風地抗性，固定數字）
 *       百分比以第一層疊上去那一刻怪物的數值為準；到期照實際扣掉的量加回。
 *       回 MP：這隻寵物每次普攻打中，全隊回主人最大 MP 的 2%（一下最多 500）；牠的攻擊間隔 ×1.5
 *       反彈：這隻寵物受到的傷害 20% 彈回攻擊者（不會把怪打到 0）
 *       繼承主人血防：最大 HP、AC、傷害減免、魔防另外多繼承 20%（加在原本的 30% 之上）
 *   二、快攻型：攻擊間隔 ×0.7、單下普攻傷害 ×0.7
 *   三、原有 43 隻的新類型與攻擊附加（下表）
 * 還沒做（下一批）：相剋屬性弱點、嘲諷、混傷、屬性型普攻、星級／親密／項圈、分支、轉生、能力、技能、蛋與新寵物、介面。
 *
 * 開放範圍：Ping 說「上線」之前只在測試裝置生效（__giranTester）；經典模式不套用。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var on = function () { var p = P(); return !!(p && !p.classicMode && W.__giranTester); };
  var tk = function () { return (typeof state !== 'undefined' && state && Number(state.ticks)) || 0; };
  var num = function (v) { return Number(v) || 0; };

  // 類型：fast 快攻、mix 混傷、ele 屬性、sup 輔助；沒列的照原本（物理／魔法／特殊）
  // 攻擊附加代號：pdH pdM 削物防高／中、mdH mdM 削魔防高／中、ddL 削雙防低、rF rW rA rE 削單屬性（火水風地）、rAll 削全屬性、
  //               mp 回 MP、ref 反彈、inh 繼承主人血防、taunt 嘲諷、weak 相剋屬性弱點（後兩種這一批只記資料）
  var BASE = {
    '牧羊犬': ['phys', ['taunt'], ['inh']], '貓': ['mag', ['mdM'], ['mp']], '熊': ['phys', ['inh'], ['ref']],
    '杜賓狗': ['fast', ['pdM'], ['pdH']], '狼': ['fast', ['pdH'], ['weak']], '浣熊': ['mag', ['ddL'], ['rAll']],
    '小獵犬': ['ele:earth', ['rE'], ['weak']], '聖伯納犬': ['ele:wind', ['rA'], ['weak']], '狐狸': ['ele:fire', ['rF'], ['weak']],
    '暴走兔': ['ele:water', ['rW'], ['weak']], '哈士奇': ['phys', ['ref'], ['taunt']], '柯利': ['phys', ['mp'], ['pdM']],
    '虎男': ['fast', ['pdH'], ['ddL']], '高麗幼犬': ['mix', ['ddL'], ['rAll']], '袋鼠': ['fast', ['pdM'], ['weak']],
    '熊貓': ['spec', ['inh'], ['ref']], '猴子': ['mix', ['mdM'], ['ddL']], '頑皮龍': ['ele:fire', ['rAll'], ['mdM']],
    '淘氣龍': ['phys', ['taunt'], ['inh']]
  };
  var SOLO = {
    '黃金龍': ['mix', ['rAll']], '厄運蜥蜴': ['mix', ['ddL', 'rAll']], '災厄蜥蜴': ['phys', ['taunt', 'ref']],
    '破滅蜥蜴': ['fast', ['pdH']], '詛咒蜥蜴': ['mag', ['mdH']]
  };
  var FORM = {};   // form → { type, ele, riders:[] }
  var mk = function (t, riders) { var a = String(t).split(':'); return { type: a[0], ele: a[1] || null, riders: riders }; };
  var merge = function (a, b) {   // 進化後追加；同一家族留高的
    var out = a.slice();
    b.forEach(function (k) {
      if (k === 'pdH') out = out.filter(function (x) { return x !== 'pdM'; });
      if (k === 'mdH') out = out.filter(function (x) { return x !== 'mdM'; });
      if (out.indexOf(k) < 0) out.push(k);
    });
    return out;
  };
  (function () {
    var book = (typeof PET_BOOK !== 'undefined') ? PET_BOOK : null;
    Object.keys(BASE).forEach(function (f) {
      var b = BASE[f]; FORM[f] = mk(b[0], b[1]);
      var evo = book && book[f] && book[f].evo; if (evo) FORM[evo] = mk(b[0], merge(b[1], b[2]));
    });
    Object.keys(SOLO).forEach(function (f) { FORM[f] = mk(SOLO[f][0], SOLO[f][1]); });
  })();
  var info = function (p) { return (p && FORM[p.form]) || null; };
  var has = function (p, k) { var f = on() && info(p); return !!(f && f.riders.indexOf(k) >= 0); };

  /* ---------- 削防、削屬性 ---------- */
  var DUR = 50, CAP = 10;
  var RES = { rF: ['resFire'], rW: ['resWater'], rA: ['resWind'], rE: ['resEarth'], rAll: ['resFire', 'resWater', 'resWind', 'resEarth'] };
  var SHRED = {   // 代號 → [家族, 每層 %, 影響欄位]
    pdH: ['pd', 5, ['ac', 'dr']], pdM: ['pd', 3, ['ac', 'dr']],
    mdH: ['md', 5, ['mr']], mdM: ['md', 3, ['mr']],
    ddL: ['dd', 2, ['ac', 'dr', 'mr']]
  };
  var capN = function () { var k = 0; try { k = W.__afkPet3CapAdd ? num(W.__afkPet3CapAdd()) : 0; } catch (e) {} return CAP + Math.max(0, k); };
  var setCut = function (m, key, e, want) {   // 把這個家族對這個欄位的扣減量調成 want
    var d = want - num(e.cut[key]); if (!d) return;
    if (key === 'ac') m.ac = num(m.ac) + d; else m[key] = num(m[key]) - d;
    e.cut[key] = want;
  };
  var addShred = function (m, code) {
    var s = SHRED[code], w = m._afkP3 || (m._afkP3 = {}), e = w[s[0]];
    if (!e) {
      e = w[s[0]] = { n: 0, pct: 0, until: 0, keys: s[2], cut: {},
        base: { ac: Math.max(0, -num(m.ac)), dr: Math.max(0, num(m.dr)), mr: Math.max(0, num(m.mr)) } };
    }
    e.until = tk() + DUR;
    var ch = false;
    if (e.n < capN()) { e.n++; ch = true; }
    if (s[1] > e.pct) { e.pct = s[1]; ch = true; }
    if (ch) e.keys.forEach(function (k) { setCut(m, k, e, Math.round(e.base[k] * e.pct * e.n / 100)); });
  };
  var addRes = function (m, code) {
    var w = m._afkP3 || (m._afkP3 = {}), per = code === 'rAll' ? 5 : 10, e = w[code];
    if (!e) e = w[code] = { n: 0, until: 0, res: RES[code], per: per };
    e.until = tk() + DUR;
    if (e.n >= capN()) return;
    e.n++;
    e.res.forEach(function (k) { m[k] = num(m[k]) - per; });
  };
  var expire = function (m, force) {
    var w = m && m._afkP3; if (!w) return;
    var left = 0, now = tk();
    Object.keys(w).forEach(function (f) {
      var e = w[f]; if (!e) return;
      if (!force && now <= e.until) { left++; return; }
      if (e.res) e.res.forEach(function (k) { m[k] = num(m[k]) + e.per * e.n; });
      else e.keys.forEach(function (k) { setCut(m, k, e, 0); });
      delete w[f];
    });
    if (!left) m._afkP3 = null;
  };
  var applyRiders = function (pet, m, basic) {
    var f = info(pet); if (!f || !m || m._dead || !(m.curHp > 0)) return;
    for (var i = 0; i < f.riders.length; i++) {
      var k = f.riders[i];
      if (SHRED[k]) addShred(m, k); else if (RES[k]) addRes(m, k);
    }
    if (basic && f.riders.indexOf('mp') >= 0) {
      try { var o = P(), amt = Math.min(500, Math.floor(num(o && o.mmp) * 0.02)); if (amt > 0 && typeof W.teamRecoverMp === 'function') W.teamRecoverMp(amt); } catch (e) {}
    }
  };

  /* ---------- 掛點：寵物普攻、法術打中 ---------- */
  var cur = null, spell = [];
  if (typeof W.petAttackOnce === 'function') {
    var oA = W.petAttackOnce;
    W.petAttackOnce = function (p, d, target, forceCrit, addDmg, skName) {
      var prev = cur; cur = (!skName && on()) ? { p: p, t: target } : null;
      try { return oA.apply(this, arguments); } finally { cur = prev; }
    };
    try { (0, eval)('petAttackOnce = window.petAttackOnce'); } catch (e) {}
  }
  if (typeof W.petCastSkill === 'function') {
    var oS = W.petCastSkill;
    W.petCastSkill = function (p) {
      var pushed = on(); if (pushed) spell.push(p);
      try { return oS.apply(this, arguments); } finally { if (pushed) spell.pop(); }
    };
    try { (0, eval)('petCastSkill = window.petCastSkill'); } catch (e) {}
  }
  if (typeof W._petAfterDamage === 'function') {
    var oAf = W._petAfterDamage;
    W._petAfterDamage = function (m) {
      try {
        if (cur && m && m === cur.t) { var c = cur; cur = null; applyRiders(c.p, m, true); }
        else if (spell.length && m) applyRiders(spell[spell.length - 1], m, false);
      } catch (e) {}
      return oAf.apply(this, arguments);
    };
    try { (0, eval)('_petAfterDamage = window._petAfterDamage'); } catch (e) {}
  }
  if (typeof W.tick === 'function') {
    var oT = W.tick;
    W.tick = function () {
      var r = oT.apply(this, arguments);
      try { var ms = (typeof mapState !== 'undefined' && mapState.mobs) || []; for (var i = 0; i < ms.length; i++) if (ms[i] && ms[i]._afkP3) expire(ms[i], !on()); } catch (e) {}
      return r;
    };
    try { (0, eval)('tick = window.tick'); } catch (e) {}
  }

  /* ---------- 面板：快攻型、回 MP 的攻擊間隔、繼承主人血防 ---------- */
  if (typeof W.petDerive === 'function') {
    var oD = W.petDerive;
    W.petDerive = function (pet) {
      var d = oD.apply(this, arguments);
      try {
        var f = d && on() && info(pet); if (!f) return d;
        if (f.type === 'fast') {
          d.atkItv = Math.max(3, Math.round(d.atkItv * 0.7));
          d.dice = Math.max(1, Math.round(d.dice * 0.7)); d.flat = Math.floor(d.flat * 0.7);
        }
        if (f.riders.indexOf('mp') >= 0) d.atkItv = Math.max(3, Math.round(d.atkItv * 1.5));
        if (f.riders.indexOf('inh') >= 0 && d._afkInherit) {
          var s = d._afkInherit, k = 20 / 30;
          d.ac += Math.floor(num(s.ac) * k); d.dr += Math.floor(num(s.dr) * k); d.mr += Math.floor(num(s.mr) * k);
        }
        d._afkPet3 = f;
      } catch (e) {}
      return d;
    };
    try { (0, eval)('petDerive = window.petDerive'); } catch (e) {}
  }
  if (typeof W.petMhpEff === 'function') {
    var oM = W.petMhpEff;
    W.petMhpEff = function (pet) {
      var v = oM.apply(this, arguments);
      try { if (has(pet, 'inh') && W.__afkPetInherit) { var s = W.__afkPetInherit.share(); if (s) v += Math.floor(num(s.hp) * 20 / 30); } } catch (e) {}
      return v;
    };
    try { (0, eval)('petMhpEff = window.petMhpEff'); } catch (e) {}
  }

  /* ---------- 反彈 ---------- */
  var reflectWrap = function (name, mobArg, petArg) {
    if (typeof W[name] !== 'function') return;
    var o = W[name];
    W[name] = function () {
      var mob = arguments[mobArg], pet = arguments[petArg], hp0 = pet ? num(pet.hp) : 0;
      var r = o.apply(this, arguments);
      try {
        if (pet && mob && mob.curHp > 1 && has(pet, 'ref')) {
          var lost = hp0 - Math.max(0, num(pet.hp));
          if (lost > 0) mob.curHp = Math.max(1, mob.curHp - Math.floor(lost * 0.2));
        }
      } catch (e) {}
      return r;
    };
    try { (0, eval)(name + ' = window.' + name); } catch (e) {}
  };
  reflectWrap('enemyAttackPet', 0, 1);
  reflectWrap('applyMobMagicToPet', 0, 2);

  var TYPE_LABEL = { phys: '物理型', mag: '魔法型', spec: '特殊型', fast: '快攻型', mix: '混傷型', ele: '屬性型', sup: '輔助型' };
  var RIDER_LABEL = { pdH: '削物防（高）', pdM: '削物防（中）', mdH: '削魔防（高）', mdM: '削魔防（中）', ddL: '削雙防（低）',
    rF: '削火抗', rW: '削水抗', rA: '削風抗', rE: '削地抗', rAll: '削全屬性', mp: '回 MP', ref: '反彈', inh: '繼承主人血防', taunt: '嘲諷', weak: '相剋屬性弱點' };
  W.__afkPet3 = { on: on, FORM: FORM, info: info, addShred: addShred, addRes: addRes, expire: expire, applyRiders: applyRiders,
    TYPE_LABEL: TYPE_LABEL, RIDER_LABEL: RIDER_LABEL,
    describe: function (form) { var f = FORM[form]; return f ? { type: TYPE_LABEL[f.type] || '', riders: f.riders.map(function (k) { return RIDER_LABEL[k] || k; }) } : null; } };
})();
