var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* ============================================================================
 * afk-blooddia.js — 潘朵拉黑市「血龍鑽兌換」分頁（玩家 2026-11-03；外掛開關 blooddia，預設開；經典模式看不到）
 *
 *   龍之鑽石 50 顆 → 血龍鑽 1 顆，沒有每日上限；只能單向兌換。
 *   黑市面板上方多一排分頁：「商品」（原本的黑市）／「血龍鑽兌換」。
 *   兌換頁：輸入要換幾顆（或按 ×1／×10／×100／最多），按「兌換」後再按一次「確定」才扣龍鑽。
 *   血龍鑽：背包道具 afk_blood_dia（不能賣、不能標廢品），玩家說之後給拍賣場用；目前程式裡沒有拍賣場，所以還沒有用途。
 *   API：W.__afkBloodDia = { ID, RATE, max(), exchange(n), have() }
 * ========================================================================== */
(function () {
  'use strict';var __pi=__P.e(12602);try{
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'blooddia', name: '血龍鑽兌換（潘朵拉黑市）', group: '遊戲內容', def: true,
    desc: '潘朵拉黑市多一個分頁：龍之鑽石 50 顆換 1 顆血龍鑽，沒有每日上限' });
  if (typeof DB === 'undefined' || !DB.items) return;
  var ID = 'afk_blood_dia', RATE = 50;
  if (!DB.items[ID]) DB.items[ID] = { n: '血龍鑽', type: 'etc', req: 'all', p: 0, gachaWeight: 0, noSell: true, noJunk: true, c: 'text-rose-400',
    img: (DB.items.diamond && DB.items.diamond.img) || 'assets/icons/items/龍之鑽石.png',
    d: '浸過龍血的龍之鑽石。在潘朵拉黑市用龍之鑽石 50 顆換 1 顆。所有角色共用一份，數量顯示在潘朵拉黑市上方。' };
  var on = function () { return !T || T.enabled('blooddia'); };
  var P = function () {var __pi=__P.e(12579);try{ return (typeof player !== 'undefined' && player && player.cls) ? player : null; }finally{__P.x(__pi)}};
  var act = function () {var __pi=__P.e(12580);try{ var p = P(); return on() && !!p && !p.classicMode; }finally{__P.x(__pi)}};
  var esc = function (x) {var __pi=__P.e(12582);try{ return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) {var __pi=__P.e(12581);try{ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }finally{__P.x(__pi)}}); }finally{__P.x(__pi)}};
  var fmt = function (n) {var __pi=__P.e(12583);try{ return Number(n || 0).toLocaleString(); }finally{__P.x(__pi)}};
  var dia = function () {var __pi=__P.e(12584);try{ try { return Math.max(0, Math.floor(Number(W.pandoraGetSharedDiamonds()) || 0)); } catch (e) { return 0; } }finally{__P.x(__pi)}};
  var have = function () {var __pi=__P.e(12585);try{ var p = P(); return p ? (p.inv || []).filter(function (i) { return i && i.id === ID; }).reduce(function (n, i) { return n + (Number(i.cnt) || 1); }, 0) : 0; }finally{__P.x(__pi)}};
  var max = function () { return Math.floor(dia() / RATE); };
  var exchange = function (n) {var __pi=__P.e(12586);try{
    n = Math.floor(Number(n));
    if (!act()) return { ok: false, msg: '目前不能兌換。' };
    if (!(n > 0)) return { ok: false, msg: '請輸入要換幾顆。' };
    var cost = n * RATE;
    if (dia() < cost) return { ok: false, msg: '龍之鑽石不夠：換 ' + fmt(n) + ' 顆要 ' + fmt(cost) + ' 顆，你有 ' + fmt(dia()) + ' 顆。' };
    var r = null; try { r = W.pandoraAdjustSharedDiamonds(-cost) || {}; } catch (e) { r = {}; }
    if (!r.ok) return { ok: false, msg: '龍之鑽石帳戶暫時無法寫入，沒有兌換。' };
    gainItem(ID, n, true, true);
    try { logSys('<span class="text-rose-300 font-bold">用龍之鑽石 ' + fmt(cost) + ' 顆換到血龍鑽 ' + fmt(n) + ' 顆。</span>'); } catch (e) {}
    try { if (typeof renderTabs === 'function') renderTabs(); if (typeof updateUI === 'function') updateUI(); if (typeof saveGame === 'function') saveGame(); } catch (e) {}
    return { ok: true, n: n, cost: cost };
  }finally{__P.x(__pi)}};
  W.__afkBloodDia = { ID: ID, RATE: RATE, max: max, exchange: exchange, have: have, ui: null };

  // ── 黑市分頁 ──
  var ui = { page: 'market', amt: 1, ask: false, msg: '', err: '' }; W.__afkBloodDia.ui = ui;
  var css = function () {var __pi=__P.e(12587);try{
    if (document.getElementById('afk-blooddia-css')) return;
    var s = document.createElement('style'); s.id = 'afk-blooddia-css';
    s.textContent = '.afk-bd-tabs{display:flex;gap:6px;justify-content:center;margin:4px 0 6px;flex-shrink:0}'
      + '.afk-bd-tabs button{padding:6px 14px;border-radius:6px;border:1px solid #6b21a8;background:#1e1b2e;color:#d8b4fe;font-weight:700;font-size:14px}'
      + '.afk-bd-tabs button[aria-pressed="true"]{background:#7e22ce;color:#fff;border-color:#c084fc}'
      + '.afk-bd{padding:10px;color:#e2e8f0;font-size:14px;max-width:560px;margin:0 auto;width:100%}'
      + '.afk-bd .row{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:8px 0}'
      + '.afk-bd input{width:120px;background:#0f172a;color:#fde68a;border:1px solid #475569;border-radius:6px;padding:6px 8px;font-size:15px}'
      + '.afk-bd button{padding:6px 12px;border-radius:6px;border:1px solid #9f1239;background:#4c0519;color:#fecdd3;font-weight:700;font-size:13px}'
      + '.afk-bd button.go{background:#be123c;color:#fff;border-color:#fb7185}.afk-bd button[disabled]{opacity:.45;cursor:not-allowed}'
      + '.afk-bd .err{color:#fca5a5;min-height:1.2em}.afk-bd .ok{color:#86efac;min-height:1.2em}.afk-bd .sm{color:#94a3b8;font-size:12.5px}';
    document.head.appendChild(s);
  }finally{__P.x(__pi)}};
  var amount = function () {var __pi=__P.e(12588);try{ var n = Math.floor(Number(ui.amt)); return n > 0 ? n : 0; }finally{__P.x(__pi)}};
  var pageHtml = function () {var __pi=__P.e(12590);try{
    var n = amount(), cost = n * RATE, mx = max(), ok = n > 0 && n <= mx;
    var h = '<div class="afk-bd" id="afk-bd-page">'
      + '<div class="font-bold text-rose-300" style="font-size:16px">血龍鑽兌換</div>'
      + '<div class="sm">龍之鑽石 ' + RATE + ' 顆換 1 顆血龍鑽，沒有每日上限；換了不能換回。</div>'
      + '<div class="row">龍之鑽石 <b class="text-yellow-300">' + fmt(dia()) + '</b>　血龍鑽 <b class="text-rose-300" id="afk-bd-have">' + fmt(have()) + '</b>　最多可換 <b>' + fmt(mx) + '</b> 顆</div>'
      + '<div class="row"><label>換 <input id="afk-bd-amt" type="number" min="1" step="1" inputmode="numeric" aria-label="要換幾顆血龍鑽" value="' + esc(ui.amt) + '"> 顆</label>'
      + [1, 10, 100].map(function (k) {var __pi=__P.e(12589);try{ return '<button type="button" data-bd="set:' + k + '">×' + k + '</button>'; }finally{__P.x(__pi)}}).join('')
      + '<button type="button" data-bd="set:max"' + (mx > 0 ? '' : ' disabled') + '>最多</button></div>'
      + '<div class="row">需要龍之鑽石 <b class="' + (ok || !n ? 'text-yellow-300' : 'text-red-400') + '" id="afk-bd-cost">' + fmt(cost) + '</b></div>';
    if (ui.ask && ok) h += '<div class="row"><span class="text-amber-200">確定用龍之鑽石 ' + fmt(cost) + ' 顆換血龍鑽 ' + fmt(n) + ' 顆？</span>'
      + '<button type="button" class="go" data-bd="yes">確定</button><button type="button" data-bd="no">取消</button></div>';
    else h += '<div class="row"><button type="button" class="go" data-bd="ask"' + (ok ? '' : ' disabled') + '>兌換</button></div>';
    h += '<div class="err">' + esc(ui.err) + '</div><div class="ok">' + esc(ui.msg) + '</div></div>';
    return h;
  }finally{__P.x(__pi)}};
  var lastDiv = null;
  var decorate = function (div) {var __pi=__P.e(12599);try{
    if (!div || !act()) return;
    var panel = div.querySelector('.pandora-market-panel'); if (!panel) return;
    css(); lastDiv = div;
    var title = panel.querySelector('.pandora-market-title');
    var tabs = document.createElement('div'); tabs.className = 'afk-bd-tabs'; tabs.setAttribute('role', 'tablist');
    // 其他外掛的分頁（afk-trade 寄賣攤）：W.__afkMarketTabs = [{ id, label, show(), render(box) }]
    var extra = (W.__afkMarketTabs || []).filter(function (x) {var __pi=__P.e(12591);try{ try { return !x.show || x.show(); } catch (e) { return false; } }finally{__P.x(__pi)}});
    if (ui.page !== 'market' && ui.page !== 'blood' && !extra.some(function (x) { return x.id === ui.page; })) ui.page = 'market';
    tabs.innerHTML = '<button type="button" role="tab" data-bdtab="market" aria-pressed="' + (ui.page === 'market') + '">商品</button>'
      + '<button type="button" role="tab" data-bdtab="blood" aria-pressed="' + (ui.page === 'blood') + '">血龍鑽兌換</button>'
      + extra.map(function (x) {var __pi=__P.e(12592);try{ return '<button type="button" role="tab" data-bdtab="' + esc(x.id) + '" aria-pressed="' + (ui.page === x.id) + '">' + esc(x.label) + '</button>'; }finally{__P.x(__pi)}}).join('');
    if (title && title.nextSibling) panel.insertBefore(tabs, title.nextSibling); else panel.insertBefore(tabs, panel.firstChild);
    if (ui.page === 'blood') {
      Array.prototype.forEach.call(panel.children, function (c) {var __pi=__P.e(12593);try{ if (c !== title && c !== tabs) c.style.display = 'none'; }finally{__P.x(__pi)}});
      var box = document.createElement('div'); box.innerHTML = pageHtml(); panel.appendChild(box.firstChild);
    } else if (ui.page !== 'market') {
      Array.prototype.forEach.call(panel.children, function (c) {var __pi=__P.e(12594);try{ if (c !== title && c !== tabs) c.style.display = 'none'; }finally{__P.x(__pi)}});
      var xb = document.createElement('div'); xb.style.cssText = 'display:flex;flex-direction:column;min-height:0;flex:1;overflow:auto'; panel.appendChild(xb);
      var tab = extra.filter(function (x) { return x.id === ui.page; })[0];
      try { tab.render(xb); } catch (e) { xb.textContent = '分頁載入失敗：' + e.message; console.warn('[AFK-blooddia] 分頁', e); }
      tabs.onclick = function (ev) {var __pi=__P.e(12595);try{ var b = ev.target.closest('[data-bdtab]'); if (!b) return; ui.page = b.getAttribute('data-bdtab'); ui.ask = false; ui.err = ''; ui.msg = ''; rerender(); }finally{__P.x(__pi)}};
      return;
    }
    tabs.onclick = function (ev) {var __pi=__P.e(12596);try{ var b = ev.target.closest('[data-bdtab]'); if (!b) return; ui.page = b.getAttribute('data-bdtab'); ui.ask = false; ui.err = ''; ui.msg = ''; rerender(); }finally{__P.x(__pi)}};
    var pg = panel.querySelector('#afk-bd-page'); if (!pg) return;
    pg.addEventListener('input', function (ev) {var __pi=__P.e(12597);try{
      if (ev.target.id !== 'afk-bd-amt') return;
      ui.amt = ev.target.value; ui.ask = false; ui.err = ''; ui.msg = '';
      var n = amount(), c = pg.querySelector('#afk-bd-cost'), go = pg.querySelector('[data-bd="ask"]');
      if (c) { c.textContent = fmt(n * RATE); c.className = (n > 0 && n <= max()) || !n ? 'text-yellow-300' : 'text-red-400'; }
      if (go) go.disabled = !(n > 0 && n <= max());
    }finally{__P.x(__pi)}});
    pg.addEventListener('click', function (ev) {var __pi=__P.e(12598);try{
      var b = ev.target.closest('[data-bd]'); if (!b || b.disabled) return;
      var a = b.getAttribute('data-bd'); ui.err = ''; ui.msg = '';
      if (a.indexOf('set:') === 0) { var v = a.slice(4); ui.amt = v === 'max' ? max() : Number(v); ui.ask = false; }
      else if (a === 'ask') ui.ask = true;
      else if (a === 'no') ui.ask = false;
      else if (a === 'yes') { var r = exchange(amount()); ui.ask = false; if (r.ok) ui.msg = '換到血龍鑽 ' + fmt(r.n) + ' 顆。'; else ui.err = r.msg; }
      rerender();
    }finally{__P.x(__pi)}});
  }finally{__P.x(__pi)}};
  var rerender = W.__afkBloodDia.rerender = function () {var __pi=__P.e(12600);try{ try { if (lastDiv && typeof W.pandoraRenderMarket === 'function') W.pandoraRenderMarket(lastDiv); } catch (e) { console.warn('[AFK-blooddia]', e); } }finally{__P.x(__pi)}};
  if (typeof W.pandoraRenderMarket === 'function') {
    var oR = W.pandoraRenderMarket;
    W.pandoraRenderMarket = function (div) {var __pi=__P.e(12601);try{ var r = oR.apply(this, arguments); try { decorate(div); } catch (e) { console.warn('[AFK-blooddia] 黑市分頁', e); } return r; }finally{__P.x(__pi)}};
    try { (0, eval)('pandoraRenderMarket = window.pandoraRenderMarket'); } catch (e) {}
  } else console.warn('[AFK-blooddia] 找不到潘朵拉黑市面板，兌換分頁停用');
  console.log('[AFK-blooddia] 已啟用：潘朵拉黑市血龍鑽兌換');
}finally{__P.x(__pi)}})();

/* ============================================================================
 * 帳號貨幣跟著「讀回舊存檔」倒回（Ping 11-23 16:45～17:00 定案）
 *   ‧每個角色的存檔記兩組累計數字：p.afkAcctNet＝這個角色讓帳號的龍之鑽石(d)、血龍鑽(b) 淨增加多少；
 *     p.afkGamNet＝其中屬於遊戲廳（撲克、21 點、天九、百家樂、拉霸…）輸贏的部分。
 *   ‧讀回同一個角色的舊存檔、女神挑戰「回到挑戰前」：(現在 − 舊存檔) 的非賭博淨額從帳號倒回（賺的扣回、花的退還）。
 *     賭博輸贏不倒回。餘額不夠扣 → 扣到 0，不夠的記欠款，之後賺到的先還。
 *   ‧已結算的賭局不能再結算：每一局（龍鑽、血龍鑽的）有編號，結算過的編號記在瀏覽器（afk_gam_done_v1）。
 *   ‧上線前的舊存檔沒有這些數字 → 當成 0（從上線那一刻起算）。完整備份還原、換裝置匯入不套用。
 * ========================================================================== */
(function () {
  'use strict';var __pi=__P.e(12632);try{
  var W = window, DKEY = 'afk_acct_debt_v1', GKEY = 'afk_gam_done_v1', SALT = 'adb:6f1:';
  var P = function () {var __pi=__P.e(12603);try{ return (typeof player !== 'undefined' && player && player.cls) ? player : null; }finally{__P.x(__pi)}};
  var fnv = function (s) {var __pi=__P.e(12604);try{ var h = 0x811c9dc5; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0; } return h.toString(36); }finally{__P.x(__pi)}};
  var num = function (v) {var __pi=__P.e(12605);try{ v = Math.floor(Number(v) || 0); return isFinite(v) ? v : 0; }finally{__P.x(__pi)}};
  var pair = function (p, k) {var __pi=__P.e(12606);try{ var o = p && p[k]; if (!o || typeof o !== 'object') { o = { d: 0, b: 0 }; if (p) p[k] = o; } o.d = num(o.d); o.b = num(o.b); return o; }finally{__P.x(__pi)}};
  var peek = function (p, k) {var __pi=__P.e(12607);try{ var o = p && p[k]; return { d: num(o && o.d), b: num(o && o.b) }; }finally{__P.x(__pi)}};
  // ── 欠款：只增不減的四個累計（欠下的、還掉的）；瀏覽器與每個角色存檔各記一份，取大的 ──
  var dz = function (o) {var __pi=__P.e(12608);try{ o = o || {}; return { bi: Math.max(0, num(o.bi)), bp: Math.max(0, num(o.bp)), di: Math.max(0, num(o.di)), dp: Math.max(0, num(o.dp)) }; }finally{__P.x(__pi)}};
  var dsig = function (o) {var __pi=__P.e(12609);try{ return fnv(SALT + [o.bi, o.bp, o.di, o.dp].join('|')); }finally{__P.x(__pi)}};
  var dRead = function () {var __pi=__P.e(12610);try{ var o = null; try { o = JSON.parse(localStorage.getItem(DKEY) || 'null'); } catch (e) {} if (!o || o.k !== dsig(dz(o))) o = null; return dz(o); }finally{__P.x(__pi)}};
  var dWrite = function (o) {var __pi=__P.e(12611);try{ o = dz(o); o.bp = Math.min(o.bp, o.bi); o.dp = Math.min(o.dp, o.di); var w = { bi: o.bi, bp: o.bp, di: o.di, dp: o.dp }; w.k = dsig(w); try { localStorage.setItem(DKEY, JSON.stringify(w)); } catch (e) {} return o; }finally{__P.x(__pi)}};
  var dMerge = function (p) {var __pi=__P.e(12612);try{ if (!p) return dRead(); var a = dRead(), s = dz(p.afkDebt), m = { bi: Math.max(a.bi, s.bi), bp: Math.max(a.bp, s.bp), di: Math.max(a.di, s.di), dp: Math.max(a.dp, s.dp) }; m = dWrite(m); if (m.bi || m.di) p.afkDebt = { bi: m.bi, bp: m.bp, di: m.di, dp: m.dp }; return m; }finally{__P.x(__pi)}};
  var sys = function (h) {var __pi=__P.e(12613);try{ try { if (typeof logSys === 'function') logSys(h); } catch (e) {} }finally{__P.x(__pi)}};
  // ── 龍之鑽石：包住加減，記到目前角色 ──
  var oAdj = W.pandoraAdjustSharedDiamonds, adjSum = 0, inRepay = false;
  var diaNow = function () {var __pi=__P.e(12614);try{ try { return Math.floor(Number(W.pandoraGetSharedDiamonds()) || 0); } catch (e) { return 0; } }finally{__P.x(__pi)}};
  var repayDia = function (gain) {var __pi=__P.e(12615);try{
    if (inRepay || !(gain > 0) || typeof oAdj !== 'function') return;
    var m = dRead(), owe = m.di - m.dp; if (!(owe > 0)) return;
    var pay = Math.min(owe, gain, diaNow()); if (!(pay > 0)) return;
    inRepay = true; try { var r = oAdj.call(W, -pay); if (r && r.ok) { m.dp += pay; dWrite(m); var p = P(); if (p) p.afkDebt = { bi: m.bi, bp: m.bp, di: m.di, dp: m.dp }; sys('<span class="text-amber-300">償還讀回舊進度的欠款：龍之鑽石 ' + pay.toLocaleString() + ' 顆' + (m.di - m.dp > 0 ? '（還欠 ' + (m.di - m.dp).toLocaleString() + '）' : '（已還清）') + '。</span>'); } } finally { inRepay = false; }
  }finally{__P.x(__pi)}};
  if (typeof oAdj === 'function') {
    W.pandoraAdjustSharedDiamonds = function (delta) {var __pi=__P.e(12616);try{
      var r = oAdj.apply(this, arguments);
      try { var n = Math.trunc(Number(delta) || 0), p = P(); if (r && r.ok && n && !inRepay) { adjSum += n; if (p && !p.classicMode) pair(p, 'afkAcctNet').d += n; if (n > 0) repayDia(n); } } catch (e) {}
      return r;
    }finally{__P.x(__pi)}};
  }
  // 不經過上面那個函式、直接改龍鑽的流程：量前後差
  var measure = function (name) {var __pi=__P.e(12618);try{
    var o = W[name]; if (typeof o !== 'function') return;
    W[name] = function () {var __pi=__P.e(12617);try{
      var b0 = diaNow(), a0 = adjSum, r = o.apply(this, arguments);
      try { var extra = (diaNow() - b0) - (adjSum - a0), p = P(); if (extra && p && !p.classicMode) { pair(p, 'afkAcctNet').d += extra; if (extra > 0) repayDia(extra); } } catch (e) {}
      return r;
    }finally{__P.x(__pi)}};
    try { (0, eval)(name + ' = window.' + name); } catch (e) {}
  }finally{__P.x(__pi)}};
  measure('performWanderingBuyerTrade'); measure('buyPandoraItem');
  // ── 賭局編號 ──
  var gRead = function () {var __pi=__P.e(12619);try{ try { var a = JSON.parse(localStorage.getItem(GKEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }finally{__P.x(__pi)}};
  var gam = {
    id: function () {var __pi=__P.e(12620);try{ return 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }finally{__P.x(__pi)}},
    isDone: function (id) {var __pi=__P.e(12621);try{ return !!id && gRead().indexOf(String(id)) >= 0; }finally{__P.x(__pi)}},
    done: function (id) {var __pi=__P.e(12622);try{ if (!id) return; var a = gRead(); id = String(id); if (a.indexOf(id) < 0) { a.push(id); try { localStorage.setItem(GKEY, JSON.stringify(a.slice(-800))); } catch (e) {} } }finally{__P.x(__pi)}},
    // 遊戲廳的扣款／入帳：cur＝'dia'｜'blood'，n 可正可負
    move: function (cur, n, p) {var __pi=__P.e(12623);try{ p = p || P(); if (!p || p.classicMode) return; var k = cur === 'dia' ? 'd' : cur === 'blood' ? 'b' : ''; if (k) pair(p, 'afkGamNet')[k] += num(n); }finally{__P.x(__pi)}}
  };
  W.__afkGam = gam;
  // ── 讀回舊存檔 ──
  var nonGam = function (p) {var __pi=__P.e(12624);try{ var n = peek(p, 'afkAcctNet'), g = peek(p, 'afkGamNet'); return { d: n.d - g.d, b: n.b - g.b }; }finally{__P.x(__pi)}};
  W.__afkAcctNet = {
    // 血龍鑽鏡像同步時叫：delta＝這個角色讓帳號變動的量；a＝血龍鑽帳戶（可直接改 a.b 還欠款）
    onBlood: function (p, delta, a) {var __pi=__P.e(12625);try{
      if (!p || !delta) return;
      pair(p, 'afkAcctNet').b += num(delta);
      if (delta > 0) { var m = dRead(), owe = m.bi - m.bp; if (owe > 0) { var pay = Math.min(owe, delta, a.b); if (pay > 0) { a.b -= pay; m.bp += pay; dWrite(m); p.afkDebt = { bi: m.bi, bp: m.bp, di: m.di, dp: m.dp }; sys('<span class="text-amber-300">償還讀回舊進度的欠款：血龍鑽 ' + pay.toLocaleString() + ' 顆' + (m.bi - m.bp > 0 ? '（還欠 ' + (m.bi - m.bp).toLocaleString() + '）' : '（已還清）') + '。</span>'); } } }
    }finally{__P.x(__pi)}},
    debt: function () {var __pi=__P.e(12626);try{ var m = dRead(); return { d: m.di - m.dp, b: m.bi - m.bp }; }finally{__P.x(__pi)}},
    mergeDebt: dMerge,
    // cur＝現在這個位置的角色、old＝要讀回的舊存檔角色；回傳實際調整
    onReload: function (cur, old) {var __pi=__P.e(12627);try{
      var out = { d: 0, b: 0, owe: { d: 0, b: 0 } };
      try {
        if (!cur || !old || cur.classicMode) return out;
        var c = nonGam(cur), o = nonGam(old), nb = c.b - o.b, nd = c.d - o.d, m = dRead();
        var BA = W.__afkBloodAcct;
        if (nb && BA && BA.adjust) {
          if (nb > 0) { var tb = -BA.adjust(-nb); out.b = -tb; if (nb - tb > 0) { m.bi += nb - tb; out.owe.b = nb - tb; } }
          else { var back = -nb, oweB = m.bi - m.bp, payB = Math.min(oweB, back); if (payB > 0) { m.bp += payB; back -= payB; } if (back > 0) out.b = BA.adjust(back); }
        }
        if (nd && typeof oAdj === 'function') {
          inRepay = true;
          try {
            if (nd > 0) { var td = Math.min(nd, diaNow()); if (td > 0) { var r1 = oAdj.call(W, -td); if (!(r1 && r1.ok)) td = 0; } out.d = -td; if (nd - td > 0) { m.di += nd - td; out.owe.d = nd - td; } }
            else { var backD = -nd, oweD = m.di - m.dp, payD = Math.min(oweD, backD); if (payD > 0) { m.dp += payD; backD -= payD; } if (backD > 0) { var r2 = oAdj.call(W, backD); if (r2 && r2.ok) out.d = backD; } }
          } finally { inRepay = false; }
        }
        dWrite(m);
        if (out.d || out.b || out.owe.d || out.owe.b) try { sessionStorage.setItem('afk_acct_reload_note', JSON.stringify(out)); } catch (e) {}
      } catch (e) { console.warn('[AFK-acctnet] onReload', e); }
      return out;
    }finally{__P.x(__pi)}}
  };
  // 進角色：欠款紀錄跟存檔對一次；剛讀回舊進度的話說明帳號貨幣怎麼調整
  if (typeof W.loadGame === 'function') {
    var oL = W.loadGame;
    W.loadGame = function () {var __pi=__P.e(12630);try{
      var r = oL.apply(this, arguments);
      try {
        var p = P(); if (p && !p.classicMode) { dMerge(p); pair(p, 'afkAcctNet'); pair(p, 'afkGamNet'); }
        var nt = sessionStorage.getItem('afk_acct_reload_note');
        if (nt && p) {
          sessionStorage.removeItem('afk_acct_reload_note'); var o = JSON.parse(nt), f = function (n) {var __pi=__P.e(12628);try{ return (n > 0 ? '+' : '−') + Math.abs(n).toLocaleString(); }finally{__P.x(__pi)}}, parts = [];
          if (o.b) parts.push('血龍鑽 ' + f(o.b)); if (o.d) parts.push('龍之鑽石 ' + f(o.d));
          var ow = []; if (o.owe && o.owe.b) ow.push('血龍鑽 ' + o.owe.b.toLocaleString()); if (o.owe && o.owe.d) ow.push('龍之鑽石 ' + o.owe.d.toLocaleString());
          setTimeout(function () {var __pi=__P.e(12629);try{ sys('<span class="text-amber-300 font-bold">讀回舊進度：這段期間賺的、花的帳號貨幣一起倒回' + (parts.length ? '（' + parts.join('、') + '）' : '') + (ow.length ? '；餘額不夠的部分記成欠款（' + ow.join('、') + '），之後賺到的會先還。' : '。') + '</span>'); }finally{__P.x(__pi)}}, 3000);
        }
      } catch (e) {}
      return r;
    }finally{__P.x(__pi)}};
    Object.keys(oL).forEach(function (k) {var __pi=__P.e(12631);try{ if (!(k in W.loadGame)) W.loadGame[k] = oL[k]; }finally{__P.x(__pi)}});
    try { (0, eval)('loadGame = window.loadGame'); } catch (e) {}
  }
}finally{__P.x(__pi)}})();

/* ============================================================================
 * 血龍鑽改成帳號共用貨幣（Ping 11-23 15:24）
 *   ‧所有角色共用一份數字（存瀏覽器 afk_blood_acct_v1，加簽章），跟龍之鑽石一樣。
 *   ‧搬家：每個角色第一次讀進來時，背包裡的血龍鑽加進共用帳戶（同一個存檔位＋角色名只搬一次，讀舊存檔不會重複加）；
 *          倉庫裡的血龍鑽在第一次啟動時整批搬進去、從倉庫拿掉。
 *   ‧做法（不改各系統的扣款程式）：背包裡留一疊「鏡像」，數量永遠等於共用帳戶；
 *     各系統照舊從背包扣、用 gainItem 給，鏡像的增減會同步寫回共用帳戶（每 0.5 秒、存檔前、換角色前都會同步）。
 *     鏡像不顯示在背包，黑市上方跟龍之鑽石一起顯示數量。經典模式不受影響。
 * ========================================================================== */
(function () {
  'use strict';var __pi=__P.e(12664);try{
  var W = window, ID = 'afk_blood_dia', KEY = 'afk_blood_acct_v1', SALT = 'bda:4k2:';
  if (typeof DB === 'undefined' || !DB.items || !DB.items[ID]) return;
  var P = function () {var __pi=__P.e(12633);try{ return (typeof player !== 'undefined' && player && player.cls) ? player : null; }finally{__P.x(__pi)}};
  var ok = function (p) { return !!p && !p.classicMode; };
  var fnv = function (s) {var __pi=__P.e(12634);try{ var h = 0x811c9dc5; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0; } return h.toString(36); }finally{__P.x(__pi)}};
  var sig = function (a) {var __pi=__P.e(12635);try{ return fnv(SALT + a.b + '|' + (a.wh ? 1 : 0) + '|' + Object.keys(a.mig || {}).sort().join(',')); }finally{__P.x(__pi)}};
  var read = function () {var __pi=__P.e(12636);try{ var a = null; try { a = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {} if (!a || typeof a !== 'object') a = { b: 0, wh: 0, mig: {} }; a.b = Math.max(0, Math.floor(Number(a.b) || 0)); if (!a.mig || typeof a.mig !== 'object') a.mig = {}; a.bad = !!a.k && a.k !== sig(a); return a; }finally{__P.x(__pi)}};
  var write = function (a) {var __pi=__P.e(12637);try{ var o = { b: Math.max(0, Math.floor(a.b)), wh: a.wh ? (Number(a.wh) >= 2 ? 2 : 1) : 0, mig: a.mig || {} }; o.k = sig(o); try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }finally{__P.x(__pi)}};
  var invCount = function (p) {var __pi=__P.e(12639);try{ return (p.inv || []).reduce(function (n, i) {var __pi=__P.e(12638);try{ return n + (i && i.id === ID ? (Number(i.cnt) || 1) : 0); }finally{__P.x(__pi)}}, 0); }finally{__P.x(__pi)}};
  var setInv = function (p, n) {var __pi=__P.e(12641);try{
    var keep = null; p.inv = (p.inv || []).filter(function (i) {var __pi=__P.e(12640);try{ if (!i || i.id !== ID) return true; if (!keep) { keep = i; return true; } return false; }finally{__P.x(__pi)}});
    if (n <= 0) { if (keep) p.inv.splice(p.inv.indexOf(keep), 1); return; }
    if (!keep) { keep = { id: ID, cnt: n, uid: 'bd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) }; p.inv.push(keep); }
    keep.cnt = n; delete keep.lock; delete keep.junk;
  }finally{__P.x(__pi)}};
  var slotKey = function (p) {var __pi=__P.e(12642);try{ var s = ''; try { s = String(currentSlot); } catch (e) {} return s + ':' + String(p.name || ''); }finally{__P.x(__pi)}};
  var idKey = function (p) {var __pi=__P.e(12643);try{ try { var IC = W.LineageIntegrityCore; if (IC) { var q = Object.assign({}, p); q.enSeed = IC.seed(p); var v = IC.identity(q); if (v) return 'id:' + (W.LineageIdentityDigest ? W.LineageIdentityDigest(String(v)).slice(0, 16) : fnv(String(v))); } } catch (e) {} return ''; }finally{__P.x(__pi)}};
  var MIG_END = Date.UTC(2026, 11, 22, 16, 0);   // 搬家截止：2026-12-23 00:00（台灣時間）；之後才第一次讀進來的舊存檔，背包裡的血龍鑽不再搬
  var curP = null, last = 0, busy = false, movedIn = 0, loading = false, loadGain = 0;
  var migrateWh = function (a) {var __pi=__P.e(12645);try{
    // 11-24：改版後又被存進倉庫的（當時存進去會從帳號扣掉）再搬回帳號一次（wh2）
    if (Number(a.wh) >= 2) return;
    try {
      if (typeof loadWarehouse !== 'function' || typeof saveWarehouse !== 'function') return;
      var w = loadWarehouse(); if (typeof _whLoadOk !== 'undefined' && !_whLoadOk) return;   // 倉庫讀不到就先不搬（下次再試）
      var n = 0; w.items = (w.items || []).filter(function (it) {var __pi=__P.e(12644);try{ if (it && it.id === ID) { n += Number(it.cnt) || 1; return false; } return true; }finally{__P.x(__pi)}});
      if (n > 0) saveWarehouse(w);
      a.b += n; a.wh = 2; movedIn += n;
      if (n > 0) try { logSys('<span class="text-rose-300">倉庫裡的血龍鑽 ' + n.toLocaleString() + ' 顆已搬進帳號共用（所有角色共用）。</span>'); } catch (e) {}
    } catch (e) { console.warn('[AFK-blooddia] 倉庫搬家', e); }
  }finally{__P.x(__pi)}};
  // ── 12-01 修正：離線「比例結算」（12-01 15:24～20:49）把整個血龍鑽帳戶當成新撿到的，再乘上倍率加回去，帳戶暴增 ──
  //   還原依據：第一次出錯的那筆離線紀錄。那一次「多出來的血龍鑽」＝出錯前帳戶 × 倍率（倍率＝結算時間 ÷ 10 分鐘），
  //   所以 出錯前帳戶＝那筆紀錄的血龍鑽 ÷ 倍率（例：多出 10,631,808、倍率 144 → 原本 73,832）。
  //   有比例結算紀錄、而且紀錄裡多了血龍鑽（打怪不會掉血龍鑽，多出來的一定是這個錯）就還原；找不到依據就不動。這台裝置只做一次。
  // 12-01 23:30 Ping：賭場（撲克、遊戲廳）出貨的龍鑽、血龍鑽是正常大額，不擋（看呼叫來源）
  var casino = function () {var __pi=__P.e(12646);try{ var lim = Error.stackTraceLimit; try { Error.stackTraceLimit = 80; return /afk-poker|afk-gamehall|arcade-(runtime|core|ui|entry)/.test(String(new Error().stack || '')); } catch (e) { return false; } finally { Error.stackTraceLimit = lim; } }finally{__P.x(__pi)}};   // 中間包了很多層 gainItem，堆疊要看深一點
  W.__afkFromCasino = casino;
  var FIX = 'afk_blood_fix1201b', BUG0 = Date.UTC(2026, 11, 1, 7, 24), CRAZY = 1e12, FIX_MIN = 1e9;
  var repair = function (a) {var __pi=__P.e(12649);try{
    try {
      if (localStorage.getItem(FIX)) return;
      var best = null;
      for (var s = 1; s <= 40; s++) {
        var hs = []; try { hs = JSON.parse(localStorage.getItem('afk_hist_' + s) || '[]'); } catch (e) {}
        if (!Array.isArray(hs)) continue;
        hs.forEach(function (r) {var __pi=__P.e(12647);try{
          if (!r || r.fastWhy !== 'scaled' || !(Number(r.loginTs) >= BUG0) || !(Number(r.settledMs) > 600000)) return;
          var it = (r.items || []).find(function (x) { return x && x.id === ID; }), c = it ? Number(it.cnt) || 0 : 0;
          if (c > 0 && (!best || Number(r.loginTs) < best.at)) best = { at: Number(r.loginTs), c: c, ratio: Number(r.settledMs) / 600000, slot: s };
        }finally{__P.x(__pi)}});
      }
      if (!best) return;
      var to = Math.round(best.c / best.ratio), from = a.b;
      if (!(to >= 0) || to > FIX_MIN || !(from > to * 2)) return;   // 帳戶比算出來的原本數量多一倍以上才動（一次出錯至少多幾十倍）
      localStorage.setItem(FIX, JSON.stringify({ at: Date.now(), from: String(from), to: to, ref: best }));
      a.b = to; write(a);
      setTimeout(function () {var __pi=__P.e(12648);try{ try { logSys('<span class="text-rose-300 font-bold">血龍鑽數量修正：今天下午離線結算的錯誤讓血龍鑽暴增，已依 ' + new Date(best.at).toLocaleTimeString() + ' 那筆離線紀錄算回出錯前的 ' + to.toLocaleString() + ' 顆。</span>'); } catch (e) {} }finally{__P.x(__pi)}}, 1500);
    } catch (e) { console.warn('[AFK-blooddia] 修正', e); }
  }finally{__P.x(__pi)}};
  var sync = W.__afkBloodSync = function () {var __pi=__P.e(12650);try{
    if (busy || (W.__afkBloodAcct && W.__afkBloodAcct.pause)) return; var p = P(); if (!ok(p)) { curP = null; return; }
    busy = true;
    try {
      var a = read();
      if (curP !== p) {   // 剛讀檔／換角色
        repair(a);
        migrateWh(a);
        var k = slotKey(p), ik = idKey(p), lg = loadGain; loadGain = 0;
        // 11-23：搬家改認角色本身（原本認存檔位＋角色名 → 同一份舊匯出檔匯到別的位置會再搬一次）
        if (!a.mig[k] && !(ik && a.mig[ik]) && !p.afkBloodMig && Date.now() < MIG_END) { var n = Math.max(0, invCount(p) - lg); a.b += n; movedIn += n; if (n > 0) try { logSys('<span class="text-rose-300">背包裡的血龍鑽 ' + n.toLocaleString() + ' 顆已搬進帳號共用（所有角色共用）。</span>'); } catch (e) {} }
        a.mig[k] = 1; if (ik) a.mig[ik] = 1; p.afkBloodMig = 1;
        a.b += lg;   // 讀檔過程中拿到的血龍鑽（原本會被鏡像蓋掉）
        if (lg) try { if (W.__afkAcctNet) W.__afkAcctNet.onBlood(p, lg, a); } catch (e) {}
        write(a); setInv(p, a.b); last = a.b; curP = p; return;
      }
      var c = invCount(p);
      // 12-01 防護：一次增加超過 500 萬顆、而且超過原本的 10 倍 → 視為程式錯誤，不入帳（記一筆、提示玩家）；帳戶也永遠不超過 1 兆
      if ((c - last > Math.max(5e6, a.b * 10) && !casino()) || a.b + (c - last) > CRAZY) {
        try { console.warn('[AFK-blooddia] 擋下異常增加', c - last); logSys('<span class="text-red-400">血龍鑽一次增加 ' + (c - last).toLocaleString() + ' 顆，數量不合理，已擋下沒有入帳（請回報）。</span>'); } catch (e) {}
        try { var lg2 = JSON.parse(localStorage.getItem('afk_blood_block') || '[]'); lg2.push([Date.now(), String(c - last), a.b]); localStorage.setItem('afk_blood_block', JSON.stringify(lg2.slice(-20))); } catch (e) {}
        setInv(p, a.b); last = a.b; return;
      }
      if (c !== last) { a.b = Math.max(0, a.b + (c - last)); try { if (W.__afkAcctNet) W.__afkAcctNet.onBlood(p, c - last, a); } catch (e) {} write(a); }
      if (invCount(p) !== a.b) setInv(p, a.b);
      last = a.b;
    } finally { busy = false; }
  }finally{__P.x(__pi)}};
  W.__afkBloodAcct = { adjust: function (n) {var __pi=__P.e(12651);try{ var a = read(), t = Math.max(0, a.b + Math.floor(Number(n) || 0)), ap = t - a.b; a.b = t; write(a); return ap; }finally{__P.x(__pi)}}, get: function () { return read().b; }, sync: sync, read: read, moved: function () { return movedIn; } };
  // 存檔前、換角色前先同步
  if (typeof W.saveGame === 'function') { var oS = W.saveGame; W.saveGame = function () {var __pi=__P.e(12652);try{ try { sync(); } catch (e) {} return oS.apply(this, arguments); }finally{__P.x(__pi)}}; }
  if (typeof W.loadGame === 'function') { var oL = W.loadGame; W.loadGame = function () {var __pi=__P.e(12653);try{ try { sync(); } catch (e) {} curP = null; loading = true; loadGain = 0; var r; try { r = oL.apply(this, arguments); } finally { loading = false; } try { sync(); } catch (e) {} return r; }finally{__P.x(__pi)}}; Object.keys(oL).forEach(function (k) {var __pi=__P.e(12654);try{ if (!(k in W.loadGame)) W.loadGame[k] = oL[k]; }finally{__P.x(__pi)}}); }
  if (typeof W.gainItem === 'function') { var oG = W.gainItem; W.gainItem = function (id, n) {var __pi=__P.e(12655);try{ var r = oG.apply(this, arguments); if (id === ID) { if (loading && curP === null) { if (r) loadGain += Math.max(1, Math.floor(Number(n) || 1)); } else try { sync(); } catch (e) {} } return r; }finally{__P.x(__pi)}}; }
  setInterval(function () { try { sync(); } catch (e) {} }, 500);
  // 12-01 防護：龍之鑽石一次增加超過 5,000 萬、而且超過原本的 10 倍 → 視為程式錯誤，不入帳
  (function guardDia(n) {var __pi=__P.e(12657);try{
    var o = W.pandoraAdjustSharedDiamonds;
    if (typeof o !== 'function') { if (n < 240) setTimeout(function () { guardDia(n + 1); }, 250); return; }   // 黑市程式比這支晚載入：等它出現再掛
    if (o.__afkDiaGuard) return;
    var f = function (delta) {var __pi=__P.e(12656);try{
      var d = Number(delta) || 0, cur = 0; try { cur = Number(W.pandoraGetSharedDiamonds()) || 0; } catch (e) {}
      if (d > Math.max(5e7, cur * 10) && !(W.__afkFromCasino && W.__afkFromCasino())) {
        try { console.warn('[AFK-blooddia] 擋下異常的龍之鑽石增加', d); logSys('<span class="text-red-400">龍之鑽石一次增加 ' + d.toLocaleString() + ' 顆，數量不合理，已擋下沒有入帳（請回報）。</span>'); } catch (e) {}
        try { var lg = JSON.parse(localStorage.getItem('afk_dia_block') || '[]'); lg.push([Date.now(), String(d), cur]); localStorage.setItem('afk_dia_block', JSON.stringify(lg.slice(-20))); } catch (e) {}
        return { ok: false, error: '數量不合理，已擋下。' };
      }
      return o.apply(this, arguments);
    }finally{__P.x(__pi)}};
    f.__afkDiaGuard = true; W.__afkDiaGuardOn = Date.now(); Object.keys(o).forEach(function (k) { if (!(k in f)) f[k] = o[k]; });
    W.pandoraAdjustSharedDiamonds = f; try { (0, eval)('pandoraAdjustSharedDiamonds = window.pandoraAdjustSharedDiamonds'); } catch (e) {}
  }finally{__P.x(__pi)}})(0);
  try { W.addEventListener('storage', function (e) {var __pi=__P.e(12658);try{ if (e && e.key === KEY) try { sync(); } catch (x) {} }finally{__P.x(__pi)}}); } catch (e) {}
  // 背包不顯示鏡像：主背包以外，倉庫、商店（賣）、各 NPC 的背包清單也一起藏（11-24 Ping：倉庫還看得到、還能存）
  var hideIn = function (name) {var __pi=__P.e(12660);try{
    var o = W[name]; if (typeof o !== 'function' || o.__afkBloodHide) return;
    var f = function () {var __pi=__P.e(12659);try{
      var p = P(); if (!ok(p) || !(p.inv || []).some(function (i) { return i && i.id === ID; })) return o.apply(this, arguments);
      var isB = function (i) { return i && i.id === ID; }, bloods = p.inv.filter(isB);
      p.inv = p.inv.filter(function (i) { return !isB(i); });
      try { return o.apply(this, arguments); } finally { p.inv = p.inv.filter(function (i) { return !isB(i); }).concat(bloods); }
    }finally{__P.x(__pi)}};
    f.__afkBloodHide = true; Object.keys(o).forEach(function (k) { if (!(k in f)) f[k] = o[k]; });
    W[name] = f; try { (0, eval)(name + ' = window.' + name); } catch (e) {}
  }finally{__P.x(__pi)}};
  var HIDE_IN = ['renderTabs', 'renderWarehouseNPC', 'renderTownShop', 'renderShopItems', 'renderAllyEquipmentManager', 'renderUniversalCraft', 'renderIsmaelExchange', 'renderArkataBuyback', 'renderLachesisSplit', 'renderIoExchange', 'renderShimizheExchange'];
  HIDE_IN.forEach(hideIn);
  W.addEventListener('load', function () {var __pi=__P.e(12661);try{ setTimeout(function () { HIDE_IN.forEach(hideIn); }, 4000); }finally{__P.x(__pi)}});
  // 不能存進倉庫（存進去會變成倉庫裡的道具、帳號餘額跟著變少）
  try { if (typeof WH_NO_STORE !== 'undefined' && WH_NO_STORE.indexOf(ID) < 0) WH_NO_STORE.push(ID); } catch (e) {}
  // 黑市上方：跟龍之鑽石一起顯示
  if (typeof W.pandoraRelicBalanceHTML === 'function') {
    var oB = W.pandoraRelicBalanceHTML;
    W.pandoraRelicBalanceHTML = function () {var __pi=__P.e(12662);try{ var h = oB.apply(this, arguments); try { var p = P(); if (ok(p)) h = String(h || '') + '<div class="text-sm" style="color:#fda4af;font-weight:700;margin-top:2px">🩸 血龍鑽：' + read().b.toLocaleString() + ' 顆（所有角色共用）</div>'; } catch (e) {} return h; }finally{__P.x(__pi)}};
  }
  W.addEventListener('load', function () {var __pi=__P.e(12663);try{ setTimeout(function () { try { sync(); } catch (e) {} }, 1500); }finally{__P.x(__pi)}});
}finally{__P.x(__pi)}})();
