/* ============================================================================
 * afk-titles.js — 稱號一覽（Ping 12-04 22:29）
 *
 *   ‧所有稱號都列出取得方式與效果；隱藏規則的稱號只顯示名字，取得方式不公開。
 *   ‧狀態列「轉生者（二轉）」那一格：身上有的稱號全部接在後面，點一下跳出取得方式與效果（滑鼠移上去也看得到）。
 *   ‧小百科「稱號」分頁：列出全部公開的稱號。
 *   這支只負責「列出來」，各稱號的效果仍在原本的檔案（afk-awaken-road、afk-dimrift、afk-mio、afk-castlewar…）。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var classic = function (p) { return !!(p && p.classicMode); };
  var mio = function (p) { try { var M = W.__afkMio; return M && M.compute ? M.compute(p) : null; } catch (e) { return null; } };
  var awkName = function (p) { try { var A = W.__afkAwaken; return A && A.CLS && A.CLS[p.cls] ? A.CLS[p.cls].n : ''; } catch (e) { return ''; } };
  var hiddenOn = function () { return !W.AFK_TOGGLES || W.AFK_TOGGLES.enabled('hiddenbonus'); };
  // n：顯示的名字（可以是函式）；how：取得方式；fx：效果；hidden：隱藏規則（不公開取得方式、小百科不列）
  var BOOK = [
    { id: 'awaken', n: function (p) { return '醒來的' + (awkName(p) || '〇〇'); }, list: '醒來的〇〇（〇〇＝你的覺醒職業）',
      how: '覺醒職業完成「覺醒之路」第 5 章：單人打倒「本職的殘影」。',
      fx: '造成的傷害 +3%、受到的傷害 −3%（覺醒職業才有效）。',
      has: function (p) { var q = p.awkRoad; return !!(q && q.t && q.cls === p.cls); } },
    { id: 'agent', n: '代理之人',
      how: '第一次打通封印戰「裂縫之中」（次元裂縫副本第三階，每週一次；要先打過墮光天使 阿納金第 5 形態，入場要 1 把境滅亡域鑰匙）。',
      fx: '次元裂縫的侵蝕每秒少扣 1% 最大 HP；最低保留點數 +50。',
      has: function (p) { return !!(p.afkDimRift && p.afkDimRift.agent); } },
    { id: 'astro', n: '占星者',
      how: '密奧之卡 22 張全部升到「馬賽」以上。',
      fx: '次元裂縫取回力量 +5%（22 張全部馬賽的套裝加成另計：造成的傷害 +10%、受到的傷害 −10%）。',
      has: function (p) { var o = mio(p); return !!(o && o.title === '占星者'); } },
    { id: 'astro2', n: '創世占星者',
      how: '密奧之卡 22 張全部升到「創世」。',
      fx: '包含占星者的效果（取回力量 +5%）；次元裂縫最低保留點數 +25。',
      has: function (p) { var o = mio(p); return !!(o && o.title === '創世占星者'); } },
    { id: 'unify', n: function () { try { return W.__afkCastleWar.unifyTitle() || '統一天下'; } catch (e) { return '統一天下'; } }, list: '統一天下（還有反賊沒投降時是「統一天下 肅清反賊中」）',
      how: '血盟同時持有七座城堡。七座城的反賊全部投降後，從「統一天下 肅清反賊中」變成「統一天下」。',
      fx: '顯示在城堡徽章；七城的血盟福利照持有城堡計算。',
      has: function () { try { return !!W.__afkCastleWar.unifyTitle(); } catch (e) { return false; } } },
    { id: 'lord', n: function () { try { return (typeof W.__afkCastleBadge === 'function' && W.__afkCastleBadge()) || ''; } catch (e) { return ''; } }, list: '〇〇城主（王族）／〇〇城（其他職業）',
      how: '血盟攻下並持有城堡。王族顯示「〇〇城主」，其他職業顯示城名。',
      fx: '顯示在城堡徽章；血盟福利照持有城堡計算。',
      has: function () { try { return typeof W.__afkCastleBadge === 'function' && !!W.__afkCastleBadge() && !(W.__afkCastleWar && W.__afkCastleWar.unifyTitle()); } catch (e) { return false; } } },
    // ── 隱藏規則：只顯示名字 ──
    { id: 'politics', n: '政治手腕', hidden: true, has: function (p) { var T = W.__afkTitles; return hiddenOn() && !!(T && T.has && T.has('politics', p)); } },
    { id: 'history', n: '知曉歷史', hidden: true, has: function (p) { var T = W.__afkTitles; return hiddenOn() && !!(T && T.has && T.has('history', p)); } },
    { id: 'starweaver', n: '織星者', hidden: true, has: function (p) { var S = W.__afkStarWeaver; return !!(S && S.has && S.has(p)); } },
    { id: 'legacy', n: '守護傳承', hidden: true, has: function (p) { var G = W.__afkGuardRing; return !!(G && G.legacy && G.legacy(p)); } }
  ];
  var nameOf = function (t, p) { return typeof t.n === 'function' ? t.n(p) : t.n; };
  var owned = function (p) {
    p = p || P(); if (!p || classic(p)) return [];
    return BOOK.filter(function (t) { try { return !!t.has(p); } catch (e) { return false; } }).map(function (t) { return { id: t.id, n: nameOf(t, p), how: t.how || '', fx: t.fx || '', hidden: !!t.hidden }; }).filter(function (x) { return !!x.n; });
  };
  // 狀態列提示：每個稱號一行「名字：取得方式／效果」
  var tip = function (p) {
    return owned(p).map(function (t) { return t.hidden ? '稱號「' + t.n + '」：隱藏稱號' : '稱號「' + t.n + '」\n　取得：' + t.how + '\n　效果：' + t.fx; }).join('\n');
  };
  // 小百科
  var esc = function (x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var wiki = function () {
    var p = P(), mine = {}; owned(p).forEach(function (t) { mine[t.id] = 1; });
    var rows = BOOK.filter(function (t) { return !t.hidden; }).map(function (t) {
      return '<tr><td style="padding:6px;border-bottom:1px solid #334155;white-space:nowrap;color:#fde68a;font-weight:700">' + esc(t.list || nameOf(t, p) || '') + (mine[t.id] ? '<div style="color:#86efac;font-size:12px;font-weight:400">已取得</div>' : '') + '</td>'
        + '<td style="padding:6px;border-bottom:1px solid #334155">' + esc(t.how) + '</td><td style="padding:6px;border-bottom:1px solid #334155">' + esc(t.fx) + '</td></tr>';
    }).join('');
    return '<div class="m-wiki-card"><div style="color:#cbd5e1;margin-bottom:8px">身上有的稱號會接在狀態列「轉生者」那一格後面；點一下那一格可以看每個稱號的取得方式與效果。另外還有幾個隱藏稱號，取得方式不公開。</div>'
      + '<table style="width:100%;border-collapse:collapse;font-size:14px"><tr><th style="text-align:left;padding:6px;color:#fde68a">稱號</th><th style="text-align:left;padding:6px;color:#fde68a">取得方式</th><th style="text-align:left;padding:6px;color:#fde68a">效果</th></tr>' + rows + '</table></div>';
  };
  // 點狀態列「轉生者」那一格：跳出身上稱號的取得方式與效果（手機看不到滑鼠提示）
  var pop = function () {
    var p = P(); if (!p) return; var old = document.getElementById('afk-title-pop'); if (old) { old.remove(); return; }
    var L = owned(p), box = document.createElement('div'); box.id = 'afk-title-pop';
    box.style.cssText = 'position:fixed;left:50%;top:12%;transform:translateX(-50%);z-index:9999;max-width:92vw;width:440px;max-height:70vh;overflow:auto;background:#0f172a;border:1px solid #a78bfa;border-radius:10px;padding:12px 14px;color:#e2e8f0;font-size:14px;line-height:1.6;box-shadow:0 8px 30px rgba(0,0,0,.6)';
    var rb = Math.max(0, Math.floor(Number(p.rebirth) || 0));
    var h = '<div style="font-weight:700;color:#f0abfc;margin-bottom:6px">' + (rb ? '轉生者（已轉生 ' + rb + ' 次）' : '還沒轉生') + '</div>';
    if (!L.length) h += '<div style="color:#94a3b8">目前沒有稱號。全部稱號的取得方式見小百科「稱號」。</div>';
    L.forEach(function (t) { h += '<div style="margin:6px 0;padding-top:6px;border-top:1px solid #334155"><b style="color:#fde68a">' + esc(t.n) + '</b>' + (t.hidden ? '<div style="color:#94a3b8">隱藏稱號</div>' : '<div><span style="color:#93c5fd">取得：</span>' + esc(t.how) + '</div><div><span style="color:#86efac">效果：</span>' + esc(t.fx) + '</div>') + '</div>'; });
    h += '<div style="text-align:right;margin-top:8px"><span role="button" tabindex="0" id="afk-title-pop-x" style="display:inline-block;padding:4px 14px;border:1px solid #64748b;border-radius:6px;cursor:pointer">關閉</span></div>';
    box.innerHTML = h; document.body.appendChild(box);
    var x = document.getElementById('afk-title-pop-x'); if (x) x.onclick = function () { box.remove(); };
  };
  document.addEventListener('click', function (e) { try { var t = e.target && e.target.closest && e.target.closest('#afk-rebirth-tag'); if (t) { e.stopPropagation(); pop(); } } catch (x) {} }, true);
  W.__afkTitleBook = { BOOK: BOOK, owned: owned, tip: tip, wiki: wiki };
})();
