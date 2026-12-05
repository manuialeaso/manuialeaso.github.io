/* afk-acorder.js — 旅人後台的「解封令」與「複本處理」（Ping 12-06 01:43）
 *
 *   ‧遊戲每 10 分鐘（讀取後 30 秒先一次）向旅人伺服器回報目前角色看得到的封印道具與複本清單，順便取回管理者下的指令。
 *     只在已經有旅人身分時才連線（不會為了這個新建身分）；清單沒變就不重送（最多 6 小時補送一次）。
 *   ‧指令：
 *       unseal：解除封印。all＝全部；uids＝只解勾選的；dup＝連同複本一起解（複本換新編號，之後不會再被當成複製品）。
 *               解過的道具蓋管理員印記，之後強化、進化也不會再封。
 *       dup   ：複本處理。keep1＝每組只留一件、其餘刪除；legit＝全部保留，多出來的換新編號並標記合法。
 *   ‧範圍：目前角色（身上、背包、自己帶的傭兵）、倉庫、寵物裝備、密奧卡。別的存檔位的角色在讀取那隻角色時才會執行。
 *     每隻角色每道指令只執行一次（記在存檔 p.afkAcOrd），執行結果回報伺服器。
 * ========================================================================== */
(function (W) {
  'use strict';
  var ITEMS_MAX = 300, POLL_MS = 10 * 60 * 1000, RESEND_MS = 6 * 3600 * 1000;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var HB = function () { return W.AFK_HEARTBEAT || null; };
  var ident = function () { try { var o = JSON.parse(localStorage.getItem('afk_hb_id') || 'null'); return o && o.uid && o.token ? o : null; } catch (e) { return null; } };
  var api = function () { var h = HB(); try { return h && h.api ? h.api() : ''; } catch (e) { return ''; } };
  var sys = function (h) { try { if (typeof logSys === 'function') logSys(h); } catch (e) {} };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var fnv = function (s) { var h = 0x811c9dc5; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); };
  var newUid = function () { try { if (typeof uid === 'function') return uid(); } catch (e) {} return Math.random().toString(36).slice(2, 11); };
  var cidOf = function (p) { var s = String(p.enSeed != null ? p.enSeed : ('slot-' + (typeof currentSlot !== 'undefined' ? currentSlot : 0))) + ':' + p.cls; return s.length <= 40 ? s : fnv(s); };
  var nameOf = function (it) {
    var d = typeof DB !== 'undefined' && DB.items[it.id]; var n = d ? d.n : String(it.id);
    if (Number(it.dimEn) > 0) n += ' +' + it.dimEn; else if (Number(it.en) > 0) n += ' +' + it.en;
    return String(n).slice(0, 40);
  };
  var isS = function (id) { try { return !!(W.__afkAcIsS && W.__afkAcIsS(id)); } catch (e) { return false; } };
  var sealedOf = function (it) {
    try { var d = DB.items[it.id]; return !!(W.LineageItemAudit && W.LineageItemAudit.item(it, d).sealed); } catch (e) { return false; }
  };

  // 目前看得到的道具：[{it, w, own, del(), slotAlly}]；own＝這隻角色可以改（自己帶著的傭兵存在別的存檔位就不算）
  function scope(p) {
    var out = [], wh = null, pets = null;
    var add = function (it, w, del, own) { if (it && typeof it === 'object' && it.id != null) out.push({ it: it, w: w, del: del, own: own }); };
    (p.inv || []).forEach(function (it) { add(it, '背包', function () { var i = p.inv.indexOf(it); if (i >= 0) p.inv.splice(i, 1); }, true); });
    Object.keys(p.eq || {}).forEach(function (k) { var it = p.eq[k]; add(it, '身上', function () { if (p.eq[k] === it) p.eq[k] = null; }, true); });
    (p.allies || []).forEach(function (a, ai) {
      if (!a || !a.eq) return; var own = a._slot == null;
      Object.keys(a.eq).forEach(function (k) { var it = a.eq[k]; add(it, '傭兵' + (a.name ? '「' + String(a.name).slice(0, 8) + '」' : (ai + 1)), function () { if (a.eq[k] === it) a.eq[k] = null; }, own); });
    });
    try { wh = typeof loadWarehouse === 'function' ? loadWarehouse() : null; } catch (e) { wh = null; }
    if (wh && Array.isArray(wh.items)) wh.items.forEach(function (it) { add(it, '倉庫', function () { var i = wh.items.indexOf(it); if (i >= 0) wh.items.splice(i, 1); }, true); });
    try { pets = typeof petRoster === 'function' ? petRoster() : null; } catch (e) { pets = null; }
    (Array.isArray(pets) ? pets : []).forEach(function (pt) { if (pt && pt.eq) Object.keys(pt.eq).forEach(function (k) { var it = pt.eq[k]; add(it, '寵物', function () { if (pt.eq[k] === it) pt.eq[k] = null; }, true); }); });
    return { list: out, wh: wh, pets: pets };
  }
  var mioOf = function (p) {
    var out = [];
    [p].concat((p.allies || []).filter(function (a) { return a && a._slot == null; })).forEach(function (ac, ai) {
      var m = ac && ac.afkMio; if (!m || !m.cards) return;
      Object.keys(m.cards).forEach(function (i) {
        if (!(Number(m.cards[i]) >= 6)) return;
        var ok = false; try { ok = W.LineageItemAudit.validStamp(m.acg && m.acg[i]); } catch (e) {}
        out.push({ actor: ac, i: i, u: 'mio:' + ai + ':' + i, sealed: !ok, w: ai ? '傭兵' : '身上' });
      });
    });
    return out;
  };

  // 回報用的清單：封印中或重複的道具
  function report(p) {
    var sc = scope(p), cnt = {}, rows = [];
    sc.list.forEach(function (x) { var u = x.it.uid; if (u != null && u !== '') cnt[u] = (cnt[u] || 0) + 1; });
    sc.list.forEach(function (x) {
      var it = x.it, s = sealedOf(it), d = !!it.afkDup || (it.uid != null && it.uid !== '' && cnt[it.uid] > 1);
      if (!s && !d) return;
      rows.push({ u: String(it.uid == null ? '' : it.uid).slice(0, 40), i: String(it.id).slice(0, 40), n: nameOf(it), w: x.w, s: s ? 1 : 0, d: d ? 1 : 0 });
    });
    mioOf(p).forEach(function (m) { if (m.sealed) rows.push({ u: m.u, i: 'mio', n: '創世密奧卡（第 ' + m.i + ' 格）', w: m.w, s: 1, d: 0 }); });
    return rows.slice(0, ITEMS_MAX);
  }

  // ── 執行指令 ──
  function apply(p, o) {
    var pl = o.payload || {}, sc = scope(p), want = Array.isArray(pl.uids) ? pl.uids.map(String) : null, hit = function (u) { return !want || want.indexOf(String(u)) >= 0; };
    var n = 0, nd = 0, whDirty = false, petDirty = false, seen = {};
    var touch = function (x) { if (x.w === '倉庫') whDirty = true; if (x.w === '寵物') petDirty = true; };
    if (o.kind === 'unseal') {
      sc.list.forEach(function (x) {
        var it = x.it; if (!hit(it.uid) || !isS(it.id)) return;
        var dup = !!it.afkDup;
        if (dup && !pl.dup && !want) return;            // 全部解但不含複本：複本留著
        if (dup && !x.own) return;                      // 別的存檔位的傭兵：等那隻角色讀取時再處理
        if (!sealedOf(it) && !dup) return;
        if (dup) { it.uid = newUid(); nd++; }
        if (W.__afkAcAdminFree && W.__afkAcAdminFree(it)) { n++; touch(x); }
      });
      mioOf(p).forEach(function (m) { if (m.sealed && hit(m.u) && W.__afkAcAdminFreeMio && W.__afkAcAdminFreeMio(m.actor, m.i)) n++; });
    } else if (o.kind === 'dup') {
      var groups = {};
      sc.list.forEach(function (x) { var u = x.it.uid; if (u == null || u === '') return; (groups[u] = groups[u] || []).push(x); });
      sc.list.forEach(function (x) {   // 只有這裡看得到一件、但被標成複本（另一件在別的存檔位）
        var u = x.it.uid; if (u == null || u === '' || !x.it.afkDup || groups[u].length > 1) return;
        if (!hit(u)) return;
        if (pl.mode === 'keep1') { if (x.own) { x.del(); nd++; touch(x); } }
        else { x.it.uid = newUid(); delete x.it.afkDup; delete x.it.afkDupAt; if (isS(x.it.id) && W.__afkAcAdminFree) W.__afkAcAdminFree(x.it); n++; touch(x); }
      });
      Object.keys(groups).forEach(function (u) {
        var g = groups[u]; if (g.length < 2 || !hit(u) || seen[u]) return; seen[u] = 1;
        var rank = function (x) { return (x.it.afkDup ? 10 : 0) + (x.w === '身上' ? 0 : /^傭兵/.test(x.w) ? 1 : x.w === '寵物' ? 2 : x.w === '背包' ? 3 : 4); };
        var keep = g.slice().sort(function (a, b) { return rank(a) - rank(b); })[0];   // 留正本；都一樣就留穿在身上的
        g.forEach(function (x) {
          if (x === keep) { if (x.it.afkDup) { delete x.it.afkDup; delete x.it.afkDupAt; touch(x); } return; }
          if (pl.mode === 'keep1') { if (x.own) { x.del(); nd++; touch(x); } }
          else { x.it.uid = newUid(); delete x.it.afkDup; delete x.it.afkDupAt; if (isS(x.it.id) && W.__afkAcAdminFree) W.__afkAcAdminFree(x.it); n++; touch(x); }
        });
      });
    } else return null;
    if (whDirty && sc.wh) { try { if (typeof saveWarehouse === 'function') saveWarehouse(sc.wh); } catch (e) {} }
    if (petDirty) { try { (0, eval)('_petRosterDirty = true'); if (typeof petRosterSave === 'function') petRosterSave(); } catch (e) {} }
    try { if (typeof calcStats === 'function') calcStats(); if (typeof updateUI === 'function') updateUI(); } catch (e) {}
    var txt = o.kind === 'unseal' ? '解除封印 ' + n + ' 件' + (nd ? '（其中複本 ' + nd + ' 件換新編號）' : '')
      : pl.mode === 'keep1' ? '刪除複本 ' + nd + ' 件' : '標記合法 ' + n + ' 件';
    return { n: n + nd, txt: txt };
  }

  // ── 連線 ──
  var busy = false, lastCid = '';
  function post(path, b) {
    var u = api(), id = ident(); if (!u || !id) return Promise.resolve(null);
    return fetch(u + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(Object.assign({ uid: id.uid, token: id.token }, b)) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok) throw Object.assign(new Error(d.error || r.status), { status: r.status }); return d; }); });
  }
  function poll() {
    var p = P(); if (busy || !p || p.classicMode || !ident() || !api()) return Promise.resolve();
    busy = true;
    var cid = cidOf(p), rows = report(p), js = JSON.stringify(rows), h = fnv(js), hk = 'afk_acs_h', last = null;
    try { last = JSON.parse(localStorage.getItem(hk) || 'null'); } catch (e) {}
    var send = !last || last.c !== cid || last.h !== h || Date.now() - (last.t || 0) > RESEND_MS;
    var b = { cid: cid, name: String(p.name || '').slice(0, 20), cls: p.cls, lv: Math.floor(Number(p.lv) || 0) };
    if (send) { b.items = rows; b.hash = h; }
    return post('/ac/sync', b).then(function (d) {
      if (!d) return;
      if (send) try { localStorage.setItem(hk, JSON.stringify({ c: cid, h: h, t: Date.now() })); } catch (e) {}
      var q = P(); if (q !== p) return;
      var done = Array.isArray(p.afkAcOrd) ? p.afkAcOrd : (p.afkAcOrd = []);
      var todo = (d.orders || []).filter(function (o) { return o && o.id && done.indexOf(o.id) < 0; });
      var chain = Promise.resolve(), any = false;
      todo.forEach(function (o) {
        var r = null; try { r = apply(p, o); } catch (e) { r = { n: 0, txt: '執行失敗：' + (e && e.message || e) }; }
        if (!r) return;
        any = true; done.push(o.id); if (done.length > 50) done.splice(0, done.length - 50);
        sys('<span class="text-emerald-300 font-bold">🛡️ 管理員指令：' + esc(r.txt) + '。</span>');
        chain = chain.then(function () { return post('/ac/report', { id: o.id, cid: cid, name: b.name, n: r.n, detail: r.txt }).catch(function () {}); });
      });
      if (any) { try { if (typeof saveGame === 'function') saveGame(); } catch (e) {} try { localStorage.removeItem(hk); } catch (e) {} }
      return chain;
    }).catch(function () {}).then(function () { busy = false; });
  }
  W.__afkAcOrder = { poll: poll, report: function () { var p = P(); return p ? report(p) : []; }, apply: function (o) { var p = P(); return p ? apply(p, o) : null; } };
  setTimeout(function () { var p = P(); if (p) { lastCid = cidOf(p); lastAt = Date.now(); } poll(); }, 30000);
  var lastAt = 0;
  setInterval(function () { var p = P(), c = p ? cidOf(p) : ''; if (!c) return; if (c !== lastCid || Date.now() - lastAt >= POLL_MS) { lastCid = c; lastAt = Date.now(); poll(); } }, 60000);
})(window);
