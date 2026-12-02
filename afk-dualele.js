var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* ============================================================================
 * afk-dualele.js — 雙屬性武器：本身帶屬性的武器再賦予「不同」屬性時，兩種屬性同時有效
 *
 * 原版（js/08 getWpnEle → resolveWeaponElement）：武器有屬性卷軸詞綴就用詞綴的屬性，
 *   武器本身的屬性（DB def.ele，目前只有遺物；+15 遺物可在碧恩上屬性卷軸，見 afk-relicplus）被整個蓋掉。
 *
 * 本外掛的規則（玩家 2026-11-04）：
 *   - 武器本身屬性 A ≠ 卷軸屬性 B → 這把武器同時是 A＋B。
 *   - 一般攻擊的屬性剋制倍率：取 A、B 對目標「比較有利」的那個（×1.4 / ×1 / ×0.6 取大）。
 *   - 跟屬性有關的加成（潮濕吃風 ×2、火屬性弱點 +30%、四之牙臂甲對應屬性 ×1.2、遺物的屬性印記與屬性易傷）：A 或 B 符合就算。
 *   - 觸發：武器本身的觸發照舊用 A；卷軸附加魔法照舊用 B（兩者本來就各算各的）。
 *   - 遺物自己的機制看的是武器本身的屬性 A（不再被卷軸蓋成 B）。
 *   - 同一種屬性（A＝B）→ 沒有額外效果。卷軸以外的情況（沒有本身屬性、沒有卷軸）完全不變。
 *   - 經典模式、關掉本開關 → 回到原版（卷軸屬性蓋掉本身屬性）。
 *   - 傭兵拿這種武器同樣適用。
 *
 * 掛接：
 *   - 包 getWpnEle：雙屬性時回本身屬性 A（遺物機制、傭兵路徑都用這個當主屬性）。
 *   - window.__afkDualEleMult / __afkDualEleHas / __afkDualElePartner：給核心補丁 93（js/03、js/04、js/06 的一般攻擊屬性判斷）
 *     與 afk-relic-runtime（印記／易傷）、afk-relic-weapon-bridge（傭兵雙擊等）呼叫；沒有雙屬性時一律原樣回傳。
 *   - 包 buildItemDescHTML：說明多一行【屬性：A＋B】。
 * ========================================================================== */
(function () {
  'use strict';var __pi=__P.e(6581);try{
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'dualele', name: '雙屬性武器', group: '遊戲玩法', seal: true, def: true,
    desc: '本身有屬性的武器再賦予不同屬性時，兩種屬性同時有效' });
  function on() { return !T || T.enabled('dualele'); }

  var ELES = { fire: '火', water: '水', wind: '風', earth: '地' };
  var P = function () {var __pi=__P.e(6569);try{ return typeof player !== 'undefined' ? player : null; }finally{__P.x(__pi)}};

  // 回傳 { a: 本身屬性, b: 卷軸屬性 } 或 null。inst＝武器實例（含 attr），省略時用 owner（或玩家）的主手。
  function pairOf(owner, inst, def) {var __pi=__P.e(6570);try{
    if (!on()) return null;
    var p = P(); if (p && p.classicMode) return null;
    if (!inst) { var o = owner || p; inst = o && o.eq && o.eq.wpn; }
    if (!inst || typeof DB === 'undefined') return null;
    var d = DB.items[inst.id]; if (!d || d.type !== 'wpn') return null;
    if (def && def !== d) return null;   // 揮的是另一把武器
    var a = d.ele;
    if (!ELES[a] || typeof getAttrAffix !== 'function') return null;
    var aff = getAttrAffix(inst.attr), b = aff && aff.ele;
    if (!ELES[b] || a === b) return null;
    return { a: a, b: b };
  }finally{__P.x(__pi)}}
  // 12-01 Ping：左右手的屬性都算——一般攻擊的屬性＝主手（含雙屬性）＋副手。副手是武器用它的屬性；四之牙臂甲用臂甲對應的屬性。
  //   屬性剋制取最有利的那個；「這一下是 X 屬性」的效果（臂甲倍率、追加火傷、餘燼復燃…）主手或副手任一邊有 X 就算。
  function eleSet(owner, inst, noGuard) {var __pi=__P.e(6572);try{
    if (!on()) return null;
    var p = P(); if (p && p.classicMode) return null;
    var o = owner || p; if (!o || !o.eq || typeof DB === 'undefined') return null;
    var out = [], add = function (e) {var __pi=__P.e(6571);try{ if (ELES[e] && out.indexOf(e) < 0) out.push(e); }finally{__P.x(__pi)}};
    try {
      var w = inst || o.eq.wpn, wd = w && DB.items[w.id];
      if (w && wd) { add(typeof getWpnEle === 'function' ? getWpnEle(w, wd, o) : wd.ele); var pr = pairOf(o, w); if (pr) { add(pr.a); add(pr.b); } }
      var off = o.eq.offwpn, od = off && typeof off === 'object' && DB.items[off.id];
      if (od && od.type === 'wpn') { add(od.ele); try { var af = typeof getAttrAffix === 'function' && getAttrAffix(off.attr); if (af) add(af.ele); } catch (e) {} }
      var sh = o.eq.shield, sd = sh && typeof sh === 'object' && DB.items[sh.id];
      if (!noGuard && sd && sd.eleWpnMult) add(sd.eleWpnMult.ele);
      if (!noGuard && o.d && o.d.eleWpnMult) add(o.d.eleWpnMult.ele);
    } catch (e) {}
    return out.length ? out : null;
  }finally{__P.x(__pi)}}
  W.__afkEleSet = function (owner, inst) { return eleSet(owner, inst); };
  W.__afkElIs = function (c, x) {var __pi=__P.e(6573);try{ return !!c && (c.element === x || c.element2 === x || !!(c.elements && c.elements.indexOf(x) >= 0)); }finally{__P.x(__pi)}};
  function ecm(e, te) {var __pi=__P.e(6574);try{ return typeof elementCounterMult === 'function' ? elementCounterMult(e, te) : 1; }finally{__P.x(__pi)}}

  // 一般攻擊的屬性剋制：取兩種屬性裡較有利的倍率
  W.__afkDualEleMult = function (m, owner, inst, defEle) {var __pi=__P.e(6576);try{
    var set = eleSet(owner, inst);
    if (set) { var best = m; set.forEach(function (e) {var __pi=__P.e(6575);try{ best = Math.max(best, ecm(e, defEle)); }finally{__P.x(__pi)}}); return best; }
    var pr = pairOf(owner, inst); if (!pr) return m;
    return Math.max(m, ecm(pr.a, defEle), ecm(pr.b, defEle));
  }finally{__P.x(__pi)}};
  // 這一擊的屬性 ele 是否也算 want（雙屬性武器的 A、B 互相算）
  W.__afkDualEleHas = function (ele, want, owner, inst) {var __pi=__P.e(6577);try{
    if (ele === want) return true;
    // 12-01 Ping：四之牙臂甲自己的「對應屬性武器 ×倍率」只看武器（主手、副手武器），臂甲本身的屬性不算
    var o2 = owner || P(), guardAsk = !!(o2 && o2.d && o2.d.eleWpnMult && o2.d.eleWpnMult.ele === want);
    var set = eleSet(owner, inst, guardAsk); if (set && set.indexOf(want) >= 0) return true;
    var pr = pairOf(owner, inst); if (!pr) return false;
    return (ele === pr.a || ele === pr.b) && (want === pr.a || want === pr.b);
  }finally{__P.x(__pi)}};
  // 另一個屬性（ele 是 A 回 B、是 B 回 A；不是雙屬性回 null）
  W.__afkDualElePartner = function (ele, owner, inst, def) {var __pi=__P.e(6578);try{
    var pr = pairOf(owner, inst, def);
    if (!pr) { var set = eleSet(owner); if (set) { for (var i = 0; i < set.length; i++) if (set[i] !== ele) return set[i]; } return null; }
    return ele === pr.a ? pr.b : ele === pr.b ? pr.a : null;
  }finally{__P.x(__pi)}};
  W.__afkDualElePair = function (inst) { return pairOf(null, inst); };

  // 主屬性＝武器本身的屬性（遺物機制看這個，不再被卷軸蓋掉）
  if (typeof W.getWpnEle === 'function') {
    var oEle = W.getWpnEle;
    W.getWpnEle = function (wpnInst, wpnBase, owner) {var __pi=__P.e(6579);try{
      var r = oEle.apply(this, arguments);
      try { var pr = wpnInst && pairOf(owner, wpnInst, wpnBase); if (pr && r === pr.b) return pr.a; } catch (e) {}
      return r;
    }finally{__P.x(__pi)}};
  } else console.warn('[afk-dualele] 找不到 getWpnEle，停用');

  // 說明：【屬性：火＋風】
  if (typeof W.buildItemDescHTML === 'function') {
    var oDesc = W.buildItemDescHTML;
    W.buildItemDescHTML = function (item) {var __pi=__P.e(6580);try{
      var h = oDesc.apply(this, arguments);
      try {
        var pr = item && pairOf(null, item);
        if (pr && typeof h === 'string') {
          h = h.replace('一般攻擊轉為' + ELES[pr.b] + '屬性', '一般攻擊再加上' + ELES[pr.b] + '屬性');
          h += '<br><span class="text-amber-200 font-bold">【屬性：' + ELES[pr.a] + '＋' + ELES[pr.b] + '】</span>'
            + '<span class="text-amber-100">兩種屬性同時有效：打怪的屬性剋制取對你較有利的一種，兩種屬性的弱點加成都吃得到。</span>';
        }
      } catch (e) {}
      return h;
    }finally{__P.x(__pi)}};
  }
}finally{__P.x(__pi)}})();
