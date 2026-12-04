/* 合併檔（發版時自動產生，原始檔在各自的 .js）：merged/anticheat.js, afk-antisl.js */
;try{/*@ merged/anticheat.js */
/* ============================================================================
 * merged/anticheat.js — 異常道具檢查（設計稿 docs/anticheat-design.md，Ping 11-11 決定）
 *
 *   ‧遊玩時間 p.afkPlay：每個遊戲 tick 加 100 毫秒（離線補跑也是 tick，照補跑實際跑的算）；簽章對不上＝歸零。
 *   ‧A 級道具：第一次看到時記下當時的遊玩時間與「這件合理要花的時數」；之後強化上去的差額另外記。
 *     上線後新增的 A 級花費總和 > 遊玩時數 × 3 ＋ 寬限 → 從最新的開始送進隔離區，直到不超過。
 *     融合版上線前（2026-11-11 00:36）就有的、或這支程式第一次載入時就在身上的＝舊有，不檢查。
 *   ‧同一個 uid 重複出現（複製）：多出來的送隔離。
 *   ‧從 F12 直接呼叫取得道具：沒解鎖＝照樣「成功」但給亂碼道具（送隔離）；解鎖後正常給、記管理紀錄。
 *     判斷方式：呼叫堆疊最底層不是本站的程式檔（主控台、書籤小程式、外部腳本）。
 *   ‧蜜罐：giveItem、gmSpawn、DEBUG.addItem 等假入口，被叫了就給亂碼道具，之後 3 天新取得的 A 級道具一律隔離。
 *   ‧隔離區 3 天後刪除。管理者（owner-policy 的角色、或同一個瀏覽器裡建立過管理者角色後新建的角色）完全不檢查。
 *   密碼只放加鹽 SHA-256。
 * ========================================================================== */
(function (W) {
  'use strict';
  var fnv = function (s) { var h = 0x811c9dc5; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); };
  var ACCT_SALT = 'lgacct:7d1:';
  var stSig = function (x) { return fnv(ACCT_SALT + 'st|' + x.t + '|' + x.n + '|' + x.f + '|' + (x.c || 0)); };
  var stampOk = function (x) { return !!(x && x.k === stSig(x) && !x.f); };
  var ONCE = { afk_fate_unlock: 20, afk_runebox_3: 20 };
  var sealKind = function (id, d) { if (!d) return ''; if (String(id) === '99998' || String(id) === '99999' || d.gmOnly) return 'gm'; if (d.dimRelic || d.dimDragon != null) return 'dim'; if (d.relicEvo != null) return 'supreme'; if (d.relicAsc != null && d.type === 'acc') return 'ascacc'; return ''; };
  W.LineageItemAudit = Object.freeze({validStamp: stampOk, item: function (it, d) {
    var kind = sealKind(it.id, d);
    return { high: !!kind || !!(d && !it.acx && (ONCE[it.id] || d.relicAsc >= 1)), sealed: !!kind && (!!it.afkDup || !stampOk(it.acs)) };
  }});
  if (typeof DB === 'undefined' || !DB.items) return;
  var SALT = 'lgac:5b1e9c:', PWH = '49462dbd53447d0f175d972fef88c1ff48831462d2245c343bbc2eb84b5aa5d0';
  var OB_KEY = 'lineage_ob_v1', OB_SALT = 'lgob:91c2:';
  var LAUNCH = Date.UTC(2026, 10, 10, 16, 36);   // 2026-11-11 00:36 台北
  var QDAYS = 3, FACTOR = 3, GRACE_H = 5, HONEY_DAYS = 3, TICK = 100;
  var dg = function (s) { try { return W.LineageIdentityDigest(String(s)); } catch (e) { return ''; } };
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var sys = function (h) { try { if (typeof logSys === 'function') logSys(h); } catch (e) {} };
  var unlocked = false, adminLog = [], inTick = 0, importAllowUntil = 0;
  // 本機測試（localhost）不攔主控台呼叫；自動測試要驗證這裡時先設 __afkAcTest
  var LOCAL = function () { try { return /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) && !W.__afkAcTest; } catch (e) { return false; } };
  var INIT_KEY = 'lineage_ac_init_v1';
  var initRec = function (id, set) { try { var m = JSON.parse(localStorage.getItem(INIT_KEY) || '{}'); if (set && !m[id]) { m[id] = Date.now(); localStorage.setItem(INIT_KEY, JSON.stringify(m)); } return m[id] || 0; } catch (e) { return 0; } };

  // ── 亂碼道具 ──
  var GL = '̷̸̵̴░▒▓█▙▛▜▟◈◇⌇⌁⍜⍉⎔⏃⏚';
  var garble = function (n) { var s = ''; for (var i = 0; i < n; i++) s += GL.charAt(Math.floor(Math.random() * GL.length)); return s; };
  DB.items.afk_glitch = { n: garble(6), type: 'misc', p: 0, gachaWeight: 0, noSell: true, noTrade: true, c: 'text-slate-500', img: 'assets/icons/items/原石碎片.png', d: garble(18) };

  // ── 管理者判定 ──
  var policy = W.LineageOwnerPolicy || { roles: [] };
  var roles = {}; (policy.roles || []).forEach(function (r) { roles[r] = 1; });
  var ident = function (p) { try { return W.LineageIntegrityCore.identity(p); } catch (e) { return ''; } };
  var ownerCache = new WeakMap();
  var browserOwner = function () {
    var v = ''; try { v = localStorage.getItem(OB_KEY) || ''; } catch (e) { return false; }
    if (!v) return false;
    return (policy.roles || []).some(function (r) { return dg(OB_SALT + r) === v; });
  };
  var isOwner = function (p) {
    if (!p) return false;
    if (W.__afkAcTest && W.__afkAcTest.notOwner) return false;
    if (ownerCache.has(p)) return ownerCache.get(p);
    var r = dg(ident(p)), own = !!roles[r];
    // 11-23 16:45 Ping：只認登記的角色本身；瀏覽器記號可以偽造 → 不再採用（舊記號順手清掉）
    try { if (localStorage.getItem(OB_KEY)) localStorage.removeItem(OB_KEY); } catch (e) {}
    ownerCache.set(p, own); return own;
  };

  // ── 遊玩時間 ──
  var signOf = function (p, x) { return fnv(SALT + x.ms + '|' + x.since + '|' + ident(p)); };
  var play = function (p) {
    var x = p.afkPlay;
    if (!x || typeof x !== 'object') { x = p.afkPlay = { ms: 0, since: Date.now() }; x.sig = signOf(p, x); }
    return x;
  };
  var checkPlay = function (p) { var x = play(p); if (x.sig !== signOf(p, x)) { x.ms = 0; x.since = Date.now(); x.bad = (x.bad || 0) + 1; x.sig = signOf(p, x); } };
  var hours = function (p) { return (play(p).ms || 0) / 3600000; };

  // ── A 級道具與合理時數（估計值；依 PLM 存檔實測的擊殺速度推算，見 docs/anticheat-design.md 十） ──
  var DIM_H = [0.1, 10, 25, 45, 70, 120], DRG_H = [5, 15, 30, 50];
  var costOf = function (it) {
    var d = it && DB.items[it.id]; if (!d || it.acx) return 0;
    if (ONCE[it.id]) return ONCE[it.id];
    if (d.dimDragon != null) return DRG_H[d.dimDragon] || 0;
    if (d.dimRelic) return DIM_H[Math.min(5, Number(it.dimEn) || 0)];
    if (d.relicEvo != null) return 15 + 10;
    if (d.relicAsc != null && d.relicAsc >= 1) return d.relicAsc * 2;
    return 0;
  };
  // 舊有材料折算成時數（異化星塵 1 個≈1 小時；破碎星光塵埃 100 個＝1 個異化星塵；倒影之鏡、四龍時空碎片、昇華支配強化石各 5 小時）
  var credit = function (p) {
    var c = function (id) { try { return typeof questCountId === 'function' ? questCountId(id) : 0; } catch (e) { return 0; } };
    return c('afk_alien_dust') + c('afk_star_dust') / 100 + (c('afk_rd_mirror') + c('afk_rd_dfrag') + c('afk_rd_pick')) * 5 + c('afk_dim_crystal') / 5000;
  };
  var store = function (p) {
    if (!p.afkAc || typeof p.afkAc !== 'object') {
      // 第一次：這個瀏覽器以前已經記錄過這個角色＝紀錄被刪掉，不當成舊有
      var key = dg('ac|' + ident(p)), had = initRec(key);
      p.afkAc = { v: 1, init: Date.now(), seen: {}, sp: [], q: [] };
      if (!had && !(p.afkPlay && p.afkPlay.ms > 0)) p.afkAc.fresh = 1;
      initRec(key, true);
    }
    var a = p.afkAc; a.seen = a.seen || {}; a.sp = a.sp || []; a.q = a.q || []; return a;
  };
  var allItems = function (p) {
    var out = []; (p.inv || []).forEach(function (it, i) { if (it) out.push({ it: it, where: 'inv', i: i }); });
    var eq = p.eq || {}; Object.keys(eq).forEach(function (k) { if (eq[k]) out.push({ it: eq[k], where: 'eq', k: k }); });
    return out;
  };
  var quarantine = function (p, ref, why) {
    var a = store(p), it = ref.it;
    if (ref.where === 'inv') { var i = p.inv.indexOf(it); if (i < 0) return; p.inv.splice(i, 1); }
    else { if (p.eq[ref.k] !== it) return; p.eq[ref.k] = null; }
    a.q.push({ it: it, at: Date.now(), why: why });
    var d = DB.items[it.id];
    sys('<span class="text-red-300 font-bold">⚠ 「' + (d ? d.n : '？') + '」的取得紀錄異常，已移到隔離區，3 天後刪除。</span>');
    return true;
  };

  // ── 掃描 ──
  // 玩家 11-11 10:10：會誤鎖道具 → 只留密碼保護 S 級道具；取得速度、重複編號、蜜罐後隔離都拿掉。
  //   之前被隔離的真道具全部放回背包；只有亂碼道具會被清掉。
  var S_FROM = Date.UTC(2026, 10, 14, 16, 0);   // 玩家 11-11 10:24：2026-11-15 00:00（台北）起才擋
  // 玩家 11-11 12:16：只鎖 GM 裝備，其他（至高的支配、次元遺物…）全部開放
  var S_TIER = function (id) { var d = DB.items[id]; return !!d && (String(id) === '99998' || String(id) === '99999' || !!d.gmOnly); };
  var scan = function (force) {
    var p = P(); if (!p || p.classicMode) return;
    var a = store(p), changed = false;
    var back = a.q.filter(function (x) { return x && x.it && x.it.id !== 'afk_glitch'; });
    if (back.length) { back.forEach(function (x) { p.inv.push(x.it); }); sys('<span class="text-emerald-300">先前移到隔離區的 ' + back.length + ' 件道具已放回背包。</span>'); changed = true; }
    if (a.q.length) { a.q = []; changed = true; }
    a.sp = []; delete a.honey;
    allItems(p).forEach(function (r) { if (r.it.id === 'afk_glitch' && r.where === 'inv') { var i = p.inv.indexOf(r.it); if (i >= 0) { p.inv.splice(i, 1); changed = true; } } });
    // 玩家 11-11 16:56：11/15 前就在身上的 S 級道具照舊標「11/15 前取得：不受異常道具檢查」，但封印照算（見下面 S 級封印）
    if (Date.now() < S_FROM) allItems(p).forEach(function (r) { if (sKind(r.it.id) && !r.it.acPre) { r.it.acPre = 1; changed = true; } });
    if (changed) { try { if (typeof calcStats === 'function') calcStats(); if (typeof updateUI === 'function') updateUI(); } catch (e) {} }
  };
  // 11-11 23:47（Ping）：acPre 是內部標記，不在道具說明顯示（原本加的「不受異常道具檢查」那一行拿掉）
  // ── S 級封印（Ping 11-11 16:35／16:46；設計稿十四節）──
  //   S 級＝GM 道具、至高的支配、次元遺物（含次元時空武器）、創世密奧卡、昇華飾品（11-20）。
  //   正當來源＝遊戲正規流程做出來時蓋的印記（acs）。沒有印記、或印記標成「太快」的 S 級＝封印。
  //   太快：每件 S 級的合理時數（至高支配 500（11-20 起；原 300）、昇華飾品 300、次元遺物 +0～+5 累計 1／20／50／90／140／240、四龍次元時空 1／15／30／50、創世 500 小時）；
  //         蓋印記或強化時，整個帳號這版之後做出來的 S 級時數加總 > 帳號遊玩時數（離線補跑、月亮省電模式打對折）→ 標成太快。印記跟著道具走（放倉庫、換角色都不變）。
  //   封印（面板、說明都照常顯示；只有實際結算打折）：穿著的每件 −15% 造成傷害、+15% 受到傷害（最多 −80%／+80%）；
  //         封印的武器改成造成傷害 −35%；該件遺物特效的回復量 ×0.5。管理者的角色不封。
  // 合理時數（Ping 11-11 17:20：低於這個時數就拿到＝異常）。次元遺物照強化等級累計；四龍次元時空武器照進化階段。
  var SEAL_H = { supreme: 500, genesis: 500, ascacc: 300 }   /* Ping 11-20：至高支配 300→500；昇華飾品納入 S 級 */, DIM_SEAL = [1, 20, 50, 90, 140, 240], DRG_SEAL = [1, 15, 30, 50];
  var sKind = function (id) { return sealKind(id, DB.items[id]); };
  var ACCT_KEY = 'lineage_ac_acct_v1';
  var acctSig = function (a) { return fnv(ACCT_SALT + a.ms + '|' + a.sh); };
  var acct = function () { var a = null; try { a = JSON.parse(localStorage.getItem(ACCT_KEY) || 'null'); } catch (e) {} if (!a || a.k !== acctSig(a)) a = { ms: 0, sh: 0 }; return a; };
  // 11-30 23:19 Ping：帳號時數改成跟存檔走——取「這台裝置的帳號時數」和「所有角色存檔的遊玩時數加總」較大的那個（換手機、換電腦不再從頭算）
  var charCache = { t: 0, v: 0 };
  var charSumH = function () {
    if (Date.now() - charCache.t < 60000) return charCache.v;
    var sum = 0, seen = {};
    var add = function (q) { try { if (!q || !q.cls) return; var x = q.afkPlay; if (!x || x.sig !== signOf(q, x)) return; var id = ident(q) || ('#' + (q.name || '') + '|' + q.cls + '|' + (x.since || 0)); if (seen[id]) return; seen[id] = 1; sum += (Number(x.ms) || 0) / 3600000; } catch (e) {} };
    try { add(P()); } catch (e) {}
    try { var mx = typeof SAVE_SLOT_MAX !== 'undefined' ? SAVE_SLOT_MAX : 16; for (var s = 1; s <= mx; s++) add(typeof _roleReadSavePlayer === 'function' ? _roleReadSavePlayer(s) : null); } catch (e) {}
    charCache = { t: Date.now(), v: sum }; return sum;
  };
  var availH = function (a) { return Math.max((a || acct()).ms / 3600000, charSumH()); };
  // 11-30 23:36 Ping：封印一次全部解除——12/3 00:00（台北）之前封印的道具，帳號時數（上面的算法）滿 400 小時就全部解除；
  //   12/3 00:00 起才封印的，照每件 500 小時、依序解除
  // 12-01 12:03 Ping：改回 12/1 00:00（台北）之前封印的全部解除；之後帳號時數滿 400 小時就不再封印任何裝備（封印中的也全部解除）；
  //   沒滿 400 小時的帳號照舊會封印，封印上寫「帳號目前 X／400 小時」
  var ONCE_DUE = Date.UTC(2026, 10, 30, 16, 0), ONCE_H = 400;
  var acctSave = function (a) { a.k = acctSig(a); try { localStorage.setItem(ACCT_KEY, JSON.stringify(a)); } catch (e) {} };
  var acctMs = 0;
  var costNow = function (it) {
    var k = it && sKind(it.id), d = it && DB.items[it.id]; if (!k || k === 'gm') return 0;
    if (k === 'dim') return d && d.dimDragon != null ? (DRG_SEAL[d.dimDragon] || 50) : DIM_SEAL[Math.min(5, Number(it.dimEn) || 0)];
    return SEAL_H[k] || 0;
  };
  // 帳號時數 a.ms 已經是「掛機打對折」後的時數（Ping 11-11 16:46：掛機時間 ÷ 2）
  var charge = function (x, cost) {
    var need = cost - (Number(x.c) || 0); if (need <= 0 || x.f) return x;
    var a = acct(); if (availH(a) >= ONCE_H) { x.c = cost; x.f = 0; } else if (a.sh + need > availH(a)) x.f = 1; else { a.sh += need; x.c = cost; acctSave(a); }
    x.k = stSig(x); return x;
  };
  var mkStamp = function (cost, free) {
    var x = { t: Date.now(), n: Math.floor(Math.random() * 1e9).toString(36), f: 0, c: free ? cost : 0 };
    x.k = stSig(x); return free ? x : charge(x, cost);
  };
  var stamp = function (it, free) {
    try {
      var k = it && sKind(it.id); if (!k || k === 'gm' && !free) return;
      if (it.acs && it.acs.k === stSig(it.acs)) { if (!free) charge(it.acs, costNow(it)); }   // 已有印記（強化、進化）：只補差額
      else if (!it.acs) it.acs = mkStamp(costNow(it), free);
      sealCache = new WeakMap();
    } catch (e) {}
  };
  W.__afkAcStamp = function (it) { stamp(it, false); };
  // Ping 11-18 20:54：封印的時間規則——遊玩時數累積夠了，封印中的道具自動解除（從身上的開始，再來背包、傭兵身上）。
  //   複本（同一個編號出現在兩處）不會自動解除；印記被竄改的也不會。
  var unsealOne = function (it) {
    if (!it || it.afkDup || !sKind(it.id) || stampOk(it.acs)) return false;
    var cost = costNow(it);
    if (!it.acs) { it.acs = mkStamp(cost, true); return stampOk(it.acs); }   // Ping 11-21：沒有印記的＝遊戲正常給的（原本 gainItem 漏蓋印記），直接給正當印記、不扣時數
    var x = it.acs; if (x.k !== stSig(x)) return false;
    var need = cost - (Number(x.c) || 0), a = acct();
    if (need > 0 && a.sh + need > availH(a)) return false;
    if (need > 0) { a.sh += need; acctSave(a); }
    x.c = Math.max(Number(x.c) || 0, cost); x.f = 0; x.k = stSig(x); return true;
  };
  var petGear = function () {
    var out = [], ro = null;
    try { ro = typeof petRoster === 'function' ? petRoster() : null; } catch (e) {}
    (Array.isArray(ro) ? ro : []).forEach(function (pt) { if (pt && pt.eq) ['wpn', 'arm'].forEach(function (k) { if (pt.eq[k] && typeof pt.eq[k] === 'object') out.push(pt.eq[k]); }); });
    return out;
  };
  // 11-25 Ping：封印期滿全部解除。
  //   舊帳號（帳號裡任一角色在 11/15 00:00 開始擋 S 級之前就玩過）：從封印上線 11/11 00:36 起算 400 小時＝11/27 16:36，封印中的全部解除。
  //   之後才建立的帳號：帳號遊玩時數累積滿 400 小時（同原本的帳號時數，掛機打對折）那一刻，封印中的全部解除。
  //   只解「在期滿之前就被封印」的（印記時間早於期滿）；期滿之後才被封印的照原本「遊玩時數依序解除」。複本、印記被竄改的不解。
  //   舊帳號標記另存一筆（有簽章），新帳號期滿的那一刻也另存一筆；時間用時鐘防護過的 Date.now。
  var OLD_KEY = 'lineage_ac_old_v1', DUE_KEY = 'lineage_ac_due_v1', SS_H = 400, OLD_DUE = LAUNCH + SS_H * 3600000;
  var kSig = function (tag, v) { return fnv(ACCT_SALT + tag + '|' + v); };
  var kGet = function (key, tag) { var o = null; try { o = JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) {} return (o && o.v > 0 && o.k === kSig(tag, o.v)) ? Number(o.v) : 0; };
  var kSet = function (key, tag, v) { try { localStorage.setItem(key, JSON.stringify({ v: v, k: kSig(tag, v) })); } catch (e) {} };
  var oldSeen = function (q) { var x = q && q.afkPlay; return !!(x && x.since > 0 && x.since < S_FROM && x.sig === signOf(q, x)); };
  var isOldAcct = function () {
    if (kGet(OLD_KEY, 'old')) return true;
    var hit = false;
    try { if (oldSeen(P())) hit = true; } catch (e) {}
    try { var mx = typeof SAVE_SLOT_MAX !== 'undefined' ? SAVE_SLOT_MAX : 16; for (var s = 1; !hit && s <= mx; s++) { var q = typeof _roleReadSavePlayer === 'function' ? _roleReadSavePlayer(s) : null; if (q && q.cls && oldSeen(q)) hit = true; } } catch (e) {}
    if (hit) kSet(OLD_KEY, 'old', 1);
    return hit;
  };
  var acctH = function () { return availH(); };
  var dueAt = function () {   // 期滿時間（0＝還沒到、新帳號）
    if (isOldAcct()) return OLD_DUE;
    var d = kGet(DUE_KEY, 'due'); if (d) return d;
    if (acctH() >= SS_H) { d = Date.now(); kSet(DUE_KEY, 'due', d); return d; }
    return 0;
  };
  var sealedStamp = function (x) { return !!(x && x.k === stSig(x) && !stampOk(x)); };
  var dueCache = { t: 0, v: null };
  W.__afkAcSealDue = function () {   // { at: 期滿時間 } 或 { h: 新帳號還要遊玩幾小時 }
    if (dueCache.v && Date.now() - dueCache.t < 5000) return dueCache.v;
    var v; try { var d = dueAt(); v = d ? { at: d } : { h: Math.max(0, SS_H - acctH()) }; } catch (e) { v = null; }
    dueCache = { t: Date.now(), v: v }; return v;
  };
  var unsealTick = function () {
    try {
      var p = P(); if (!p || p.classicMode) return;
      var list = [], push = function (it) { if (it && typeof it === 'object') list.push(it); };
      var fixed = 0;
      Object.keys(p.eq || {}).forEach(function (k) { push(p.eq[k]); });
      (p.inv || []).forEach(push);
      (p.allies || []).forEach(function (al) { if (al && al.eq) Object.keys(al.eq).forEach(function (k) { push(al.eq[k]); }); });
      // 11-24 03:09：創世密奧卡（裝在密奧欄、印記記在 afkMio.acg）原本不在自動解除範圍 → 沒印記的補正當印記；太快的照遊玩時數解除
      [p].concat((p.allies || []).filter(Boolean)).forEach(function (ac) {
        var m = ac && ac.afkMio; if (!m || !m.cards) return;
        Object.keys(m.cards).forEach(function (i) {
          if (!(Number(m.cards[i]) >= 6)) return;
          m.acg = m.acg || {}; var x = m.acg[i], cost = SEAL_H.genesis;
          if (stampOk(x)) return;
          if (!x) { m.acg[i] = mkStamp(cost, true); fixed++; return; }
          if (x.k !== stSig(x)) return;
          var need = cost - (Number(x.c) || 0), a = acct();
          if (need > 0 && a.sh + need > availH(a)) return;
          if (need > 0) { a.sh += need; acctSave(a); }
          x.c = Math.max(Number(x.c) || 0, cost); x.f = 0; x.k = stSig(x); fixed++;
          try { sys('<span class="text-emerald-300">密奧卡的封印解除了。</span>'); } catch (e) {}
        });
      });
      // 11-24 11:15 Ping：寵物身上的遺物裝備原本不在自動解除範圍（沒印記的一直封著）→ 一起處理，處理完存寵物名冊
      var petN = list.length; petGear().forEach(push); petN = list.length - petN;
      var petList = petN ? list.slice(list.length - petN) : [];
      var mioXs = []; [p].concat((p.allies || []).filter(Boolean)).forEach(function (ac) { var m = ac && ac.afkMio; if (m && m.cards && m.acg) Object.keys(m.cards).forEach(function (i) { if (Number(m.cards[i]) >= 6 && m.acg[i]) mioXs.push(m.acg[i]); }); });
      var due = 0, freed = 0; try { due = dueAt(); } catch (e) {}
      if (due && Date.now() >= due) {
        var free = function (x, cost) { if (!(Number(x.t) < due)) return; x.c = Math.max(Number(x.c) || 0, cost); x.f = 0; x.k = stSig(x); freed++; };
        list.forEach(function (it) { if (it && !it.afkDup && sKind(it.id) && it.acs && sealedStamp(it.acs)) free(it.acs, costNow(it)); });
        mioXs.forEach(function (x) { if (sealedStamp(x)) free(x, SEAL_H.genesis); });
        if (freed) { fixed += freed; dueCache.v = null; try { sys('<span class="text-emerald-300 font-bold">封印期滿，封印中的道具（' + freed + ' 件）全部解除了。</span>'); } catch (e) {} }
      }
      if (availH() >= ONCE_H || Date.now() >= ONCE_DUE) {
        var all400 = availH() >= ONCE_H;
        var freed2 = 0, free2 = function (x, cost) { if (!all400 && !(Number(x.t) < ONCE_DUE)) return; x.c = Math.max(Number(x.c) || 0, cost); x.f = 0; x.k = stSig(x); freed2++; };
        list.forEach(function (it) { if (it && !it.afkDup && sKind(it.id) && it.acs && sealedStamp(it.acs)) free2(it.acs, costNow(it)); });
        mioXs.forEach(function (x) { if (sealedStamp(x)) free2(x, SEAL_H.genesis); });
        if (freed2) { fixed += freed2; dueCache.v = null; try { sys('<span class="text-emerald-300 font-bold">封印解除：' + (all400 ? '帳號遊玩滿 400 小時，' : '12/1 之前封印的') + '道具（' + freed2 + ' 件）全部解除了。</span>'); } catch (e) {} }
      }
      var n = 0; list.forEach(function (it) { if (unsealOne(it)) { n++; try { sys('<span class="text-emerald-300">「' + (DB.items[it.id] ? DB.items[it.id].n : it.id) + '」的封印解除了。</span>'); } catch (e) {} } });
      if (n || fixed) { sealCache = new WeakMap(); try { if (typeof saveGame === 'function') saveGame(); } catch (e) {} }
      if (petList.some(function (it) { return it.acs; })) try { (0, eval)('_petRosterDirty = true'); if (typeof petRosterSave === 'function') petRosterSave(); } catch (e) {}
    } catch (e) {}
  };
  setInterval(unsealTick, 60000); setTimeout(unsealTick, 8000);
  W.__afkAcUnseal = unsealTick;
  // Ping 11-18 19:51：封印中的武器、裝備拿去做成次元遺物＝解除封鎖 → 做出來、強化、進化的次元遺物一律給正當印記（不扣帳號時數）
  W.__afkAcStampFree = function (it) { try { if (!it || !sKind(it.id)) return; delete it.acs; delete it.afkDup; stamp(it, true); } catch (e) {} };
  W.__afkAcStampMio = function (p, i) { try { var m = p && p.afkMio; if (!m) return; m.acg = m.acg || {}; m.acg[i] = mkStamp(SEAL_H.genesis, false); sealCache = new WeakMap(); } catch (e) {} };
  var sealCache = new WeakMap();
  var exempt = function () { var p = P(); return !p || p.classicMode || isOwner(p); };
  var sealOf = function (actor) {
    if (!actor || !actor.eq || exempt()) return null;
    var c = sealCache.get(actor); if (c && c.t > Date.now() - 2000) return c.v;
    var n = 0, w = 0, keys = {};
    Object.keys(actor.eq).forEach(function (k) {
      var it = actor.eq[k]; if (!it) return;
      if (k === 'mio') { var m = actor.afkMio, i = /^afk_mio_(\d\d)$/.exec(it.id || ''); if (m && i && Number((m.cards || {})[Number(i[1])]) >= 6 && !stampOk((m.acg || {})[Number(i[1])])) n++; return; }
      if (it.afkDup && sKind(it.id)) { n++; if (k === 'weapon' || k === 'wpn') w = 1; var dd = DB.items[it.id]; keys[(dd && dd.relicBase) || String(it.id).split('~')[0]] = 1; return; }   // 11-12 道具身分證：同一個編號同時出現在兩處的複本（afk-antisl）
      if (!sKind(it.id) || stampOk(it.acs)) return;
      n++; if (k === 'weapon' || k === 'wpn') w = 1;   /* 11-18：武器欄的鍵是 wpn（原本寫 weapon，武器 −35% 從來沒生效） */
      var d = DB.items[it.id]; keys[(d && d.relicBase) || String(it.id).split('~')[0]] = 1;
    });
    var v = n ? { out: Math.min(0.8, 0.15 * (n - w) + 0.35 * w), inn: Math.min(0.8, 0.15 * n), keys: keys, n: n } : null;
    sealCache.set(actor, { t: Date.now(), v: v }); return v;
  };
  var hookSeal = function () {
    var C = W.AFK_CARD_COMBAT; if (!C || typeof C.damage !== 'function' || C.__afkSeal) return;
    var o = C.damage;
    C.damage = function (actor, target, amount) {
      var r = o.apply(this, arguments);
      try { if (r > 0 && actor && actor.cls) { var v = sealOf(actor); if (v) { var r0 = r; r = Math.max(1, Math.floor(r * (1 - v.out))); if (typeof W.__afkSealTap === 'function') try { W.__afkSealTap(actor, r0 - r, target); } catch (e2) {} } } } catch (e) {}   /* __afkSealTap：木人場細項記「封印少掉的傷害」 */
      return r;
    };
    C.__afkSeal = true;
  };
  // 寵物：自己身上的封印道具另外打折（寵物攻擊結算的 actor 是主人，主人的封印照算；這裡再算寵物自己的）（Ping 11-18 15:56）
  var hookPetSeal = function () {
    var R = W.AFK_RELIC_RUNTIME; if (!R || typeof R.companionDamage !== 'function' || R.__afkSealPet) return; R.__afkSealPet = true;
    var o = R.companionDamage;
    R.companionDamage = function (owner, pet, target, dmg, extra) {
      var r = o.apply(this, arguments);
      try { if (r > 0 && pet && !pet.cls && pet.eq && target && !target._isAlly) { var v = sealOf(pet); if (v) { var r0 = r; r = Math.max(1, Math.floor(r * (1 - v.out))); if (typeof W.__afkSealTap === 'function') try { W.__afkSealTap(pet, r0 - r, target); } catch (e2) {} } } } catch (e) {}
      return r;
    };
  };
  hookSeal(); hookPetSeal(); W.addEventListener('load', function () { hookSeal(); hookPetSeal(); });
  (W.__afkTakenMods = W.__afkTakenMods || []).push(function (ent) { var v = ent && ent.cls ? sealOf(ent) : null; return v ? 1 + v.inn : 1; });
  W.__afkAcSealInfo = function (actor) { var v = sealOf(actor); return v ? { out: v.out, inn: v.inn, n: v.n } : null; };   // 木人場細項用
  W.__afkAcSealedItem = function (it) { try { if (!it || exempt()) return false; if (it.afkDup && sKind(it.id)) return true; return !!(sKind(it.id) && !stampOk(it.acs));   /* 11-21 22:45：複本封印只算 S 級 */ } catch (e) { return false; } };   // 11-18：封印中的道具（寄賣攤不能上架）
  // 11-24 03:20 Ping：密奧卡也顯示封印；封印標記旁邊寫還要再遊玩幾小時才自動解除（照自動解除的順序累計：密奧卡→身上→背包→傭兵）
  var mioIdx = function (it) { var m = /^afk_mio_(\d\d)$/.exec((it && it.id) || ''); return m ? Number(m[1]) : -1; };
  var mioSealed = function (it) { var p = P(), i = mioIdx(it); if (i < 0 || !p || exempt()) return false; var m = p.afkMio; return !!(m && m.cards && Number(m.cards[i]) >= 6 && !stampOk((m.acg || {})[i])); };
  var sealLeft = function (target, mioI) {   // 回傳 { h: 還要幾小時 } 或 { never: 原因 }
    var p = P(); if (!p) return null;
    var a = acct(), have = availH(a) - a.sh, acc = 0, found = null;
    var step = function (x, cost, isT) {
      if (found) return;
      if (!x) { if (isT) found = { h: 0 }; return; }
      if (x.k !== stSig(x)) { if (isT) found = { never: '印記不符' }; return; }
      if (!x.f) return;
      var need = Math.max(0, cost - (Number(x.c) || 0)); acc += need;
      if (isT) found = { h: Math.max(0, acc - have) };
    };
    [p].concat((p.allies || []).filter(Boolean)).forEach(function (ac) { var m = ac && ac.afkMio; if (!m || !m.cards) return; Object.keys(m.cards).forEach(function (i) { if (Number(m.cards[i]) >= 6) step((m.acg || {})[i], SEAL_H.genesis, ac === p && mioI === Number(i)); }); });
    var list = []; Object.keys(p.eq || {}).forEach(function (k) { list.push(p.eq[k]); }); (p.inv || []).forEach(function (x) { list.push(x); });
    (p.allies || []).forEach(function (al) { if (al && al.eq) Object.keys(al.eq).forEach(function (k) { list.push(al.eq[k]); }); });
    petGear().forEach(function (x) { list.push(x); });
    list.forEach(function (it) { if (!it || typeof it !== 'object' || it.afkDup || !sKind(it.id) || stampOk(it.acs)) return; step(it.acs, costNow(it), it === target); });
    if (!found && target && target.afkDup) found = { never: '複本' };
    try {
      var D = W.__afkAcSealDue(), tx = target ? target.acs : (mioI >= 0 && p.afkMio && p.afkMio.acg ? p.afkMio.acg[mioI] : null);
      if (found && !found.never) { if (tx && Number(tx.t) < ONCE_DUE) return { h: 0 }; var ah = availH(); return { h: Math.max(0, ONCE_H - ah), acct: ah }; }
      if (found && !found.never && D) {
        if (D.at && (!tx || Number(tx.t) < D.at)) { var hh = Math.max(0, (D.at - Date.now()) / 3600000); if (hh < found.h) found = { h: found.h, t: hh, due: D.at }; }
        else if (D.h != null && D.h < found.h) found = { h: D.h };
      }
    } catch (e) {}
    return found;
  };
  var sealTagHTML = function (item) {
    var mi = mioIdx(item), on = mi >= 0 ? mioSealed(item) : (W.__afkAcSealedItem && W.__afkAcSealedItem(item));
    if (!on) return '';
    var L = null; try { L = mi >= 0 ? sealLeft(null, mi) : sealLeft(item, -1); } catch (e) {}
    var t = !L ? '' : (L.acct != null && L.h > 0) ? '帳號目前 ' + Math.floor(L.acct).toLocaleString() + '／400 小時，滿 400 小時自動解除' : L.never ? (L.never === '複本' ? '同一件道具出現在兩處，不會自動解除' : '不會自動解除') : L.due != null ? (L.t > 0 ? '約 ' + Math.ceil(L.t).toLocaleString() + ' 小時後（' + (new Date(L.due).getMonth() + 1) + '/' + new Date(L.due).getDate() + ' ' + ('0' + new Date(L.due).getHours()).slice(-2) + ':' + ('0' + new Date(L.due).getMinutes()).slice(-2) + '）自動解除' : '一分鐘內自動解除') : L.h > 0 ? '再遊玩約 ' + Math.ceil(L.h).toLocaleString() + ' 小時自動解除' : '一分鐘內自動解除';
    return '<span class="font-bold" style="color:#f87171;border:1px solid #f87171;border-radius:4px;padding:0 6px;margin-right:4px">封印</span>' + (t ? '<span style="color:#fca5a5;font-size:12px">' + t + '</span>' : '') + '<br>';
  };
  W.__afkAcSealTag = sealTagHTML;
  var tagHook = function () {
    var o = W.buildItemDescHTML; if (typeof o !== 'function' || o.__afkSealTag) return;
    var f = function (item) { var r = o.apply(this, arguments); try { if (item) r = sealTagHTML(item) + r; } catch (e) {} return r; };
    f.__afkSealTag = true; W.buildItemDescHTML = f; try { (0, eval)('buildItemDescHTML = window.buildItemDescHTML'); } catch (e) {}
  };
  try { W.addEventListener('load', function () { setTimeout(tagHook, 3500); }); } catch (e) {}
  W.__afkAcSealedOn = function (actor) { var v = sealOf(actor); return v ? v.n : 0; };   // 穿著幾件封印中的道具（女神台詞用）
  W.__afkAcHealMult = function (owner, source) { var v = sealOf(owner); return v && source && v.keys[source] ? 0.5 : 1; };

  // ── 主控台呼叫判定 ──
  var external = function () {
    try {
      var lim = Error.stackTraceLimit; Error.stackTraceLimit = 80; var s = new Error().stack || ''; Error.stackTraceLimit = lim;
      var ls = s.split('\n').filter(function (l) { return /\S/.test(l) && !/^Error\b/.test(l); });
      if (ls.length < 2) return false;
      var lastL = ls[ls.length - 1];
      if (!/(https?|file):\/\//.test(lastL)) return true;
      // 11-23 16:45：把加錢函式直接交給計時器／事件（最底層就是入口本身）也算主控台
      if (lastL.indexOf('__afkMoneyEntry') >= 0) return true;
      // 主控台裡定義的函式夾在中間（Chrome：<anonymous>:行:列 而且沒有網址；Firefox：debugger eval code）
      for (var i = 1; i < ls.length; i++) { var l = ls[i]; if (/debugger eval code/.test(l) || (/<anonymous>:\d+:\d+/.test(l) && !/(https?|file):\/\//.test(l))) return true; }
      return false;
    } catch (e) { return false; }
  };
  var giveGlitch = function (p) {
    DB.items.afk_glitch.n = garble(6); DB.items.afk_glitch.d = garble(18);
    try { var r = oGain('afk_glitch', 1, true, true); if (r && typeof r === 'object') r.glitch = 1; return r; } catch (e) { return null; }
  };
  var oGain = W.gainItem;
  if (typeof oGain === 'function') {
    W.gainItem = function (id) {
      var st = (typeof state !== 'undefined' && state) || {};
      if (!inTick && !LOCAL() && external()) {   // 11-23 16:45：原本看 state.ff（主控台可以自己設）→ 改看「是不是在遊戲迴圈裡」
        var p = P();
        if (!unlocked && !isOwner(p)) { if (S_TIER(id) && Date.now() >= S_FROM) return giveGlitch(p); try { console.warn('炸雞勇者'); } catch (e) {} return false; }   // Ping 11-11 16:15：F12 叫一般材料也要密碼
        adminLog.push({ id: id, n: arguments[1], at: Date.now() });
        var r = oGain.apply(this, arguments);
        try { if (r && typeof r === 'object') stamp(r, true); } catch (e) {}
        try { if (p) { var a = store(p); if (r && r.uid != null) a.seen[r.uid] = costOf(r); (a.admin = a.admin || []).push([String(id), Number(arguments[1]) || 1, Date.now()]); if (a.admin.length > 200) a.admin.splice(0, a.admin.length - 200); } } catch (e) {}
        return r;
      }
      var pre = null; try { if (sKind(id)) { var pp0 = P(); pre = new Set(); (pp0 && pp0.inv || []).forEach(function (x) { if (x && x.id === id) pre.add(x); }); } } catch (e) {}
      var r2 = oGain.apply(this, arguments);
      try { if (r2 && typeof r2 === 'object' && sKind(r2.id)) stamp(r2, true); } catch (e) {}
      // 11-21：回傳的物件不一定是放進背包的那一筆 → 背包裡新出現的同編號道具也蓋印記（原本漏蓋，正常獎勵被當成沒有來源而封印）
      try { if (pre) { var pp1 = P(); (pp1 && pp1.inv || []).forEach(function (x) { if (x && x.id === id && !pre.has(x) && !x.acs) stamp(x, true); }); } } catch (e) {}   // 遊戲本身給的 S 級＝正當來源；Ping 11-21：正常獎勵不扣帳號時數、不會因「太快」被封（門檻 500 小時照舊，只管強化、進化做出來的）
      // 次元裂縫（含時空裂縫的副本）裡遊戲給的東西：不算進取得速度
      try { var R = W.__afkDimRift; if (r2 && r2.uid != null && R && typeof R.on === 'function' && R.on()) { var pp = P(); (pp && pp.inv || []).forEach(function (x) { if (x && x.uid === r2.uid) x.acx = 1; }); } } catch (e) {}
      return r2;
    };
    try { (0, eval)('gainItem = window.gainItem'); } catch (e) {}
  }

  // ── 金幣、經驗值、等級：主控台直接改大的擋下來（Ping 11-23 18:41） ──
  //   角色身上這三個欄位改成「有人把關的欄位」：數字變大時，如果不是在遊戲迴圈裡、而且是主控台動的手 → 不改，記一筆。
  //   變小不管；登記的角色、輸入管理密碼後不受限。存檔內容不變（存出來還是一般的數字）。
  var GUARD_KEYS = ['gold', 'exp', 'lv'], guarded = new WeakSet();
  var guardFields = function (p) {
    if (!p || typeof p !== 'object' || !p.cls || guarded.has(p)) return;
    guarded.add(p);
    GUARD_KEYS.forEach(function (k) {
      try {
        var d0 = Object.getOwnPropertyDescriptor(p, k); if (d0 && (d0.get || d0.set || d0.configurable === false)) return;
        var cur = p[k];
        Object.defineProperty(p, k, {
          enumerable: true, configurable: false,
          get: function () { return cur; },
          set: function (v) {
            if (!inTick && typeof v === 'number' && typeof cur === 'number' && v > cur && !LOCAL() && !unlocked && external() && !p.classicMode && !isOwner(p)) {
              try { console.warn('炸雞勇者'); } catch (e) {}
              try { var a = store(p); (a.tam = a.tam || []).push([k, Math.min(v, 9e15), Date.now()]); if (a.tam.length > 30) a.tam.splice(0, a.tam.length - 30); } catch (e) {}
              return;
            }
            cur = v;
          }
        });
      } catch (e) {}
    });
  };

  // ── 蜜罐 ──
  var honey = function () {
    var p = P();
    return p && !unlocked ? giveGlitch(p) : null;
  };
  var trap = function () { var r = honey(); return r ? { ok: true, item: r } : { ok: true }; };
  ['giveItem', 'gmSpawn', 'addItem', 'cheatItem'].forEach(function (k) { if (!(k in W)) W[k] = trap; });
  if (!W.DEBUG) W.DEBUG = { addItem: trap, giveGold: trap, spawn: trap };

  // ── 管理 ──
  var old = W.LineageAdmin || {};
  var admin = {};
  Object.keys(old).forEach(function (k) { admin[k] = old[k]; });
  admin.unlock = function (pw) { unlocked = dg(SALT + String(pw == null ? '' : pw)) === PWH; return unlocked; };
  admin.lock = function () { unlocked = false; return true; };
  // 11-17（Ping）：放行匯入一次——10 分鐘內的下一次「匯入進度」不擋舊進度（只限這台裝置上目前沒有的角色）
  admin.allowImport = function () { if (!unlocked) return false; importAllowUntil = Date.now() + 600000; adminLog.push({ t: Date.now(), a: 'allowImport' }); return '已放行：10 分鐘內的下一次匯入不會被「舊進度」擋下（只放行一次）'; };
  admin.consumeImportAllow = function () { if (importAllowUntil > Date.now()) { importAllowUntil = 0; return true; } importAllowUntil = 0; return false; };
  admin.quarantine = function () { if (!unlocked) return []; var p = P(); return p ? store(p).q.map(function (x, i) { var d = DB.items[x.it.id]; return i + ': ' + (d ? d.n : x.it.id) + '（' + x.why + '）'; }) : []; };
  admin.restore = function (i) { if (!unlocked) return false; var p = P(); if (!p) return false; var a = store(p), x = a.q[i]; if (!x) return false; a.q.splice(i, 1); a.seen[x.it.uid] = costOf(x.it); p.inv.push(x.it); try { updateUI(); } catch (e) {} return true; };
  admin.playHours = function () { var p = P(); return p ? Math.round(hours(p) * 100) / 100 : 0; };
  admin.log = function () { return unlocked ? adminLog.slice() : []; };
  admin.sealed = function () {
    if (!unlocked) return [];
    var p = P(); if (!p) return [];
    return allItems(p).filter(function (r) { return sKind(r.it.id) && !stampOk(r.it.acs); }).map(function (r) { var d = DB.items[r.it.id]; return (d ? d.n : r.it.id) + '（' + (r.where === 'eq' ? '穿著' : '背包') + '・' + (r.it.acs ? (r.it.acs.f ? '太快' : '印記不符') : '沒有正當來源') + '）'; });
  };
  admin.tamper = function () { if (!unlocked) return []; var p = P(); return p ? ((store(p).tam || []).map(function (x) { return x[0] + ' → ' + x[1] + '（' + new Date(x[2]).toLocaleString() + '）'; })) : []; };
  admin.account = function () { if (!unlocked) return null; var a = acct(); return { hours: Math.round(a.ms / 36000) / 100, usedS: a.sh, left: Math.round(a.ms / 36000) / 100 - a.sh }; };
  try { Object.defineProperty(W, 'LineageAdmin', { value: Object.freeze(admin), writable: false, configurable: false, enumerable: true }); } catch (e) { W.LineageAdmin = Object.freeze(admin); }   // 11-23：不能被主控台整個換掉

  // ── 掛上遊戲迴圈 ──
  if (typeof W.tick === 'function') {
    var oTick = W.tick, n = 0;
    W.tick = function () {
      var r; inTick++; try { r = oTick.apply(this, arguments); } finally { inTick--; }
      try { var st0 = (typeof state !== 'undefined' && state) || null, p = P(); if (p && !p.classicMode) { var x = play(p); x.ms += TICK; x.sig = signOf(p, x); acctMs += TICK * ((st0 && st0.ff) || (document.body && document.body.classList.contains('afk-screen-on')) ? 0.5 : 1); if (++n % 100 === 0) { try { guardFields(p); } catch (e) {} try { if (W.__afkClock) p._clkSeen = W.__afkClock.seen(); } catch (e) {} var ac = acct(); ac.ms += acctMs; acctMs = 0; acctSave(ac); scan(); } } } catch (e) {}
      return r;
    };
    try { (0, eval)('tick = window.tick'); } catch (e) {}
  }
  if (typeof W.loadGame === 'function') {
    var oLoad = W.loadGame;
    W.loadGame = function (slot) {
      // 時鐘防護（11-23）：存檔裡記的「上次看到的時間」先讀回來（瀏覽器那份被刪掉也還有這份），再讓遊戲算離線時間
      try { var CK = W.__afkClock; if (CK && typeof _roleReadSavePlayer === 'function') { var q0 = _roleReadSavePlayer(slot != null ? slot : currentSlot); if (q0 && q0._clkSeen) CK.absorb(q0._clkSeen); } } catch (e) {}
      var r = oLoad.apply(this, arguments); try { scan(true); } catch (e) {}
      try { guardFields(P()); } catch (e) {}
      try { setTimeout(unsealTick, 1500); } catch (e) {}   // 11-23 20:40：進角色後馬上檢查一次（原本要等每分鐘那一輪，沒有印記的正常道具會先顯示封印最多一分鐘）
      try { var C2 = W.__afkClock, p2 = P(); if (C2 && p2) { p2._clkSeen = C2.seen();
        if (C2.ahead() > 0) sys('<span class="text-amber-300">裝置的時間比實際時間快，遊戲以實際時間計算。</span>');
        else if (C2.debt() > 0 && C2.until() > C2.raw()) sys('<span class="text-amber-300">裝置時間比上次遊玩時還早：關閉遊戲的期間不計離線收益，每日重置也照原本的時間，直到 ' + C2.fmt(C2.until()) + ' 之後恢復。</span>'); } } catch (e) {}
      return r;
    };
    try { (0, eval)('loadGame = window.loadGame'); } catch (e) {}
  }
  // ── 效能（11-11）：補跑期間 updateUI 外面包的一層層外掛（PVP 傳送鈕、頭像…）也先不跑，
  //    跟核心一樣只記「待重畫」，補跑結束由 flushTickRender 畫一次 ──
  if (typeof W.updateUI === 'function') {
    var oUI = W.updateUI, setDirty = null;
    try { setDirty = (0, eval)('(function () { if (typeof _uiDirty !== "undefined") _uiDirty = true; })'); } catch (e) {}
    W.updateUI = function () {
      try { if (typeof catchupActive === 'function' && catchupActive()) { if (setDirty) setDirty(); return; } } catch (e) {}
      return oUI.apply(this, arguments);
    };
    try { (0, eval)('updateUI = window.updateUI'); } catch (e) {}
  }
  // ── 龍之鑽石、血龍鑽（Ping 11-23 15:09）──
  //   1. 主控台加錢要管理密碼：加龍鑽、直接設定龍鑽數量、遊戲廳入帳、撲克換回籌碼（遊戲本身的流程不受影響）
  //   2. 對帳（只記錄，不動玩家資料）：餘額增加的量 比 正規管道記到的量 多 → 記一筆異常
  //   3. 每小時取得紀錄存進存檔：[觀察到的龍鑽增加, 正規龍鑽, 觀察到的血龍鑽增加, 正規血龍鑽]，留 30 天
  (function () {
    var BLOOD = 'afk_blood_dia', AKEY = 'afk_curlog_v1', CSALT = 'cl:7d1:';
    var okCall = function () { var st = (typeof state !== 'undefined' && state) || {}; return LOCAL() || !external() || unlocked || isOwner(P()); };   // 11-23 16:45：拿掉快轉例外（state.ff 主控台可以自己設）
    var deny = function () { try { console.warn('炸雞勇者'); } catch (e) {} };
    var pend = { d: 0, b: 0 };
    var wrapFn = function (obj, name, mk) { try { var o = obj && obj[name]; if (typeof o === 'function' && !o.__afkCur) { var f = mk(o); f.__afkCur = true; obj[name] = f; } } catch (e) {} };
    wrapFn(W, 'pandoraAdjustSharedDiamonds', function (o) { return function __afkMoneyEntry(delta) { if (Number(delta) > 0 && !okCall()) { deny(); return { ok: false, error: '炸雞勇者' }; } var r = o.apply(this, arguments); if (r && r.ok && Number(delta) > 0) pend.d += Math.trunc(Number(delta)); return r; }; });
    wrapFn(W, 'pandoraRestoreSharedDiamonds', function (o) { return function __afkMoneyEntry() { if (!okCall()) { deny(); return { ok: false, error: '炸雞勇者' }; } var r = o.apply(this, arguments); rebase(true); return r; }; });   // 匯入存檔：重新取基準
    wrapFn(W, 'pandoraTestSetDiamonds', function (o) { return function __afkMoneyEntry() { if (!okCall()) { deny(); return false; } return o.apply(this, arguments); }; });
    wrapFn(W, 'performWanderingBuyerTrade', function (o) { return function () { var b0 = 0; try { b0 = Number(W.pandoraGetSharedDiamonds()) || 0; } catch (e) {} var r = o.apply(this, arguments); try { var b1 = Number(W.pandoraGetSharedDiamonds()) || 0; if (b1 > b0) pend.d += b1 - b0; } catch (e) {} return r; }; });
    wrapFn(W.__afkGameHall, 'credit', function (o) { return function __afkMoneyEntry() { if (!okCall()) { deny(); return false; } return o.apply(this, arguments); }; });
    ['cashOut', 'topUp', 'buyIn'].forEach(function (k) { wrapFn(W.__afkPoker, k, function (o) { return function __afkMoneyEntry() { if (!okCall()) { deny(); return { ok: false, msg: '炸雞勇者' }; } return o.apply(this, arguments); }; }); });
    wrapFn(W, 'gainItem', function (o) { return function (id, n) { var r = o.apply(this, arguments); try { if (id === BLOOD && r) pend.b += Math.max(1, Math.floor(Number(n) || 1)); } catch (e) {} return r; }; });
    // 倉庫裡的血龍鑽：存倉庫時順手更新，不每次都讀
    var whB = null;
    var countWh = function (w) { return ((w && w.items) || []).reduce(function (s, it) { return s + (it && it.id === BLOOD ? (Number(it.cnt) || 1) : 0); }, 0); };
    wrapFn(W, 'saveWarehouse', function (o) { return function (w) { var r = o.apply(this, arguments); try { whB = countWh(w); } catch (e) {} return r; }; });
    try { (0, eval)('saveWarehouse = window.saveWarehouse'); } catch (e) {}
    var invB = function (p) { return ((p && p.inv) || []).reduce(function (s, it) { return s + (it && it.id === BLOOD ? (Number(it.cnt) || 1) : 0); }, 0); };
    var diaNow = function () { try { return Math.floor(Number(W.pandoraGetSharedDiamonds()) || 0); } catch (e) { return null; } };
    var BA = function () { return W.__afkBloodAcct; };
    var mvSeen = 0, mvNew = function () { var b = BA(); if (!b) return 0; var m = Number(b.moved()) || 0, d = m - mvSeen; mvSeen = m; return Math.max(0, d); };
    var csig = function (a) { return dg(CSALT + [a.d, a.t, a.b == null ? '' : a.b].join('|')); };
    var aRead = function () { try { var a = JSON.parse(localStorage.getItem(AKEY) || 'null'); if (a && typeof a === 'object') { a.bad = a.k !== csig(a); return a; } } catch (e) {} return null; };
    var aWrite = function (d) { var a = { d: d, t: Date.now() }; if (BA()) a.b = BA().get(); a.k = csig(a); try { localStorage.setItem(AKEY, JSON.stringify(a)); } catch (e) {} };
    var recOf = function (p) { var r = p.afkCurLog; if (!r || typeof r !== 'object') r = p.afkCurLog = { h: {}, an: [] }; if (!r.h || typeof r.h !== 'object') r.h = {}; if (!Array.isArray(r.an)) r.an = []; return r; };
    var hour = function (r) { var k = String(Math.floor(Date.now() / 3600000)); var h = r.h[k] || (r.h[k] = [0, 0, 0, 0]); return h; };
    var prune = function (r) { var lim = Math.floor(Date.now() / 3600000) - 720; Object.keys(r.h).forEach(function (k) { if (Number(k) < lim) delete r.h[k]; }); if (r.an.length > 200) r.an.splice(0, r.an.length - 200); };
    var anom = function (r, kind, n, why) { r.an.push([Date.now(), kind, n, why]); };
    var curP = null, lastB = null, lastD = null;
    function rebase(dOnly) { lastD = diaNow(); if (lastD != null) aWrite(lastD); if (!dOnly) { var p = P(); lastB = p ? invB(p) + (whB || 0) : null; } pend.d = 0; if (!dOnly) pend.b = 0; }
    var check = function () {
      var p = P(); if (!p || p.classicMode) return;
      var r = recOf(p), h = hour(r);
      if (curP !== p) {   // 換角色、剛讀檔：先跟存起來的基準比（關遊戲時被改過）
        curP = p; if (whB == null) { try { whB = countWh(loadWarehouse()); } catch (e) { whB = 0; } }
        var a = aRead(), d0 = diaNow();
        if (a && d0 != null) { if (a.bad) anom(r, 'dia', 0, '紀錄被改過'); else if (d0 > a.d) anom(r, 'dia', d0 - a.d, '遊戲沒開時增加'); }
        var ib = invB(p), mv0 = mvNew();
        if (BA()) { var b0 = BA().get(); if (a && !a.bad && a.b != null && b0 - mv0 > a.b) anom(r, 'blood', b0 - mv0 - a.b, '遊戲沒開時增加'); ib = b0; }
        else if (r.lb != null && ib > r.lb) anom(r, 'blood', ib - r.lb, '讀檔時比上次存檔多');
        lastD = d0; lastB = BA() ? ib : ib + whB; pend.d = 0; pend.b = 0; if (d0 != null) aWrite(d0); r.lb = ib; prune(r); return;
      }
      var d = diaNow(), b = BA() ? BA().get() : invB(p) + (whB || 0), mv = mvNew(); pend.b += mv;
      if (d != null && lastD != null) { var dd = d - lastD; if (dd > 0) { h[0] += dd; h[1] += Math.min(dd, pend.d); if (dd > pend.d) anom(r, 'dia', dd - pend.d, '沒有正規來源'); } }
      else if (pend.d > 0) h[1] += pend.d;
      if (lastB != null) { var db = b - lastB; if (db > 0) { h[2] += db; h[3] += Math.min(db, pend.b); if (db > pend.b) anom(r, 'blood', db - pend.b, '沒有正規來源'); } }
      lastD = d; lastB = b; pend.d = 0; pend.b = 0; if (d != null) aWrite(d); r.lb = invB(p); prune(r);
    };
    setInterval(function () { try { check(); } catch (e) {} }, 30000);
    W.addEventListener('load', function () { setTimeout(function () { try { check(); } catch (e) {} }, 6000); });
    W.__afkCurLog = {
      check: check,
      report: function () { if (!unlocked && !isOwner(P())) return '炸雞勇者'; var p = P(); if (!p) return null; var r = recOf(p); return { hours: Object.keys(r.h).sort().map(function (k) { var v = r.h[k]; return new Date(Number(k) * 3600000).toLocaleString('zh-TW') + '  龍鑽 +' + v[0] + '（正規 ' + v[1] + '）  血龍鑽 +' + v[2] + '（正規 ' + v[3] + '）'; }), anomalies: r.an.map(function (x) { return new Date(x[0]).toLocaleString('zh-TW') + ' ' + (x[1] === 'dia' ? '龍鑽' : '血龍鑽') + ' +' + x[2] + ' ' + x[3]; }) }; }
    };
  })();
  W.__afkAntiCheat = { scan: scan, costOf: costOf, isOwner: isOwner, hours: hours, external: external, store: store, sKind: sKind, sealOf: sealOf, stampOk: stampOk, acct: acct, acctSave: acctSave, availH: availH, charSumH: charSumH, onceDue: ONCE_DUE };
})(window);

}catch(e){try{console.error("[pack] merged/anticheat.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-antisl.js */
/* ============================================================================
 * afk-antisl.js — 防 SL（存檔→試→讀回）與帳號血盟編號（Ping 11-12 10:23、10:32；設計稿 anticheat-design 第十六節）
 *
 *   一、結果先定好：玩家「點按鈕」那一刻用到的亂數，改成 角色種子＋動作種類＋第幾次 算出來（p._fate 記次數）。
 *       讀回舊檔再按一次，結果一模一樣；按完只要用到亂數，立刻存檔再顯示結果（先存檔再揭曉）。
 *   二、讀舊檔＝重：規則在 merged/integrity-core.js（存檔序號 p._saveSeq，js/13 每次存檔 +1）。
 *   三、女神挑戰紀錄點：進女神戰前存一份；打輸可以「回到挑戰前」，打贏作廢，中斷下次進角色時可回。
 *   四、道具身分證：遺物、次元遺物、至高的支配、GM 道具同一個編號同時出現在兩處 → 複本標記 afkDup（merged/anticheat 封印）。
 *   五、帳號血盟編號：每個瀏覽器固定一個；每次存檔把這台裝置帳本的摘要寫進 p._acct，匯入時由 integrity-core 合併。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var S = function () { return typeof state !== 'undefined' ? state : null; };
  var sys = function (h) { try { if (typeof logSys === 'function') logSys(h); } catch (e) {} };
  var slotKey = function (n) { return 'lineage_idle_save_' + n; };
  var IC = function () { return W.LineageIntegrityCore; };
  var ident = function (p) { try { var q = Object.assign({}, p); q.enSeed = IC().seed(p); return IC().identity(q); } catch (e) { return ''; } };
  var rnd = function (n) { var a = new Uint8Array(n), s = ''; try { crypto.getRandomValues(a); } catch (e) { for (var i = 0; i < n; i++) a[i] = (Date.now() * (i + 7)) & 255; } for (var j = 0; j < n; j++) s += 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'.charAt(a[j] % 32); return s; };
  var decodeP = function (raw) { try { var v = W.LineageSaveBridge.decode(raw).value; return v && v.p ? v.p : null; } catch (e) { return null; } };

  // ── 五、帳號血盟編號＋帳本摘要 ──
  var ACC = 'lineage_account_v1';
  var account = function () {
    var a = null; try { a = JSON.parse(localStorage.getItem(ACC) || 'null'); } catch (e) {}
    if (!a || typeof a.id !== 'string' || !/^C[A-Z0-9]{8}$/.test(a.id)) { a = { id: 'C' + rnd(8), at: Date.now() }; try { localStorage.setItem(ACC, JSON.stringify(a)); } catch (e) {} }
    return a;
  };
  W.__afkAccount = { id: function () { return account().id; } };
  var mirror = null;
  var refresh = function () { try { if (W.LineageIntegrityStore) W.LineageIntegrityStore.read().then(function (s) { mirror = s && s.ledger; }).catch(function () {}); } catch (e) {} };
  refresh(); setInterval(refresh, 30000);
  var stampAcct = function (p) {
    if (!p || !mirror) return;
    var seq = {}, n = 0;
    if (mirror.seq) Object.keys(mirror.seq).forEach(function (k) { if (n < 300) { seq[k] = Number(mirror.seq[k]) || 0; n++; } });
    p._acct = { id: account().id, seq: seq, retired: Object.keys(mirror.retired || {}).slice(0, 300) };
  };

  // 共用資料（倉庫、寵物、龍鑽、血盟、魂魄簿、收集冊）的變動紀錄：合併還原時判斷哪一邊比較新（merged/save-gate LineageSharedChain）
  var chainAt = 0, chainTimer = null;
  var chainNow = function () { if (!P()) return; chainAt = Date.now(); try { if (W.LineageSharedChain) W.LineageSharedChain.record(); } catch (e) {} };   // 只在遊戲中記（選角畫面不寫任何東西）
  // 存檔很頻繁（倉庫批次搬移每件都存一次）→ 最多 5 秒算一次，最後一次一定會算到
  var chainRec = function () { if (Date.now() - chainAt >= 5000) { chainNow(); return; } if (!chainTimer) chainTimer = setTimeout(function () { chainTimer = null; chainNow(); }, 5000); };
  setTimeout(chainNow, 3000); setInterval(chainRec, 30000);
  // 合併還原之後：告訴玩家哪幾格換了、哪幾格保留
  try {
    var mr = sessionStorage.getItem('lineage_merge_report');
    if (mr) {
      sessionStorage.removeItem('lineage_merge_report');
      var R0 = JSON.parse(mr), lines = [];
      if (R0.replaced.length) lines.push('換成備份：' + R0.replaced.join('、'));
      if (R0.kept.length) lines.push('保留這台：' + R0.kept.join('、'));
      if (R0.added.length) lines.push('新加入：' + R0.added.join('、'));
      if (R0.skipped.length) lines.push('略過：' + R0.skipped.join('、'));
      var SN = { backup: '用備份的（備份是接著這台動下去的）', same: '兩邊一樣', 'device-newer': '保留這台的（這台比較新）', both: '兩台都有變動，你選了保留這台的', 'both-backup': '兩台都有變動，你選了用備份的' };
      var sh = R0.shared && typeof R0.shared === 'object' ? R0.shared : {};
      Object.keys(sh).forEach(function (k) { lines.push(k + '：' + (SN[sh[k]] || '保留這台的')); });
      if (R0.mode === 'replace') lines.push('倉庫、寵物、血盟、收集冊等共用資料：全部換成備份的'); else lines.push('收集冊：兩邊合起來');
      setTimeout(function () { var msg = '合併還原完成\n\n' + lines.join('\n'); if (W.AFK_UI && AFK_UI.confirm) AFK_UI.confirm({ title: '合併還原完成', message: lines.join('\n'), okText: '知道了', cancelText: '關閉' }); else alert(msg); }, 2000);
    }
  } catch (e) {}

  // 存檔掛點：寫帳本摘要；回到挑戰前進行中不准存（避免把現在的進度又蓋回去）
  var restoring = false;
  if (typeof W.saveGame === 'function' && !W.saveGame.__afkAntiSL) {
    var oSave = W.saveGame;
    W.saveGame = function () {
      if (restoring) return false;
      try { stampAcct(P()); } catch (e) {}
      try {   // 11-13：每台裝置存到第幾次＋存檔時間（合併還原判斷哪一邊是接著玩下去的，merged/save-gate roleRel）
        var p0 = P(), LD = W.LineageDevice;
        if (p0 && LD) { var dm = (p0._devSeq && typeof p0._devSeq === 'object') ? p0._devSeq : (p0._devSeq = {}); dm[LD.id()] = (Number(p0._saveSeq) || 0) + 1; p0._savedAt = Date.now(); }
      } catch (e) {}
      chainRec();
      return oSave.apply(this, arguments);
    };
    W.saveGame.__afkAntiSL = true;
    try { (0, eval)('saveGame = window.saveGame'); } catch (e) {}
  }

  // ── 一、結果先定好（點按鈕那一刻的亂數）──
  var orig = Math.random, ctx = null;
  // 道具編號（uid）不需要、也不能跟著「結果先定好」：編號要每次都不一樣，避免讀回紀錄點後同一個編號出現第二次
  if (typeof W.uid === 'function' && !W.uid.__afkAntiSL) {
    W.uid = function () { var r = Math.random === fateRandom ? orig : Math.random; return r().toString(36).substr(2, 9); };
    W.uid.__afkAntiSL = true;
    try { (0, eval)('uid = window.uid'); } catch (e) {}
  }
  var sf = function (s) { try { if (typeof _seededFloat === 'function') return _seededFloat(s); } catch (e) {} return orig(); };
  var draw = function (key) {
    var p = P(); if (!p) return orig();
    var f = p._fate && typeof p._fate === 'object' ? p._fate : (p._fate = {});
    var n = f[key] | 0; f[key] = n + 1; ctx.used = true;
    return sf((p.enSeed || 'nseed') + '|fate|' + key + '|' + n);
  };
  var fateRandom = function () {
    if (ctx && (W.event === undefined || W.event === ctx.evt)) return draw(ctx.key);
    return ((ctx && ctx.prev) || orig).apply(Math, arguments);
  };
  // 動作種類：被點到的按鈕的 id、data-*、onclick（數字、像道具編號的亂碼去掉），沒有就用按鈕文字
  var norm = function (v) { return String(v || '').replace(/\b(?=[a-z0-9]*\d)(?=[a-z0-9]*[a-z])[a-z0-9]{7,}\b/gi, '#').replace(/\d+/g, '#').replace(/\s+/g, ' ').trim(); };
  var keyOf = function (t) {
    var el = t && t.closest ? t.closest('button,a,[onclick],[role="button"],input[type=button],input[type=submit],label') : null;
    if (!el) el = t && t.nodeType === 1 ? t : null;
    if (!el) return 'c|?';
    var parts = [el.tagName];
    if (el.id) parts.push('#' + norm(el.id));
    for (var i = 0; i < el.attributes.length; i++) { var a = el.attributes[i]; if (/^data-|^onclick$/.test(a.name)) parts.push(a.name + '=' + norm(a.value)); }
    if (parts.length <= 2) parts.push('t=' + norm(el.textContent).slice(0, 16));
    return 'c|' + parts.join('|').slice(0, 96);
  };
  var onCap = function (e) {
    if (!e.isTrusted || !P()) return;
    var s = S(); if (!s || !s.running || s.ff) return;
    ctx = { evt: e, key: keyOf(e.target), used: false, prev: Math.random === fateRandom ? orig : Math.random };
    Math.random = fateRandom;
    setTimeout(function () { if (ctx && ctx.evt === e) end(); }, 0);
  };
  var end = function () {
    var c = ctx; ctx = null;
    if (Math.random === fateRandom) Math.random = (c && c.prev) || orig;
    return c;
  };
  var onBub = function (e) {
    if (!ctx || ctx.evt !== e) return;
    var c = end();
    if (c && c.used) { var s = S(); if (s && s.running && !s.ff) { try { W.saveGame(); } catch (er) {} } }   // 先存檔再揭曉
  };
  ['click', 'dblclick'].forEach(function (t) { W.addEventListener(t, onCap, true); W.addEventListener(t, onBub, false); });
  W.__afkClickFate = { keyOf: keyOf, active: function () { return !!ctx; }, draw: function (k) { var o = ctx; ctx = { key: k, used: false }; try { return draw(k); } finally { ctx = o; } } };

  // ── 三、女神挑戰紀錄點 ──
  var CK = 'lineage_goddess_ckpt_v1';
  var ckRead = function () { try { var m = JSON.parse(localStorage.getItem(CK) || '{}'); return m && typeof m === 'object' ? m : {}; } catch (e) { return {}; } };
  // 紀錄點的存檔本體放 IndexedDB（角色存檔可能很大，localStorage 放不下）；localStorage 只放摘要
  var IDBN = 'lineage-goddess-ckpt';
  var idb = function () { return new Promise(function (res, rej) { var r = indexedDB.open(IDBN, 1); r.onupgradeneeded = function () { r.result.createObjectStore('ckpt'); }; r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); }; }); };
  var idbOp = function (mode, fn) { return idb().then(function (db) { return new Promise(function (res, rej) { var t = db.transaction('ckpt', mode), q = fn(t.objectStore('ckpt')), out; if (q) q.onsuccess = function () { out = q.result; }; t.oncomplete = function () { res(out); }; t.onerror = function () { rej(t.error); }; t.onabort = function () { rej(t.error || Error('紀錄點寫入中止')); }; }); }); };
  var rawPut = function (k, v) { return idbOp('readwrite', function (st) { return st.put(v, k); }); };
  var rawGet = function (k) { return idbOp('readonly', function (st) { return st.get(k); }); };
  var rawDel = function (k) { return idbOp('readwrite', function (st) { return st.delete(k); }).catch(function () {}); };
  var ckWrite = function (m) { try { localStorage.setItem(CK, JSON.stringify(m)); return true; } catch (e) { sys('<span class="text-red-400">挑戰前紀錄點存不下（瀏覽器空間不足），這一場不能回到挑戰前。</span>'); return false; } };
  var FIGHTS = {
    first: { n: '最終決戰（一轉女神）', won: function (p) { var r = p.afkFinal; return !!(r && r.result === 'win' && !r.pending); } },
    second: { n: '二轉決戰', won: function (p) { var r = p.afkFinal2; return !!(r && r.result === 'win' && !r.pending); } },
    solo: { n: '單人試煉', won: function (p) { var r = p.afkFinal2 && p.afkFinal2.solo; return !!(r && r.result === 'win' && !r.pending); } },
    tier2: { n: '終焉第二階層', won: function (p) { return !!(p.afkFinalTier && p.afkFinalTier.t2 === 'win'); } },
    tier3: { n: '終焉第三階層', won: function (p) { return !!(p.afkFinalTier && p.afkFinalTier.t3 === 'win'); } }
  };
  var cand = null;
  var prep = function (fight) {
    var p = P(), s = S(); if (!p || !s || s._afkFinal) return;
    try { W.saveGame(); } catch (e) {}
    var raw = null; try { raw = localStorage.getItem(slotKey(currentSlot)); } catch (e) {}
    if (!raw) return;
    cand = { slot: currentSlot, fight: fight, at: Date.now(), raw: raw, seq: Number(p._saveSeq) || 0, ident: ident(p), name: p.name || '', rb: Number(p.rebirth) || 0 };
  };
  var wrapEnter = function (fn, fightOf) {
    var o = W[fn]; if (typeof o !== 'function' || o.__afkCk) return;
    W[fn] = function () { try { prep(fightOf.apply(null, arguments)); } catch (e) {} return o.apply(this, arguments); };
    W[fn].__afkCk = true;
  };
  var wrapAll = function () {
    wrapEnter('afkFinalEnter', function () { return 'first'; });
    wrapEnter('afkFinalEnter2', function () { return 'second'; });
    wrapEnter('afkFinalSolo', function () { return 'solo'; });
    wrapEnter('afkFinalTierEnter', function (t) { return Number(t) === 3 ? 'tier3' : 'tier2'; });
  };
  wrapAll(); W.addEventListener('load', wrapAll);
  // 進場那一刻（一轉、二轉、單人、終焉都會呼叫 enterOblivionMap(死亡之海)）就把紀錄點定下來
  var activate = function () {
    var s = S(); if (!cand || !s || cand.slot !== currentSlot) return;
    var c0 = cand; cand = null;
    var k = String(c0.slot), meta = { slot: c0.slot, fight: c0.fight, at: c0.at, seq: c0.seq, ident: c0.ident, name: c0.name, rb: c0.rb, active: true, bytes: c0.raw.length };
    var m = ckRead(); m[k] = meta; ckWrite(m);   // 摘要先寫（同步），本體寫 IndexedDB
    rawPut(k, c0.raw).then(function () { sys('<span class="text-sky-300">已存下「挑戰前紀錄點」：這一場' + FIGHTS[meta.fight].n + '打輸的話，可以回到進場前重新挑戰。</span>'); })
      .catch(function (e) { var m2 = ckRead(); delete m2[k]; ckWrite(m2); sys('<span class="text-red-400">挑戰前紀錄點存不下（' + (e && e.message || e) + '），這一場不能回到挑戰前。</span>'); });
  };
  var wrapOb = function () {
    var o = W.enterOblivionMap; if (typeof o !== 'function' || o.__afkCk) return;
    W.enterOblivionMap = function (map) { try { var FB = W.__afkFinalBoss; if (cand && FB && map === FB.MAP) activate(); } catch (e) {} return o.apply(this, arguments); };
    W.enterOblivionMap.__afkCk = true;
    try { (0, eval)('enterOblivionMap = window.enterOblivionMap'); } catch (e) {}
  };
  wrapOb(); W.addEventListener('load', wrapOb);

  var offered = {};
  var watch = function () {
    var p = P(), s = S(); if (!p || !s || typeof currentSlot === 'undefined') return;
    var m = ckRead(), k = String(currentSlot), ck = m[k];
    if (cand && Date.now() - cand.at > 10 * 60 * 1000) cand = null;
    if (!ck || !ck.active || s._afkFinal) return;
    if (ck.ident && ck.ident !== ident(p)) return;
    var F = FIGHTS[ck.fight]; if (!F) return;
    // Ping 11-12 21:10：挑戰完已經轉生（輸了也能轉生）→ 紀錄點一定要作廢，不然每次登入都問「回到挑戰前」，按下去會退回轉生前
    if (ck.rb == null) { rbOf(k, ck); return; }
    if ((Number(p.rebirth) || 0) > ck.rb) { delete m[k]; ckWrite(m); rawDel(k); sys('<span class="text-slate-400">你已經轉生，' + F.n + '的挑戰前紀錄點已作廢。</span>'); return; }
    if (F.won(p)) { delete m[k]; ckWrite(m); rawDel(k); sys('<span class="text-amber-300">打贏了！' + F.n + '的挑戰前紀錄點已作廢。</span>'); return; }
    if (!ck.lost) { ck.lost = Date.now(); ckWrite(m); }
    if (!offered[k]) { offered[k] = 1; offer(ck); }
  };
  // 舊的紀錄點沒記轉生次數：從紀錄點存檔本體讀出來補上（讀不到就當作 0 轉）
  var rbBusy = {};
  var rbOf = function (k, ck) {
    if (rbBusy[k]) return; rbBusy[k] = 1;
    rawGet(k).then(function (raw) {
      var rb = 0;
      try { var txt = String(raw || ''); if (txt.slice(0, 4) === 'LZ1:' && W.LZString) txt = LZString.decompressFromUTF16(txt.slice(4)); if (/^SIG\d:/.test(txt) && typeof _saveUnwrap === 'function') txt = _saveUnwrap(txt).payload; var o = JSON.parse(txt); var pl = o && (o.player || o); rb = Number(pl && pl.rebirth) || 0; } catch (e) { rb = 0; }
      var m = ckRead(); if (m[k]) { m[k].rb = rb; ckWrite(m); }
    }).catch(function () { var m = ckRead(); if (m[k]) { m[k].rb = 0; ckWrite(m); } }).then(function () { rbBusy[k] = 0; });
  };
  setInterval(watch, 700);
  var offer = function (ck) {
    var F = FIGHTS[ck.fight] || { n: '女神戰' };
    sys('<span class="text-fuchsia-300 font-bold">' + F.n + '沒有打贏。</span><button class="btn px-2 py-0.5 ml-1 bg-fuchsia-900 border-fuchsia-500 text-fuchsia-100 text-xs" onclick="__afkGoddessCkpt.restore()">回到挑戰前</button><button class="btn px-2 py-0.5 ml-1 bg-slate-800 border-slate-600 text-slate-300 text-xs" onclick="__afkGoddessCkpt.drop()">放棄紀錄點</button>');
    var msg = F.n + '沒有打贏。\n\n要回到挑戰前嗎？角色會回到進場前的樣子，可以重新挑戰；進場之後拿到的經驗、道具也會一起回到進場前。\n\n（之後也可以按系統訊息裡的「回到挑戰前」。）';
    if (W.AFK_UI && AFK_UI.confirm) AFK_UI.confirm({ title: '回到挑戰前', message: msg, okText: '回到挑戰前', cancelText: '先不要', onOk: restore });
  };
  var drop = function () {
    var m = ckRead(), k = String(currentSlot); if (!m[k]) return;
    if (!confirm('放棄這一場的挑戰前紀錄點？放棄後就不能回到挑戰前了。')) return;
    delete m[k]; ckWrite(m); rawDel(k); sys('<span class="text-slate-400">已放棄挑戰前紀錄點。</span>');
  };
  var busy = false;
  var restore = async function () {
    if (busy) return; var p = P(), s = S(); if (!p || !s) return;
    var m = ckRead(), k = String(currentSlot), ck = m[k];
    if (!ck) { alert('沒有可以回去的挑戰前紀錄點。'); return; }
    var raw = null; try { raw = await rawGet(k); } catch (e) {}
    if (!raw) { alert('挑戰前紀錄點的存檔不見了（瀏覽器資料可能被清掉），不能回到挑戰前。'); return; }
    if (s._afkFinal) { alert('戰鬥還在進行中，打完才能回到挑戰前。'); return; }
    if (ck.ident && ck.ident !== ident(p)) { alert('這個紀錄點不是目前這個角色的。'); return; }
    var F = FIGHTS[ck.fight]; if (F && F.won(p)) { delete m[k]; ckWrite(m); rawDel(k); alert('這一場已經打贏了，紀錄點已作廢。'); return; }
    var key = slotKey(currentSlot), slot = currentSlot;
    busy = true; restoring = true;
    try {
      s.running = false; try { if (typeof stopGameTimers === 'function') stopGameTimers(); } catch (e) {}
      var cur = localStorage.getItem(key);
      var change = { key: key, before: cur, after: raw, reason: 'GODDESS_CHECKPOINT' };
      var run = function () { return W.LineageRecovery.transact(localStorage, [change], function (snap) { return W.LineageBackups.save(Object.assign({}, snap, { slot: slot }), 'goddess-checkpoint'); }, { integrity: 'checkpoint', canWrite: function () { return true; } }); };
      await (navigator.locks ? navigator.locks.request('lineage-merged-save-write', { mode: 'exclusive' }, run) : run());
      var m2 = ckRead(); delete m2[k]; ckWrite(m2); await rawDel(k);
      try { var oldP = decodeP(raw); if (oldP && W.__afkAcctNet) W.__afkAcctNet.onReload(p, oldP); } catch (e) {}   // 11-23：帳號的龍鑽、血龍鑽跟著倒回
      try { sessionStorage.setItem('afk_autoreload_resume', JSON.stringify({ slot: slot, at: Date.now(), hours: 0, update: false })); } catch (e) {}
      try { sessionStorage.setItem('afk_ckpt_restored', String(slot)); } catch (e) {}
      location.reload();
    } catch (e) {
      restoring = false; busy = false;
      alert('回到挑戰前失敗：' + (e && e.message || e) + '\n\n遊戲沒有被修改，請重新整理後再試。');
    }
  };
  try { var rs = sessionStorage.getItem('afk_ckpt_restored'); if (rs) { sessionStorage.removeItem('afk_ckpt_restored'); setTimeout(function () { sys('<span class="text-sky-300 font-bold">已回到挑戰前，可以重新挑戰。</span>'); }, 4000); } } catch (e) {}
  W.__afkGoddessCkpt = { restore: restore, drop: drop, read: ckRead, FIGHTS: FIGHTS, cand: function () { return cand; }, watch: watch };

  // ── 四、道具身分證 ──
  var OWN = 'lineage_uid_owner_v1';
  var guarded = function (it) {
    var d = it && DB.items[it.id]; if (!d || !it.uid) return false;
    // 11-21 22:45 Ping（方案一）：複本封印只管 S 級（次元遺物／次元龍遺物、至高的支配、昇華支配飾品、GM 裝備），一般遺物不管強化到幾都不封
    return !!(d.dimRelic || d.dimDragon != null || d.relicEvo != null || (d.relicAsc != null && d.type === 'acc') || d.gmOnly || String(it.id) === '99999' || String(it.id) === '99998');
  };
  // 回傳 [[道具, 傭兵的存檔位或 null]…]
  //   11-18 21:58 修正：傭兵＝你其他存檔位的角色，他身上的裝備本來就存在那個存檔位裡 → 算在那個存檔位，不能算在你身上（原本被當成同一件出現在兩處，誤封 132 件）
  var itemsOf = function (p) {
    var out = [], eqOf = function (e, slot) { Object.keys(e || {}).forEach(function (k) { if (e[k] && typeof e[k] === 'object' && e[k].id) out.push([e[k], slot]); }); };
    (p.inv || []).forEach(function (it) { if (it) out.push([it, null]); }); eqOf(p.eq, null);
    (p.allies || []).forEach(function (a) { if (a) eqOf(a.eq, a._slot != null ? Number(a._slot) : null); });
    return out;
  };
  var scanUids = function () {
    var p = P(); if (!p || typeof DB === 'undefined') return null;
    var locs = {}, objs = {}, flagged = 0, unflagged = 0, whDirty = false;
    var add = function (it, loc, live) { if (!guarded(it)) { if (live && it && it.afkDup) { delete it.afkDup; delete it.afkDupAt; unflagged++; if (loc === 'wh') whDirty = true; } return; } var L = locs[it.uid] || (locs[it.uid] = []); if (L.indexOf(loc) < 0) L.push(loc); if (live) (objs[it.uid] = objs[it.uid] || []).push({ loc: loc, it: it }); };
    var me = 'r:' + ident(p), slotLocs = {};
    var slotLoc = function (n, self) {
      if (n == null || !isFinite(n)) return self;
      if (n === Number(currentSlot)) return me;
      if (slotLocs[n] == null) { var rq = null; try { rq = decodeP(localStorage.getItem(slotKey(n))); } catch (e) {} slotLocs[n] = rq && rq.cls ? 'r:' + ident(rq) : 'ally:' + n; }
      return slotLocs[n];
    };
    itemsOf(p).forEach(function (x) { add(x[0], slotLoc(x[1], me), true); });
    try { if (typeof petRoster === 'function') (petRoster() || []).forEach(function (pt) { var e = pt && pt.eq; if (e) Object.keys(e).forEach(function (k) { if (e[k] && typeof e[k] === 'object') add(e[k], 'pets', true); }); }); } catch (e) {}   // 寵物裝備（全帳號共用的寵物桶）
    for (var n = 1; n <= 40; n++) {
      if (n === Number(currentSlot)) continue;
      var raw = null; try { raw = localStorage.getItem(slotKey(n)); } catch (e) {}
      if (!raw) continue;
      var q = decodeP(raw); if (!q || !q.cls) continue;
      var loc = 'r:' + ident(q); if (loc === me) continue;
      itemsOf(q).forEach(function (x) { add(x[0], slotLoc(x[1], loc), false); });
    }
    var wh = null; try { wh = typeof loadWarehouse === 'function' ? loadWarehouse() : null; } catch (e) {}
    if (wh && Array.isArray(wh.items)) wh.items.forEach(function (it) { if (it) add(it, 'wh', true); });
    var own = {}; try { own = JSON.parse(localStorage.getItem(OWN) || '{}') || {}; } catch (e) {}
    var IMP = 'lineage_uid_imported_v1', imported = {}; try { imported = JSON.parse(localStorage.getItem(IMP) || '{}') || {}; } catch (e) {}
    Object.keys(locs).forEach(function (uid) {
      var L = locs[uid];
      if (L.length === 1) {
        own[uid] = L[0];
        // 11-21（Ping）：另一份已經不在了（舊存檔刪掉、倉庫那件賣掉）→ 複本封印自動解除
        (objs[uid] || []).forEach(function (o) { if (o.it.afkDup) { delete o.it.afkDup; delete o.it.afkDupAt; unflagged++; if (o.loc === 'wh') whDirty = true; } });
        return;
      }
      // 剛從別台搬進來（匯入、合併還原）的角色身上那件是正本：它是被帶過來的；這台倉庫裡留下的是舊複本
      // 11-21（Ping）：搬家時發的身分證——搬進來的角色（14 天內）身上那件一律算正本；搬了好幾次就以最近一次為準
      var imp = L.filter(function (l) { return l.indexOf('r:') === 0 && imported[l.slice(2)]; }).sort(function (a, b) { return (imported[b.slice(2)] || 0) - (imported[a.slice(2)] || 0); })[0];
      var owner = imp || (L.indexOf(own[uid]) >= 0 ? own[uid] : (L.indexOf('wh') >= 0 ? 'wh' : L[0]));
      own[uid] = owner;
      (objs[uid] || []).forEach(function (o) {
        if (o.loc !== owner && !o.it.afkDup) { o.it.afkDup = true; o.it.afkDupAt = owner; flagged++; if (o.loc === 'wh') whDirty = true; }
        else if (o.loc === owner && o.it.afkDup) { delete o.it.afkDup; delete o.it.afkDupAt; unflagged++; if (o.loc === 'wh') whDirty = true; }   // 正本被封過（例如搬家前判錯）→ 解開
      });
    });
    var keys = Object.keys(own); if (keys.length > 5000) keys.slice(0, keys.length - 5000).forEach(function (k) { delete own[k]; });
    try { localStorage.setItem(OWN, JSON.stringify(own)); } catch (e) {}
    // 11-21：搬家紀錄不再只用一次，保留 14 天（期間搬進來的那份一直算正本）
    try { var keep = {}, cut = Date.now() - 14 * 86400000; Object.keys(imported).forEach(function (k) { if (Number(imported[k]) > cut) keep[k] = imported[k]; }); if (Object.keys(keep).length) localStorage.setItem(IMP, JSON.stringify(keep)); else localStorage.removeItem(IMP); } catch (e) {}
    if (whDirty) { try { if (typeof saveWarehouse === 'function') saveWarehouse(wh); } catch (e) {} }
    if (unflagged) { sys('<span class="text-emerald-300 font-bold">' + unflagged + ' 件之前被當成複製品的遺物已經解除封印（另一份已經不在，或這件才是正本）。</span>'); if (!flagged) { try { W.saveGame(); } catch (e) {} } }
    if (flagged) { sys('<span class="text-red-400 font-bold">發現 ' + flagged + ' 件遺物同時出現在兩個地方（複製品），複本已封印。</span>'); try { W.saveGame(); } catch (e) {} }
    return { flagged: flagged, unflagged: unflagged, dup: Object.keys(locs).filter(function (u) { return locs[u].length > 1; }).length };
  };
  // 11-18 21:58：傭兵裝備誤判成複本（itemsOf 修正前）→ 每個存檔位第一次讀取時，先把複本標記全部拿掉，再用修正後的規則重掃一次（真的重複會再標回去）
  var FIX = 'lineage_dupfix_1118_v1';
  var unflagAll = function () {
    var p = P(); if (!p) return 0; var n = 0, clr = function (it) { if (it && it.afkDup) { delete it.afkDup; n++; } };
    itemsOf(p).forEach(function (x) { clr(x[0]); });
    try { if (typeof petRoster === 'function') (petRoster() || []).forEach(function (pt) { var e = pt && pt.eq; if (e) Object.keys(e).forEach(function (k) { if (e[k] && typeof e[k] === 'object') clr(e[k]); }); }); } catch (e) {}
    try { var wh = typeof loadWarehouse === 'function' ? loadWarehouse() : null, wn = n; if (wh && Array.isArray(wh.items)) wh.items.forEach(clr); if (n > wn && typeof saveWarehouse === 'function') saveWarehouse(wh); } catch (e) {}
    return n;
  };
  var fixOnce = function () {
    var p = P(); if (!p) return; var id = ident(p) || String(currentSlot), done = {};
    try { done = JSON.parse(localStorage.getItem(FIX) || '{}') || {}; } catch (e) {}
    if (done[id]) return;
    var n = unflagAll(); done[id] = 1;
    try { localStorage.setItem(FIX, JSON.stringify(done)); } catch (e) {}
    if (n) { sys('<span class="text-emerald-300 font-bold">之前誤判成複製品的 ' + n + ' 件道具已經解除封印（傭兵身上的裝備被重複計算）。</span>'); }
  };
  W.__afkUidScan = function () { return scanUids(); };
  var lastScanSlot = null;
  setInterval(function () { var p = P(), s = S(); if (!p || !s || !s.running || s.ff) return; if (lastScanSlot !== currentSlot) { lastScanSlot = currentSlot; setTimeout(function () { try { fixOnce(); } catch (e) {} scanUids(); }, 3000); } }, 2000);
  setInterval(function () { var s = S(); if (P() && s && s.running && !s.ff) scanUids(); }, 5 * 60 * 1000);
  W.__afkUidGuard = { scan: scanUids, guarded: guarded };
})();

}catch(e){try{console.error("[pack] afk-antisl.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
