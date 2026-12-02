var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* ============================================================================
 * afk-autotaunt.js — 「自動嗆聲」設定（玩家 2026-11-03 21:57）
 *
 * 核心 logTrollEncounterTrashTalk（js/03）：野外出現玩家 NPC 時，你的角色會自動在世界頻道嗆對方一句、對方回嗆一句。
 * 設定分頁（回選角／NPC AI 對話那一列）多一個勾選「自動嗆聲」：預設勾著＝原本的行為；取消勾選＝不再自動嗆聲
 *   （玩家 NPC 照常出現、照常打，只是世界頻道不會多那兩句）。
 * 只是介面偏好，存在這台電腦（localStorage afk_auto_taunt：'0'＝關），不進存檔。不改核心檔，包核心函式。
 * ========================================================================== */
(function () {
  'use strict';var __pi=__P.e(3566);try{
  var W = window, KEY = 'afk_auto_taunt';
  var on = function () {var __pi=__P.e(3560);try{ try { return localStorage.getItem(KEY) !== '0'; } catch (e) { return true; } }finally{__P.x(__pi)}};
  var set = function (v) {var __pi=__P.e(3561);try{ try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) {} }finally{__P.x(__pi)}};
  if (typeof W.logTrollEncounterTrashTalk === 'function') {
    var o = W.logTrollEncounterTrashTalk;
    W.logTrollEncounterTrashTalk = function () {var __pi=__P.e(3562);try{ if (!on()) return; return o.apply(this, arguments); }finally{__P.x(__pi)}};
    try { (0, eval)('logTrollEncounterTrashTalk = window.logTrollEncounterTrashTalk'); } catch (e) {}
  } else { try { console.warn('[AFK-autotaunt] 找不到 logTrollEncounterTrashTalk，未啟用'); } catch (e) {} }

  var inject = function () {var __pi=__P.e(3563);try{
    var anchor = document.getElementById('npc-language-setting');
    if (!anchor || !anchor.parentNode) return false;
    if (document.getElementById('afk-auto-taunt')) return true;
    var lab = document.createElement('label');
    lab.id = 'afk-auto-taunt';
    lab.className = 'btn min-w-32 py-1 px-3 text-sm font-bold bg-slate-700 hover:bg-slate-600 border-slate-500 text-rose-100 cursor-pointer flex items-center justify-center gap-2';
    lab.title = '遇到玩家時，自動在世界頻道嗆對方一句';
    lab.innerHTML = '<input type="checkbox" class="w-4 h-4"><span>自動嗆聲</span>';
    var cb = lab.querySelector('input');
    cb.checked = on();
    cb.addEventListener('change', function () { set(cb.checked); });
    anchor.parentNode.insertBefore(lab, anchor.nextSibling);
    return true;
  }finally{__P.x(__pi)}};
  var tries = 0;
  (function retry() {var __pi=__P.e(3564);try{ if (inject()) return; if (++tries < 40) setTimeout(retry, 500); }finally{__P.x(__pi)}})();
  W.__afkAutoTaunt = { on: on, set: function (v) {var __pi=__P.e(3565);try{ set(!!v); var el = document.querySelector('#afk-auto-taunt input'); if (el) el.checked = !!v; }finally{__P.x(__pi)}} };
}finally{__P.x(__pi)}})();
