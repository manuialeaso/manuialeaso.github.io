var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* afk-reloadguard.js — 同一個角色讀回自己的舊存檔（Ping 11-11 21:37 定案：1 選 C、2 次數單純記錄、3 只限同一個角色）
 *   ‧讀回的規則在 merged/save-gate.js（reloadWhy）與 merged/integrity-core.js（plan kind 'reload'）。
 *   ‧這裡只做帳本：每個角色「存進倉庫的次數」與「讀回舊存檔的次數」。
 *     存進倉庫（物品或金幣變多）時，角色身上的 afkWhPut +1，帳本也記一樣的數字；
 *     讀回時如果舊存檔的 afkWhPut 比帳本小＝那份存檔之後有存過倉庫 → 不准讀回（防倉庫裡的東西變成兩份）。
 *   ‧帳本只記在這個瀏覽器（localStorage lineage_reload_ledger_v1）；完整資料備份還原時會跟著一起回到備份的樣子。
 *   ‧不顯示給玩家（隱藏規則只寫 formulas）。
 */
(function () {
  'use strict';var __pi=__P.e(16871);try{
  var W = window, KEY = 'lineage_reload_ledger_v1';
  var P = function () {var __pi=__P.e(16857);try{ return (typeof player !== 'undefined' && player && player.cls) ? player : null; }finally{__P.x(__pi)}};
  var idOf = function (p) {var __pi=__P.e(16858);try{ try { var IC = W.LineageIntegrityCore; if (IC) { var q = Object.assign({}, p); q.enSeed = IC.seed(p); return IC.identity(q); } } catch (e) {} return String(p && (p.enSeed || ((p.name || '') + '|' + p.cls)) || ''); }finally{__P.x(__pi)}};
  var load = function () {var __pi=__P.e(16859);try{ try { var d = JSON.parse(localStorage.getItem(KEY) || '{}'); return d && typeof d === 'object' ? d : {}; } catch (e) { return {}; } }finally{__P.x(__pi)}};
  var save = function (d) {var __pi=__P.e(16860);try{ try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }finally{__P.x(__pi)}};
  var rec = function (d, p) {var __pi=__P.e(16861);try{ var id = idOf(p); var r = d[id]; if (!r || typeof r !== 'object') r = d[id] = { wh: 0, n: 0 }; return r; }finally{__P.x(__pi)}};
  var api = W.__afkReloadLedger = {
    KEY: KEY,
    wh: function (p) {var __pi=__P.e(16862);try{ return Number(rec(load(), p).wh) || 0; }finally{__P.x(__pi)}},
    count: function (p) {var __pi=__P.e(16863);try{ return Number(rec(load(), p).n) || 0; }finally{__P.x(__pi)}},
    bump: function (p) {var __pi=__P.e(16864);try{ var d = load(), r = rec(d, p); r.n = (Number(r.n) || 0) + 1; r.at = Date.now(); save(d); return r.n; }finally{__P.x(__pi)}},
    noteDeposit: function (p) {var __pi=__P.e(16865);try{ p = p || P(); if (!p) return; p.afkWhPut = (Number(p.afkWhPut) || 0) + 1; var d = load(), r = rec(d, p); r.wh = Math.max(Number(r.wh) || 0, p.afkWhPut); save(d); }finally{__P.x(__pi)}}
  };
  // 存進倉庫：跟目前存著的倉庫比，物品（同 uid 數量變多或新出現）或金幣變多就算一次
  var readWh = function () {var __pi=__P.e(16866);try{ try { var k = whKey(); var s = typeof _lzGet === 'function' ? _lzGet(k) : localStorage.getItem(k); if (!s) return { items: [], gold: 0 }; var w = JSON.parse(s); return { items: w.items || [], gold: Number(w.gold) || 0 }; } catch (e) { return null; } }finally{__P.x(__pi)}};
  var grew = function (old, w) {var __pi=__P.e(16869);try{
    if (!old || !w) return false;
    if ((Number(w.gold) || 0) > old.gold) return true;
    var m = {}; old.items.forEach(function (it) {var __pi=__P.e(16867);try{ if (it && it.uid != null) m[it.uid] = Number(it.cnt) || 1; }finally{__P.x(__pi)}});
    return (w.items || []).some(function (it) {var __pi=__P.e(16868);try{ return it && (m[it.uid] == null || (Number(it.cnt) || 1) > m[it.uid]); }finally{__P.x(__pi)}});
  }finally{__P.x(__pi)}};
  if (typeof W.saveWarehouse === 'function') {
    var oSave = W.saveWarehouse;
    W.saveWarehouse = function (w) {var __pi=__P.e(16870);try{
      var p = P(), old = p ? readWh() : null;
      var r = oSave.apply(this, arguments);
      try { if (r !== false && p && grew(old, w)) api.noteDeposit(p); } catch (e) {}
      return r;
    }finally{__P.x(__pi)}};
    try { (0, eval)('saveWarehouse = window.saveWarehouse'); } catch (e) {}
  }
}finally{__P.x(__pi)}})();
