var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* ============================================================================
 * afk-fix1031.js — 實測回報修正（玩家 2026-10-31 02:50；外掛開關 fix1031，預設開）
 *
 *   一、裝備函式容錯：equipItem 收到「物品 id 字串」或還沒建立資料的 +N 遺物衍生 id（例：xxx~r15）時，
 *       原本直接讀不到資料而出錯（Cannot read properties of undefined (reading 'type')）。
 *       現在：字串 → 找背包裡同 id 的那件；衍生 id 先補建資料；還是找不到就提示、不出錯。
 *   二、換地圖提示：抵達野外／地監／副本時，戰鬥日誌多一行「抵達 ○○」，看得出已經離開村莊。
 *   三、遺物收集冊：+N、昇華、詞綴重洗後的遺物（id 帶 ~ 的衍生物品）也登錄成原本那件遺物；
 *       開收集冊前先把背包、身上、倉庫的遺物補登錄（任何方式拿到的都算）。
 *   四、無法裝備的原因（2026-10-31 03:43）：有等級限制的裝備（亞丁古物的 Lv.45 巴拉卡斯的魅惑等 40 件）原本只寫「無法裝備」，
 *       現在背包標籤、物品視窗、按鈕都寫出「Lv.45 才能裝備（目前 Lv.36）」，物品效果也列出限制等級（核心補丁 77 呼叫這裡）。
 *   五、暗夢星迴（2026-10-31 04:24：花 1000 顆龜裂之核進去，23 秒就離開，領取獎勵是空的）：
 *       ‧暗夢星迴本來就沒有停留獎勵（只有擊倒夢境者的投影才有掉落）；離開時改寫清楚，不再叫你去入口「領取獎勵」。
 *       ‧在暗夢星迴裡換地圖、換地區、撤離，先跳確認視窗（離開沒有獎勵），避免誤觸。
 *       ‧2026-10-31 12:53：按確認自己離開，退還 200 顆龜裂之核；打輸（倒下、15 分鐘自爆）不退。
 *   六、血盟盟主遺失（2026-10-31 11:11：「此模式沒有創立血盟的王族，無法攻城」）：血盟記的盟主身分碼對不到任何存檔裡的王族
 *       （創盟的王族被刪除或覆蓋、從備份匯入成新身分…；換發身分證只會換「還找得到的」舊碼，所以救不回來）時，
 *       由目前登入、同模式的王族接任盟主，並在系統訊息說明。血盟名稱、城堡、成員貢獻都不變。
 *   八、職業專屬武器（2026-10-31 12:53）：龍騎士、幻術士「不能用匕首／矛」的通則，遇到 req 明確列出該職業的武器（潘朵拉神劍）以 req 為準。
 *   十一、傭兵試煉交付（2026-11-20）：隊長背包原本就有的試煉道具也算傭兵的（見檔尾）。
 *   九、傲慢之塔攀登狀態殘留（2026-10-31 14:11）：被強制換圖帶離塔後攀登旗標還留著，之後在別的地圖打倒任何頭目（區域霸主…）
 *       就被傳進傲慢之塔；現在人不在塔的樓層時一律清掉攀登旗標。
 *   七、精通之證沒掉的提示（2026-10-31 11:30）：精通任務是每個角色各自的——打倒精通頭目（飛龍）卻沒拿到精通之證時，
 *       系統訊息說明原因：還沒向威頓村的漢接任務、身上已經有一枚（含上鎖的）、已經完成精通、等級未滿 50、經典模式不開放。
 * ========================================================================== */
(function () {
  'use strict';var __pi=__P.e(11317);try{
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'fix1031', name: '修正：遺物裝備、換地圖提示、遺物收集冊', group: '系統與其他', seal: true,
    desc: '+N 遺物用指令裝備不再出錯；抵達戰鬥地圖時戰鬥日誌提示；+N／昇華遺物也算進遺物收集冊，開冊時補登錄' });
  var on = function () { return !T || T.enabled('fix1031'); };
  var P = function () {var __pi=__P.e(11272);try{ return (typeof player !== 'undefined' && player && player.cls) ? player : null; }finally{__P.x(__pi)}};
  var rebind = function (name, fn) {var __pi=__P.e(11273);try{ W[name] = fn; try { (0, eval)(name + ' = window.' + name); } catch (e) {} }finally{__P.x(__pi)}};
  var baseId = function (id) {var __pi=__P.e(11274);try{ return String(id || '').split('~')[0]; }finally{__P.x(__pi)}};

  // ── 一、裝備函式容錯 ──
  var resolveItem = function (it) {var __pi=__P.e(11275);try{
    var p = P(); if (!p) return it;
    if (typeof it === 'string') {
      var id = it;
      it = (p.inv || []).find(function (x) { return x && x.id === id; }) || null;
      if (!it) return null;
    }
    if (it && it.id && !DB.items[it.id] && String(it.id).indexOf('~') >= 0) {
      try { if (W.__afkRelicData && W.__afkRelicData.ensure) W.__afkRelicData.ensure(it.id); } catch (e) {}
    }
    return it;
  }finally{__P.x(__pi)}};
  if (typeof W.equipItem === 'function') {
    var oEquip = W.equipItem;
    rebind('equipItem', function (item) {var __pi=__P.e(11276);try{
      if (!on()) return oEquip.apply(this, arguments);
      var it = resolveItem(item);
      if (!it || !it.id || !DB.items[it.id]) {
        try { logSys('<span class="text-amber-300">找不到這件物品（' + String((item && item.id) || item || '') + '），無法裝備。</span>'); } catch (e) {}
        return;
      }
      var args = Array.prototype.slice.call(arguments); args[0] = it;
      return oEquip.apply(this, args);
    }finally{__P.x(__pi)}});
  }

  // ── 八、職業專屬武器的 req 優先（2026-10-31 12:53：潘朵拉神劍 req 寫了龍騎士，卻被「龍騎士不能用匕首」擋掉）──
  //    龍騎士、幻術士的「不能用匕首／矛」是通則；武器的 req 明確列出這個職業時，以 req 為準。
  [['dragonEquipOk', 'dragon'], ['illusionEquipOk', 'illusion']].forEach(function (x) {var __pi=__P.e(11278);try{
    var o = W[x[0]]; if (typeof o !== 'function') return;
    rebind(x[0], function (d, id) {var __pi=__P.e(11277);try{
      if (on() && d && d.type === 'wpn' && typeof d.req === 'string' && d.req !== 'all' && d.req.split(',').indexOf(x[1]) >= 0) return true;
      return o.apply(this, arguments);
    }finally{__P.x(__pi)}});
  }finally{__P.x(__pi)}});

  // ── 九、傲慢之塔攀登狀態殘留（2026-10-31 14:11：在地圖掛機、打贏區域霸主後，自己跑去爬傲慢之塔）──
  //    原因：攀登旗標 state.prideClimb 只有「主動換地圖、在塔裡倒下」才會清掉；被其他流程用強制換圖帶離塔（傳送、副本結束、
  //    回城等 changeMap(true)）時旗標留著 → 之後在任何地圖打倒任何頭目（區域霸主、地圖王）都被當成「打倒樓梯」，
  //    直接傳進傲慢之塔下一層；離線結算也會照殘留的旗標把你送回塔裡。
  //    修正：人不在傲慢之塔的樓層（pride_f…）時，攀登旗標一律清掉（排名挑戰照原本先記錄樓層），打倒頭目也不會往上爬。
  var inPrideFloor = function () {var __pi=__P.e(11279);try{ try { return /^pride_f\d+/.test(String(mapState.current || '')); } catch (e) { return false; } }finally{__P.x(__pi)}};
  var clearStaleClimb = function (why) {var __pi=__P.e(11280);try{
    try {
      if (!state.prideClimb || inPrideFloor()) return false;
      if (state.prideRanked && typeof prideRecord === 'function') { try { prideRecord(state.prideFloor || 2); } catch (e) {} }
      state.prideClimb = false; state.prideRanked = false; state.prideFloor = 0; state._prideAdvance = false;
      console.info('[AFK-fix1031] 清掉殘留的傲慢之塔攀登狀態（' + why + '）');
      return true;
    } catch (e) { return false; }
  }finally{__P.x(__pi)}};
  if (typeof W.prideOnBossKill === 'function') {
    var oPride = W.prideOnBossKill;
    rebind('prideOnBossKill', function () {var __pi=__P.e(11281);try{
      if (on() && clearStaleClimb('不在塔裡打倒頭目')) return;
      return oPride.apply(this, arguments);
    }finally{__P.x(__pi)}});
  }
  if (typeof W.changeMap === 'function') {
    var oChangeP = W.changeMap;
    rebind('changeMap', function () {var __pi=__P.e(11282);try{
      var r = oChangeP.apply(this, arguments);
      if (on()) clearStaleClimb('換地圖');
      return r;
    }finally{__P.x(__pi)}});
  }

  // ── 五、暗夢星迴：離開確認 ──
  var leaveOk = false, REFUND = { id: 'mat_crack_core', n: 200 };
  var inDream = function () {var __pi=__P.e(11283);try{ try { return !!(state.dreamStar && state.riftRun); } catch (e) { return false; } }finally{__P.x(__pi)}};
  var askLeave = function (go) {var __pi=__P.e(11286);try{
    var run = function () {var __pi=__P.e(11284);try{
      var was = inDream(); leaveOk = true;
      try { go(); } finally { leaveOk = false; }
      // 2026-10-31 12:53：自己離開（按了確認）退還 200 顆龜裂之核；打輸（倒下、15 分鐘自爆）不退
      try { if (was && !inDream() && P() && !P().dead && DB.items[REFUND.id] && typeof gainItem === 'function') { gainItem(REFUND.id, REFUND.n); logSys('<span class="text-fuchsia-200">夢境退回了 ' + REFUND.n + ' 顆龜裂之核。</span>'); if (typeof saveGame === 'function') saveGame(); } } catch (e) {}
    }finally{__P.x(__pi)}};
    var stay = function () {var __pi=__P.e(11285);try{ try { if (typeof syncMapSelectors === 'function') syncMapSelectors(); } catch (e) {} }finally{__P.x(__pi)}};
    var msg = '暗夢星迴沒有停留獎勵——只有擊倒夢境者的投影才會留下掉落。\n現在自己離開，只退還 ' + REFUND.n + ' 顆龜裂之核（共花 1000 顆）。\n\n確定要離開嗎？';
    if (W.AFK_UI && AFK_UI.confirm) AFK_UI.confirm({ title: '離開暗夢星迴？', message: msg, okText: '離開', cancelText: '留下來', danger: true, onOk: run, onCancel: stay, onDismiss: stay });
    else if (W.confirm(msg)) run(); else stay();
  }finally{__P.x(__pi)}};
  if (typeof W.riftEvacuate === 'function') {
    var oEvac = W.riftEvacuate;
    rebind('riftEvacuate', function () {var __pi=__P.e(11287);try{
      var self = this, args = arguments;
      if (on() && !leaveOk && inDream()) { askLeave(function () { return oEvac.apply(self, args); }); return; }
      return oEvac.apply(this, arguments);
    }finally{__P.x(__pi)}});
  }
  if (typeof W.riftEndRun === 'function') {
    var oEnd = W.riftEndRun;
    rebind('riftEndRun', function () {var __pi=__P.e(11289);try{
      if (!on() || !inDream()) return oEnd.apply(this, arguments);
      var t0 = Date.now() - (Number(state.riftStartMs) || Date.now()), oLog = W.logSys, r;
      if (typeof oLog === 'function') W.logSys = function (h) {var __pi=__P.e(11288);try{ if (/你離開了時空裂痕|你自夢境中醒轉/.test(String(h))) return; return oLog.apply(this, arguments); }finally{__P.x(__pi)}};
      try { r = oEnd.apply(this, arguments); } finally { if (typeof oLog === 'function') W.logSys = oLog; }
      try {
        var tm = typeof fmtPrideTime === 'function' ? fmtPrideTime(Math.max(0, t0)) : '';
        logSys('<span class="font-bold" style="color:#c4b5fd;">🌀 你離開了暗夢星迴' + (tm ? '（停留 ' + tm + '）' : '') + '。星迴試煉沒有停留獎勵，只有擊倒夢境者的投影才會留下掉落。</span>');
      } catch (e) {}
      return r;
    }finally{__P.x(__pi)}});
  }

  // ── 二、換地圖提示 ──
  if (typeof W.changeMap === 'function') {
    var oChange = W.changeMap;
    rebind('changeMap', function (force) {var __pi=__P.e(11290);try{
      var self = this, args = arguments;
      if (on() && !force && !leaveOk && inDream()) {
        var tgt = (document.getElementById('map-select') || {}).value;
        if (tgt && tgt !== mapState.current) { askLeave(function () { return oChange.apply(self, args); }); return; }
      }
      var before = (typeof mapState !== 'undefined' && mapState.current) || '';
      var r = oChange.apply(this, arguments);
      try {
        var cur = (typeof mapState !== 'undefined' && mapState.current) || '';
        if (on() && cur && cur !== before && !/^town_/.test(cur) && !(typeof state !== 'undefined' && state.ff) && typeof logCombat === 'function') {
          var nm = (typeof mapDisplayName === 'function' && mapDisplayName(cur)) || cur;
          logCombat('<span class="text-sky-300 font-bold">—— 抵達 ' + nm + ' ——</span>', 'system');
        }
      } catch (e) {}
      return r;
    }finally{__P.x(__pi)}});
  }

  // ── 三、遺物收集冊 ──
  var dexReg = function (i) {var __pi=__P.e(11291);try{
    var p = P(); if (!p || !i || !i.id || typeof RELIC_ITEM_CAT === 'undefined') return false;
    var b = baseId(i.id); if (b === i.id || !RELIC_ITEM_CAT[b]) return false;
    if (!p.relicDex) p.relicDex = {};
    if (p.relicDex[b]) return false;
    p.relicDex[b] = true; return true;
  }finally{__P.x(__pi)}};
  if (typeof W.registerRelicObtained === 'function') {
    var oReg = W.registerRelicObtained;
    rebind('registerRelicObtained', function (id) {var __pi=__P.e(11292);try{
      var r = oReg.apply(this, arguments);
      try { if (on() && dexReg({ id: id }) && typeof saveRelicDex === 'function') saveRelicDex(); } catch (e) {}
      return r;
    }finally{__P.x(__pi)}});
  }
  var scanDerived = function (warehouse) {var __pi=__P.e(11293);try{
    var p = P(); if (!p) return;
    var changed = false, reg = function (i) { if (dexReg(i)) changed = true; };
    (p.inv || []).forEach(reg);
    if (p.eq) Object.keys(p.eq).forEach(function (k) { reg(p.eq[k]); });
    try { var w = warehouse || (typeof loadWarehouse === 'function' ? loadWarehouse() : null); if (w && Array.isArray(w.items)) w.items.forEach(reg); } catch (e) {}
    if (changed && typeof saveRelicDex === 'function') saveRelicDex();
  }finally{__P.x(__pi)}};
  if (typeof W.ensureRelicDex === 'function') {
    var oEnsure = W.ensureRelicDex;
    rebind('ensureRelicDex', function (warehouse) {var __pi=__P.e(11294);try{
      var r = oEnsure.apply(this, arguments);
      try { if (on()) scanDerived(warehouse); } catch (e) {}
      return r;
    }finally{__P.x(__pi)}});
  }
  if (typeof W.openRelicBook === 'function') {
    var oOpen = W.openRelicBook;
    rebind('openRelicBook', function () {var __pi=__P.e(11295);try{
      try { if (on() && typeof ensureRelicDex === 'function') ensureRelicDex(); } catch (e) {}
      return oOpen.apply(this, arguments);
    }finally{__P.x(__pi)}});
  }

  // ── 四、無法裝備的原因 ──
  var lvRange = function (d) {var __pi=__P.e(11296);try{ return d ? { min: Number(d.ttmiMinLevel) || 0, max: Number(d.ttmiMaxLevel) || 0 } : { min: 0, max: 0 }; }finally{__P.x(__pi)}};
  var lvText = function (r) {var __pi=__P.e(11297);try{ return (r.min ? 'Lv.' + r.min + ' 以上' : '') + (r.min && r.max ? '、' : '') + (r.max ? 'Lv.' + r.max + ' 以下' : ''); }finally{__P.x(__pi)}};
  W.__afkEquipReqText = function (d) {var __pi=__P.e(11298);try{ var r = lvRange(d); return (r.min || r.max) ? '限制等級：' + lvText(r) : ''; }finally{__P.x(__pi)}};
  W.__afkEquipWhy = function (item, short) {var __pi=__P.e(11299);try{
    try {
      var p = P(), d = item && DB.items[item.id]; if (!p || !d) return '';
      var r = lvRange(d), lv = Number(p.lv) || 0;
      if ((r.min && lv < r.min) || (r.max && lv > r.max)) {
        if (short) return r.min && lv < r.min ? 'Lv.' + r.min + ' 才能裝備' : 'Lv.' + r.max + ' 以下才能裝備';
        return '限制等級 ' + lvText(r) + '（目前 Lv.' + lv + '）';
      }
      if (!d.reqAvatar && typeof d.req === 'string' && d.req !== 'all' && d.req.split(',').indexOf(p.cls) < 0) return '職業不符';
    } catch (e) {}
    return '';
  }finally{__P.x(__pi)}};

  // ── 六、血盟盟主遺失 → 目前的王族接任 ──
  var clanHeal = function (why) {var __pi=__P.e(11302);try{
    try {
      var p = P();
      if (!on() || !p || p.cls !== 'royal' || typeof clanGetModeInfo !== 'function' || typeof clanScanRoles !== 'function' || typeof clanRoleId !== 'function') return false;
      var info = clanGetModeInfo(p); if (!info) return false;
      var mode = typeof clanModeKey === 'function' ? clanModeKey(p) : 'normal';
      try { _clanScanCache = { mode: null, at: 0, roles: null }; } catch (e) {}
      var roles = clanScanRoles(mode);
      if (roles.some(function (r) {var __pi=__P.e(11300);try{ return r.id === info.leaderId && r.player && r.player.cls === 'royal'; }finally{__P.x(__pi)}})) return false;   // 盟主還在
      var me = clanRoleId(p); if (!me) return false;
      var res = _clanWithLock(function (st) {var __pi=__P.e(11301);try{
        var m = st.modes[mode]; if (!m || m.leaderId !== info.leaderId) return { commit: false, error: '血盟資料已變更' };
        m.leaderId = me; return {};
      }finally{__P.x(__pi)}});
      if (!res || !res.ok) return false;
      try { _clanScanCache = { mode: null, at: 0, roles: null }; } catch (e) {}
      try { logSys('<span class="text-amber-300 font-bold">血盟「' + (info.name || '') + '」原本的盟主角色已經找不到了（可能被刪除、覆蓋，或從備份匯入成新的身分），由你接任盟主。</span><span class="text-slate-300">血盟名稱、城堡與成員貢獻都不變。</span>'); } catch (e) {}
      return true;
    } catch (e) { return false; }
  }finally{__P.x(__pi)}};
  if (typeof W.clanCanSiege === 'function') {
    var oCan = W.clanCanSiege;
    rebind('clanCanSiege', function (p) {var __pi=__P.e(11303);try{
      var r = oCan.apply(this, arguments);
      if (!r && (!p || p === P()) && clanHeal('siege')) r = oCan.apply(this, arguments);
      return r;
    }finally{__P.x(__pi)}});
  }
  if (typeof W.loadGame === 'function') {
    var oLoadC = W.loadGame;
    rebind('loadGame', function () {var __pi=__P.e(11304);try{ var r = oLoadC.apply(this, arguments); setTimeout(function () { clanHeal('load'); }, 1500); return r; }finally{__P.x(__pi)}});
  }

  // ── 七、精通之證沒掉的提示 ──
  if (typeof W.killMob === 'function') {
    var oKillM = W.killMob, mqTold = Object.create(null);
    rebind('killMob', function (idx) {var __pi=__P.e(11309);try{
      var p = P(), m = (typeof mapState !== 'undefined' && mapState.mobs) ? mapState.mobs[idx] : null, check = false;
      try { check = !!(on() && p && m && !m._dead && typeof MASTERY_DATA !== 'undefined' && MASTERY_DATA[p.cls] && m.n === MASTERY_DATA[p.cls].boss); } catch (e) {}
      var had = check && (p.inv || []).some(function (i) {var __pi=__P.e(11305);try{ return i && i.id === 'item_mastery_proof'; }finally{__P.x(__pi)}});
      var r = oKillM.apply(this, arguments);
      try {
        if (check && !had && !(p.inv || []).some(function (i) {var __pi=__P.e(11306);try{ return i && i.id === 'item_mastery_proof'; }finally{__P.x(__pi)}})) {
          var why = p.classicMode ? '經典模式沒有精通任務。'
            : p.masteryQuest === 'done' ? '這個角色已經完成精通任務了（精通之證只在任務進行中掉）。'
            : (p.lv || 1) < 50 ? '精通任務要 Lv50 以上才能接。'
            : p.masteryQuest !== 'active' ? '這個角色還沒向威頓村的「漢」接下精通任務——精通任務是每個角色各自的，換角色要重新接。'
            : '';
          var key = (p.enSeed || '') + '|' + why;
          if (why && !mqTold[key]) { mqTold[key] = 1; logSys('<span class="text-amber-300">打倒了' + m.n + '，但沒有拿到精通之證：' + why + '</span>'); }
          if (!why && p.masteryQuest === 'active' && !p.classicMode && (p.lv || 1) >= 50) {
            // 任務進行中卻沒拿到（2026-10-31 11:50 玩家回報：同職業第二隻角色接了任務仍打不到）：直接補發，並把當下狀態記到主控台方便追查
            var ctx = { cls: p.cls, lv: p.lv, quest: p.masteryQuest, inv: (p.inv || []).length, mob: m.n, map: (typeof mapState !== 'undefined' && mapState.current) || '', ff: !!(typeof state !== 'undefined' && state.ff) };
            var got = null; try { got = gainItem('item_mastery_proof', 1); } catch (e) { ctx.err = String(e && e.message || e); }
            if (!(p.inv || []).some(function (i) {var __pi=__P.e(11307);try{ return i && i.id === 'item_mastery_proof'; }finally{__P.x(__pi)}})) { p.inv.push({ id: 'item_mastery_proof', cnt: 1, en: 0, uid: 'mq' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) }); ctx.pushed = true; }
            try { console.warn('[AFK-fix1031] 精通之證補發', ctx, got); } catch (e) {}
            logSys('<span class="text-amber-300 font-bold">✦ 你從強敵的殘骸中拾起了「精通之證」——回威頓村找漢吧。</span><span class="text-slate-400">（補發）</span>');
            try { if (typeof saveGame === 'function') saveGame(); } catch (e) {}
          }
        } else if (check && had) {
          var k2 = (p.enSeed || '') + '|had';
          if (!mqTold[k2]) { mqTold[k2] = 1; var lk = (p.inv || []).some(function (i) {var __pi=__P.e(11308);try{ return i && i.id === 'item_mastery_proof' && i.lock; }finally{__P.x(__pi)}}); logSys('<span class="text-amber-300">你身上已經有一枚精通之證' + (lk ? '（上鎖中，要先解鎖才能交付）' : '') + '，不會再掉第二枚；回威頓村交給漢吧。</span>'); }
        }
      } catch (e) {}
      return r;
    }finally{__P.x(__pi)}});
  }

  // 十一（Ping 2026-11-20 12:52）：隊長背包已經有傭兵試煉要的道具，卻不能替傭兵交付——
  //   核心只認「傭兵在隊時撿到、分配給他的那份」（mercTrialLoot），隊長原本就有的不算。
  //   改成：分配的份數和隊長背包（＋倉庫，不含上鎖）取比較多的那個；交付時照樣從隊長背包扣。
  var QC = { t: -1, l: -1, m: null };
  var wrapAllyLoot = function () {var __pi=__P.e(11311);try{
    var o = W._allyQuestLootCount; if (typeof o !== 'function' || o.__afkBag) return;
    var f = function (ally, id) {var __pi=__P.e(11310);try{
      var a = o.apply(this, arguments), b = 0;
      // 11-21 效能：掉落判定每刻會對每個道具問很多次 → 同一刻、背包件數沒變時沿用（原本每次都掃整個背包＋倉庫，佔遊戲運算約 7%）
      try { if (typeof questCountId === 'function') { var tk = (typeof state !== 'undefined' && state.ticks) || 0, il = (typeof player !== 'undefined' && player.inv) ? player.inv.length : 0; if (QC.t !== tk || QC.l !== il) { QC.t = tk; QC.l = il; QC.m = Object.create(null); } b = QC.m[id] != null ? QC.m[id] : (QC.m[id] = Number(questCountId(id)) || 0); } } catch (e) {}
      return Math.max(a, b);
    }finally{__P.x(__pi)}};
    f.__afkBag = true; W._allyQuestLootCount = f; try { (0, eval)('_allyQuestLootCount = window._allyQuestLootCount'); } catch (e) {}
  }finally{__P.x(__pi)}};
  wrapAllyLoot(); W.addEventListener('load', wrapAllyLoot);

  // 11-20 Ping：魔女 5/5「每 5 次共鳴放一次冰雪暴」——學了魔擊精通後共鳴改發魔擊，原本完全不計數（一轉後四個精通都有）。
  //   拿共鳴武器＋魔擊精通時，魔擊也算一次共鳴。
  var witchCount = function (who, isAlly) {var __pi=__P.e(11312);try{
    if (!who || !who._setWitch5) return;
    who._witchResCnt = (who._witchResCnt || 0) + 1;
    if (who._witchResCnt < 5) return;
    who._witchResCnt = 0;
    var sk = DB.skills && DB.skills['sk_blizzard']; if (!sk) return;
    if (isAlly) { if (typeof allyStormTick === 'function') allyStormTick(who, sk, true); }
    else if (typeof stormBuffTick === 'function') stormBuffTick(sk, true);
  }finally{__P.x(__pi)}};
  var resoWpn = function (e) {var __pi=__P.e(11313);try{ try { var w = e && e.eq && e.eq.wpn; return !!(w && typeof isResonanceWeapon === 'function' && isResonanceWeapon(w.id)); } catch (e2) { return false; } }finally{__P.x(__pi)}};
  var wrapWitch = function () {var __pi=__P.e(11316);try{
    var o1 = W.procMagicStrike;
    if (typeof o1 === 'function' && !o1.__afkWitch) {
      W.procMagicStrike = function (t, isSpread) {var __pi=__P.e(11314);try{ var r = o1.apply(this, arguments); try { var p = player; if (!isSpread && p && p._setWitch5 && !p.classicMode && resoWpn(p) && typeof hasMastery === 'function' && hasMastery('m_strike')) witchCount(p, false); } catch (e) {} return r; }finally{__P.x(__pi)}};
      W.procMagicStrike.__afkWitch = true; try { (0, eval)('procMagicStrike = window.procMagicStrike'); } catch (e) {}
    }
    var o2 = W._allyMagicStrikeHit;
    if (typeof o2 === 'function' && !o2.__afkWitch) {
      W._allyMagicStrikeHit = function (ally) {var __pi=__P.e(11315);try{ var r = o2.apply(this, arguments); try { if (ally && ally._setWitch5 && !ally.classicMode && resoWpn(ally) && typeof allyHasMastery === 'function' && allyHasMastery(ally, 'm_strike')) witchCount(ally, true); } catch (e) {} return r; }finally{__P.x(__pi)}};
      W._allyMagicStrikeHit.__afkWitch = true; try { (0, eval)('_allyMagicStrikeHit = window._allyMagicStrikeHit'); } catch (e) {}
    }
  }finally{__P.x(__pi)}};
  wrapWitch(); W.addEventListener('load', wrapWitch);

  W.__afkFix1031 = { clanHeal: clanHeal, resolveItem: resolveItem, baseId: baseId, scanDerived: scanDerived };
}finally{__P.x(__pi)}})();
