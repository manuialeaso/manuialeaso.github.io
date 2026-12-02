var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* ============================================================================
 * afk-callally.js — 王族「呼喚盟友」冷卻（玩家 2026-10-30 14:55；外掛開關 callallycd，預設開）
 *
 *   原因：呼喚盟友（所有上場傭兵立刻各多打一次一般攻擊）沒有冷卻，攻擊速度到上限、MP 回得比花得快時每秒放 10 次，
 *         傭兵每秒多打 10 下（實測 10-30 存檔：王族每秒「造成」約 36 萬，幾乎全是這招）。
 *   改法（兩道限制同時生效）：
 *     ‧施放者冷卻 3 秒（玩家王族、王族傭兵各自計算）；冷卻中的王族傭兵改成一般攻擊。
 *     ‧每名傭兵被呼喚最多一秒一次（被叫過 1 秒內，下一次呼喚不會讓他再多打一下）。
 * ========================================================================== */
(function () {
  'use strict';var __pi=__P.e(10662);try{
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'callallycd', name: '呼喚盟友冷卻', group: '遊戲玩法', desc: '王族「呼喚盟友」冷卻 3 秒，每名傭兵被呼喚最多一秒一次' });
  var on = function () {var __pi=__P.e(10655);try{ return !T || T.enabled('callallycd'); }finally{__P.x(__pi)}};
  var CD = 30, PER = 10;   // tick（0.1 秒）
  var tk = function () {var __pi=__P.e(10656);try{ try { return Number(state.ticks) || 0; } catch (e) { return 0; } }finally{__P.x(__pi)}};
  var isCall = function (id) {var __pi=__P.e(10657);try{ var sk = id && DB.skills && DB.skills[id]; return !!(sk && sk.callAllies); }finally{__P.x(__pi)}};
  var ready = function (ent) {var __pi=__P.e(10658);try{ return !((Number(ent && ent._afkCallCd) || 0) > tk()); }finally{__P.x(__pi)}};
  var inCall = 0, st = { casts: 0, blocked: 0, skippedAllies: 0 };
  if (typeof W.castSkill === 'function') {
    var oCast = W.castSkill;
    W.castSkill = function (id) {var __pi=__P.e(10659);try{
      if (!on() || !isCall(id)) return oCast.apply(this, arguments);
      if (!ready(player)) { st.blocked++; return false; }
      inCall++; var r;
      try { r = oCast.apply(this, arguments); } finally { inCall--; }
      if (r) { player._afkCallCd = tk() + CD; st.casts++; }
      return r;
    }finally{__P.x(__pi)}};
  }
  if (typeof W.allyRoyalAct === 'function') {
    var oAct = W.allyRoyalAct;
    W.allyRoyalAct = function (ally) {var __pi=__P.e(10660);try{
      if (!on() || !ally || !isCall(ally._atkSkill)) return oAct.apply(this, arguments);
      if (!ready(ally)) {   // 冷卻中：照一般攻擊（同核心「沒有目標」那條路）
        st.blocked++;
        try { allyAttackOnce(ally); if (typeof allyRapidfire === 'function') allyRapidfire(ally); } catch (e) {}
        return false;
      }
      inCall++; var r;
      try { r = oAct.apply(this, arguments); } finally { inCall--; }
      if (r) { ally._afkCallCd = tk() + CD; st.casts++; }
      return r;
    }finally{__P.x(__pi)}};
  }
  if (typeof W.allyAttackOnce === 'function') {
    var oAtk = W.allyAttackOnce;
    W.allyAttackOnce = function (a) {var __pi=__P.e(10661);try{
      if (inCall && on() && a) {
        var last = Number(a._afkCalledAt); if (Number.isFinite(last) && tk() - last < PER) { st.skippedAllies++; return; }
        a._afkCalledAt = tk();
      }
      return oAtk.apply(this, arguments);
    }finally{__P.x(__pi)}};
  }
  W.__afkCallAlly = { CD: CD, PER: PER, stats: function () { return Object.assign({}, st); } };
}finally{__P.x(__pi)}})();
