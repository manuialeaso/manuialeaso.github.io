var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* ============================================================================
 * afk-finaltiers.js — 終焉三階層（玩家 2026-10-29 晚）
 *
 *   第一階層「席琳夢境」：原本的最終決戰（每個角色一次）。打贏才開放第二階層。
 *   第二階層「席琳幻影」：HP、傷害 ×1.25（使徒同比例；2026-11-04 起席琳本人 HP 再 ×0.70＝×0.875），可以重複挑戰直到打贏；打贏後才開放第三階層，不能再回頭打第二階層。
 *   第三階層「席琳伴身」：HP、傷害 ×1.30（11-07 由 ×1.5625 調到曲線 85），只能挑戰一次（進場就算用掉）。
 *     入場資格（玩家 2026-10-30 19:09）：統一伺服器（七座城都是你的）＋隊伍裡每個角色（你與每名傭兵的來源存檔）的特殊收藏全滿。
 *   時間封印（10 分鐘）、凝視、死亡之潮照舊。
 *   第一次打贏的獎勵（暫定，可再調）：第二階層＝失去光芒的符文石（階段三）1；第三階層＝解命石 1。
 * 紀錄：player.afkFinalTier = { t2: 'win'|'lose'|null, t3: 'win'|'lose'|null, pending: 'tier2'|'tier3'|null }
 * ========================================================================== */
(function () {
  'use strict';var __pi=__P.e(11196);try{
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'finaltiers', name: '終焉三階層', group: '遊戲玩法',
    desc: '打贏最終決戰（席琳夢境）後開放第二階層「席琳幻影」（HP ×0.875、傷害 ×1.25，可重複挑戰到贏）與第三階層「席琳伴身」（HP ×1.3、傷害 ×1.45，只能挑戰一次）' });
  if (T && !T.enabled('finaltiers')) return;
  var FB = W.__afkFinalBoss;
  if (!FB || typeof FB.startMode !== 'function') { console.warn('[AFK-finaltiers] 找不到最終決戰，略過'); return; }
  var P = function () {var __pi=__P.e(11170);try{ return (typeof player !== 'undefined' && player && player.cls) ? player : null; }finally{__P.x(__pi)}};
  var S = function () {var __pi=__P.e(11171);try{ return typeof state !== 'undefined' ? state : {}; }finally{__P.x(__pi)}};
  var sys = function (h) { try { logSys(h); } catch (e) {} };
  var rec = function (p) {var __pi=__P.e(11172);try{ p = p || P(); if (!p) return {}; if (!p.afkFinalTier || typeof p.afkFinalTier !== 'object') p.afkFinalTier = { t2: null, t3: null, pending: null }; return p.afkFinalTier; }finally{__P.x(__pi)}};
  var REWARD = { tier2: ['afk_runebox_3', 1], tier3: ['afk_fate_unlock', 1] };
  // 強度說明：第二階層的席琳 HP 另外 ×0.70（2026-11-04），HP 與傷害倍率不同時分開寫
  var powTxt = function (md) {var __pi=__P.e(11173);try{ var t = FB.TIER[md], hp = Math.round(t.k * (t.hpK || 1) * 1000) / 1000, dk = t.dk || t.k; return hp === dk ? 'HP 與傷害 ×' + dk : 'HP ×' + hp + '、傷害 ×' + dk; }finally{__P.x(__pi)}};
  // 玩家 2026-10-29：先做好、先不開放（獎勵留到做旅人時一起討論）。開放時把 API.OPEN 改成 true。
  var API = { OPEN: true };   // 玩家 2026-11-07 23:37：開放第二、三階層
  var can = function (t) {var __pi=__P.e(11174);try{
    var p = P(); if (!p) return '請先進入遊戲。';
    if (!API.OPEN) return '尚未開放';
    if (!FB.dreamOn()) return '需在席琳夢域鏡中';
    if (!FB.won(p)) return '要先打贏第一階層「席琳夢境」';
    var r = rec(p);
    if (t === 2) { if (r.t2 === 'win') return '已經打贏了'; if (W.__afkHunter && !W.__afkHunter.isS(p)) return '要先成為 S 級冒險者（冒險者公會）'; return ''; }   // 魔物獵人模式（玩家 2026-10-30）：第二階層要 S 級
    if (r.t2 !== 'win') return '要先打贏第二階層「席琳幻影」';
    if (r.t3) return r.t3 === 'win' ? '已經打贏了' : '已經挑戰過了（只有一次）';
    return tier3Gate(p);
  }finally{__P.x(__pi)}};
  // 第三階層入場資格（玩家 2026-10-30 19:09）：統一伺服器（七座城都是你的）＋隊伍裡每個角色的特殊收藏全滿
  // 玩家 11-11：終焉第三階層強制以聖衣變身；沒有能穿的聖衣不能進入
  var clothRows = function (p) {var __pi=__P.e(11177);try{
    var A = W.AFK_CARD_ASCENSION; if (!A || typeof A.listOwned !== 'function') return [];
    var st = (p && p.cardAscension && p.cardAscension.clothStars) || {};
    return (A.listOwned(p) || []).filter(function (r) {var __pi=__P.e(11175);try{ return r && r.tier === 'samsara' && (!A.canUseForm || A.canUseForm(r.form, p)); }finally{__P.x(__pi)}})
      .sort(function (a, b) {var __pi=__P.e(11176);try{ return (Number(st[b.id]) || 0) - (Number(st[a.id]) || 0); }finally{__P.x(__pi)}});
  }finally{__P.x(__pi)}};
  var forceCloth = function (p) {var __pi=__P.e(11178);try{
    var A = W.AFK_CARD_ASCENSION; if (!A) return false;
    var cur = A.active && A.active(p); if (cur && cur.tier === 'samsara') return true;
    var r = clothRows(p)[0]; if (!r) return false;
    var f = A.resolve ? A.resolve(r.form, p) : r.form; if (!f) return false;
    p.poly = f; p.buffs = p.buffs || {}; p.buffs.poly = Math.max(Number(p.buffs.poly) || 0, 360000);
    sys('<span class="font-bold" style="color:#fde68a">聖衣回應了死亡之海的呼喚——你換上了「' + r.n + '」。</span>');
    try { calcStats(); } catch (e) {}
    return true;
  }finally{__P.x(__pi)}};
  var tier3Gate = function (p) {var __pi=__P.e(11181);try{
    if (!clothRows(p).length) return '終焉第三階層要穿上聖衣才能進入（你沒有可以穿的聖衣）';
    var CG = W.__afkCastleGuards;
    var held = 0; try { held = CG && CG.held ? CG.held().length : 0; } catch (e) {}
    if (!(CG && CG.unified && CG.unified())) return '要先統一伺服器（七座城都是你的，目前 ' + held + ' 座）';
    var SC = W.__afkSpecialCollection; if (!SC || !SC.full) return '';
    if (!SC.full(p)) return '你的特殊收藏還沒滿';
    var miss = (p.allies || []).filter(Boolean).filter(function (a) {var __pi=__P.e(11179);try{
      var src = null; try { src = typeof _roleReadSavePlayer === 'function' ? _roleReadSavePlayer(a._slot) : null; } catch (e) {}
      return !src || !SC.full(src);
    }finally{__P.x(__pi)}});
    if (miss.length) return '協力·' + miss.map(function (a) {var __pi=__P.e(11180);try{ return a._allyName || ('存檔 ' + a._slot); }finally{__P.x(__pi)}}).join('、') + ' 的特殊收藏還沒滿';
    return '';
  }finally{__P.x(__pi)}};
  W.afkFinalTierEnter = function (t) {var __pi=__P.e(11183);try{
    var why = can(t); if (why) { sys('<span class="text-amber-300">' + why + '。</span>'); return; }
    if (S().antharas || S().riftRun || S().prideClimb || S()._afkFinal) { sys('<span class="text-amber-300">你正身在其他副本之中。</span>'); return; }
    var md = t === 2 ? 'tier2' : 'tier3', nm = FB.TIER[md].n;
    var go = function () {var __pi=__P.e(11182);try{
      var r = rec(); r.pending = md;
      if (md === 'tier3') { if (!forceCloth(P())) { r.pending = null; sys('<span class="text-amber-300">沒有可以穿的聖衣，無法進入終焉第三階層。</span>'); return; } r.t3 = 'lose'; }   // 進場就算用掉；強制聖衣變身
      FB.startMode(md, '<span class="afk-lore">殷海薩的神諭：「這次她只剩……不，她變強了。」</span><span class="font-bold" style="color:#c084fc;">你再次沉入死亡之海——這一次，迎接你的是「' + nm + '」。</span>' + (md === 'tier3' ? '<span class="afk-lore">夢的底層好像少了一半。</span>' : '') + '<span class="text-amber-200">' + powTxt(md) + '；時間封印照舊。</span>');
      if (md === 'tier3') { S()._afkTruthMid = false; if (hasLens(P())) say(TRUTH.open); }
    }finally{__P.x(__pi)}};
    var msg = '⚠ 終焉第' + (t === 2 ? '二' : '三') + '階層：' + nm + '\n\n席琳的' + powTxt(md) + '（使徒的 HP 與傷害 ×' + FB.TIER[md].k + '），時間封印、凝視、死亡之潮照舊。\n'
      + (t === 3 ? '只能挑戰一次——進場就算用掉，倒下、回村或中途重新整理都算失敗。\n進場時強制以聖衣變身（沒有變身就自動穿上星數最高的那件）。\n' : '可以重複挑戰，直到打贏為止；打贏後不能再回頭打這一層。\n')
      + '第一次打贏：' + DB.items[REWARD[md][0]].n + ' ×' + REWARD[md][1] + '。\n\n確定要進入嗎？';
    if (W.AFK_UI && AFK_UI.confirm) AFK_UI.confirm({ title: '終焉階層', message: msg, okText: '沉入死亡之海', cancelText: '再準備一下', danger: t === 3, onOk: go });
    else if (confirm(msg)) go();
  }finally{__P.x(__pi)}};
  // ── 真相對話（story-design 第四節；Ping 11-04：只有帶著「無光的鏡片」才看得到，不加入場門檻；11-18「故事 開始修復」補上）──
  var LENS = 'afk_dq_lens';
  var hasLens = function (p) {var __pi=__P.e(11184);try{ try { return typeof questCountId === 'function' && questCountId(LENS) > 0; } catch (e) { return false; } }finally{__P.x(__pi)}};
  var nar = function (t) {var __pi=__P.e(11185);try{ return '<span class="afk-lore" style="color:#cbd5e1">' + t + '</span>'; }finally{__P.x(__pi)}};
  var who = function (n, t, c) {var __pi=__P.e(11186);try{ return '<span class="font-bold" style="color:' + c + '">' + n + '：</span><span class="afk-lore">「' + t + '」</span>'; }finally{__P.x(__pi)}};
  var SH = function (t) { return who('席琳', t, '#7dd3fc'); }, YOU = function (t) { return who('你', t, '#fde68a'); };
  var TRUTH = {
    open: [nar('水是溫的。沉沒神殿只剩下一半：左邊的石柱、左邊的階梯、左邊的穹頂。另一半像被刀切過，切口外是一片金色的空無。'),
      who('殷海薩的神諭', '她只剩一半了。斬下去，第二次諸神之戰就不會開始。', '#fde047'),
      SH('……你又來了。這一次，你看見我的樣子了嗎？'), SH('別看我的傷口。看你頭上。'),
      nar('水面上懸著一隻金色的眼睛。每一次沉進死亡之海，你都以為那是月亮。')],
    mid: [SH('……好安靜。好久沒有這麼安靜了。'), SH('這裡不是死亡之海。這是我的夢，是我剩下的那一半還能做的夢。'),
      SH('每一次「討伐」，你都是被送進來的。她打開了鏡子，要你替她把我從夢裡抹掉。'), YOU('她是誰？'), SH('我的母親，殷海薩。'),
      SH('她說可以讓我回家。我跟著天使走上拜溫的塔，走到半路，看見神界的門裡映著別的天空——不是我們的天空。'),
      SH('我回頭的時候，她已經握住了我的另一半：我的水、我的名字、我的臉。'),
      SH('現在她穿著我的臉在你們的世界放火。那些「恩賜」是光，你被灼傷過，你知道的。'),
      SH('我在夢裡死去，就再也醒不來。到那時候，世上只剩下一個席琳，就是她。'), YOU('她到底想要什麼？'),
      SH('天空。所有的天空。為了鑿穿它，她會把世界之樹吸乾。')],
    end: [nar('神殿的切口裂開，金色的光像潮水一樣倒灌下來。遠處傳來一聲悶響，像是樹根被拔起。'),
      SH('縫隙開了。回去吧，生者。這一次，別再相信從天上傳下來的聲音。')]
  };
  var say = function (rows) {var __pi=__P.e(11188);try{ rows.forEach(function (h, i) {var __pi=__P.e(11187);try{ setTimeout(function () { sys(h); }, i * 600); }finally{__P.x(__pi)}}); }finally{__P.x(__pi)}};
  var truthSeen = function (p) {var __pi=__P.e(11189);try{ if (p) { p.afkTruth = p.afkTruth || Date.now(); try { saveGame(); } catch (e) {} } }finally{__P.x(__pi)}};
  // 已經沒辦法再進第三階層、或是織星者：在「監視之眼」交付時直接看（之魂代替鏡片）
  W.__afkTruthTalk = function (p) {var __pi=__P.e(11190);try{
    p = p || P(); if (!p || p.afkTruth) return;
    say([nar('之魂在你胸口發燙。水面上那隻金色的眼睛——你一直以為是月亮的那隻——碎了。')].concat(TRUTH.mid, TRUTH.end)); truthSeen(p);
  }finally{__P.x(__pi)}};
  W.__afkTruthLens = { has: hasLens, TRUTH: TRUTH };
  var finish = function (md, result, why) {var __pi=__P.e(11191);try{
    var p = P(), r = rec(p), nm = FB.TIER[md].n;
    r.pending = null;
    if (md === 'tier2') { if (result === 'win') r.t2 = 'win'; else if (r.t2 !== 'win') r.t2 = 'lose'; }
    if (md === 'tier3') r.t3 = result === 'win' ? 'win' : 'lose';
    if (md === 'tier3' && result === 'win' && hasLens(p)) { say(TRUTH.end); truthSeen(p); }
    if (result === 'win') {
      var rw = REWARD[md]; if (rw && DB.items[rw[0]]) gainItem(rw[0], rw[1], true, true);
      sys('<span class="font-bold" style="color:#fde047;">🏆 終焉階層「' + nm + '」通關！</span>' + (rw ? '<span class="text-amber-200">得到 ' + DB.items[rw[0]].n + ' ×' + rw[1] + '。</span>' : '') + (md === 'tier2' ? '<span class="text-fuchsia-200">第三階層「席琳伴身」已經開放（只能挑戰一次）。</span>' : ''));
    } else {
      sys('<span class="font-bold text-slate-200">「' + nm + '」把你推回了水面（' + (why || '挑戰失敗') + '）。</span>' + (md === 'tier2' ? '<span class="text-slate-300">可以再挑戰。</span>' : '<span class="text-slate-300">第三階層的機會用掉了。</span>'));
    }
  }finally{__P.x(__pi)}};
  // 中途重新整理：掛著的挑戰算失敗
  var oTick = W.tick;
  if (typeof oTick === 'function') W.tick = function () {var __pi=__P.e(11193);try{ var r = oTick.apply(this, arguments); try { var p = P(), t = p && p.afkFinalTier; if (t && t.pending && !S()._afkFinal) finish(t.pending, 'lose', '中途離開'); } catch (e) {}
    // 真相對話中段：第三階層、帶著鏡片、席琳 HP 降到一半時（一場只播一次）
    try { var s = S(); if (s._afkFinal && s._afkFinalMode === 'tier3' && !s._afkTruthMid && (s.ticks || 0) % 5 === 0) { var b = (mapState.mobs || []).filter(function (m) {var __pi=__P.e(11192);try{ return m && m._afkFinal && !m._dead; }finally{__P.x(__pi)}})[0]; if (b && b.curHp <= b.hp * 0.5 && hasLens(P())) { s._afkTruthMid = true; say([nar('懷裡的無光的鏡片映出那隻眼睛，鏡面一黑，眼睛碎了。')].concat(TRUTH.mid)); } } } catch (e) {}
    return r; }finally{__P.x(__pi)}};
  // Ping 11-12：終焉階層卡片改放在「死亡女神 席琳」NPC（afk-finalboss 的 __afkGoddessCards）
  {
    (W.__afkGoddessCards = W.__afkGoddessCards || []).push(function (box) {var __pi=__P.e(11195);try{
      var r;
      try {
        // 11-27 Ping：沒打贏第一階層時卡片整張消失，玩家看不出為什麼沒有第二、三階層 → 改成照樣顯示，按鈕寫原因
        var p = P(); if (!p || !API.OPEN) return r;
        var rr = rec(p);
        var row = function (t) {var __pi=__P.e(11194);try{
          var md = t === 2 ? 'tier2' : 'tier3', why = can(t), ok = !why, res = t === 2 ? rr.t2 : rr.t3;
          return '<button type="button" class="btn py-3 text-base font-bold ' + (ok ? 'bg-fuchsia-950 hover:bg-fuchsia-900 border-fuchsia-500' : 'bg-slate-700 border-slate-600 opacity-60 cursor-not-allowed') + '" ' + (ok ? '' : 'disabled') + ' onclick="afkFinalTierEnter(' + t + ')">'
            + (ok ? '🌑 終焉第' + (t === 2 ? '二' : '三') + '階層：' + FB.TIER[md].n + '（' + powTxt(md) + '）' : '終焉第' + (t === 2 ? '二' : '三') + '階層：' + why) + (res === 'win' ? '（已通關）' : '') + '</button>';
        }finally{__P.x(__pi)}};
        box.insertAdjacentHTML('beforeend', '<div class="bg-slate-950/80 border border-fuchsia-700 rounded p-3 text-sm leading-relaxed"><div class="font-bold mb-1 text-fuchsia-300">🌑 終焉階層</div>'
          + '<div class="text-slate-200 text-xs">第一階層「席琳夢境」就是最終決戰。打贏後開放第二階層「席琳幻影」（' + powTxt('tier2') + '，可重複挑戰到贏），再開放第三階層「席琳伴身」（' + powTxt('tier3') + '，只能挑戰一次）。打贏一層後不能回頭打前一層。第三階層的入場資格：統一伺服器（七座城都是你的），而且隊伍裡每個角色的特殊收藏都要全滿。</div></div>'
          + row(2) + row(3));
      } catch (e) {}
      return r;
    }finally{__P.x(__pi)}});
  }
  W.__afkFinalTiers = Object.assign(API, { can: can, finish: finish, rec: rec, REWARD: REWARD, tier3Gate: tier3Gate, clothRows: clothRows, forceCloth: forceCloth });
  console.log('[AFK-finaltiers] 已啟用：終焉三階層');
}finally{__P.x(__pi)}})();
