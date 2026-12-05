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
 * 第二批（Ping 12-04 14:41 可以開始製作；說「上線」之前只在測試裝置生效）：
 *   相剋屬性弱點：打中後 5 秒內，目標的屬性變成「被這隻寵物的屬性剋」的那一種（火剋地、地剋風、風剋水、水剋火），
 *     全隊帶該屬性的攻擊都吃到相剋倍率；到期還原。沒有屬性的寵物用牠出生時固定的一種。世界王、多人討伐的王不受影響。
 *   嘲諷：每 8 秒讓主目標接下來 3 秒的一般攻擊都打這隻寵物。
 *   混傷型：普攻一半照物理算、一半改照魔法算（不吃傷害減免、吃魔防）。
 *   屬性型：普攻帶自己的屬性——吃相剋倍率與目標對應的屬性抗性（每 1 點 −0.5%，最多 −85%；抗性是負的就加傷，最多 +50%）。
 *   寵物保管面板顯示類型與攻擊附加。
 * 第三批（同上，只在測試裝置）：
 *   星級 0～5：每星普攻、技能傷害、最大 HP 各 +8%；升星用寵物魂晶 10／20／40／80／160。
 *   親密度 0～100：出戰且在狩獵區每分鐘 +1（每天最多 +30），倒下 −2；每 20 點多繼承主人面板 2%（最多 +10%）。離線補跑期間不算。
 *   道具：寵物魂晶、寵物材料包（打開得魂晶 2～5 顆 70%、8 顆 25%、20 顆 5%）、分支之證、轉生符石。
 *     材料包：世界王單人模式結算給（afk-worldboss）；轉生符石：世界王徽章 30 個換、每週 2 顆（afk-worldboss）；
 *     分支之證：討伐點數 80 點換（afk-wbraid）。
 *   資料存在寵物身上的 v3（跟著寵物入共用桶，v3V 版本戳較新者勝；js/22 _petPersist／_petMergeFromBucket）。
 * 還沒做：項圈、分支、轉生、能力、技能、蛋與新寵物。
 *
 * 開放範圍：全部玩家（Ping 12-04 14:41「先上線」）；經典模式不套用。
 * ========================================================================== */
(function () {
  'use strict';
  // 面板上的小按鈕：不用遊戲的按鈕外框（會被主題撐大、位置跑掉），自己畫一顆貼齊文字的
  try {
    var _st = document.createElement('style'); _st.id = 'afkp3-css';
    _st.textContent = '.afkp3-btn{display:inline-flex!important;align-items:center;justify-content:center;height:22px!important;min-height:0!important;min-width:0!important;padding:0 8px!important;margin:1px 2px!important;line-height:1!important;vertical-align:middle!important;font-size:12px!important;font-weight:700;border:1px solid;border-radius:6px;background:rgba(15,23,42,.75)!important;box-shadow:none!important;position:static!important;transform:none!important;cursor:pointer;white-space:nowrap;user-select:none}.afkp3-btn:hover{filter:brightness(1.25)}';
    (document.head || document.documentElement).appendChild(_st);
  } catch (e) {}
  var W = window;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var on = function () { var p = P(); return !!(p && !p.classicMode); };
  var tk = function () { return (typeof state !== 'undefined' && state && Number(state.ticks)) || 0; };
  var num = function (v) { return Number(v) || 0; };
  var on2 = function () { return on(); };   // 第二批以後：12-04 20:20 Ping「檢測完成 正式上線」，開放給所有玩家（經典模式除外）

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
  var HOOK = {};   // 第四批（afk-pet3b）掛進來：riders(pet, base)、dur(pet)、rowExtra(pet, otherOut)、afterBasic(pet, m, dealt)、stackTimes(pet)
  var RD = function (pet, f) { var r = f.riders; try { if (HOOK.riders && on2()) r = HOOK.riders(pet, r) || r; } catch (e) {} return r; };
  var has = function (p, k) { var f = on() && info(p); return !!(f && RD(p, f).indexOf(k) >= 0); };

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
  var addShred = function (m, code, dur) {
    var s = SHRED[code], w = m._afkP3 || (m._afkP3 = {}), e = w[s[0]];
    if (!e) {
      e = w[s[0]] = { n: 0, pct: 0, until: 0, keys: s[2], cut: {},
        base: { ac: Math.max(0, -num(m.ac)), dr: Math.max(0, num(m.dr)), mr: Math.max(0, num(m.mr)) } };
    }
    e.until = Math.max(num(e.until), tk() + (dur || DUR));
    var ch = false;
    if (e.n < capN()) { e.n++; ch = true; }
    if (s[1] > e.pct) { e.pct = s[1]; ch = true; }
    if (ch) e.keys.forEach(function (k) { setCut(m, k, e, Math.round(e.base[k] * e.pct * e.n / 100)); });
  };
  var addRes = function (m, code, dur) {
    var w = m._afkP3 || (m._afkP3 = {}), per = code === 'rAll' ? 5 : 10, e = w[code];
    if (!e) e = w[code] = { n: 0, until: 0, res: RES[code], per: per };
    e.until = Math.max(num(e.until), tk() + (dur || DUR));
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
  /* ---------- 相剋屬性弱點 ---------- */
  var ELES = ['fire', 'water', 'wind', 'earth'], BEATS = { fire: 'earth', earth: 'wind', wind: 'water', water: 'fire' };
  var RESK = { fire: 'resFire', water: 'resWater', wind: 'resWind', earth: 'resEarth' };
  var ELE_LABEL = { fire: '火', water: '水', wind: '風', earth: '地' };
  var petEle = function (pet, f) {
    if (f && f.ele) return f.ele;
    var u = String((pet && pet.uid) || ''), h = 0; for (var i = 0; i < u.length; i++) h = (h * 31 + u.charCodeAt(i)) >>> 0;
    return ELES[h % 4];
  };
  var addWeak = function (pet, f, m) {
    if (m.afkWorldBoss || m._wb || m.afkWbRaid || m._wr) return;
    var want = BEATS[petEle(pet, f)], w = m._afkP3Weak;
    if (!w) w = m._afkP3Weak = { orig: m.e, set: want, until: 0 };
    w.until = tk() + DUR; w.set = want; m.e = want;
  };
  var expireWeak = function (m, force) {
    var w = m && m._afkP3Weak; if (!w || (!force && tk() <= w.until)) return;
    if (m.e === w.set) m.e = w.orig;
    m._afkP3Weak = null;
  };
  // 屬性型又帶「相剋屬性弱點」的寵物：自己打自己開的弱點只算 +20%，隊友照常吃完整的相剋倍率（Ping 12-04 15:00）
  var OWN_WEAK = 1.2;
  var ownWeak = function (f, m) {
    var w = m && m._afkP3Weak;
    return !!(f && f.type === 'ele' && f.ele && f.riders.indexOf('weak') >= 0 && w && tk() <= w.until && m.e === w.set && w.set === BEATS[f.ele] && w.orig !== w.set);
  };
  /* ---------- 混傷、屬性型普攻：打完之後照實際打掉的量補差額 ---------- */
  var afterBasic = function (pet, m, dealt) {
    var f = info(pet); if (!f || !(dealt > 0) || !m || m._dead || !(m.curHp > 0)) return;
    var extra = 0;
    if (f.type === 'mix' && typeof W.mrMult === 'function') {
      var mr = (m.st && m.st.mrhalf > 0) ? Math.floor(num(m.mr) / 2) : num(m.mr);
      extra = Math.floor(dealt / 2 + (dealt + Math.max(0, num(m.dr))) / 2 * W.mrMult(mr)) - dealt;
    } else if (f.type === 'ele' && f.ele) {
      var k = (typeof W.elementCounterMult === 'function') ? W.elementCounterMult(f.ele, m.e) : 1;
      if (ownWeak(f, m)) k = OWN_WEAK;   // 自己開的弱點，自己只吃 +20%（Ping 12-04 15:00）
      var res = num(m[RESK[f.ele]]);
      k *= 1 - Math.max(-0.5, Math.min(0.85, res * 0.005));
      extra = Math.floor(dealt * (k - 1));
    }
    if (!extra) return;
    extra = Math.max(extra, -(dealt - 1));
    m.curHp -= extra;
    try { if (typeof _dps !== 'undefined' && _dps) _dps.pet = num(_dps.pet) + extra; } catch (e) {}
    if (m.curHp <= 0) { try { W._petAfterDamage(m); } catch (e) {} }
  };
  var applyRiders = function (pet, m, basic) {
    var f = info(pet); if (!f || !m || m._dead || !(m.curHp > 0)) return;
    var rd = RD(pet, f), dur = 0, times = 1, mpK = 1;
    try { if (on2()) { if (HOOK.dur) dur = num(HOOK.dur(pet)); if (HOOK.stackTimes) times = Math.max(1, num(HOOK.stackTimes(pet))); if (HOOK.mpMult) mpK = num(HOOK.mpMult(pet)) || 1; } } catch (e) {}
    for (var n = 0; n < times; n++) for (var i = 0; i < rd.length; i++) {
      var k = rd[i];
      if (SHRED[k]) addShred(m, k, dur); else if (RES[k]) addRes(m, k, dur);
    }
    if (on2() && rd.indexOf('weak') >= 0) addWeak(pet, f, m);
    if (basic && rd.indexOf('mp') >= 0) {
      try { var o = P(), amt = Math.min(Math.floor(500 * mpK), Math.floor(num(o && o.mmp) * 0.02 * mpK)); if (amt > 0 && typeof W.teamRecoverMp === 'function') W.teamRecoverMp(amt); } catch (e) {}
    }
  };

  /* ---------- 掛點：寵物普攻、法術打中 ---------- */
  var cur = null, spell = [];
  if (typeof W.petAttackOnce === 'function') {
    var oA = W.petAttackOnce;
    W.petAttackOnce = function (p, d, target, forceCrit, addDmg, skName) {
      var prev = cur; cur = (!skName && on()) ? { p: p, t: target } : null;
      var hp0 = (target && on2()) ? num(target.curHp) : 0;
      try { return oA.apply(this, arguments); } finally {
        cur = prev;
        try { if (hp0 > 0 && !skName) { var dl0 = hp0 - num(target.curHp); afterBasic(p, target, dl0); if (HOOK.afterBasic) HOOK.afterBasic(p, target, dl0, d); } } catch (e) {}
      }
    };
    try { (0, eval)('petAttackOnce = window.petAttackOnce'); } catch (e) {}
  }
  if (typeof W.petCastSkill === 'function') {
    var oS = W.petCastSkill;
    W.petCastSkill = function (p) {
      var pushed = on(); if (pushed) spell.push(p);
      var tg = arguments[2], f2 = on2() ? info(p) : null, own = !!(f2 && tg && ownWeak(f2, tg)), h0 = own ? num(tg.curHp) : 0, up = 1;
      try { if (own && typeof W.elementCounterMult === 'function') up = W.elementCounterMult(f2.ele, tg.e); } catch (e) {}
      try { return oS.apply(this, arguments); } finally {
        if (pushed) spell.pop();
        // 自己的屬性法術打在自己開的弱點上：把多拿的相剋倍率（×1.4）退回到 ×1.2（只處理主目標）
        try { if (own && up > OWN_WEAK && tg.curHp > 0) { var dl = h0 - num(tg.curHp); if (dl > 0) tg.curHp += Math.floor(dl * (1 - OWN_WEAK / up)); } } catch (e) {}
      }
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
      try {
        var ms = (typeof mapState !== 'undefined' && mapState.mobs) || [];
        for (var i = 0; i < ms.length; i++) { var m = ms[i]; if (!m) continue; if (m._afkP3) expire(m, !on()); if (m._afkP3Weak) expireWeak(m, !on2()); }
        if (on2()) { tauntTick(ms); bondTick(); }
      } catch (e) {}
      return r;
    };
    try { (0, eval)('tick = window.tick'); } catch (e) {}
  }

  /* ---------- 嘲諷 ---------- */
  var tauntTick = function (ms) {
    if (typeof petsOutList !== 'function') return;
    var outs = petsOutList(), now = tk(), tgt = null;
    for (var i = 0; i < outs.length; i++) {
      var p = outs[i]; if (!p || p._downed || !(p.hp > 0) || !has(p, 'taunt') || now < num(p._p3TauntAt)) continue;
      if (!tgt) { var t = ms[(typeof mapState !== 'undefined' && num(mapState.targetIdx)) || 0]; tgt = (t && !t._dead && t.curHp > 0) ? t : null; if (!tgt) for (var j = 0; j < ms.length; j++) if (ms[j] && !ms[j]._dead && ms[j].curHp > 0) { tgt = ms[j]; break; } }
      if (!tgt) return;
      tgt._afkP3Taunt = { uid: p.uid, until: now + 30 }; p._p3TauntAt = now + 80;
    }
  };
  if (typeof W.enemyAttackChooseVictim === 'function') {
    var oCV = W.enemyAttackChooseVictim;
    W.enemyAttackChooseVictim = function (mob) {
      try {
        var t = mob && mob._afkP3Taunt;
        if (t) {
          if (!on2() || tk() > t.until) mob._afkP3Taunt = null;
          else {
            var pet = null, outs = petsOutList();
            for (var i = 0; i < outs.length; i++) if (outs[i].uid === t.uid) { pet = outs[i]; break; }
            if (pet && !pet._downed && pet.hp > 0 && typeof W.enemyAttackPet === 'function') { W.enemyAttackPet(mob, pet); return; }
            mob._afkP3Taunt = null;
          }
        }
      } catch (e) {}
      return oCV.apply(this, arguments);
    };
    try { (0, eval)('enemyAttackChooseVictim = window.enemyAttackChooseVictim'); } catch (e) {}
  }

  /* ---------- 面板：快攻型、回 MP 的攻擊間隔、繼承主人血防 ---------- */
  var PHYS_K = 2.5;
  if (typeof W.petDerive === 'function') {
    var oD = W.petDerive;
    W.petDerive = function (pet) {
      var d = oD.apply(this, arguments);
      try {
        var f = d && on() && info(pet); if (!f) return d;
        // 12-04 18:53 物理強化：物理型實測每秒傷害只有屬性型、魔法型的三分之一左右，整體拉高
        if (f.type === 'phys') d.damageMult = (d.damageMult || 1) * PHYS_K;
        if (f.type === 'fast') {
          d.atkItv = Math.max(3, Math.round(d.atkItv * 0.7));
          d.dice = Math.max(1, Math.round(d.dice * 0.7)); d.flat = Math.floor(d.flat * 0.7);
        }
        var rdd = RD(pet, f);
        if (rdd.indexOf('mp') >= 0) d.atkItv = Math.max(3, Math.round(d.atkItv * 1.5));
        if (rdd.indexOf('inh') >= 0 && d._afkInherit) {
          var s = d._afkInherit, k = 20 / 30;
          d.ac += Math.floor(num(s.ac) * k); d.dr += Math.floor(num(s.dr) * k); d.mr += Math.floor(num(s.mr) * k);
        }
        if (on2()) {
          var st = starOf(pet); if (st > 0) d.damageMult = (d.damageMult || 1) * (1 + STAR_PCT * st / 100);
          var steps = Math.floor(bondOf(pet) / 20), sb = d._afkInherit;
          if (steps > 0 && sb) {
            var kb = steps * 0.02 / 0.30;
            d.hit += Math.floor(num(sb.hit) * kb); d.flat += Math.floor(num(sb.dmg) * kb); d.skillFlat += Math.floor(num(sb.mdmg) * kb);
            d.ac += Math.floor(num(sb.ac) * kb); d.dr += Math.floor(num(sb.dr) * kb); d.er += Math.floor(num(sb.er) * kb); d.mr += Math.floor(num(sb.mr) * kb);
            d.mmpBonus = num(d.mmpBonus) + Math.floor(num(sb.mp) * kb);
          }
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
      try {
        if (on2()) {
          var steps = Math.floor(bondOf(pet) / 20);
          if (steps > 0 && W.__afkPetInherit) { var s2 = W.__afkPetInherit.share(); if (s2) v += Math.floor(num(s2.hp) * steps * 0.02 / 0.30); }
          var st = starOf(pet); if (st > 0) v = Math.floor(v * (1 + STAR_PCT * st / 100));
        }
      } catch (e) {}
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
        if (pet && on2() && HOOK.taken) HOOK.taken(pet, mob, hp0);   // 第四批：減傷、護盾（把多扣的補回去）
        if (pet && mob && mob.curHp > 1 && on()) {
          var rk = has(pet, 'ref') ? 0.2 : 0;
          if (on2() && HOOK.reflect) rk = num(HOOK.reflect(pet, rk));
          var lost = hp0 - Math.max(0, num(pet.hp));
          if (rk > 0 && lost > 0) mob.curHp = Math.max(1, mob.curHp - Math.floor(lost * rk));
        }
      } catch (e) {}
      return r;
    };
    try { (0, eval)(name + ' = window.' + name); } catch (e) {}
  };
  reflectWrap('enemyAttackPet', 0, 1);
  reflectWrap('applyMobMagicToPet', 0, 2);

  /* ---------- 第三批：道具 ---------- */
  var ITEM = { soul: 'afk_pet_soul', pack: 'afk_pet_pack', branch: 'afk_pet_branch', rebirth: 'afk_pet_rebirth' };
  (function () {
    var L = W.__afkLore; if (!L || !L.addItem || typeof DB === 'undefined') return;
    var img = 'assets/icons/items/品質鑽石.png';
    L.addItem(ITEM.soul, { n: '寵物魂晶', type: 'misc', c: 'text-emerald-300', img: img, noUse: true, d: '凝著獸魂的結晶。在寵物保管處替寵物升星時使用。' });
    L.addItem(ITEM.pack, { n: '寵物材料包', type: 'misc', c: 'text-emerald-300', img: img, d: '世界王單人挑戰的戰利品，打開後得到寵物魂晶。' });
    L.addItem(ITEM.branch, { n: '分支之證', type: 'misc', c: 'text-amber-300', img: img, noUse: true, d: '多人討伐的證明。Lv60 以上的寵物可以用它選擇分支。' });
    L.addItem(ITEM.rebirth, { n: '轉生符石', type: 'misc', c: 'text-violet-300', img: img, noUse: true, d: '刻著世界王殘響的符石。Lv100 的寵物可以用它轉生。' });
    DB.items[ITEM.pack].noUse = false; DB.items[ITEM.pack].eff = 'afk_pet_pack';
  })();
  var rollPack = function () { var r = Math.random(); return r < 0.05 ? 20 : r < 0.30 ? 8 : 2 + Math.floor(Math.random() * 4); };
  var take = function (id, n) { try { return !!(W.__afkNpcKit && W.__afkNpcKit.take(id, n)); } catch (e) { return false; } };
  var haveN = function (id) { var p = P(), n = 0; if (p) (p.inv || []).forEach(function (x) { if (x && x.id === id) n += num(x.cnt) || 1; }); return n; };
  var say = function (h) { try { if (typeof logSys === 'function') logSys(h); } catch (e) {} };
  W.__afkBatchMsg = W.__afkBatchMsg || {};
  var packSum = 0;
  W.__afkBatchMsg.afk_pet_pack = function (n) { var g = packSum; packSum = 0; return '<span class="text-emerald-300 font-bold">打開寵物材料包 ×' + Number(n).toLocaleString() + '，得到寵物魂晶 ×' + g.toLocaleString() + '。</span>'; };
  if (typeof W.useItem === 'function') {
    var oUse = W.useItem;
    W.useItem = function (uid, _a, batch) {
      var p = P(), it = p && (p.inv || []).find(function (x) { return x && x.uid === uid; }), d = it && DB.items[it.id];
      if (d && d.eff === 'afk_pet_pack') {
        if (!take(it.id, 1)) return;   // 12-05：綁定版（afk_pet_pack_b）也走這裡
        var g = rollPack(); try { gainItem(ITEM.soul, g, true, true); } catch (e) {}
        if (batch) { packSum += g; return; }
        say('<span class="text-emerald-300">打開寵物材料包：寵物魂晶 ×' + g + '。</span>');
        try { saveGame(); if (typeof closeModal === 'function') closeModal(); } catch (e) {}
        return;
      }
      return oUse.apply(this, arguments);
    };
    Object.keys(oUse).forEach(function (k) { if (!(k in W.useItem)) W.useItem[k] = oUse[k]; });
    try { (0, eval)('useItem = window.useItem'); } catch (e) {}
  }

  /* ---------- 第三批：星級、親密度 ---------- */
  var STAR_COST = [10, 20, 40, 80, 160], STAR_PCT = 8, BOND_MAX = 100, BOND_DAY = 30;
  var v3 = function (pet, make) { if (!pet) return null; if (!pet.v3 && make) pet.v3 = {}; return pet.v3 || null; };
  var starOf = function (pet) { var v = on2() && v3(pet); return v ? Math.max(0, Math.min(5, Math.floor(num(v.star)))) : 0; };
  var bondMax = function (pet) { var m = BOND_MAX; try { if (HOOK.bondMax) m = num(HOOK.bondMax(pet)) || m; } catch (e) {} return m; };
  var bondOf = function (pet) { var v = on2() && v3(pet); return v ? Math.max(0, Math.min(bondMax(pet), Math.floor(num(v.bond)))) : 0; };
  var touch = function (pet) {
    try { pet.v3V = (typeof _petNowStamp === 'function') ? _petNowStamp() : Date.now(); } catch (e) { pet.v3V = Date.now(); }
    try { if (typeof petMarkDirty === 'function') petMarkDirty(); } catch (e) {}
  };
  var dayKey = function () { var t = new Date(Date.now() + 8 * 3600e3); return t.getUTCFullYear() * 10000 + (t.getUTCMonth() + 1) * 100 + t.getUTCDate(); };
  var starUp = function (uid) {
    if (!on2()) return '還沒開放';
    var pet = (typeof _petFindFresh === 'function') ? _petFindFresh(uid) : null; if (!pet) return '找不到這隻寵物';
    try { if (typeof _petRejectForeignMutation === 'function' && _petRejectForeignMutation(pet)) return '這隻寵物正由其他角色帶著'; } catch (e) {}
    var st = starOf(pet); if (st >= 5) return '已經是 5 星';
    var cost = STAR_COST[st];
    if (haveN(ITEM.soul) < cost || !take(ITEM.soul, cost)) return '寵物魂晶不夠（需要 ' + cost + ' 顆）';
    v3(pet, true).star = st + 1; touch(pet);
    try { if (HOOK.sync) HOOK.sync(pet); } catch (e) {}
    try { if (typeof petRosterSave === 'function') petRosterSave(); saveGame(); } catch (e) {}
    say('<span class="text-emerald-300 font-bold">' + pet.form + ' 升到 ' + (st + 1) + ' 星。</span>');
    return '';
  };
  var bondTick = function () {
    if (tk() % 600 !== 0 || typeof petsOutList !== 'function') return;
    try { if (W.__afk && W.__afk.busy && W.__afk.busy()) return; } catch (e) {}
    try { if (typeof _petInWild === 'function' && !_petInWild()) return; } catch (e) {}
    var outs = petsOutList(), dk = dayKey();
    for (var i = 0; i < outs.length; i++) {
      var pet = outs[i]; if (!pet || pet._downed) continue;
      var v = v3(pet, true); if (v.bd !== dk) { v.bd = dk; v.bn = 0; }
      var bday = BOND_DAY; try { if (HOOK.bondDay) bday = num(HOOK.bondDay(pet)) || bday; } catch (e) {}
      if (num(v.bn) >= bday || num(v.bond) >= bondMax(pet)) continue;
      v.bond = Math.min(bondMax(pet), num(v.bond) + 1); v.bn = num(v.bn) + 1; touch(pet);
    }
  };
  if (typeof W._petDown === 'function') {
    var oDown = W._petDown;
    W._petDown = function (pet) {
      try { if (on2() && pet && !pet._downed) { var busy = false; try { busy = !!(W.__afk && W.__afk.busy && W.__afk.busy()); } catch (e) {} var v = v3(pet); if (!busy && v && num(v.bond) > 0) { v.bond = Math.max(0, num(v.bond) - 2); touch(pet); } } } catch (e) {}
      return oDown.apply(this, arguments);
    };
    try { (0, eval)('_petDown = window._petDown'); } catch (e) {}
  }
  var starClick = function (uid) {
    var w = starUp(uid);
    if (w) say('<span class="text-red-400">' + w + '。</span>');
    try { var d = document.getElementById('interaction-content'); if (d && typeof renderPetStorageNPC === 'function') renderPetStorageNPC(d); } catch (e) {}
  };
  var rowHtml = function (pet, otherOut) {   // 寵物保管面板每一隻下面多一行
    if (!on2() || !pet) return '';
    var st = starOf(pet), bd = bondOf(pet), stars = '', i;
    for (i = 0; i < 5; i++) stars += i < st ? '★' : '☆';
    var h = '<br><span class="text-xs" style="color:#fcd34d">' + stars + '</span><span class="text-xs text-slate-400">　親密度 ' + bd + '（多繼承 ' + (Math.floor(bd / 20) * 2) + '%）</span>';
    if (st < 5 && !otherOut) h += ' <span role="button" tabindex="0" onclick="window.__afkPet3.starClick(\'' + pet.uid + '\')" class="afkp3-btn" style="border-color:#eab308;color:#fde68a">升星（魂晶 ' + STAR_COST[st] + '）</span>';
    try { if (HOOK.rowExtra) h += HOOK.rowExtra(pet, otherOut) || ''; } catch (e) {}
    return h;
  };

  var TYPE_LABEL = { phys: '物理型', mag: '魔法型', spec: '特殊型', fast: '快攻型', mix: '混傷型', ele: '屬性型', sup: '輔助型' };
  var RIDER_LABEL = { pdH: '削物防（高）', pdM: '削物防（中）', mdH: '削魔防（高）', mdM: '削魔防（中）', ddL: '削雙防（低）',
    rF: '削火抗', rW: '削水抗', rA: '削風抗', rE: '削地抗', rAll: '削全屬性', mp: '回 MP', ref: '反彈', inh: '繼承主人血防', taunt: '嘲諷', weak: '相剋屬性弱點' };
  W.__afkPet3 = { on: on, FORM: FORM, info: info, addShred: addShred, addRes: addRes, expire: expire, applyRiders: applyRiders,
    TYPE_LABEL: TYPE_LABEL, RIDER_LABEL: RIDER_LABEL, on2: on2, HOOK: HOOK, RD: RD, v3: v3, touch: touch, take: take, haveN: haveN, say: say, spell: spell, tk: tk, ITEM: ITEM, STAR_COST: STAR_COST, starOf: starOf, bondOf: bondOf, starUp: starUp, starClick: starClick, rowHtml: rowHtml, rollPack: rollPack, petEle: petEle, afterBasic: afterBasic, addWeak: addWeak, expireWeak: expireWeak,
    label: function (pet) {   // 寵物保管面板用：類型·攻擊附加
      var f = on2() && info(pet); if (!f) return null;
      var t = TYPE_LABEL[f.type] || ''; if (f.type === 'ele' && f.ele) t = ELE_LABEL[f.ele] + '屬性型';
      var r = RD(pet, f).map(function (k) { return k === 'weak' ? '相剋屬性弱點（' + ELE_LABEL[petEle(pet, f)] + '）' : (RIDER_LABEL[k] || k); });
      return t + (r.length ? '·' + r.join('、') : '');
    },
    describe: function (form) { var f = FORM[form]; return f ? { type: TYPE_LABEL[f.type] || '', riders: f.riders.map(function (k) { return RIDER_LABEL[k] || k; }) } : null; } };
})();
