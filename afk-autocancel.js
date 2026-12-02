var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* ============================================================================
 * afk-autocancel.js — 相消術卷軸自動解控（Ping 11-12 15:05）
 *
 *   被暈眩、冰凍、石化、麻痺、沉睡其中一種控住時，身上有相消術卷軸就自動用 1 張：
 *   清除自己身上所有負面狀態，之後 3 秒免疫負面狀態。30 秒一次（遊戲時間）。只解自己，不解傭兵。
 *   外掛面板「玩法選項」可以關（想把卷軸留著打暗夢星迴的聖結界時）。
 *   卷軸原本的用途（暗夢星迴的聖結界、次元裂縫的光蝕、裂縫副本）不受影響。
 * ========================================================================== */
(function () {
  'use strict';var __pi=__P.e(11568);try{
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'autocancel', name: '相消術卷軸自動解控', group: '玩法選項',
    desc: '被暈眩、冰凍、石化、麻痺、沉睡控住時，自動用 1 張相消術卷軸：清除自己的負面狀態、3 秒內免疫（30 秒一次）' });
  if (typeof DB === 'undefined' || !DB.items) return;
  var ID = 'afk_cancel_scroll', CD = 300, IMM = 30;   // tick（0.1 秒）
  var HARD = ['stun', 'freeze', 'stone', 'paralyze', 'sleep'];
  var DEBUFF = ['stun', 'freeze', 'stone', 'paralyze', 'sleep', 'silence', 'magicseal', 'poison', 'venom', 'deadlyPoison', 'poisonDmg', 'poisonTick', 'poisonStacks',
    'burn', 'burnDmg', 'burnTick', 'burnStacks', 'scald', 'scaldDmg', 'scaldTick', 'evilAura', 'weaken', 'disease', 'blind', 'potionFrost', 'foulWater', 'slow', 'slowAtk',
    'bind', 'bleed', 'bleedDmg', 'bleedTick', 'bleedStacks', 'curse', 'fear', 'confuse', 'mrDown', 'acDown'];
  var on = function () {var __pi=__P.e(11559);try{ return !T || T.enabled('autocancel'); }finally{__P.x(__pi)}};
  var P = function () {var __pi=__P.e(11560);try{ return (typeof player !== 'undefined' && player && player.cls) ? player : null; }finally{__P.x(__pi)}};
  var tk = function () {var __pi=__P.e(11561);try{ return (typeof state !== 'undefined' && state && Number(state.ticks)) || 0; }finally{__P.x(__pi)}};
  var have = function () {var __pi=__P.e(11562);try{ try { return typeof questCountId === 'function' ? questCountId(ID) : 0; } catch (e) { return 0; } }finally{__P.x(__pi)}};
  var immune = function (p) {var __pi=__P.e(11563);try{ return !!(p && (p._afkCxImm || 0) > tk()); }finally{__P.x(__pi)}};
  var cleanse = function (p) {var __pi=__P.e(11564);try{
    var st = p.statuses || {};
    DEBUFF.forEach(function (k) { if (st[k] > 0) st[k] = 0; });
    try { if (typeof PLAYER_DEBUFF_NAME !== 'undefined' && PLAYER_DEBUFF_NAME) Object.keys(PLAYER_DEBUFF_NAME).forEach(function (k) { if (st[k] > 0) st[k] = 0; }); } catch (e) {}
  }finally{__P.x(__pi)}};
  var check = function () {var __pi=__P.e(11565);try{
    var p = P(); if (!p || p.dead || !on()) return;
    var st = p.statuses || {};
    if (!HARD.some(function (k) { return st[k] > 0; })) return;
    var t = tk(), cd = Number(p._afkCxCd) || 0;
    if (cd > t + CD) cd = 0;   // 讀檔後 tick 歸零：舊的冷卻作廢
    if (cd > t || have() < 1) return;
    try { questConsumeId(ID, 1); } catch (e) { return; }
    cleanse(p); p._afkCxImm = t + IMM; p._afkCxCd = t + CD;
    try { if (typeof logSys === 'function' && !(state && state.ff)) logSys('<span style="color:#86efac">你撕開一張相消術卷軸，身上的負面狀態全部消散了（3 秒內免疫；剩 ' + have() + ' 張）。</span>'); } catch (e) {}
    try { if (typeof updateUI === 'function' && !(state && state.ff)) updateUI(); } catch (e) {}
  }finally{__P.x(__pi)}};
  if (typeof W.tick === 'function') {
    var oTick = W.tick;
    W.tick = function () {var __pi=__P.e(11566);try{ var r = oTick.apply(this, arguments); try { check(); if (immune(P())) cleanse(P()); } catch (e) { console.warn('[AFK-autocancel]', e); } return r; }finally{__P.x(__pi)}};
    try { (0, eval)('tick = window.tick'); } catch (e) {}
  }
  if (typeof W.playerStatusResisted === 'function') {
    var oRes = W.playerStatusResisted;
    W.playerStatusResisted = function () {var __pi=__P.e(11567);try{ if (immune(P())) return true; return oRes.apply(this, arguments); }finally{__P.x(__pi)}};
    try { (0, eval)('playerStatusResisted = window.playerStatusResisted'); } catch (e) {}
  }
  // 說明文字：物品視窗、哈瑪大師的清單讀 DB.items 的 d
  var d = DB.items[ID];
  if (d && !/控住時/.test(d.d || '')) d.d = (d.d || '') + '另外，被暈眩、冰凍、石化、麻痺、沉睡控住時也會自動用 1 張：清除自己身上所有負面狀態，3 秒內免疫（30 秒一次；外掛面板「玩法選項」可以關）。';
  W.__afkAutoCancel = { check: check, CD: CD, IMM: IMM, HARD: HARD };
}finally{__P.x(__pi)}})();
