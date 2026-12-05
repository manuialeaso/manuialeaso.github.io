/* ============================================================================
 * afk-droplog-guard.js — 被擋下的掉落不寫進系統日誌（Ping 2026-12-05：扭亂時空日誌寫掉了靈魂石，背包卻沒有）
 *
 *   有些地圖或模式會在打倒怪物時把東西擋掉（扭亂時空、蘑菇秘境、時光屋、次元裂縫、經典模式……），
 *   但寫日誌的程式不一定知道東西被擋了，結果日誌寫「掉了」、背包卻沒有。
 *   做法：打倒怪物的那一下，系統訊息先暫存；這一下裡有哪些道具沒有真的進背包，記下名字；
 *   這一下結束時才把訊息印出來，提到被擋道具的掉落訊息（掉、獲得、得到、留下、拿到）就不印。
 *   要包在最外層：載入完成後才掛，之後每 3 秒檢查一次，被別的程式包到外面去就再包一層。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window;
  var depth = 0, buf = null, blocked = null;
  var DROP = /掉|獲得|得到|留下|拿到|撿到|給你/;
  var rebind = function (n) { try { (0, eval)(n + ' = window.' + n); } catch (e) {} };
  var wrapLog = function () {
    var o = W.logSys; if (typeof o !== 'function' || o.__dlg) return;
    var f = function () { if (depth > 0 && buf) { buf.push([this, arguments, o]); return; } return o.apply(this, arguments); };
    f.__dlg = 1; Object.keys(o).forEach(function (k) { if (!(k in f)) f[k] = o[k]; }); W.logSys = f; rebind('logSys');
  };
  var wrapGain = function () {
    var o = W.gainItem; if (typeof o !== 'function' || o.__dlg) return;
    var f = function (id) {
      var r = o.apply(this, arguments);
      try { if (depth > 0 && blocked && !r && typeof id === 'string' && DB.items[id] && DB.items[id].n) blocked[DB.items[id].n] = 1; } catch (e) {}
      return r;
    };
    f.__dlg = 1; Object.keys(o).forEach(function (k) { if (!(k in f)) f[k] = o[k]; }); W.gainItem = f; rebind('gainItem');
  };
  var flush = function (list, bl) {
    var names = Object.keys(bl).filter(function (n) { return n.length >= 2; });
    list.forEach(function (e) {
      try {
        if (names.length) { var t = String(e[1][0] == null ? '' : e[1][0]); if (DROP.test(t) && names.some(function (n) { return t.indexOf(n) >= 0; })) { if (W.__afkDropLogTap) try { W.__afkDropLogTap(t, false); } catch (x3) {} return; } }
        if (W.__afkDropLogTap) try { W.__afkDropLogTap(e[1][0], true); } catch (x2) {}   // 測試用
        e[2].apply(e[0], e[1]);
      } catch (x) {}
    });
  };
  var wrapKill = function () {
    var o = W.killMob; if (typeof o !== 'function' || o.__dlg) return;
    var f = function () {
      if (depth > 0) return o.apply(this, arguments);
      depth = 1; buf = []; blocked = {};
      try { return o.apply(this, arguments); }
      finally { var l = buf, b = blocked; depth = 0; buf = null; blocked = null; flush(l, b); }
    };
    f.__dlg = 1; Object.keys(o).forEach(function (k) { if (!(k in f)) f[k] = o[k]; }); W.killMob = f; rebind('killMob');
  };
  var all = function () { wrapLog(); wrapGain(); wrapKill(); };
  var start = function () { setTimeout(all, 500); setInterval(all, 3000); };
  if (document.readyState === 'complete') start(); else W.addEventListener('load', start);
})();
