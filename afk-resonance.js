var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* ============================================================================
 * afk-resonance.js — 共鳴調整（玩家 2026-10-30 17:45；外掛開關 resonancenerf，預設開）
 *
 *   魔杖「共鳴」（一般攻擊 智力/60 機率免費發一支光箭，命中回 MP＝傷害/10，共鳴精通 /5）：
 *   光箭傷害 −50%；回 MP 用減半後的傷害算，所以回魔也 −50%。玩家與傭兵都一樣。經典模式不改（照原作）。
 *   作用點：核心補丁 72 在共鳴光箭的最終倍率之後呼叫 window.__afkResoMult(施放者)。
 * ========================================================================== */
(function () {
  'use strict';var __pi=__P.e(10664);try{
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'resonancenerf', name: '共鳴調整（傷害與回魔 −50%）', group: '遊戲玩法',
    desc: '魔杖共鳴觸發的光箭傷害 −50%，回 MP 也跟著 −50%（玩家與傭兵；經典模式照原作）' });
  var MULT = 0.5;
  W.__afkResoMult = function (who) {var __pi=__P.e(10663);try{
    if (T && !T.enabled('resonancenerf')) return 1;
    try { if (who && who.classicMode) return 1; } catch (e) {}
    return MULT;
  }finally{__P.x(__pi)}};
  W.__afkResonance = { MULT: MULT };
}finally{__P.x(__pi)}})();
