/* 合併檔（發版時自動產生，原始檔在各自的 .js）：afk-petinherit.js, afk-poly-codex.js, afk-card-codex.js, afk-cloth-art.js, afk-icon-fix.js, afk-readability.js, afk-craftinfo.js, afk-classic.js, afk-hotbar.js, merged/hotbar-items.js, afk-npcspace.js, afk-dex-extra.js, afk-heartbeat.js */
;try{/*@ afk-petinherit.js */
/* ============================================================================
 * afk-petinherit.js — 寵物繼承主人 30% 面板（玩家 2026-10-26 指定）
 *
 * 出戰中的寵物額外得到主人（你）目前面板的 30%：
 *   命中 ＋ max(近距離命中, 遠距離命中) ×30%      傷害 ＋ (max(近距離傷害, 遠距離傷害) ＋ 額外傷害) ×30%
 *   技能傷害 ＋ 魔法傷害 ×30%                       AC ＋ 你的 AC ×30%（只取負值，越低越好）
 *   傷害減免、迴避、魔防 ＋ 你的 ×30%                最大 HP ＋ 你的最大 HP ×30%、最大 MP ＋ 你的最大 MP ×30%
 * 不改寫寵物存檔的 HP／MP 上限，只在戰鬥、恢復、顯示時加上去。
 * 2026-10-29 21:07（玩家）：出戰寵物每次攻擊，全隊（你與每名傭兵、出戰寵物）回復 5 MP。
 * ========================================================================== */
(function () {
  'use strict';
  var __T = window.AFK_TOGGLES;
  if (__T && __T.register) __T.register({ id: 'petinherit', name: '寵物繼承主人能力', desc: '寵物繼承主人 30% 的面板能力與 HP／MP；寵物每次攻擊，全隊回復 5 MP', group: '遊戲玩法' });
  if (__T && !__T.enabled('petinherit')) { console.log('[AFK] 外掛開關「寵物繼承主人能力」已關閉'); return; }
  var W = window, R0 = 0.30;
  if (typeof W.petDerive !== 'function') { console.warn('[AFK-petinherit] 找不到寵物系統，略過'); return; }
  var P = function () { return (typeof player !== 'undefined' && player && player.cls && player.d) ? player : null; };
  var n = function (v) { return Number(v) || 0; };
  var share = function () {
    var p = P(); if (!p) return null; var d = p.d;
    var R = R0; try { if (typeof W.__afkPetInheritRate === 'function') R = W.__afkPetInheritRate(R0); } catch (e) {}   // 符文「契」：30% → 40%／50%
    return {
      hit: Math.floor(Math.max(n(d.meleeHit), n(d.rangedHit)) * R),
      dmg: Math.floor((Math.max(n(d.meleeDmg), n(d.rangedDmg)) + n(d.extraDmg)) * R),
      mdmg: Math.floor(n(d.magicDmg) * R),
      ac: Math.floor(Math.min(0, n(d.ac)) * R),
      dr: Math.floor(n(d.dr) * R), er: Math.floor(n(d.er) * R), mr: Math.floor(n(d.mr) * R),
      hp: Math.floor(n(p.mhp) * R), mp: Math.floor(n(p.mmp) * R)
    };
  };
  var oDerive = W.petDerive;
  W.petDerive = function (pet) {
    var d = oDerive.apply(this, arguments);
    try {
      var s = d && share(); if (!s) return d;
      d.hit += s.hit; d.flat += s.dmg; d.skillFlat += s.mdmg; d.ac += s.ac; d.dr += s.dr; d.er += s.er; d.mr += s.mr;
      d.mmpBonus = n(d.mmpBonus) + s.mp; d._afkInherit = s;
    } catch (e) {}
    return d;
  };
  if (typeof W.petMhpEff === 'function') {
    var oMhp = W.petMhpEff;
    W.petMhpEff = function (pet) { var v = oMhp.apply(this, arguments); try { var s = share(); if (s) v += s.hp; } catch (e) {} return v; };
  }
  // 寵物每次攻擊：全隊回 5 MP
  var PET_MP = 5;
  if (typeof W.petAttackOnce === 'function') {
    var oAtk = W.petAttackOnce;
    W.petAttackOnce = function (pet, d, target) {
      if (W.GiranCombat && !W.GiranCombat.permits(pet,target,'basic')) return;
      var alive = target && target.curHp > 0, r = oAtk.apply(this, arguments);
      try { if (alive && typeof W.teamRecoverMp === 'function') W.teamRecoverMp(PET_MP); } catch (e) {}
      return r;
    };
  }
  W.__afkPetInherit = { rate: R0, share: share, petMp: PET_MP };
  console.log('[AFK-petinherit] 已啟用：寵物繼承主人 30% 面板與 HP／MP');
})();

}catch(e){try{console.error("[pack] afk-petinherit.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-poly-codex.js */
/* ==========================================================================
 * afk-poly-codex.js — 變身收集冊（玩家 2026-10-23 指定；參考天堂 M／R／奧丁的變身收藏）
 *
 * 收集對象：變形卷軸與變形控制戒指選得到的所有一般變身（含天堂透視鏡補的變身）
 * 三階：青銅 → 銅 → 鐵；同一款要先登錄青銅才會掉銅、登錄銅才會掉鐵。每個角色各自計算（player.polyDex）
 * 取得：
 *   ‧有同名怪物的變身：打倒該怪物時掉落
 *   ‧沒有同名怪物的變身（拉曼斯、侍、各種死亡騎士…）：打倒等級相差 5 級以內的怪物時，隨機抽一種、機率減半
 *   ‧機率：青銅 0.3%、銅 0.1%、鐵 0.03%，乘上隊伍人數（你＋傭兵，最多 ×16）
 *   ‧掉到「下一階」直接登錄；同階或更低階的會變成卡片道具（鐵卡可拿去合成神話）
 * 持有效果（每階累加，最基礎的能力）：
 *   ‧每個變身每登錄一階：最大 HP +10，另外依變身輪一項：命中、額外傷害、魔防、HP 恢復、MP 恢復、防禦、遠距迴避、額外魔法點數 各 +1
 *   ‧系列（依變形卷軸的等級分組、控制戒指變身另成一組）全部登錄青銅：HP +50、MP +30；全部銅：防禦 +2、魔防 +2；
 *     全部鐵：額外傷害、額外命中、額外魔法點數各 +2
 * 鐵卡登錄滿 5 種 → 開放查看神話變身卡冊（afk-card-codex）
 * ========================================================================== */
(function () {
  'use strict';
  var T = window.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'poly-codex', name: '變身收集冊', desc: '打怪掉變身卡（青銅／銅／鐵），登錄後永久加能力；鐵卡可合成神話變身。', group: '遊戲玩法', parent: 'card-ascension' });
  var enabled = function () { return !T || T.enabled('poly-codex'); };
  if (typeof POLY_TIERS === 'undefined' || typeof DB === 'undefined' || typeof window.killMob !== 'function') { console.warn('[AFK-poly-codex] 缺少變身或戰鬥資料，略過'); return; }

  var TIER_N = ['青銅', '銅', '鐵'], TIER_IMG = ['assets/icons/items/普卡.png', 'assets/icons/items/銀卡.png', 'assets/icons/items/金卡.png'];
  var TIER_C = ['c-pcard-bronze', 'c-pcard-copper', 'c-pcard-iron'], RATE = [0.003, 0.001, 0.0003];
  var STATS = [['extraHit', '額外命中'], ['extraDmg', '額外傷害'], ['mr', '魔法防禦'], ['hpR', 'HP 自然恢復'], ['mpR', 'MP 自然恢復'], ['ac', '防禦'], ['er', '遠距離迴避'], ['extraMp', '額外魔法點數']];
  var hex = function (s) { return Array.from(s).map(function (c) { return c.codePointAt(0).toString(16); }).join('_'); };
  var itemId = function (name, t) { return 'afk_pcard_' + hex(name) + '_' + t; };
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };

  // ── 收集名單與系列 ──
  var forms = [], byName = Object.create(null), series = [];
  POLY_TIERS.forEach(function (t, i) {
    var sr = { key: 's' + i, n: '變身 Lv' + t.min + (t.max >= 999 ? '+' : '～' + t.max), forms: [] }; series.push(sr);
    t.forms.forEach(function (f) { if (!f || byName[f.n]) return; var x = { n: f.n, lv: Number(f.lv) || 1, series: sr.key }; byName[f.n] = x; forms.push(x); sr.forms.push(f.n); });
  });
  var ctrl = { key: 'ctrl', n: '控制戒指變身', forms: [] }; series.push(ctrl);
  (typeof CONTROL_ONLY_POLY_FORMS !== 'undefined' ? CONTROL_ONLY_POLY_FORMS : []).concat(window.__afkPolyCatalog || []).forEach(function (f) {
    if (!f || byName[f.n]) return; var x = { n: f.n, lv: Number(f.lv) || 1, series: 'ctrl' }; byName[f.n] = x; forms.push(x); ctrl.forms.push(f.n);
  });
  if (!ctrl.forms.length) series.pop();
  forms.forEach(function (f, i) { f.stat = STATS[i % STATS.length]; });

  // 變身 ↔ 怪物
  var mobNames = Object.create(null);
  Object.keys(DB.mobs).forEach(function (k) { var m = DB.mobs[k]; if (m && m.n && !m.siegeEnemy && !m.pledgeEnemy && !m.trollPlayer) mobNames[m.n] = true; });
  forms.forEach(function (f) { f.hasMob = !!mobNames[f.n]; });
  var noMob = forms.filter(function (f) { return !f.hasMob; });

  // ── 卡片道具 ──
  forms.forEach(function (f) {
    for (var t = 1; t <= 3; t++) {
      var id = itemId(f.n, t);
      if (!DB.items[id]) DB.items[id] = { n: f.n + ' 變身' + TIER_N[t - 1] + '卡', type: 'misc', eff: 'afk_pcard', pcardTier: t, pcardForm: f.n, c: TIER_C[t - 1], img: TIER_IMG[t - 1], p: 0, gachaWeight: 0,
        d: ['薄薄一張，映著「' + f.n + '」模糊的身影。', '紅銅邊卡面上，「' + f.n + '」的輪廓清晰了起來。', '冷鐵的卡面裡，「' + f.n + '」彷彿隨時會走出來。'][t - 1] + '使用後在變身收集冊登錄' + TIER_N[t - 1] + '階（要先登錄前一階）。' + (t === 3 ? '多出來的鐵卡可在燃柳村至幻者合成神話變身卡。' : '') };
      try { if (typeof MISC_BOOK_EXCLUDED !== 'undefined') MISC_BOOK_EXCLUDED[id] = true; } catch (e) {}
    }
  });

  // ── 資料 ──
  var dex = function (p) { p = p || P(); if (!p) return {}; if (!p.polyDex || typeof p.polyDex !== 'object' || Array.isArray(p.polyDex)) p.polyDex = {}; return p.polyDex; };
  var tierOf = function (name, p) { var v = Math.floor(Number(dex(p)[name]) || 0); return Math.max(0, Math.min(3, v)); };
  var goldCount = function (p) { var d = dex(p), n = 0; forms.forEach(function (f) { if ((d[f.n] || 0) >= 3) n++; }); return n; };
  var log = function (h) { try { if (typeof logSys === 'function') logSys(h); } catch (e) {} };
  var recalc = function () { try { if (typeof calcStats === 'function') calcStats(); } catch (e) {} };

  function register(name, t, quiet) {
    var p = P(); if (!p || !byName[name]) return false;
    if (tierOf(name, p) !== t - 1) return false;
    dex(p)[name] = t; recalc();
    if (!quiet) log('<span class="text-pink-300 font-bold">收集冊上，「' + name + '」的' + TIER_N[t - 1] + '卡亮了起來。</span>' + (t === 3 && goldCount(p) === 5 ? '<span class="text-amber-300">（鐵卡滿 5 種，開放查看神話變身卡冊）</span>' : ''));
    return true;
  }
  // 使用卡片道具
  if (typeof window.useItem === 'function') {
    var oUse = window.useItem;
    window.useItem = function (uid) {
      var p = P(), it = p && (p.inv || []).find(function (i) { return i && i.uid === uid; }), d = it && DB.items[it.id];
      if (!d || d.eff !== 'afk_pcard') return oUse.apply(this, arguments);
      if (!enabled()) return;
      var cur = tierOf(d.pcardForm, p);
      if (d.pcardTier <= cur) { log('「' + d.pcardForm + '」已登錄' + TIER_N[cur - 1] + '階，這張卡可留著當合成材料。'); return; }
      if (d.pcardTier > cur + 1) { log('要先登錄「' + d.pcardForm + '」的' + TIER_N[cur] + '卡。'); return; }
      if (register(d.pcardForm, d.pcardTier)) {
        it.cnt = (Math.max(1, Math.floor(Number(it.cnt) || 1))) - 1;
        if (it.cnt <= 0) p.inv = p.inv.filter(function (x) { return x !== it; });
        try { if (typeof updateUI === 'function') updateUI(); if (typeof saveGame === 'function') saveGame(); } catch (e) {}
      }
    };
  }

  // ── 掉落 ──
  var partyMult = function () { var p = P(); if (!p) return 1; var n = 1 + (p.allies || []).filter(function (a) { return a && !a._downed; }).length; return Math.min(16, n); };
  // 每款獨立：先登錄青銅才掉銅，登錄銅才掉鐵；不要求其他變身全冊收齊。
  // 原生怪物圖鑑銀卡的入門條件與掉率維持既有規則。
  var mobSilver = function (name) { try { return typeof cardDexTier === 'function' ? cardDexTier(name) >= 2 : true; } catch (e) { return true; } };
  function rollFor(f, mult, mobName) {
    if (mobName && !mobSilver(mobName)) return;
    var p = P(), cur = tierOf(f.n, p); var t = cur + 1;
    var goldDup = cur >= 3; if (goldDup) t = 3;   // 鐵卡登錄後仍會掉鐵卡（合成神話的材料）
    if (Math.random() >= RATE[t - 1] * mult) return;
    if (!goldDup && register(f.n, t)) return;
    try { if (typeof gainItem === 'function') gainItem(itemId(f.n, t), 1, true, true); } catch (e) {}
    log('<span class="text-pink-200">魔物消散前留下了一縷形貌：「' + f.n + ' 變身' + TIER_N[t - 1] + '卡」。</span>');
  }
  function nearbyForms(m) {
    return noMob.filter(f => Math.abs(f.lv - (Number(m.lv) || 0)) <= 5);
  }
  function rollTwistedBatch(m, kills, sample, give) {
    if (!enabled() || !P() || !mobSilver(m.n) || kills < 1) return;
    function draw(form, attempts, factor) {
      let tier = tierOf(form.n);
      // Sample the wait to the next registration, then use the new tier's rate.
      while (attempts > 0 && tier < 3) {
        const wait = 1 + Math.floor(Math.log1p(-Math.random()) / Math.log1p(-RATE[tier] * factor));
        if (wait > attempts || !register(form.n, tier + 1, true)) return;
        attempts -= wait;
        tier++;
      }
      const count = sample(attempts, RATE[2] * factor);
      if (count) give(itemId(form.n, 3), count);
    }
    if (byName[m.n]?.hasMob) draw(byName[m.n], kills, 1);
    const near = nearbyForms(m);
    let left = kills;
    near.forEach((form,i) => {
      const n = i === near.length - 1 ? left : sample(left, 1 / (near.length - i));
      draw(form, n, 0.5);
      left -= n;
    });
  }
  var oKill = window.killMob;
  window.killMob = function (idx) {
    var m = (typeof mapState !== 'undefined' && mapState.mobs) ? mapState.mobs[idx] : null, was = !!(m && !m._dead);
    var r = oKill.apply(this, arguments);
    try {
      if (was && m._dead && enabled() && P() && !m.siegeEnemy && !m.pledgeEnemy && !m.trollPlayer && m.race !== '建築') {
        var pm = m._twisted ? 1 : partyMult();
        if (byName[m.n] && byName[m.n].hasMob) rollFor(byName[m.n], pm, m.n);
        var near = nearbyForms(m);
        if (near.length) rollFor(near[Math.floor(Math.random() * near.length)], pm * 0.5, m.n);
      }
    } catch (e) {}
    return r;
  };

  // ── 能力 ──
  function totals(p) {
    var out = { hp: 0, mp: 0, stats: {} }, d = dex(p);
    forms.forEach(function (f) { var t = Math.min(3, d[f.n] || 0); if (!t) return; out.hp += 10 * t; var k = f.stat[0]; out.stats[k] = (out.stats[k] || 0) + (k === 'ac' ? -t : t); });
    series.forEach(function (sr) {
      if (!sr.forms.length) return;
      var minT = 3; sr.forms.forEach(function (n) { minT = Math.min(minT, d[n] || 0); });
      if (minT >= 1) { out.hp += 50; out.mp += 30; }
      if (minT >= 2) { out.stats.ac = (out.stats.ac || 0) - 2; out.stats.mr = (out.stats.mr || 0) + 2; }
      if (minT >= 3) ['extraDmg', 'extraHit', 'extraMp'].forEach(function (k) { out.stats[k] = (out.stats[k] || 0) + 2; });
    });
    return out;
  }
  if (typeof window.recomputeStats === 'function') {
    var oRe = window.recomputeStats;
    window.recomputeStats = function () {
      var r = oRe.apply(this, arguments);
      try { var p = P(); if (p && p.d && enabled()) { var t = totals(p); Object.keys(t.stats).forEach(function (k) { p.d[k] = (Number(p.d[k]) || 0) + t.stats[k]; }); } } catch (e) {}
      return r;
    };
  }
  if (window.__afkMaxAdd && window.__afkMaxAdd.add) window.__afkMaxAdd.add(function (p) {
    if (!enabled() || !p || !p.polyDex) return; var t = totals(p); p.mhp = (p.mhp || 0) + t.hp; p.mmp = (p.mmp || 0) + t.mp;
  });

  // ── 變身縮圖（跟怪物圖鑑一樣有圖）：取變身戰鬥動畫的第一格；找不到就退到變身肖像，再不行就隱藏 ──
  var enc = function (x) { return encodeURIComponent(x); };
  window.__afkThumbErr = window.__afkThumbErr || function (img) {
    var l = (img.getAttribute('data-fb') || '').split('|').filter(Boolean);
    if (l.length) { img.src = l.shift(); img.setAttribute('data-fb', l.join('|')); } else { img.onerror = null; img.style.visibility = 'hidden'; }
  };
  // 怪物圖（assets/anim）跟怪物圖鑑一樣整張縮進格子；變身／職業動畫的畫布留白多，放大取中間
  // 依圖中實際有畫東西的範圍（不透明像素外框）縮放、置中、腳貼底，每種圖大小一致；結果依圖檔快取
  var fitCache = Object.create(null);
  window.__afkThumbFit = window.__afkThumbFit || function (img) {
    var key = img.getAttribute('src'), W = 64, H = 66, bb = fitCache[key];
    if (!bb) {
      bb = { x: 0, y: 0, w: img.naturalWidth, h: img.naturalHeight };
      try {
        // 先縮到最長邊 96 再量，避免大張怪物圖卡住畫面
        var w0 = img.naturalWidth, h0 = img.naturalHeight, k = Math.min(1, 96 / Math.max(w0, h0)), w = Math.max(1, Math.round(w0 * k)), h = Math.max(1, Math.round(h0 * k));
        var c = document.createElement('canvas'); c.width = w; c.height = h; var x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, w, h);
        var d = x.getImageData(0, 0, w, h).data, l = w, r = -1, t = h, b = -1;
        for (var yy = 0; yy < h; yy++) for (var xx = 0; xx < w; xx++) if (d[(yy * w + xx) * 4 + 3] > 40) { if (xx < l) l = xx; if (xx > r) r = xx; if (yy < t) t = yy; if (yy > b) b = yy; }
        if (r >= l && b >= t) bb = { x: l / k, y: t / k, w: (r - l + 1) / k, h: (b - t + 1) / k };
      } catch (e) {}
      fitCache[key] = bb;
    }
    var sc = Math.min(W / bb.w, H / bb.h, 2.5);
    img.style.cssText = 'position:absolute;max-width:none;transform:none;width:' + (img.naturalWidth * sc) + 'px;height:' + (img.naturalHeight * sc) + 'px;left:' + (W / 2 - (bb.x + bb.w / 2) * sc) + 'px;top:' + (H - (bb.y + bb.h) * sc) + 'px';
  };
  window.__afkFormThumb = window.__afkFormThumb || function (name, owned, extraCls) {
    var alias = (typeof MORPH_BATTLE_ALIAS !== 'undefined' && MORPH_BATTLE_ALIAS[name]) || name, pre = [];
    // 跟戰場上實際用的圖一致：用目前角色的外觀問一次戰場形態（真夏納這類職業式變身會走職業動畫資料夾）
    try {
      var pl = typeof player !== 'undefined' ? player : null, fd = typeof findPolyForm === 'function' ? findPolyForm(name) : null, form = fd && fd.form || { n: name };
      if (pl && typeof _actorBattleForm === 'function') {
        var bf = _actorBattleForm({ avatar: pl.avatar, cls: pl.cls, eq: pl.eq, _faceD: 5, buffs: { poly: 1 }, poly: form, cardAscension: pl.cardAscension }, false);   // 11-16：帶上聖衣紀錄，神聖衣／血魔／鐵聖衣的縮圖用它自己的圖
        if (bf && bf.base && (!/^class:/.test(bf.key || '') || form.classMorph || form.n === '夏納')) { if (bf.wpn) pre.push(bf.base + bf.wpn + '_idle_0.png'); pre.push(bf.base + 'idle_0.png'); }
      }
    } catch (e) {}
    // 沒有變身動畫的形態：借同名角色／怪物的圖；再沒有就用自己職業的模樣（戰場上看到的也是這個）
    var ANIM = { '喬': '喬', '拉曼斯': '長老．拉曼斯', '安迪斯': '長老．安迪斯', '艾迪爾': '長老．艾迪爾', '歐姆裝甲兵': '歐姆裝甲兵', '墮落的司祭': '墮落的司祭(一階)' };
    var post = [];
    if (ANIM[name]) post.push('assets/anim/' + enc(ANIM[name]) + '/idle_0.png', 'assets/anim/' + enc(ANIM[name]) + '/attack_0.png');
    post.push('assets/anim/' + enc(name) + '/idle_0.png');
    try {
      var pl2 = typeof player !== 'undefined' ? player : null;
      if (pl2 && typeof _classForm === 'function') { var cf = _classForm({ avatar: pl2.avatar, cls: pl2.cls, eq: pl2.eq, _faceD: 5 }, false); if (cf && cf.base) post.push(cf.base + (cf.wpn ? cf.wpn + '_idle_0.png' : 'idle_0.png')); }
    } catch (e) {}
    // 跟怪物圖鑑一樣面向玩家：同名怪物有動畫就先用怪物的待機圖（怪物的圖是面對鏡頭的）
    var mobDir = null; try { mobDir = typeof _animDir === 'function' ? _animDir(name) : name; } catch (e) { mobDir = name; }
    //   改譯名後跟變身同名的血盟敵人（afk-knightnames：絲莉安）不算——那是另一個角色，縮圖維持變身自己的圖
    var renamedFoe = !!(window.__afkKnightNames && window.__afkKnightNames.isRenamed(name));
    var face = (!renamedFoe && (typeof MOB_ANIM_NAMES === 'undefined' || MOB_ANIM_NAMES.has(name))) ? ['assets/anim/' + enc(mobDir) + '/idle_0.png'] : [];
    if (typeof MOB_ANIM_NAMES !== 'undefined' && !face.length && MOB_ANIM_NAMES.has(alias)) face.push('assets/anim/' + enc(typeof _animDir === 'function' ? _animDir(alias) : alias) + '/idle_0.png');
    // 三方向變身：「2」資料夾是朝左下（跟怪物圖鑑一樣面向畫面）
    if (typeof MORPH_ANIM_3DIR !== 'undefined' && MORPH_ANIM_3DIR.has(alias)) face.push('assets/morphanim/' + enc(alias + '2') + '/idle_0.png');
    var list = face.concat(pre).concat(['assets/morphanim/' + enc(alias) + '/idle_0.png', 'assets/morphanim/' + enc(name) + '/idle_0.png', 'assets/morph/' + enc(name) + '.jpg', 'assets/morph/' + enc(alias) + '.jpg'], post);
    list = list.filter(function (x, i) { return list.indexOf(x) === i; });
    var first = list.shift();
    return '<span class="afk-th' + (extraCls ? ' ' + extraCls : '') + '"><img alt="" src="' + first + '" data-fb="' + list.join('|') + '" class="' + (owned ? '' : 'card-silhouette') + '" onload="__afkThumbFit(this)" onerror="__afkThumbErr(this)"></span>';
  };
  // ── 畫面（至幻者）──
  var esc = function (x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  function render(host) {
    if (!host || !enabled()) return; var p = P(); if (!p) return;
    var old = host.querySelector('#afk-poly-codex'); if (old) old.remove();
    var d = dex(p), t = totals(p), reg = [0, 0, 0];
    forms.forEach(function (f) { var v = d[f.n] || 0; for (var i = 0; i < v; i++) reg[i]++; });
    var box = document.createElement('section'); box.id = 'afk-poly-codex'; box.className = 'afk-ca-panel';
    var statTxt = Object.keys(t.stats).map(function (k) { var nm = (STATS.find(function (s) { return s[0] === k; }) || [k, k])[1]; var v = t.stats[k]; return nm + ' ' + (k === 'ac' ? '+' + (-v) : (v > 0 ? '+' : '') + v); });
    var h = '<h3>變身收集冊</h3><p class="afk-lore">倒下的魔物會留下一縷形貌。收集它們，有一天你也能借用那份力量。</p><p>打怪會掉落變身卡，同一款依青銅 → 銅 → 鐵登錄；登錄前一階才會掉下一階，不必等其他款收齊。鐵卡登錄 5 種後開放神話變身卡冊。</p>'
      + '<div>青銅 <b>' + reg[0] + '</b>／銅 <b>' + reg[1] + '</b>／鐵 <b>' + reg[2] + '</b>（共 ' + forms.length + ' 種）</div>'
      + '<div style="color:#86efac">目前加成：最大 HP +' + t.hp + '、最大 MP +' + t.mp + (statTxt.length ? '、' + statTxt.join('、') : '') + '</div>';
    series.forEach(function (sr) {
      var minT = 3; sr.forms.forEach(function (n) { minT = Math.min(minT, d[n] || 0); });
      h += '<details' + (sr.forms.some(function (n) { return d[n]; }) ? ' open' : '') + '><summary><b>' + esc(sr.n) + '</b>　系列：' + (minT >= 3 ? '全鐵' : minT >= 2 ? '全銅' : minT >= 1 ? '全青銅' : '未完成') + '</summary><div class="afk-pc-grid">';
      sr.forms.forEach(function (n) {
        var v = d[n] || 0, f = byName[n];
        h += '<div class="afk-pc-tile t' + v + '" title="' + esc(n) + '：' + esc(f.stat[1]) + ' +' + v + '、HP +' + (10 * v) + '">' + window.__afkFormThumb(n, v > 0)
          + '<b>' + (v ? esc(n) : '？？？') + '</b><small>' + (v ? TIER_N[v - 1] + '卡' : '未登錄') + '</small></div>';
      });
      h += '</div></details>';
    });
    h += '<p>系列加成：全部青銅 HP +50、MP +30；全部銅 防禦 +2、魔防 +2；全部鐵 額外傷害、命中、魔法點數各 +2。</p>';
    box.innerHTML = h; host.appendChild(box);
  }
  var st = document.createElement('style'); st.textContent = '.afk-pc-grid{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0;justify-content:flex-start}#afk-poly-codex details{margin:6px 0}#afk-poly-codex summary{cursor:pointer}'
    + '.afk-th{position:relative;display:block;width:64px;height:68px;overflow:hidden;margin:0 auto}.afk-th img{position:absolute;left:50%;top:50%;height:210%;max-width:none;transform:translate(-50%,-50%);image-rendering:pixelated}.afk-th img.fit{left:0;top:0;width:100%;height:100%;transform:none;object-fit:contain}'
    + '.afk-pc-tile,.afk-cb-tile{position:relative;width:88px;padding:4px 3px 5px;text-align:center;border:1px solid #4e3526;border-radius:.25rem;background:linear-gradient(180deg,#2b2830,#211f26)}'
    + '.afk-pc-tile b,.afk-cb-tile b{display:block;font-size:11.5px;line-height:1.25;color:#ece6dc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.afk-pc-tile small,.afk-cb-tile small{display:block;font-size:10.5px;color:#a39a8e}'
    + '.afk-pc-tile.t0 b{color:#6b645c}.afk-pc-tile.t1{border-color:#aa8353}.afk-pc-tile.t2{border-color:#bf8065}.afk-pc-tile.t2 small{color:#e3a083}.afk-pc-tile.t3{border-color:#8fa6b9;box-shadow:inset 0 0 8px rgba(164,189,211,.18)}.afk-pc-tile.t3 small{color:#c0d2df}';
  st.textContent += '.c-pcard-bronze{color:#c8a173}.c-pcard-copper{color:#e3a083}.c-pcard-iron{color:#c0d2df}.afk-pc-tile.t1 small{color:#c8a173}';
  document.head.appendChild(st);

  // ── 收藏面板：第 5 本「變身」（變身收集冊＋變身卡冊；玩家 2026-10-25）──
  window.collectionOpenPoly = function () {
    try { if (typeof leaveCollectionPanelForBook === 'function') leaveCollectionPanelForBook(); else if (typeof closeCollectionPanel === 'function') closeCollectionPanel(); } catch (e) {}
    var ov = document.getElementById('afk-poly-book');
    if (!ov) {
      ov = document.createElement('div'); ov.id = 'afk-poly-book';
      ov.className = 'fixed inset-0 bg-black/70 flex items-center justify-center p-4'; ov.style.zIndex = '9000';
      ov.innerHTML = '<div class="w-full max-w-4xl flex flex-col bg-slate-900/95 rounded-2xl border-2 border-fuchsia-700/60 overflow-hidden" style="max-height:calc(100dvh - 32px)">'
        + '<div class="flex items-center justify-between px-5 py-3 border-b border-slate-700 bg-gradient-to-b from-[#3a1230] to-[#1e0b1a]"><h2 class="text-2xl font-bold text-fuchsia-200">🦋 變身收藏</h2>'
        + '<button type="button" class="btn px-3 py-1.5 bg-slate-700 hover:bg-slate-600 border-slate-500 text-slate-200 font-bold" data-close>✕</button></div>'
        + '<div data-body class="p-4 overflow-y-auto" style="overscroll-behavior:contain"></div></div>';
      ov.addEventListener('click', function (e) { if (e.target === ov || e.target.hasAttribute('data-close')) ov.remove(); });
      document.body.appendChild(ov);
    }
    var body = ov.querySelector('[data-body]'); body.innerHTML = '';
    try { render(body); } catch (e) { body.insertAdjacentHTML('beforeend', '<p>變身收集冊載入失敗。</p>'); }
    try { if (window.AFK_CARD_CODEX && window.AFK_CARD_CODEX.renderBook) window.AFK_CARD_CODEX.renderBook(body); } catch (e) {}
  };
  try {
    var cp = document.querySelector('#collection-panel .flex.flex-col.gap-3');
    if (cp && !document.getElementById('afk-coll-poly')) {
      var bt = document.createElement('button'); bt.id = 'afk-coll-poly'; bt.type = 'button'; bt.className = 'btn py-5 text-xl font-bold';
      bt.style.cssText = 'background: linear-gradient(135deg, #2e1065, #7c3aed); color: #ede9fe; border-color: #a78bfa;';
      bt.textContent = '🦋 變身'; bt.onclick = function () { window.collectionOpenPoly(); };
      cp.appendChild(bt);
    }
  } catch (e) {}

  window.AFK_POLY_CODEX = { forms: forms, series: series, itemId: itemId, tierOf: tierOf, goldCount: goldCount, register: register, totals: totals, render: render, rollFor: rollFor, rollTwistedBatch: rollTwistedBatch, partyMult: partyMult, enabled: enabled };
  console.log('[AFK-poly-codex] 已啟用：變身收集冊 ' + forms.length + ' 種（' + noMob.length + ' 種由同等級怪物掉落）');
})();

}catch(e){try{console.error("[pack] afk-poly-codex.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-card-codex.js */
/* ==========================================================================
 * afk-card-codex.js — 變身卡冊與燃柳村 NPC「至幻者」（玩家 2026-10-23 指定）
 *
 * 卡冊＝神話／天上／時空變身的圖鑑（參照天堂 M／W：收集與點亮分開）
 *   ‧第一次取得某張高階變身卡＝點亮卡冊（同時永久解鎖變身）
 *   ‧之後每再取得一次同一張＝升 1 星，最多 7 星（同一款共要取得 8 次）；滿星後再取得才返還鑽石卡
 *   ‧每顆星：五種屬性抗性（火、水、風、地、無屬性）各 +1；滿 7 星再額外 +3（一張滿星共 +10）；卡冊合計最多 +300
 *     （玩家 2026-10-25：原本每星 +5、滿星 +45，收集一半就接近屬性免疫，下修）
 *   ‧天上自選碎片：10 枚換 1 張天上卡自選，可用來點亮或升星天上卡
 * 至幻者（燃柳村）：高階變身卡合成、碎片兌換、卡冊查看都在這裡
 * 資料存在 player.cardAscension.copies（afk-card-ascension 管理）；舊存檔已解鎖的卡視為 0 星
 * ========================================================================== */
(function () {
  'use strict';
  var T = window.AFK_TOGGLES;
  var A = function () { return window.AFK_CARD_ASCENSION; };
  var enabled = function () { return !!A() && (!T || T.enabled('card-ascension')); };
  if (!A()) { console.warn('[AFK-card-codex] 找不到高階變身卡系統，略過'); return; }
  var TIERS = ['mythic', 'celestial', 'spacetime'];
  var RES = ['resFire', 'resWater', 'resWind', 'resEarth', 'resNone'];
  var STAR_RES = 1, FULL_RES = 3, RES_CAP = 300;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var esc = function (x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  // 卡冊加成：每星五抗 +1，滿 7 星再 +3；合計上限 300
  var bonusOf = function (p) {
    var a = A(); if (!a || !p) return { total: 0, lit: 0, full: 0, stars: 0 };
    var total = 0, lit = 0, full = 0, stars = 0;
    TIERS.forEach(function (t) { (a.catalog[t] || []).forEach(function (row) {
      if (!a.owned(row.id, p)) return;
      lit++; var s = Math.min(7, a.starsOf(row.id, p)); stars += s;
      total += s * STAR_RES + (s >= 7 ? FULL_RES : 0); if (s >= 7) full++;
    }); });
    // 收集加成（玩家 2026-10-23）：每張卡加 HP 等；收集一半、全部再加
    var stats = {}, hp = 0, add = function (k, v) { stats[k] = (stats[k] || 0) + v; };
    var PER = { mythic: { hp: 20 }, celestial: { hp: 40, extraDmg: 1 }, spacetime: { hp: 60, extraDmg: 1, extraHit: 1 } };
    var HALF = { mythic: 2, celestial: 3, spacetime: 5 }, FULL = { mythic: 3, celestial: 5, spacetime: 8 };
    TIERS.forEach(function (t) {
      var rows = a.catalog[t] || [], n = rows.filter(function (row) { return a.owned(row.id, p); }).length;
      Object.keys(PER[t]).forEach(function (k) { if (k === 'hp') hp += PER[t].hp * n; else add(k, PER[t][k] * n); });
      if (rows.length && n >= Math.ceil(rows.length / 2)) { add('extraDmg', HALF[t]); add('extraHit', HALF[t]); }
      if (rows.length && n >= rows.length) { add('extraDmg', FULL[t]); add('extraHit', FULL[t]); add('extraMp', FULL[t]); }
    });
    var raw = total; total = Math.min(RES_CAP, total);
    return { total: total, raw: raw, cap: RES_CAP, lit: lit, full: full, stars: stars, stats: stats, hp: hp };
  };
  if (window.__afkMaxAdd && window.__afkMaxAdd.add) window.__afkMaxAdd.add(function (p) { if (!enabled() || !p || !p.cardAscension) return; var b = bonusOf(p); if (b.hp) p.mhp = (p.mhp || 0) + b.hp; });
  if (typeof window.recomputeStats === 'function') {
    var oRe = window.recomputeStats;
    window.recomputeStats = function () {
      var r = oRe.apply(this, arguments);
      try {
        var p = P(); if (p && p.d && enabled()) { var bo = bonusOf(p), b = bo.total; if (b) RES.forEach(function (k) { p.d[k] = (Number(p.d[k]) || 0) + b; }); Object.keys(bo.stats).forEach(function (k) { p.d[k] = (Number(p.d[k]) || 0) + bo.stats[k]; }); }
      } catch (e) {}
      return r;
    };
  }
  // ── 卡冊畫面 ──
  var RULE_TXT = { mythic: '神話', celestial: '天上', spacetime: '時空' };
  var COLOR = { mythic: '#fb923c', celestial: '#fde68a', spacetime: '#c4b5fd' };
  var starStr = function (n) { var s = ''; for (var i = 0; i < 7; i++) s += i < n ? '★' : '☆'; return s; };
  function isOpen(p) {
    if (!p || !enabled()) return false;
    var a = A(), book = window.AFK_POLY_CODEX;
    return (!!book && book.goldCount(p) >= 5) || TIERS.some(function (tier) {
      return a.catalog[tier].some(function (row) { return a.owned(row.id, p); });
    });
  }
  function renderBook(host) {
    if (!host || !enabled()) return;
    var p = P(); if (!p) return;
    var old = host.querySelector('#afk-codex'); if (old) old.remove();
    var a = A(), b = bonusOf(p), all = 0; TIERS.forEach(function (t) { all += (a.catalog[t] || []).length; });
    var box = document.createElement('section'); box.id = 'afk-codex'; box.className = 'afk-ca-panel';
    if (!isOpen(p)) { var gold = window.AFK_POLY_CODEX ? window.AFK_POLY_CODEX.goldCount(p) : 0; box.innerHTML = '<h3>神話變身卡冊</h3><p class="afk-lore">卡冊的封扣仍緊閉著，似乎在等待冷鐵的鑰匙。</p><p>變身收集冊的鐵卡登錄滿 5 種後開放查看（目前 ' + gold + '/5）。</p>'; host.appendChild(box); return; }
    var h = '<h3>變身卡冊</h3><p class="afk-lore">每一頁都封著一段傳說。翻開它的人，終將成為傳說的一部分。</p><p>取得高階變身卡會點亮卡冊；同一張再取得可升星（最多 7 星）。每顆星五種屬性抗性 +1，滿 7 星再 +3；整本合計最多 +300。</p>'
      + '<div>點亮 <b>' + b.lit + '</b>/' + all + '　總星數 <b>' + b.stars + '</b>　滿星 ' + b.full + '　目前加成：五種屬性抗性各 <b style="color:#86efac">+' + b.total + '</b>' + (b.raw > b.cap ? '（已達上限 ' + b.cap + '）' : '') + '、最大 HP +' + b.hp + Object.keys(b.stats).map(function (k) { return '、' + ({ extraDmg: '額外傷害', extraHit: '額外命中', extraMp: '額外魔法點數' }[k] || k) + ' +' + b.stats[k]; }).join('') + '</div>'
      + '<p>收集加成：每張神話 HP +20；天上 HP +40、額外傷害 +1；時空 HP +60、額外傷害 +1、額外命中 +1。同一階收集一半、全部收集再各加額外傷害與命中（神話 +2／+3、天上 +3／+5、時空 +5／+8；全收另加同值額外魔法點數）。</p>';
    TIERS.forEach(function (t) {
      var rows = a.catalog[t] || [], lit = rows.filter(function (row) { return a.owned(row.id, p); }).length;
      h += '<h3 style="color:' + COLOR[t] + '">' + RULE_TXT[t] + '卡 <small style="color:#a39a8e;font-weight:normal">' + lit + '／' + rows.length + '</small></h3><div class="afk-cb-grid">';
      rows.forEach(function (row) {
        var on = a.owned(row.id, p), s = on ? Math.min(7, a.starsOf(row.id, p)) : 0, se = on && a.sealed && a.sealed(row.id, p);
        var nm = row.n.replace(/^[^・]+・/, ''), base = row.n;   // 卡片自己的造型（換色＋光膜）
        h += '<div class="afk-cb-tile ' + t + (on ? '' : ' off') + '" title="' + esc(row.n + '\n' + (row.desc || '')) + '">'
          + (window.__afkFormThumb ? window.__afkFormThumb(base, on) : '')
          + '<b>' + esc(nm) + '</b><small class="st">' + (on ? starStr(s).replace(/☆/g, '<i>☆</i>') : '未點亮') + '</small>'
          + (se ? '<small style="color:#f87171">封印中</small>' : '') + '</div>';
      });
      h += '</div>';
    });
    // 聖衣（十二星座）：時空變身收集滿開放
    var zs = a.catalog.samsara || [];
    if (zs.length) {
      var st = a.status(p).tiers.filter(function (x) { return x.tier === 'samsara'; })[0];
      h += '<h3 style="color:#fcd34d">聖衣（十二星座）</h3><p class="afk-lore">當十四段時空都被收進卡冊，天上十二宮的星光便會降臨，化為披在身上的聖衣。</p>';
      var anyCloth = zs.some(function (r0) { return a.owned(r0.id, p); });   // 12-03：轉生時席琳送的聖衣也要看得到（時空還沒收滿也一樣）
      if (!st || !st.unlocked) h += '<p>收集全部時空變身後開放合成（封印的也算）。' + (anyCloth ? '你已經有席琳留下的聖衣：用變形卷軸或變形控制戒指，在「選擇變身」的「聖衣」分頁就能穿上。' : '') + '</p>';
      if ((st && st.unlocked) || anyCloth) { var cd = a.samsaraCd ? a.samsaraCd(p) : 0, ft = Math.floor(((p.cardAscension && p.cardAscension.samsaraFight) || 0) / 600);
        h += '<p>缺點：沒回安全區（村莊）連續戰鬥 30 分鐘會解除變身，冷卻 30 分鐘，冷卻中不能變身聖衣。' + (cd > 0 ? '<b style="color:#f87171">冷卻中，剩 ' + Math.floor(cd / 60000) + ' 分 ' + Math.ceil(cd % 60000 / 1000) + ' 秒</b>' : '目前連續戰鬥 ' + ft + '/30 分鐘') + '</p>'; }
      if ((st && st.unlocked) || anyCloth) {
        h += '<div class="afk-cb-grid">';
        zs.forEach(function (row) {
          var on = a.owned(row.id, p), se = on && a.sealed(row.id, p), nm = row.n.replace(/^[^・]+・/, '');
          var cp=window.LineageClothProgression,clothLabel=on?(cp?cp.label(p,row.id)+(cp.canWear(row.id,p)?'・'+(se?'封印中':'已解除封印'):''):(se?'封印中':'已解除封印')):'未取得';
          h += '<div class="afk-cb-tile samsara' + (on ? '' : ' off') + '" title="' + esc(row.n + '\n特殊能力：' + (row.special || '') + '（解除封印後生效；副本內回到封印型態、沒有特殊能力）') + '">'
            + (window.__afkClothThumb ? window.__afkClothThumb(row.n, on && !se, p) : window.__afkFormThumb ? window.__afkFormThumb(row.n, on) : '')   // 11-16：神聖衣用自己的圖
            + '<b>' + esc(nm) + '</b><small style="color:' + (on ? (se ? '#fca5a5' : '#fde047') : '#7a7168') + '">' + esc(clothLabel) + '</small>'
            + (on && !se && window.__afkClothStarTxt ? '<small style="color:#fbbf24;letter-spacing:1px">' + window.__afkClothStarTxt(row.id, p) + '</small>' : '') + '</div>';   // 11-16（Ping）：聖衣升星 0～3
        });
        h += '</div>';
      }
    }
    box.innerHTML = h; host.appendChild(box);
  }

  // ── NPC 至幻者（燃柳村）──
  try {
    var town = DB.towns && DB.towns.town_gludio;
    if (town && Array.isArray(town.npcs) && !town.npcs.some(function (x) { return x.id === 'npc_zhihuan'; })) {
      town.npcs.push({ id: 'npc_zhihuan', n: '至幻者', title: '變身卡冊', type: 'cardcodex',
        d: '自稱見過世間一切形貌的幻術士。他收藏著變身卡冊，也能把卡片的魂影熔鑄成神話、天上、時空與聖衣之形。' });
    }
    if (typeof NPC_SPR_FIXED !== 'undefined' && !NPC_SPR_FIXED.npc_zhihuan) NPC_SPR_FIXED.npc_zhihuan = '902';
  } catch (e) {}
  function openNpc(host) {
    if (!host) return;
    // 遊戲本體不認得這種 NPC，會先放一張「系統建置中」；換成至幻者自己的內容
    Array.prototype.slice.call(host.children).forEach(function (c) { if (/系統建置中/.test(c.textContent || '')) c.remove(); });
    if (!host.querySelector('#afk-zhihuan-intro')) host.insertAdjacentHTML('afterbegin', '<p id="afk-zhihuan-intro" class="afk-lore">「世間每一種形貌，我都見過；你想借用哪一種？」——至幻者</p>');
    var a = A();
    try { if (window.AFK_POLY_CODEX) window.AFK_POLY_CODEX.render(host); } catch (e) {}
    try { if (typeof a.renderSynth === 'function') a.renderSynth(host); } catch (e) {}
    var acts = document.createElement('div'); acts.className = 'afk-ca-actions'; acts.id = 'afk-codex-actions';
    var p = P(), choice = p && (p.inv || []).find(function (i) { return i && i.id === 'afk_card_celestial_choice' && !i.lock; });
    if (choice) { var cb = document.createElement('button'); cb.type = 'button'; cb.className = 'btn'; cb.textContent = '使用天上卡自選（點亮／升星）'; cb.onclick = function () { a.openChoice(choice.uid); }; acts.appendChild(cb); }
    var anyC = p && (p.inv || []).find(function (i) { return i && i.id === 'afk_card_mst_choice' && !i.lock; });
    if (anyC) { var cb2 = document.createElement('button'); cb2.type = 'button'; cb2.className = 'btn'; cb2.textContent = '使用變身卡自選（神話／時空／天上）'; cb2.onclick = function () { a.openChoice(anyC.uid); }; acts.appendChild(cb2); }
    if (acts.children.length) host.appendChild(acts);
    renderBook(host);
  }
  if (typeof window.interactNPC === 'function') {
    var oNpc = window.interactNPC;
    window.interactNPC = function (npcId) {
      var r = oNpc.apply(this, arguments);
      if (enabled() && npcId === 'npc_zhihuan') { try { openNpc(document.getElementById('interaction-content')); } catch (e) { console.warn('[AFK-card-codex]', e); } }
      return r;
    };
  }
  var cbStyle = document.createElement('style');
  cbStyle.textContent = '.afk-cb-grid{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 12px}.afk-cb-tile .st{color:#fde047;letter-spacing:-1px}.afk-cb-tile .st i{font-style:normal;color:#5c554e}'
    + '.afk-cb-tile.mythic{border-color:#9a651c}.afk-cb-tile.celestial{border-color:#c6a85d}.afk-cb-tile.spacetime{border-color:#6856d5}.afk-cb-tile.samsara{border-color:#f59e0b;box-shadow:inset 0 0 8px rgba(245,158,11,.18)}'
    + '.afk-cb-tile.off{border-color:#3a2c24;box-shadow:none}.afk-cb-tile.off b{color:#6b645c}';
  document.head.appendChild(cbStyle);
  window.AFK_CARD_CODEX = { bonusOf: bonusOf, isOpen: isOpen, renderBook: renderBook, openNpc: openNpc };
  console.log('[AFK-card-codex] 已啟用：變身卡冊（點亮／升星）、燃柳村至幻者');
})();

}catch(e){try{console.error("[pack] afk-card-codex.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-cloth-art.js */
/* ==========================================================================
 * afk-cloth-art.js — 十二星座聖衣的背飾（玩家 2026-10-23：12 星座都不同、要像私服的粗像素）
 *
 * 造型：以「星座本身的象徵」原創設計（羊角、牛角、雙子披風、蟹螯、獅鬃、蓮華光輪、天秤、蠍尾、
 *   羽翼、山羊角與聖劍、水流冰晶、雙魚與玫瑰），不照抄任何作品。
 * 畫法：先用向量畫好每一格動畫（phase 0～1），再在「角色像素大小 ÷ 3」的解析度點陣化：
 *   硬邊透明、明暗只留 5 階（保留原本的色相，白披風還是白、水流還是藍）、1 格深色外框，
 *   最後整條動畫幀排成一張圖，用 CSS steps() 一格一格播（跟角色 sprite 同樣的感覺）。
 * 座標：肩膀中點在 (0,0)，往上為負；1 單位 ≈ 角色身高的 1%。
 * 由 afk-card-forms 取用：window.AFK_CLOTH_ART.strip(zodiac, 寬, 高, 封印, callback)
 * ========================================================================== */
(function () {
  'use strict';
  var PX = function () { return window.__afkClothPx || 3; };   // 一個點放大幾倍（玩家選 3 倍）
  var f = function (v) { return (Math.round(v * 10) / 10).toString(); };
  var GOLD = 'url(#ZZ-g)', GOLD2 = 'url(#ZZ-h)', LINE = '#6b3f08';
  var MIN = 0;   // 點陣化時最細線寬（單位），每次產生時設定
  var defs = function () {
    return '<defs><linearGradient id="ZZ-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffbe6"/><stop offset=".45" stop-color="#f8cf55"/><stop offset="1" stop-color="#b9781a"/></linearGradient>'
      + '<linearGradient id="ZZ-h" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff3c4"/><stop offset="1" stop-color="#e2a92f"/></linearGradient>'
      + '<linearGradient id="ZZ-c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffdf5"/><stop offset="1" stop-color="#cfc8b4"/></linearGradient>'
      + '<linearGradient id="ZZ-s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#d1d5db"/><stop offset=".5" stop-color="#ffffff"/><stop offset="1" stop-color="#9ca3af"/></linearGradient>'
      + '<linearGradient id="ZZ-w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e0f7ff"/><stop offset="1" stop-color="#38bdf8"/></linearGradient></defs>';
  };
  var mirror = function (inner) { return '<g>' + inner + '</g><g transform="scale(-1 1)">' + inner + '</g>'; };
  var path = function (d, fill, sw, extra) { return '<path d="' + d + '" fill="' + (fill || GOLD) + '" stroke="' + LINE + '" stroke-width="' + f(Math.max(sw || 1, MIN * .3)) + '" stroke-linejoin="round"' + (extra || '') + '/>'; };
  var line = function (d, w, c) { return '<path d="' + d + '" fill="none" stroke="' + (c || GOLD) + '" stroke-width="' + f(Math.max(w, MIN)) + '" stroke-linecap="round"/>'; };
  // 粗線：向量時是深色描邊＋金色芯；點陣化時外框交給 pixelize，只畫夠粗的金色
  var thick = function (d, w) { if (MIN) return line(d, Math.max(w * 1.3, MIN * 1.7), '#e8b545');   /* 水平／垂直線沒有高度，漸層會失效，用純色 */ return line(d, w + 2.4, LINE) + line(d, w, GOLD2); };
  var ring = function (cx, cy, r, w, c, dash) { return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + c + '" stroke-width="' + f(Math.max(w, MIN)) + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + '/>'; };
  var rot = function (a, cx, cy) { return 'rotate(' + f(a) + ' ' + cx + ' ' + cy + ')'; };
  var wave = function (p) { return Math.sin(p * Math.PI * 2); };
  // 披風：肩寬 a、下擺寬 b、長度 h；下擺隨 phase 輕輕飄
  var cape = function (a, b, h, fill, p, trim) {
    var s = wave(p || 0) * 3;
    var d = 'M' + f(-a) + ' -2 Q0 -8 ' + f(a) + ' -2 L' + f(b + s) + ' ' + f(h) + ' Q' + f(b * .5) + ' ' + f(h + 6) + ' 0 ' + f(h - 2) + ' Q' + f(-b * .5) + ' ' + f(h + 6) + ' ' + f(-b + s) + ' ' + f(h) + 'Z';
    return path(d, fill || 'url(#ZZ-c)', 1) + (trim === false ? '' : line('M' + f(-b + s) + ' ' + f(h) + ' Q' + f(-b * .5) + ' ' + f(h + 6) + ' 0 ' + f(h - 2) + ' Q' + f(b * .5) + ' ' + f(h + 6) + ' ' + f(b + s) + ' ' + f(h), 2.2, GOLD2));
  };
  var spiral = function (cx, cy, r0, turns, dir) {
    var pts = [], n = 40; for (var i = 0; i <= n; i++) { var t = i / n, a = dir * (t * turns * Math.PI * 2) - Math.PI / 2, r = r0 * (1 - t * .78); pts.push(f(cx + Math.cos(a) * r) + ' ' + f(cy + Math.sin(a) * r)); }
    return 'M' + pts.join(' L');
  };
  var feathers = function () {   // 射手座的羽翼（單邊，往右，肩膀在原點）
    var P = function (t) { var u = 1 - t; return [2 * u * t * 34 + t * t * 78, 2 * u * t * -62 + t * t * -70]; }, out = '';
    var layer = function (n, lenA, lenB, angA, angB, w, grad, shift) {
      for (var i = n - 1; i >= 0; i--) {
        var t = shift + (1 - shift) * i / (n - 1), r = P(t), a = (angA + (angB - angA) * i / (n - 1)) * Math.PI / 180, len = lenA + (lenB - lenA) * i / (n - 1);
        var tx = r[0] + Math.cos(a) * len, ty = r[1] + Math.sin(a) * len, nx = -Math.sin(a) * w, ny = Math.cos(a) * w, mx = r[0] + Math.cos(a) * len * .55, my = r[1] + Math.sin(a) * len * .55;
        out += path('M' + f(r[0] - nx * .5) + ' ' + f(r[1] - ny * .5) + ' Q' + f(mx - nx) + ' ' + f(my - ny) + ' ' + f(tx - nx * .35) + ' ' + f(ty - ny * .35) + ' Q' + f(tx + Math.cos(a) * 3) + ' ' + f(ty + Math.sin(a) * 3) + ' ' + f(tx + nx * .35) + ' ' + f(ty + ny * .35) + ' Q' + f(mx + nx) + ' ' + f(my + ny) + ' ' + f(r[0] + nx * .5) + ' ' + f(r[1] + ny * .5) + 'Z', grad, .9);
      }
    };
    layer(11, 40, 88, 100, -22, 9.5, GOLD, .12); layer(8, 22, 38, 92, -5, 8, GOLD2, .08);
    return out + thick('M0 0 Q34 -62 78 -70', 4.5);
  };
  // 通用翼：翼骨（肩→腕）上排一列羽片；shape＝feather 羽毛／blade 刀刃／fin 魚鰭；layers＝[{n,lenA,lenB,angA,angB,w,fill,shift}]
  var wingOf = function (shape, layers, arm, armFill) {
    arm = arm || [34, -62, 78, -70];
    var P = function (t) { var u = 1 - t; return [2 * u * t * arm[0] + t * t * arm[2], 2 * u * t * arm[1] + t * t * arm[3]]; }, out = '';
    layers.forEach(function (L) {
      for (var i = L.n - 1; i >= 0; i--) {
        var k = L.n > 1 ? i / (L.n - 1) : 0, t = L.shift + (1 - L.shift) * k, r = P(t), a = (L.angA + (L.angB - L.angA) * k) * Math.PI / 180, len = L.lenA + (L.lenB - L.lenA) * k, w = L.w;
        var cx = Math.cos(a), sy = Math.sin(a), nx = -sy * w, ny = cx * w, tx = r[0] + cx * len, ty = r[1] + sy * len;
        var at = function (q, side) { return [r[0] + cx * len * q + nx * side, r[1] + sy * len * q + ny * side]; };
        var P2 = function (v) { return f(v[0]) + ' ' + f(v[1]); };
        var fill = typeof L.fill === 'function' ? L.fill(i) : L.fill;
        if (shape === 'blade') {   // 刀刃：窄根、直刃、尖端＋護手
          out += path('M' + P2(at(0, -.35)) + ' L' + P2(at(.78, -.55)) + ' L' + f(tx) + ' ' + f(ty) + ' L' + P2(at(.78, .55)) + ' L' + P2(at(0, .35)) + 'Z', fill, .9)
            + path('M' + P2(at(.08, -.75)) + ' L' + P2(at(.14, -.75)) + ' L' + P2(at(.14, .75)) + ' L' + P2(at(.08, .75)) + 'Z', GOLD2, .7);
        } else if (shape === 'fin') {   // 魚鰭：寬、圓弧尖、中間一條鰭骨
          out += path('M' + P2(at(0, -.4)) + ' Q' + P2(at(.55, -1.25)) + ' ' + P2(at(1, -.5)) + ' Q' + f(tx + cx * 4) + ' ' + f(ty + sy * 4) + ' ' + P2(at(1, .5)) + ' Q' + P2(at(.55, 1.25)) + ' ' + P2(at(0, .4)) + 'Z', fill, .9)
            + line('M' + f(r[0]) + ' ' + f(r[1]) + ' L' + f(tx) + ' ' + f(ty), 1.2, LINE);
        } else {   // 羽毛
          out += path('M' + P2(at(0, -.5)) + ' Q' + P2(at(.55, -1)) + ' ' + P2(at(1, -.35)) + ' Q' + f(tx + cx * 3) + ' ' + f(ty + sy * 3) + ' ' + P2(at(1, .35)) + ' Q' + P2(at(.55, 1)) + ' ' + P2(at(0, .5)) + 'Z', fill, .9);
        }
      }
    });
    var d = 'M0 0 Q' + arm[0] + ' ' + arm[1] + ' ' + arm[2] + ' ' + arm[3];
    return out + (armFill ? (MIN ? line(d, Math.max(5.8, MIN * 1.7), armFill) : line(d, 6.9, LINE) + line(d, 4.5, armFill)) : thick(d, 4.5));
  };
  var flapPair = function (p, right, left, amp, sc) {   // 左右一對、跟著 phase 拍動
    var a = -(amp || 10) * (1 - Math.cos(p * Math.PI * 2)) / 2; sc = sc || .82;
    return '<g transform="scale(' + sc + ') ' + rot(a, 0, 0) + '">' + right + '</g><g transform="scale(' + (-sc) + ' ' + sc + ') ' + rot(a, 0, 0) + '">' + (left || right) + '</g>';
  };
  // 每個星座：draw(p) 畫 phase p 那一格；frames 幀數、dur 一輪秒數
  var ART = {
    aries: { frames: 6, dur: 1.8, draw: function (p) {   // 白羊座：金色羽翼，翼根各一枚往外捲的羊角
      var wing = wingOf('feather', [{ n: 9, lenA: 38, lenB: 82, angA: 100, angB: -24, w: 9.5, fill: GOLD, shift: .12 }, { n: 6, lenA: 22, lenB: 34, angA: 92, angB: -4, w: 8, fill: GOLD2, shift: .08 }]);
      // 羊角移到頭頂兩側（不會被身體擋住）
      return flapPair(p, wing, null, 9, .8) + mirror(line(spiral(22, -58, 13, 1.5, 1), 7, '#efe6cc') + path('M6 -40 Q10 -54 20 -66 L25 -61 Q15 -50 12 -38Z', '#efe6cc'));   /* 象牙白羊角，跟金翼區隔 */
    } },
    taurus: { frames: 6, dur: 1.8, draw: function (p) {   // 金牛座：厚重的寬甲翼（大片金板），肩上一對往上彎的牛角
      var plates = wingOf('fin', [{ n: 5, lenA: 40, lenB: 76, angA: 98, angB: -20, w: 15, fill: function (i) { return i % 2 ? GOLD2 : GOLD; }, shift: .12 }]);
      // 牛角移到頭頂兩側往上彎
      return flapPair(p, plates, null, 5, .8) + mirror(path('M6 -42 Q24 -46 34 -62 Q40 -74 36 -90 Q50 -72 46 -56 Q38 -38 10 -34Z', '#f1e7cf', 1.2));   /* 象牙白牛角 */
    } },
    gemini: { frames: 8, dur: 2.4, draw: function (p) {   // 雙子座：一金一夜藍、左右不同色的雙生羽翼，頭後兩個互繞的光環
      var a = p * Math.PI * 2, dx = Math.cos(a) * 9, dy = Math.sin(a) * 2.5;
      var gold = wingOf('feather', [{ n: 9, lenA: 38, lenB: 82, angA: 100, angB: -24, w: 9.5, fill: GOLD, shift: .12 }, { n: 6, lenA: 22, lenB: 34, angA: 92, angB: -4, w: 8, fill: GOLD2, shift: .08 }]);
      var night = wingOf('feather', [{ n: 9, lenA: 38, lenB: 82, angA: 100, angB: -24, w: 9.5, fill: '#16204a', shift: .12 }, { n: 6, lenA: 22, lenB: 34, angA: 92, angB: -4, w: 8, fill: '#2e3f86', shift: .08 }], null, '#475a9e');
      return flapPair(p, gold, night, 9, .8) + ring(f(-dx), f(-44 - dy), 14, 3.5, GOLD2) + ring(f(dx), f(-44 + dy), 14, 3.5, '#3b4f9a');
    } },
    cancer: { frames: 6, dur: 1.6, draw: function (p) {   // 巨蟹座：橘金色的甲殼翼，翼尖一支會開合的蟹螯
      var o = (wave(p) + 1) * 4;
      var shell = wingOf('fin', [{ n: 5, lenA: 38, lenB: 66, angA: 100, angB: -10, w: 12, fill: function (i) { return i % 2 ? '#f59e0b' : GOLD; }, shift: .12 }]);
      var claw = '<g transform="' + rot(-o, 78, -70) + '">' + path('M74 -66 Q70 -96 90 -108 Q86 -90 92 -78Z') + '</g><g transform="' + rot(o, 78, -70) + '">' + path('M80 -72 Q104 -84 112 -106 Q116 -82 92 -66Z', GOLD2) + '</g>';
      return flapPair(p, shell + claw, null, 6, .74);
    } },
    leo: { frames: 6, dur: 1.5, draw: function (p) {   // 獅子座：火焰般尖羽的橘金羽翼，頭後一圈小獅鬃光芒
      var wing = wingOf('blade', [{ n: 9, lenA: 36, lenB: 84, angA: 100, angB: -24, w: 8, fill: function (i) { return i % 2 ? '#f97316' : GOLD; }, shift: .12 }]);
      var mane = '<g transform="' + rot(30 * p, 0, -36) + '">';
      for (var i = 0; i < 12; i++) { var a = i / 12 * Math.PI * 2, r1 = 12, r2 = i % 2 ? 24 : 32, w = .22;
        mane += path('M' + f(Math.cos(a - w) * r1) + ' ' + f(-36 + Math.sin(a - w) * r1) + ' L' + f(Math.cos(a) * r2) + ' ' + f(-36 + Math.sin(a) * r2) + ' L' + f(Math.cos(a + w) * r1) + ' ' + f(-36 + Math.sin(a + w) * r1) + 'Z', i % 2 ? '#f97316' : GOLD, .8); }
      return mane + '</g>' + flapPair(p, wing, null, 9, .8);
    } },
    virgo: { frames: 6, dur: 2.4, draw: function (p) {   // 處女座：象牙白鑲金的羽翼，頭後一朵轉動的蓮華光輪
      var wing = wingOf('feather', [{ n: 9, lenA: 38, lenB: 82, angA: 100, angB: -24, w: 9.5, fill: 'url(#ZZ-c)', shift: .12 }, { n: 6, lenA: 22, lenB: 34, angA: 92, angB: -4, w: 8, fill: GOLD2, shift: .08 }]);
      var lotus = '<g transform="' + rot(45 * p, 0, -38) + '">';
      for (var i = 0; i < 8; i++) lotus += '<g transform="' + rot(i * 45, 0, -38) + '">' + path('M0 -38 Q-7 -50 0 -62 Q7 -50 0 -38Z', i % 2 ? GOLD2 : GOLD, .8) + '</g>';
      return flapPair(p, wing, null, 8, .8) + lotus + '</g><circle cx="0" cy="-38" r="6" fill="' + GOLD + '" stroke="' + LINE + '"/>';
    } },
    libra: { frames: 8, dur: 3.2, draw: function (p) {   // 天秤座：刃形羽翼，兩邊翼尖各吊一個擺動的秤盤
      var sw = 6 * wave(p);
      var pan = '<g transform="' + rot(sw, 78, -70) + '">' + line('M78 -70 L68 -40 M78 -70 L88 -40', 1.4, LINE) + path('M62 -40 Q78 -28 94 -40Z') + '</g>';
      var wing = wingOf('blade', [{ n: 8, lenA: 36, lenB: 76, angA: 100, angB: -20, w: 7.5, fill: function (i) { return i % 2 ? GOLD2 : GOLD; }, shift: .12 }]);
      return flapPair(p, wing + pan, null, 5, .8) + path('M-7 -40 L0 -54 L7 -40 L0 -34Z');
    } },
    scorpio: { frames: 8, dur: 2.4, draw: function (p) {   // 天蠍座：深紅與金交錯的節狀刃翼，背後翹起一條小蠍尾
      var wing = wingOf('blade', [{ n: 8, lenA: 38, lenB: 80, angA: 100, angB: -22, w: 7.5, fill: function (i) { return i % 2 ? '#991b1b' : GOLD; }, shift: .12 }]);
      // 蠍尾從背後越過頭頂高高翹起
      var tail = '<g transform="' + rot(6 * wave(p), 4, -20) + '">', pts = [[4, -20], [14, -34], [20, -50], [18, -66], [10, -80], [-2, -88], [-14, -90]];
      pts.forEach(function (q, i) { var r = 8 - i * .7; tail += '<ellipse cx="' + q[0] + '" cy="' + q[1] + '" rx="' + f(r) + '" ry="' + f(r * .82) + '" fill="' + (i % 2 ? GOLD2 : GOLD) + '" stroke="' + LINE + '"/>'; });
      tail += path('M-16 -94 Q-32 -96 -36 -82 Q-28 -88 -16 -84Z', '#b91c1c') + '</g>';
      return flapPair(p, wing, null, 8, .8) + tail;
    } },
    sagittarius: { frames: 6, dur: 1.6, draw: function (p) {   // 射手座：黃金羽翼（拍動）
      var a = -10 * (1 - Math.cos(p * Math.PI * 2)) / 2;
      return '<g transform="scale(.82) ' + rot(a, 0, 0) + '">' + feathers() + '</g><g transform="scale(-.82 .82) ' + rot(a, 0, 0) + '">' + feathers() + '</g>';
    } },
    capricorn: { frames: 6, dur: 1.8, draw: function (p) {   // 摩羯座：一片片聖劍排成的刃翼＋往後掠的大山羊角
      var blades = wingOf('blade', [{ n: 7, lenA: 44, lenB: 86, angA: 96, angB: -26, w: 7, fill: 'url(#ZZ-s)', shift: .15 }], [30, -52, 70, -62]);
      // 山羊角移到頭頂，往後掠
      return flapPair(p, blades, null, 6, .8) + mirror(path('M4 -44 Q18 -76 46 -78 Q66 -76 74 -56 Q58 -68 42 -66 Q24 -62 10 -38Z', '#7a4a22', 1.2));   /* 深褐山羊角，跟銀刃翼區隔 */
    } },
    aquarius: { frames: 8, dur: 2.4, draw: function (p) {   // 水瓶座：冰晶與水流化成的羽翼，羽尖結晶；頭上旋轉的冰晶
      var ice = wingOf('feather', [{ n: 9, lenA: 36, lenB: 80, angA: 102, angB: -22, w: 9, fill: 'url(#ZZ-w)', shift: .12 }, { n: 6, lenA: 20, lenB: 32, angA: 92, angB: -4, w: 7.5, fill: '#e0f7ff', shift: .08 }], null, '#bae6fd');
      var tips = ''; for (var i = 0; i < 5; i++) { var a = (-22 + i * 22) * Math.PI / 180, x = 78 + Math.cos(a) * 72, y = -70 + Math.sin(a) * 72; tips += path('M' + f(x) + ' ' + f(y - 6) + ' L' + f(x + 4) + ' ' + f(y) + ' L' + f(x) + ' ' + f(y + 6) + ' L' + f(x - 4) + ' ' + f(y) + 'Z', '#f0fbff', .8); }
      var star = ''; for (var j = 0; j < 6; j++) star += '<g transform="' + rot(j * 60, 0, -66) + '">' + line('M0 -66 L0 -80 M0 -75 L-4 -79 M0 -75 L4 -79', 2.4, '#e0f2fe') + '</g>';
      return flapPair(p, ice + tips, null, 7, .74) + '<g transform="' + rot(60 * p, 0, -66) + '">' + star + '<circle cx="0" cy="-66" r="3.5" fill="#fff"/></g>';
    } },
    pisces: { frames: 8, dur: 3.2, draw: function (p) {   // 雙魚座：珊瑚色的魚鰭翼（波動），鰭根綴玫瑰，兩條小魚繞著頭游
      var w = wave(p) * 4;
      var fins = wingOf('fin', [{ n: 5, lenA: 46, lenB: 80, angA: 96, angB: -18, w: 13, fill: function (i) { return i % 2 ? '#f9a8b8' : '#fb7185'; }, shift: .1 }], [30, -54, 70, -64 + w], GOLD2);
      var rose = function (x, y) { return '<circle cx="' + x + '" cy="' + y + '" r="4.6" fill="#e11d48" stroke="#7f1d1d" stroke-width="1"/><circle cx="' + x + '" cy="' + y + '" r="2" fill="#fecdd3"/>'; };
      var fish = function (r, col) { return '<g transform="' + rot(r, 0, -40) + '">' + path('M0 -70 Q12 -76 22 -70 Q12 -64 0 -70Z', col, .9) + path('M22 -70 L30 -76 L28 -70 L30 -64Z', col, .9) + '</g>'; };
      return flapPair(p, fins + rose(30, -50) + rose(58, -62), null, 5, .78) + fish(180 * p, GOLD) + fish(180 * p + 180, GOLD2);
    } },
  };
  var BOX = { x: -110, y: -120, w: 220, h: 190 };   // 肩膀在方框內 (110,120)
  function frameSvg(z, p, minLine) {
    MIN = minLine || 0;
    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + BOX.x + ' ' + BOX.y + ' ' + BOX.w + ' ' + BOX.h + '" width="' + BOX.w + '" height="' + BOX.h + '">' + defs() + ART[z].draw(p) + '</svg>';
    MIN = 0;
    return s.replace(/ZZ-/g, 'cb' + z + '-');
  }
  // ── 點陣化：保留色相，明暗分 5 階；1 格深色外框；封印＝灰階偏暗 ──
  function rgb2hsl(r, g, b) {
    r /= 255; g /= 255; b /= 255; var mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, h = 0, s = 0;
    if (mx !== mn) { var d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; }
    return [h, s, l];
  }
  function hsl2rgb(h, s, l) {
    if (!s) { var v = Math.round(l * 255); return [v, v, v]; }
    var q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    var c = function (t) { if (t < 0) t += 1; if (t > 1) t -= 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < .5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
    return [Math.round(c(h + 1 / 3) * 255), Math.round(c(h) * 255), Math.round(c(h - 1 / 3) * 255)];
  }
  var BANDS = [[.32, .24], [.5, .4], [.66, .56], [.82, .72], [2, .9]];
  function pixelize(ctx, w, h, sealed) {
    var img = ctx.getImageData(0, 0, w, h), d = img.data, solid = new Uint8Array(w * h);
    for (var q = 0; q < w * h; q++) {
      var i = q * 4; if (d[i + 3] < 110) { d[i + 3] = 0; continue; }
      solid[q] = 1;
      var hsl = rgb2hsl(d[i], d[i + 1], d[i + 2]), L = hsl[2], band = BANDS[BANDS.length - 1][1];
      for (var k = 0; k < BANDS.length; k++) if (L < BANDS[k][0]) { band = BANDS[k][1]; break; }
      var c = sealed ? hsl2rgb(0, 0, band * .78) : hsl2rgb(hsl[0], Math.min(.85, hsl[1]), band);
      d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
    }
    var oc = sealed ? [18, 18, 22] : [40, 20, 6];
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var n = y * w + x; if (solid[n]) continue;
      if ((x > 0 && solid[n - 1]) || (x < w - 1 && solid[n + 1]) || (y > 0 && solid[n - w]) || (y < h - 1 && solid[n + w])) { var j = n * 4; d[j] = oc[0]; d[j + 1] = oc[1]; d[j + 2] = oc[2]; d[j + 3] = 235; }
    }
    ctx.putImageData(img, 0, 0);
  }
  var cache = {};
  // 產生整條動畫幀（橫排），回呼 {url, frames, dur, cw, ch}；w,h＝顯示像素大小
  function strip(z, w, h, sealed, done) {
    if (!ART[z]) z = 'sagittarius';
    var px = PX(), cw = Math.max(8, Math.round(w / px)), ch = Math.max(8, Math.round(h / px)), def = ART[z];
    var frames = sealed ? 1 : def.frames, key = z + '|' + cw + 'x' + ch + '|' + px + (sealed ? 's' : '');
    var e = cache[key];
    if (e && e.ready) { done(e.out); return; }
    if (e) { e.wait.push(done); return; }
    e = cache[key] = { ready: false, wait: [done] };
    var c = document.createElement('canvas'); c.width = cw * frames; c.height = ch;
    var ctx = c.getContext('2d', { willReadFrequently: true }), left = frames, unit = BOX.w / cw;   // 一格像素＝幾個單位
    var finish = function () {
      pixelize(ctx, c.width, c.height, sealed);
      var url = ''; try { url = c.toDataURL('image/png'); } catch (err) {}
      e.out = { url: url, frames: frames, dur: def.dur, cw: cw, ch: ch }; e.ready = true;
      e.wait.forEach(function (fn) { try { fn(e.out); } catch (err) {} }); e.wait = [];
    };
    for (var i = 0; i < frames; i++) (function (i) {
      var im = new Image();
      im.onload = function () {
        // 斜 45 度：整體稍微壓扁（往後倒的感覺）
        ctx.save(); ctx.translate(i * cw, ch * .06); ctx.scale(1, .94); ctx.drawImage(im, 0, 0, cw, ch); ctx.restore();
        if (--left === 0) finish();
      };
      im.onerror = function () { if (--left === 0) finish(); };
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(frameSvg(z, i / frames, unit * 1.15));
    })(i);
  }
  window.AFK_CLOTH_ART = { strip: strip, frameSvg: frameSvg, zodiacs: Object.keys(ART), box: { w: BOX.w, h: BOX.h, sx: -BOX.x, sy: -BOX.y, syFrac: .06 + .94 * (-BOX.y / BOX.h) } };
})();

}catch(e){try{console.error("[pack] afk-cloth-art.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-icon-fix.js */
/* Generated: node scripts/gen-icon-fix.mjs — 道具圖示對齊天堂透視鏡（比對結果見 data/ttmi-icon-check.json） */
(function () {
  'use strict';
  var MAP = {"wpn_23":"assets/icons/weapons/大匠的斧頭.png","wpn_mailbreaker":"assets/icons/weapons/紅騎士之劍.png","wpn_37":"assets/icons/weapons/赤焰之劍.png","wpn_baless":"assets/icons/weapons/失去魔力的巴列斯魔杖.png","wpn_giantaxe":"assets/icons/weapons/大匠的斧頭.png","wpn_silveraxe":"assets/icons/weapons/大匠的斧頭.png","acc_sima_ring":"assets/icons/items/西瑪戒指.png","rng_earth":"assets/icons/accessories/抗魔戒指.png","rng_water":"assets/icons/accessories/抗魔戒指.png","rng_wind":"assets/icons/accessories/滅魔戒指.png","rng_fire":"assets/icons/accessories/抗魔戒指.png","mat_antharas_eye":"assets/icons/weapons/石化雞蛇的凝視.png","rng_mr":"assets/icons/accessories/滅魔戒指.png","item_carrot":"assets/icons/armors/珍藏的巨大胡蘿蔔.png","scroll_weapon":"assets/icons/items/古老的交易文件.png","scroll_armor":"assets/icons/items/古老的交易文件.png","scroll_attr_fire":"assets/icons/items/對盔甲施法的卷軸.png","scroll_attr_water":"assets/icons/items/對盔甲施法的卷軸.png","scroll_attr_wind":"assets/icons/items/對盔甲施法的卷軸.png","scroll_attr_earth":"assets/icons/items/對武器施法的卷軸.png","mat_demon_anklet_black":"assets/icons/items/惡魔的紅色腳鐐.png","wpn_chain_bloodthirst":"assets/icons/weapons/毒鵺的黑尾.png","armguard_dragonscale":"assets/icons/armors/巨人的木棒殘片.png","clk_royal_majesty":"assets/icons/armors/火屬性斗篷.png","item_wind_tear":"assets/icons/items/完成的時間水晶球.png","wpn_old_greatsword":"assets/icons/weapons/屠龍劍.png","bk_dark_blind":"assets/icons/items/魔法書(寒冷戰慄).png","bk_elf_summon2":"assets/icons/items/精靈水晶(鏡反射).png","bk_elf_seal":"assets/icons/items/精靈水晶(鏡反射).png","mat_fafurion_scale":"assets/icons/accessories/之鱗.png","mat_fafurion_claw":"assets/icons/accessories/之爪.png","mat_fafurion_blood":"assets/icons/accessories/之血.png","mat_fafurion_flesh":"assets/icons/accessories/之肉.png","mat_fafurion_fang":"assets/icons/weapons/劇毒的獠牙.png","mat_fafurion_eye":"assets/icons/weapons/邪惡蜥蜴的眼瞳.png","mat_valakas_flesh":"assets/icons/armors/食人妖精的緩衝肚.png","mat_valakas_heart":"assets/icons/armors/魅惑之心.png","mat_lindvior_claw":"assets/icons/accessories/之爪.png","mat_lindvior_fang":"assets/icons/weapons/劇毒的獠牙.png","mat_lindvior_eye":"assets/icons/weapons/邪惡蜥蜴的眼瞳.png","potion_heal_ttmi_123":"assets/icons/items/紅色藥水.png","potion_heal_ttmi_125":"assets/icons/items/紅色藥水.png","potion_heal_ttmi_127":"assets/icons/items/橙色藥水.png","potion_heal_ttmi_129":"assets/icons/items/白色藥水.png","potion_heal_ttmi_139":"assets/icons/items/食人巨魔的血.png","ttmi_175":"assets/icons/armors/施毒者的實驗瓶.png","ttmi_190":"assets/icons/items/翡翠藥水.png","ttmi_452":"assets/icons/items/傲慢之塔移動卷軸(61F).png","ttmi_473":"assets/icons/items/傲慢之塔移動卷軸(61F).png","ttmi_497":"assets/icons/items/傲慢之塔移動卷軸(61F).png","ttmi_608":"assets/icons/items/解除詛咒的卷軸.png","ttmi_610":"assets/icons/items/解除詛咒的卷軸.png","ttmi_622":"assets/icons/items/傲慢之塔移動卷軸(61F).png","ttmi_624":"assets/icons/items/傲慢之塔移動卷軸(61F).png","ttmi_626":"assets/icons/items/傲慢之塔移動卷軸(61F).png","ttmi_628":"assets/icons/items/傲慢之塔移動卷軸(61F).png","ttmi_630":"assets/icons/items/傲慢之塔移動卷軸(61F).png","ttmi_710":"assets/icons/items/二級黑魔石.png","ttmi_731":"assets/icons/armors/火之牙的餘燼.png","ttmi_733":"assets/icons/armors/水之牙的淚滴.png","ttmi_735":"assets/icons/items/席琳結晶.png","ttmi_737":"assets/icons/armors/風之牙的微風.png","ttmi_779":"assets/icons/items/蜥蜴的角.png","ttmi_781":"assets/icons/armors/黑夜狼人的駿腿.png","ttmi_1033":"assets/icons/items/銀礦石.png","ttmi_1454":"assets/icons/weapons/擅自改造的十字弓.png","ttmi_1481":"assets/icons/weapons/銀光鋼爪.png","ttmi_1518":"assets/icons/weapons/歐西斯匕首.png","ttmi_1543":"assets/icons/weapons/黑暗雙刀.png","ttmi_1747":"assets/icons/weapons/妖魔的曬衣桿.png","ttmi_1845":"assets/icons/weapons/灰燼戰士的火焰長劍.png","ttmi_1943":"assets/icons/weapons/哈柏哥布林的研磨刀.png","ttmi_2158":"assets/icons/armors/皮帽子.png","ttmi_2188":"assets/icons/armors/黑暗妖精頭箍.png","ttmi_2190":"assets/icons/armors/侍女的贈禮.png","ttmi_2201":"assets/icons/armors/馬昆斯斗篷.png","ttmi_2273":"assets/icons/armors/百變化身.png","ttmi_2307":"assets/icons/armors/百變化身.png","ttmi_2331":"assets/icons/armors/頭盔.png","ttmi_2393":"assets/icons/armors/銀釘皮帽.png","ttmi_2497":"assets/icons/armors/馴獸師手做寵物專用盔甲.png","ttmi_2548":"assets/icons/accessories/守護戒指.png","ttmi_2789":"assets/icons/armors/莫妮亞的疾速涼鞋.png","ttmi_4345":"assets/icons/items/完成的時間水晶球.png","ttmi_4508":"assets/icons/items/失去光明的靈魂.png","ttmi_5077":"assets/icons/weapons/灼熱蜥蜴長舌.png","ttmi_5078":"assets/icons/armors/纏繞炎球.png","ttmi_5080":"assets/icons/armors/火焰化身的外皮.png","ttmi_5092":"assets/icons/weapons/蛇妖的無慈悲尾刺.png","ttmi_5095":"assets/icons/weapons/蛇妖的無慈悲尾刺.png","ttmi_5098":"assets/icons/weapons/杜賓的尖銳犬齒.png","ttmi_5246":"assets/icons/items/污染的精靈水晶(水).png","ttmi_5247":"assets/icons/items/污染的精靈水晶(火).png","ttmi_5248":"assets/icons/items/精靈水晶(召喚屬性精靈).png","ttmi_5249":"assets/icons/items/污染的精靈水晶(地).png","ttmi_5252":"assets/icons/items/精靈水晶(鏡反射).png","ttmi_7149":"assets/icons/weapons/薩德提歐的玩具鎚.png","ttmi_8026":"assets/icons/items/傲慢之塔移動卷軸(61F).png","ttmi_8029":"assets/icons/items/傲慢之塔移動卷軸(61F).png","ttmi_8030":"assets/icons/items/傲慢之塔移動卷軸(61F).png","ttmi_8032":"assets/icons/items/傲慢之塔移動卷軸(61F).png","ttmi_8033":"assets/icons/items/傲慢之塔移動卷軸(61F).png","ttmi_8035":"assets/icons/items/傲慢之塔移動卷軸(61F).png","ttmi_8037":"assets/icons/items/傲慢之塔移動卷軸(61F).png","ttmi_8038":"assets/icons/items/傲慢之塔移動卷軸(61F).png","ttmi_8040":"assets/icons/items/傲慢之塔移動卷軸(61F).png","ttmi_8041":"assets/icons/items/傲慢之塔移動卷軸(61F).png","ttmi_8042":"assets/icons/items/傲慢之塔移動卷軸(61F).png","ttmi_8047":"assets/icons/items/傲慢之塔移動卷軸(61F).png","ttmi_8050":"assets/icons/items/傲慢之塔移動卷軸(61F).png","ttmi_8058":"assets/icons/items/傲慢之塔移動卷軸(61F).png","ttmi_8059":"assets/icons/items/傲慢之塔移動卷軸(61F).png","ttmi_8060":"assets/icons/items/傲慢之塔移動卷軸(61F).png","ttmi_8069":"assets/icons/items/傲慢之塔移動卷軸(61F).png","ttmi_8071":"assets/icons/items/傲慢之塔移動卷軸(61F).png","ttmi_8072":"assets/icons/items/傲慢之塔移動卷軸(61F).png","ttmi_8073":"assets/icons/items/傲慢之塔移動卷軸(61F).png","ttmi_8074":"assets/icons/items/傲慢之塔移動卷軸(61F).png","ttmi_8079":"assets/icons/items/傲慢之塔移動卷軸(61F).png","ttmi_8110":"assets/icons/armors/潛行者的祕密箱子.png","ttmi_8122":"assets/icons/items/充滿破滅氣息的蛋.png","ttmi_8134":"assets/icons/items/充滿詛咒氣息的蛋.png","ttmi_9121":"assets/icons/armors/潛行者的祕密箱子.png","ttmi_9122":"assets/icons/armors/潛行者的祕密箱子.png","ttmi_9123":"assets/icons/armors/潛行者的祕密箱子.png","ttmi_9187":"assets/icons/armors/冰牙虎臂甲.png","ttmi_9197":"assets/icons/armors/熊貓的黑眼圈.png","ttmi_9215":"assets/icons/weapons/有彈性的肋骨.png","ttmi_9221":"assets/icons/items/歐西里斯高級寶箱碎片(下).png","ttmi_9324":"assets/icons/accessories/蕾雅戒指.png","ttmi_9427":"assets/icons/armors/寵物十字盔甲.png","ttmi_9519":"assets/icons/items/傲慢之塔移動卷軸(61F).png","ttmi_9589":"assets/icons/accessories/馴獸師的飼料袋.png","ttmi_9590":"assets/icons/accessories/馴獸師的飼料袋.png","ttmi_9591":"assets/icons/accessories/馴獸師的飼料袋.png","ttmi_9592":"assets/icons/accessories/馴獸師的飼料袋.png","ttmi_9593":"assets/icons/accessories/馴獸師的飼料袋.png","ttmi_9598":"assets/icons/armors/多羅的生命能量.png","ttmi_9599":"assets/icons/items/返生藥水.png","ttmi_9631":"assets/icons/armors/火屬性斗篷.png","ttmi_9636":"assets/icons/items/席琳結晶.png","ttmi_9637":"assets/icons/armors/火之牙的餘燼.png","ttmi_9638":"assets/icons/armors/水之牙的淚滴.png","ttmi_9639":"assets/icons/armors/風之牙的微風.png","ttmi_9675":"assets/icons/weapons/隱藏的魔族之劍.png","ttmi_9704":"assets/icons/weapons/血色巨劍.png","ttmi_9705":"assets/icons/weapons/死亡騎士的烈炎之劍.png","ttmi_9706":"assets/icons/weapons/擅自改造的十字弓.png","ttmi_9707":"assets/icons/weapons/黃金權杖.png","ttmi_9729":"assets/icons/armors/金屬蜈蚣皮盔甲.png","ttmi_9780":"assets/icons/accessories/潔尼斯戒指.png","potion_heal_ttmi_9958":"assets/icons/items/白色藥水.png","ttmi_9964":"assets/icons/items/翡翠藥水.png","ttmi_9965":"assets/icons/armors/施毒者的實驗瓶.png","potion_heal_ttmi_10112":"assets/icons/items/橙色藥水.png","potion_heal_ttmi_10113":"assets/icons/items/白色藥水.png","potion_heal_ttmi_10114":"assets/icons/items/食人巨魔的血.png","ttmi_10278":"assets/icons/weapons/死亡騎士的烈炎之劍.png","ttmi_10333":"assets/icons/armors/魔力泉源長靴.png","ttmi_10389":"assets/icons/accessories/吃剩的魚骨頭.png","ttmi_10514":"assets/icons/items/古老的交易文件.png","ttmi_10532":"assets/icons/items/畢克斯的沙漏箱.png","ttmi_10598":"assets/icons/items/解除封印卷軸箱子.png","ttmi_10889":"assets/icons/armors/武官頭盔.png","ttmi_10890":"assets/icons/armors/武官頭盔.png","ttmi_10891":"assets/icons/armors/武官頭盔.png","ttmi_10892":"assets/icons/armors/武官頭盔.png","ttmi_10893":"assets/icons/armors/武官頭盔.png","ttmi_10894":"assets/icons/armors/武官頭盔.png","ttmi_10895":"assets/icons/armors/武官頭盔.png","ttmi_10896":"assets/icons/armors/武官頭盔.png","ttmi_10897":"assets/icons/armors/武官頭盔.png","ttmi_10912":"assets/icons/items/精通之證.png","ttmi_10914":"assets/icons/items/高級魔法娃娃的盒子.png","ttmi_10919":"assets/icons/items/精通之證.png","ttmi_10955":"assets/icons/items/解除封印卷軸箱子.png","ttmi_10956":"assets/icons/items/解除封印卷軸箱子.png","ttmi_10957":"assets/icons/items/解除封印卷軸箱子.png","ttmi_10971":"assets/icons/items/變形卷軸.png","ttmi_10972":"assets/icons/items/變形卷軸.png","ttmi_10973":"assets/icons/items/變形卷軸.png","ttmi_10974":"assets/icons/items/變形卷軸.png","ttmi_11276":"assets/icons/items/萬能藥(CON).png","ttmi_11277":"assets/icons/items/萬能藥(STR).png","ttmi_11278":"assets/icons/items/萬能藥(CHA).png","ttmi_11279":"assets/icons/items/萬能藥(INT).png","ttmi_11425":"assets/icons/armors/寒冷化身的堅軀.png","ttmi_11557":"assets/icons/weapons/箭.png","ttmi_11561":"assets/icons/armors/魔力泉源長靴.png","ttmi_11723":"assets/icons/weapons/暗黑十字弓.png","ttmi_11827":"assets/icons/items/失去光明的靈魂.png","ttmi_11866":"assets/icons/armors/巴蘭卡手套.png","ttmi_11936":"assets/icons/accessories/灰燼巨獸的束鏈.png","ttmi_12038":"assets/icons/items/翡翠藥水.png","ttmi_12059":"assets/icons/armors/惡魔頭盔.png","ttmi_12061":"assets/icons/armors/冥法軍王斗篷.png","ttmi_12062":"assets/icons/armors/鋼鐵長靴.png","ttmi_12064":"assets/icons/accessories/艾莉絲項鍊.png","ttmi_12949":"assets/icons/accessories/之鱗.png","ttmi_13039":"assets/icons/armors/施毒者的實驗瓶.png","ttmi_13066":"assets/icons/armors/施毒者的實驗瓶.png","ttmi_13327":"assets/icons/armors/武官頭盔.png","ttmi_13328":"assets/icons/armors/武官頭盔.png","ttmi_13360":"assets/icons/accessories/馴獸師的飼料袋.png","ttmi_13373":"assets/icons/accessories/馴獸師的飼料袋.png","ttmi_13374":"assets/icons/accessories/馴獸師的飼料袋.png","ttmi_13379":"assets/icons/accessories/馴獸師的飼料袋.png","ttmi_13380":"assets/icons/accessories/馴獸師的飼料袋.png","ttmi_13391":"assets/icons/items/傲慢之塔移動卷軸(61F).png","ttmi_13392":"assets/icons/items/傲慢之塔移動卷軸(61F).png","ttmi_13393":"assets/icons/items/傲慢之塔移動卷軸(61F).png","ttmi_13394":"assets/icons/items/傲慢之塔移動卷軸(61F).png","ttmi_13395":"assets/icons/items/傲慢之塔移動卷軸(61F).png","ttmi_13887":"assets/icons/armors/暗殺軍王手套.png","ttmi_13888":"assets/icons/armors/暗殺軍王手套.png","ttmi_13889":"assets/icons/armors/暗殺軍王手套.png","ttmi_13896":"assets/icons/items/西瑪戒指.png","ttmi_13897":"assets/icons/items/西瑪戒指.png","ttmi_13898":"assets/icons/items/西瑪戒指.png","ttmi_14058":"assets/icons/armors/青鬼的虎皮衫.png","ttmi_14067":"assets/icons/items/解除封印卷軸.png","ttmi_14068":"assets/icons/items/解除封印卷軸.png","ttmi_14205":"assets/icons/items/對盔甲施法的卷軸.png","ttmi_14250":"assets/icons/items/對盔甲施法的卷軸.png","ttmi_14274":"assets/icons/armors/妖魔的兜襠布.png","ttmi_14455":"assets/icons/weapons/巨人的拋投石.png","ttmi_14460":"assets/icons/armors/歐姆的粗皮褲.png","ttmi_14464":"assets/icons/armors/薩德提歐的笨重足跡.png","ttmi_14497":"assets/icons/armors/施毒者的實驗瓶.png","ttmi_14501":"assets/icons/weapons/有彈性的肋骨.png","ttmi_14516":"assets/icons/items/傲慢之塔移動卷軸(61F).png","ttmi_9820":"assets/icons/items/污染的精靈水晶(火).png","ttmi_9821":"assets/icons/items/污染的精靈水晶(風).png","ttmi_9822":"assets/icons/items/污染的精靈水晶(水).png","ttmi_9823":"assets/icons/items/污染的精靈水晶(地).png"};
  var W = window;
  function apply() {
    if (typeof DB === 'undefined' || !DB.items) return 0;
    var n = 0, ids = Object.keys(DB.items);
    for (var i = 0; i < ids.length; i++) {
      var k = ids[i], base = k.indexOf('~') > 0 ? k.slice(0, k.indexOf('~')) : k, p = MAP[base];
      if (p && DB.items[k] && DB.items[k].img !== p) { DB.items[k].img = p; n++; }
    }
    return n;
  }
  var n = apply();
  W.__afkIconFix = { map: MAP, apply: apply };
  console.log('[AFK-icon-fix] 已對齊透視鏡圖示 ' + n + ' 件');
})();

}catch(e){try{console.error("[pack] afk-icon-fix.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-readability.js */
/* Consistent typography and bounded dialogs. No battle timer or save writes. */
(function () {
    'use strict';
    var T = window.AFK_TOGGLES;
    if (T) T.register({ id: 'readability', name: '文字與對話框整理', desc: '統一說明字級、加大操作區，讓長說明與對話框在手機和平板內完整捲動。', group: '遊戲介面' });
    function apply() { if (document.body) document.body.classList.toggle('afk-readable', !T || T.enabled('readability')); }
    apply();
    if (T && T.set) {
        var oldSet = T.set;
        T.set = function (id) { var v = oldSet.apply(this, arguments); if (id === 'readability') apply(); return v; };
    }
    // Reuse native stat values; change only their labels and the relic's
    // acquisition route. The native "noEnhance" flag still blocks scrolls.
    if (typeof window.buildItemDescHTML === 'function') {
        var oldDescription = window.buildItemDescHTML;
        window.buildItemDescHTML = function (item) {
            var html = oldDescription.apply(this, arguments);
            if (T && !T.enabled('readability')) return html;
            var d = item && typeof DB !== 'undefined' && DB.items[item.id];
            if (d && (d.relic || d.relicBase || d.gmOnly)) {
                var route = d.gmOnly ? 'GM 測試道具，固定終階，不可強化。'
                    : !window.__afkRelicPlus ? '遺物合成已停用；已持有的合成階段仍會保留。'
                    : d.relicAsc != null && typeof window.__afkRelicNoUp === 'function' && window.__afkRelicNoUp(item.id) ? '昇華支配已達終階。'
                    : d.relicEvo != null ? '已達至高的支配。'
                    : '請至燃柳村找哈瑪大師合成；一般強化卷軸不適用。';
                html = html.replace(/<span class="text-rose-300 font-bold">無法強化<\/span>/g, '<span class="text-amber-300">' + route + '</span>');
            }
            return html.split(/(<[^>]*>)/g).map(function (part) {
                if (part.charAt(0) === '<') return part;
                return part.replace(/HP恢復/g, '生命自然恢復').replace(/MP恢復/g, '魔力自然恢復')
                    .replace(/防禦\(AC\):/g, '防禦：').replace(/魔防\(MR\):/g, '魔法防禦：')
                    .replace(/迴避\(ER\)/g, '遠距迴避').replace(/([\u3400-\u9fff])([+−-])(?=\d)/g, '$1 $2');
            }).join('');
        };
    }
    // 說明文字去掉重複數值時，「最大 HP +50」會剩下「最大」，套裝【…】段落也會被誤刪 → 套裝段落原樣保留、先拿掉「最大」前綴
    if (typeof window.tooltipItemDescription === 'function' && !window.tooltipItemDescription.__afkFix) {
        var oldTip = window.tooltipItemDescription;
        var fixTip = function (d, itemId) {
            if (!d || typeof d.d !== 'string' || !d.d) return oldTip.apply(this, arguments);
            var raw = d.d, cut = raw.indexOf('【'), head = cut >= 0 ? raw.slice(0, cut) : raw, tail = cut >= 0 ? raw.slice(cut) : '';
            head = head.replace(/最大\s*(?=[HM]P\s*[+＋])/g, '');
            if (d.ac) head = head.replace(new RegExp('(^|[、，；;。\\s])AC\\s*' + Math.abs(Number(d.ac)) + '(?!\\d)', 'g'), '$1AC +' + Math.abs(Number(d.ac)));
            var out = oldTip.call(this, Object.assign({}, d, { d: head }), itemId);
            return (out + tail).trim();
        };
        fixTip.__afkFix = true;
        window.tooltipItemDescription = fixTip;
        try { (0, eval)('tooltipItemDescription = window.tooltipItemDescription'); } catch (e) {}
    }
    var s = document.createElement('style'); s.id = 'afk-readability-style';
    s.textContent = `
body.afk-readable{--afk-text:14px;--afk-caption:13px;--afk-title:17px}
body.afk-readable :is(#m-wiki-modal,#m-dex-modal,#item-modal,#poly-modal,#town-interaction-container,#card-book,#equip-book,#misc-book,#relic-book,#collection-panel,#afk-card-ascension-modal,#ttmi-rift-supplies,#afk-ps-overlay,#afk-toggles-overlay){font-size:var(--afk-text);line-height:1.65;overflow-wrap:break-word}
body.afk-readable :is(.m-wiki-desc,.m-wiki-kv,.m-wiki-tbl,.m-wiki-stbl,.m-dex-drop,.afk-ca-dialog,.ttmi-rift-dialog,#modal-item-desc){font-size:var(--afk-text)!important;line-height:1.7}
body.afk-readable :is(.m-wiki-note,.m-wiki-msg,.m-wiki-cnt,.m-npc-town,.m-npc-tag,.m-dex-hint,.afk-ca-tier small,.afk-ca-dialog p,.afk-ca-dialog span,.afk-ca-panel p,.afk-guide-relic small){font-size:var(--afk-caption)!important;line-height:1.65}
body.afk-readable :is(.m-wiki-name,.m-wiki-sub,.afk-ca-panel h3,.afk-ca-dialog h3,.afk-ca-dialog header strong,.ttmi-rift-dialog header strong,#modal-item-name){font-size:var(--afk-title)!important;line-height:1.5}
body.afk-readable :is(#card-book,#equip-book,#misc-book,#relic-book,#collection-panel) h2{font-size:19px!important;line-height:1.5}
body.afk-readable :is(#m-wiki-modal,#m-dex-modal,#poly-modal,#item-modal,#afk-card-ascension-modal,#ttmi-rift-supplies,#afk-ps-overlay,#afk-toggles-overlay) button{font-family:inherit;font-size:14px;line-height:1.5;min-height:40px}
body.afk-readable :is(#m-wiki-modal,#m-dex-modal,#poly-modal,#afk-card-ascension-modal,#ttmi-rift-supplies,#afk-ps-overlay,#afk-toggles-overlay) :is(input:not([type=checkbox]):not([type=radio]),select){font-family:inherit;font-size:16px!important;min-height:40px;max-width:100%;box-sizing:border-box}
body.afk-readable :is(button,a,input,select,summary):focus-visible{outline:2px solid #7dd3fc;outline-offset:3px}
body.afk-readable #m-wiki-body{min-height:0;overscroll-behavior:contain}
body.afk-readable :is(.m-wiki-card,.m-wiki-note,.m-wiki-tblwrap,.m-wiki-stbl-wrap,.m-wiki-sub){flex-shrink:0;min-width:0}
body.afk-readable :is(.m-wiki-tblwrap,.m-wiki-stbl-wrap){max-width:100%;overflow-x:auto;overscroll-behavior-x:contain}
body.afk-readable :is(.m-wiki-tbl,.m-wiki-stbl) :is(th,td){padding:9px 10px;vertical-align:top}
body.afk-readable .m-wiki-tbl td{white-space:normal}
body.afk-readable .afk-guide-relic .m-wiki-tbl :is(th,td):first-child{min-width:7.5em;white-space:nowrap}
body.afk-readable :is(#m-wiki-close,#m-dex-close){min-width:40px;flex-shrink:0}
body.afk-readable :is(#m-wiki-clear,#m-dex-clear){min-height:28px;width:28px;height:28px}
body.afk-readable .afk-ca-overlay{box-sizing:border-box;padding:calc(var(--orig-bar-h,0px) + 12px) 12px calc(12px + env(safe-area-inset-bottom,0px));align-items:center}
body.afk-readable .afk-ca-dialog{box-sizing:border-box;display:flex;flex-direction:column;max-height:100%;width:min(680px,100%);padding:0;overflow:hidden}
body.afk-readable .afk-ca-dialog header{flex:none;padding:14px 16px;border-bottom:1px solid #334155;background:#111b2d}
body.afk-readable #afk-card-ascension-body{min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:14px 16px}
body.afk-readable .afk-ca-form{line-height:1.65;min-height:48px;gap:3px}
body.afk-readable .afk-ca-search{width:100%}
body.afk-readable .afk-ca-actions button{padding:8px 12px}
body.afk-readable :is(#card-book,#equip-book,#misc-book,#relic-book,#collection-panel,#poly-modal){box-sizing:border-box;padding-top:calc(var(--orig-bar-h,0px) + 12px);padding-bottom:calc(12px + env(safe-area-inset-bottom,0px))}
body.afk-readable :is(#card-book,#equip-book,#misc-book,#relic-book,#collection-panel,#poly-modal)>div{max-height:100%;min-height:0}
body.afk-readable #poly-modal>.panel{box-sizing:border-box;width:min(560px,calc(100vw - 24px));max-width:calc(100vw - 24px);overflow:hidden}
body.afk-readable #poly-modal>.panel>:not(#poly-modal-list){flex-shrink:0}
body.afk-readable #poly-modal-list{min-height:0;overscroll-behavior:contain}
/* 2026-11-11 19:39 手機：上面的說明、搜尋、分頁佔掉大半，只剩下面一小塊能滑，按在上面滑沒反應；改成整個面板一起捲，變身格子畫面外的先不排版 */
@media (max-width:760px){
body #poly-modal>.panel{overflow-y:auto!important;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;touch-action:pan-y}
body #poly-modal-list{overflow:visible!important;max-height:none!important;flex:none!important;min-height:auto!important}
body #poly-modal>.panel>button.btn.mt-4{position:sticky;bottom:0;z-index:2}
}
#poly-modal-list .afk-ca-tile{content-visibility:auto;contain-intrinsic-size:auto 110px}
/* 2026-11-12 手機巡檢：村莊地圖只有約 130px 高，名牌太大會疊成一排；手機上名牌縮小、職稱藏起來（點了還是同一個 NPC） */
@media (max-width:760px){
#town-npc-map .town-npc .tn-label{padding:1px 5px;border-radius:5px;font-size:11px;line-height:1.15}
#town-npc-map .town-npc .tn-label .tn-name{font-size:11px}
#town-npc-map .town-npc .tn-label .tn-title{display:none}
}
/* 2026-11-12 手機巡檢：選角畫面左上「介面」「電台」蓋到第一張角色卡的「擔任傭兵」、右下「存檔與修復」蓋到能力表；上下各留出按鈕的位置 */
@media (max-width:760px){
#load-select-panel:not(.hidden){padding-top:calc(44px + env(safe-area-inset-top))!important;padding-bottom:calc(64px + env(safe-area-inset-bottom))!important;box-sizing:border-box}
}
/* iPhone 瀏海、底部橫條：浮動的「介面」「電台」「存檔與修復」避開安全區 */
#afk-toggles-entry,#afk-radio-btn{margin-top:env(safe-area-inset-top)}
#merge-recovery-entry{margin-bottom:env(safe-area-inset-bottom)}
/* Native dialogs must remain above the mobile log sheet (9500) and navigation
   (9600); confirmations keep their own higher layer. Do not close the log or
   change its scroll position merely because the user inspects an item. */
body.afk-readable :is(#item-modal,#poly-modal,#town-interaction-container,#card-book,#equip-book,#misc-book,#relic-book,#collection-panel):not(.hidden){z-index:9700!important}
/* The fixed app stage is itself a stacking context. Raise it only while a
   native dialog is open, so a child z-index can actually clear the log sheet. */
body.afk-readable.m-mobile #app-stage.afk-dialog-raised{z-index:9700}
body.afk-readable:not(.m-mobile) #item-modal:not(.hidden){position:fixed;top:calc(50% + var(--orig-bar-h,0px)/2);max-width:calc(100vw - 24px);max-height:calc(100dvh - var(--orig-bar-h,0px) - 24px);align-items:stretch}
body.afk-readable:not(.m-mobile) #item-modal>div{min-width:0;max-height:inherit;overflow-y:auto;overscroll-behavior:contain;width:min(420px,calc(100vw - 24px))}
body.afk-readable:not(.m-mobile) #item-modal>#modal-compare{width:320px;flex-shrink:1}
body.afk-readable #modal-item-name{align-items:flex-start;gap:10px}
body.afk-readable #modal-item-name>:first-child{min-width:0}
body.afk-readable #item-modal>.panel:not(#modal-compare)>*{flex-shrink:0}
body.afk-readable :is(#modal-item-desc,#modal-actions){flex:0 0 auto!important}
body.afk-readable #modal-actions button{white-space:normal;min-height:44px}
@media(max-width:900px){
 body.afk-readable:not(.m-mobile) #item-modal:not(.hidden){flex-direction:column-reverse;gap:10px;overflow-y:auto;overscroll-behavior:contain}
 body.afk-readable:not(.m-mobile) #item-modal>div,body.afk-readable:not(.m-mobile) #item-modal>#modal-compare{width:min(520px,calc(100vw - 24px));max-height:none;flex-shrink:0}
 body.afk-readable :is(.m-wiki-tbl,.m-wiki-stbl) :is(th,td){padding:8px}
}
@media(max-width:768px),(max-height:520px) and (pointer:coarse){
 body.afk-readable .afk-ca-dialog header,body.afk-readable #afk-card-ascension-body{padding:12px}
 body.afk-readable :is(#m-wiki-body,#m-dex-results){padding:10px}
 body.afk-readable .afk-guide-page{gap:6px;font-size:13px}
}
`;
    document.head.appendChild(s);
    // Only new top-level overlays are observed; battle subtree updates are not.
    var dialogs = { 'm-wiki-modal': '冒險小百科', 'm-dex-modal': '怪物與掉落查詢', 'item-modal': '物品說明', 'poly-modal': '選擇變身', 'afk-toggles-overlay': '外掛開關', 'afk-alert-card': '提示', 'afk-confirm-card': '確認' };
    function label(node) {
        if (!node || node.nodeType !== 1) return;
        if (dialogs[node.id]) { node.setAttribute('role','dialog'); node.setAttribute('aria-modal','true'); node.setAttribute('aria-label',dialogs[node.id]); }
    }
    Object.keys(dialogs).forEach(function (id) { label(document.getElementById(id)); });
    if (document.body && window.MutationObserver) new MutationObserver(function (list) { list.forEach(function (record) { record.addedNodes.forEach(label); }); }).observe(document.body,{childList:true});
    // Keep keyboard navigation within the dialog that currently owns focus.
    document.addEventListener('keydown', function (e) {
        if (e.key !== 'Tab' || T && !T.enabled('readability')) return;
        var d = document.activeElement && document.activeElement.closest('[role="dialog"]'); if (!d) return;
        var list = Array.from(d.querySelectorAll('button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),summary,[tabindex="0"]')).filter(function (el) { return el.getClientRects().length > 0; });
        if (!list.length) return;
        if (e.shiftKey && document.activeElement === list[0]) { e.preventDefault(); list[list.length-1].focus(); }
        else if (!e.shiftKey && document.activeElement === list[list.length-1]) { e.preventDefault(); list[0].focus(); }
    });
})();

}catch(e){try{console.error("[pack] afk-readability.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-craftinfo.js */
/* ============================================================================
 * afk-craftinfo.js — 製作清單直接看得到成品能力（玩家 2026-10-29：手機版製作道具不知道做出來有什麼用）
 *
 *   核心的製作清單（renderUniversalCraft，含琉米埃爾、炎魔之影等附加區）只有滑鼠移到圖示上才看得到成品資料，
 *   手機沒有滑鼠（長按圖示才會出來，很多人不知道）。這支在每一列名稱下面加一行「▸ 成品能力」，
 *   點開就是跟電腦版 tooltip 一樣的內容（核心 buildItemDescHTML）。
 *   手機版（上游手機幾何）另外把「數量＋製作」那一塊換到下一行，不再蓋住材料清單。
 *   不改核心：包 renderUniversalCraft，畫完後找 .tip-host[data-tip-craft] 補上。
 *   另外（2026-10-31，開關 craftall）：每一列「製作」旁多一個「全部」，材料夠做幾個就一次做完（先確認）。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'craftinfo', name: '製作清單顯示成品能力', group: '查詢與資訊',
    desc: '製作 NPC 的每一列下面多一行「成品能力」，點開就看得到做出來的東西有什麼能力（手機不用長按圖示）；手機版的製作按鈕換到下一行，不蓋住材料' });
  // ── 一口氣全部做（玩家 2026-10-31 23:48：龜裂之核、歐西里斯／庫庫爾坎寶箱這種材料動輒幾十萬個，一次只能做 1 個）──
  //   每一列「製作」旁多一個「全部」：材料（含自動補製的中間物品、倉庫）夠做幾個就一次做完；超過 1 個先確認。
  //   做法跟在數量格輸入很大的數字一樣（核心 doCraft 本來就會夾到可製作的最大量），只是幫你算好、少按幾下。
  if (T && T.register) T.register({ id: 'craftall', name: '製作：全部做', group: '遊戲介面', seal: true,
    desc: '製作清單每一列多一個「全部」按鈕，材料夠做幾個就一次做完（先確認）' });
  (function () {
    if ((T && !T.enabled('craftall')) || typeof W.craftActionHtml !== 'function' || typeof W.doCraft !== 'function') return;
    var oAct = W.craftActionHtml;
    W.craftActionHtml = function (npcId, idx) {
      var h = oAct.apply(this, arguments);
      try {
        var btn = '<button type="button" class="btn bg-amber-800 hover:bg-amber-700 border-amber-500 py-2 px-3 font-bold shadow" title="材料夠做幾個就一次做完" onclick="event.stopPropagation();__afkCraftAll(\'' + String(npcId).replace(/[^\w-]/g, '') + '\',' + (Number(idx) || 0) + ')">全部</button>';
        var i = h.lastIndexOf('</div>'); if (i < 0) return h;
        return h.slice(0, i) + btn + h.slice(i);
      } catch (e) { return h; }
    };
    try { (0, eval)('craftActionHtml = window.craftActionHtml'); } catch (e) {}
    W.__afkCraftAll = function (npcId, idx) {
      var r = (typeof CRAFT_RECIPES !== 'undefined' && CRAFT_RECIPES[npcId]) ? CRAFT_RECIPES[npcId][idx] : null; if (!r) return;
      var n = 0;
      try { if (typeof RECIPE_BY_RESULT !== 'undefined' && !RECIPE_BY_RESULT && typeof buildRecipeIndex === 'function') buildRecipeIndex(); n = maxMakeRecipe(r); } catch (e) { n = 0; }
      var inp = document.getElementById('craft-qty-' + npcId + '-' + idx);
      var go = function () { if (inp) inp.value = Math.max(1, n); W.doCraft(npcId, idx); };
      if (n < 2) { go(); return; }   // 做不了（核心會列出缺什麼）或只能做 1 個：直接做
      var d = DB.items[r.result] || {}, out = n * (r.yield || 1);
      var msg = '材料夠做 ' + n.toLocaleString() + ' 次，一共得到「' + (d.n || r.result) + '」×' + out.toLocaleString() + '。\n需要的中間材料會自動先做好，背包不夠的材料從倉庫扣。\n\n確定全部製作嗎？';
      if (W.AFK_UI && AFK_UI.confirm) AFK_UI.confirm({ title: '全部製作', message: msg, okText: '全部製作', cancelText: '取消', onOk: go });
      else if (W.confirm(msg)) go();
    };
  })();

  if (T && !T.enabled('craftinfo')) return;
  if (typeof W.renderUniversalCraft !== 'function' || typeof W.buildItemDescHTML !== 'function') return;

  var MQ = '(max-width: 768px), (max-height: 520px) and (pointer: coarse)';
  var css = function () {
    if (document.getElementById('afk-craftinfo-css')) return;
    var st = document.createElement('style'); st.id = 'afk-craftinfo-css';
    st.textContent = '.afk-craft-use{margin-top:2px;font-size:13px;color:#cbd5e1;max-width:100%}'
      + '.afk-craft-use>summary{cursor:pointer;color:#7dd3fc;font-weight:700;list-style:none;display:inline-flex;align-items:center;gap:4px;min-height:28px}'
      + '.afk-craft-use>summary::-webkit-details-marker{display:none}'
      + '.afk-craft-use>summary::before{content:"▸";transition:transform .15s}'
      + '.afk-craft-use[open]>summary::before{transform:rotate(90deg)}'
      + '.afk-craft-use .afk-craft-body{margin-top:4px;padding:6px 8px;border:1px solid #334155;border-radius:6px;background:rgba(15,23,42,.7);line-height:1.55}'
      + '@media ' + MQ + '{'
      + '#interaction-content .afk-craft-row{flex-wrap:wrap !important;row-gap:8px}'
      + '#interaction-content .afk-craft-row>div:first-child{flex:1 1 100% !important}'
      + '#interaction-content .afk-craft-row>div:last-child{flex:1 1 100%;justify-content:flex-end}'
      + '.afk-craft-use{font-size:14px}'
      + '}';
    (document.head || document.documentElement).appendChild(st);
  };
  var decorate = function (div) {
    if (!div) return 0;
    css();
    var n = 0;
    div.querySelectorAll('.tip-host[data-tip-craft]').forEach(function (host) {
      var id = host.getAttribute('data-tip-id'), d = id && DB.items[id]; if (!d) return;
      var row = host.closest('.list-item'); if (row) row.classList.add('afk-craft-row');
      var col = host.nextElementSibling; if (!col || col.querySelector('.afk-craft-use')) return;
      var it = { id: id, uid: 'craft-info', cnt: 1, en: 0, bless: false, anc: false, attr: false, seteff: false };
      var body = '';
      try { body = W.buildItemDescHTML(it); } catch (e) { body = ''; }
      if (!body) return;
      var det = document.createElement('details'); det.className = 'afk-craft-use';
      det.innerHTML = '<summary>成品能力</summary><div class="afk-craft-body">' + body + '</div>';
      det.addEventListener('click', function (ev) { ev.stopPropagation(); });   // 不要觸發整列的點擊
      col.appendChild(det); n++;
    });
    return n;
  };
  var o = W.renderUniversalCraft;
  W.renderUniversalCraft = function (div) {
    var r = o.apply(this, arguments);
    try { decorate(div); } catch (e) { console.warn('[AFK-craftinfo]', e); }
    return r;
  };
  W.__afkCraftInfo = { decorate: decorate };
})();

}catch(e){try{console.error("[pack] afk-craftinfo.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-classic.js */
/* ============================================================================
 * afk-classic.js — 經典模式補正：體驗最初的天堂（玩家 2026-10-26 指定）
 *
 * 只對「經典模式」角色生效（player.classicMode）。
 * 一、256K 撥接上網：在狩獵地圖每 60 秒擲 3 次骰，各 5%：
 *     斷線　　：角色與怪物全部停止 10 秒，沒有任何傷害
 *     LAG　　 ：角色 10 秒不能動（不能攻擊、施法、喝水），怪物照打
 *     怪中BUG ：畫面上隨機一隻怪 10 秒無敵（打不掉血、打不死）
 * 二、不死系：所有頭目都算不死系；起死回生術可以殺死任何不死系（頭目也算）
 * 三、古魯丁地監 1～7 樓：只能從 1 樓一路往上打（2～7 樓不能直接選）
 *     每次出怪 5% 出「往上的階梯」（打掉就上樓）、5% 出首領；階梯與首領同時只會有一個
 *     打到 7 樓後回村：古魯丁村莊出現 NPC「歐林」，賣一張對武器施法的卷軸、一張對盔甲施法的卷軸；一出發狩獵歐林就消失
 * 四、只有黑暗妖精之前的版本：經典模式只能創王族、騎士、妖精、法師；其餘職業封印
 * 五～六、影子打法／歐林房定怪／無敵狗／開服夜爆機
 * 七、時代：第一部（等級上限 50、只開放當時的地圖）；席琳神殿「席琳的女祭司」選黑妖三部曲
 *     光與影（黑暗妖精）→ 天與地（拉斯塔巴德入侵、古代物品商人）→ 生與死（拉斯塔巴德正門等）
 * ========================================================================== */
(function () {
  'use strict';
  var W = window;
  if (typeof DB === 'undefined' || !DB.mobs || !DB.maps) return;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var S = function () { return (typeof state !== 'undefined' && state) ? state : {}; };
  var tk = function () { return Number(S().ticks) || 0; };
  var on = function () { var p = P(); return !!(p && p.classicMode); };
  // 256K 撥接那一類 BUG 只在第一部；進入黑妖三部曲之後網路穩定了，全部關閉
  var bugsOn = function () { return on() && era() === 0; };
  var sys = function (h) { try { if (typeof logSys === 'function' && !S().ff) logSys(h); } catch (e) {} };
  var hunting = function () { try { var c = mapState && mapState.current; return !!c && String(c).indexOf('town_') !== 0; } catch (e) { return false; } };

  // ── 一、256K 撥接 ──
  var NET = { every: 600, rate: 0.05, dur: 100 };
  var net = { dc: 0, lagUntil: 0, lastRoll: null, shadowUntil: 0, orinUntil: 0, dogUid: null, dogUntil: 0 };
  var banner = function (txt) {
    var el = document.getElementById('afk-classic-net');
    if (!txt) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('div'); el.id = 'afk-classic-net'; el.style.cssText = 'position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:9800;padding:10px 18px;border:1px solid #64748b;border-radius:6px;background:rgba(15,23,42,.92);color:#e2e8f0;font-size:15px;font-weight:700;pointer-events:none;text-shadow:0 1px 2px #000'; document.body.appendChild(el); }
    el.textContent = txt;
  };
  var lagging = function () { return bugsOn() && tk() < net.lagUntil; };
  var bugged = function (m) { return !!(m && m._afkBugUntil && tk() < m._afkBugUntil); };
  var rollNet = function () {
    var t = tk(); if (net.lastRoll == null) net.lastRoll = t;
    if (t - net.lastRoll < NET.every) return;
    net.lastRoll = t;
    if (Math.random() < NET.rate) {
      if (Math.random() < 0.5) { net.shadowUntil = t + NET.dur; sys('<span class="text-sky-300 font-bold">👤 影子打法！</span>撥接斷線、怪物還在打你留在原地的影子——10 秒內怪物打不到你，你照樣能攻擊。'); }
      else { net.dc = NET.dur; sys('<span class="text-slate-300 font-bold">📞 嘟——嘟——撥接斷線了……</span>角色與怪物全部停止 10 秒。'); }
    }
    if (Math.random() < NET.rate) { net.lagUntil = t + NET.dur; sys('<span class="text-amber-300 font-bold">🐢 LAG 了！</span>角色 10 秒動不了（不能攻擊、施法、喝水），怪物照打。'); }
    if (Math.random() < NET.rate) {
      var alive = (mapState.mobs || []).filter(function (m) { return m && !m._dead && m.curHp > 0; });
      if (alive.length) { var m = alive[Math.floor(Math.random() * alive.length)]; m._afkBugUntil = t + NET.dur; m._afkBugHp = m.curHp; sys('<span class="text-fuchsia-300 font-bold">🐛 怪中 BUG！</span>' + m.n + ' 卡在牆裡，10 秒內打不掉血。'); }
    }
    if (Math.random() < NET.rate) rollDog(t);   // 無敵狗
    if (floorOf(mapState.current) >= 0 && Math.random() < NET.rate) { net.orinUntil = t + NET.dur; sys('<span class="text-yellow-300 font-bold">🚪 歐林房定怪！</span>把怪引進房間，牠們卡在門口發呆——10 秒內怪物打不到你。'); }
  };
  if (typeof W.tick === 'function') {
    var oTick = W.tick;
    W.tick = function () {
      var c = bugsOn() && hunting() && P() && !P().dead;
      if (c && net.dc > 0) {   // 斷線：整個戰場停住（不跑這一 tick）
        net.dc--; banner((net.crash ? '💥 開服夜爆機！19 台伺服器 × 4,000 人擠爆了……排隊重連中（' : '📞 連線中斷……重新連線中（') + Math.ceil(net.dc / 10) + ' 秒）');
        if (net.dc <= 0 && net.crash) { net.crash = false; banner(null); sys('<span class="text-emerald-300">伺服器重開完成，終於連上了。歡迎來到天堂。</span>'); return; }
        if (net.dc <= 0) { banner(null); sys('<span class="text-emerald-300">重新連線成功。</span>'); }
        return;
      }
      var snap = [];
      if (c) (mapState.mobs || []).forEach(function (m) { if (bugged(m)) snap.push([m, m.curHp]); });
      var r = oTick.apply(this, arguments);
      try {
        snap.forEach(function (x) { if (x[0].curHp < x[1]) x[0].curHp = x[1]; });
        if (c) { launchNight(); rollNet(); var t2 = tk(); banner(lagging() ? '🐢 LAG……（' + Math.ceil((net.lagUntil - t2) / 10) + ' 秒）' : (t2 < net.shadowUntil ? '👤 影子打法中（' + Math.ceil((net.shadowUntil - t2) / 10) + ' 秒）' : (t2 < net.orinUntil ? '🚪 歐林房定怪中（' + Math.ceil((net.orinUntil - t2) / 10) + ' 秒）' : null))); }
        else if (net.dc <= 0) banner(null);
      } catch (e) {}
      return r;
    };
  }
  // LAG：擋玩家的攻擊、施法、喝水
  ['playerAttack', 'castSkill'].forEach(function (fn) {
    var o = W[fn]; if (typeof o !== 'function') return;
    W[fn] = function () { if (lagging()) return false; return o.apply(this, arguments); };
  });
  if (typeof W.useItem === 'function') {
    var oUse = W.useItem;
    W.useItem = function (u) {
      if (lagging()) { var p = P(), it = p && (p.inv || []).find(function (i) { return i.uid === u; }), d = it && DB.items[it.id]; if (d && (d.type === 'pot' || d.type === 'potion' || /potion/.test(it.id))) return false; }
      return oUse.apply(this, arguments);
    };
  }
  // 怪中 BUG：打不死
  if (typeof W.killMob === 'function') {
    var oKill = W.killMob;
    W.killMob = function (idx) {
      var m = mapState && mapState.mobs ? mapState.mobs[idx] : null;
      if (bugsOn() && m && !m._dead && bugged(m)) { m.curHp = Math.max(1, m._afkBugHp || 1); return; }
      return oKill.apply(this, arguments);
    };
  }

  // ── 二、不死系：頭目都算不死系；起死回生術可殺頭目 ──
  if (typeof W.mobHasTag === 'function') {
    var oTag = W.mobHasTag;
    W.mobHasTag = function (m, tag) { if (tag === 'undead' && on() && m && m.boss) return true; return oTag.apply(this, arguments); };
  }
  if (typeof W.tryInstakill === 'function') {
    var oIK = W.tryInstakill;
    W.tryInstakill = function (m, ik, skillName, idx, deferKill) {
      if (!(on() && m && m.boss && ik && ik.tag === 'undead')) return oIK.apply(this, arguments);
      if (typeof ik.p === 'number') { if (Math.random() >= ik.p) return false; }
      else if (typeof abnormalMagicHit === 'function' && !abnormalMagicHit(m, ik.cap)) return false;
      try { logCombat(skillName + ' 使 <span class="' + getMobColor(m.lv) + '">' + m.n + '</span> 化為塵土！（不死系頭目）', 'player-special'); } catch (e) {}
      m.curHp = 0;
      if (!deferKill) killMob(idx);
      return true;
    };
  }

  // ── 三、古魯丁地監 1～7 樓 ──
  var FLOORS = ['zone_06', 'zone_07', 'zone_08', 'zone_09', 'zone_10', 'zone_11', 'zone_12'];
  var STAIRS = 'afk_gd_stairs';
  if (!DB.mobs[STAIRS]) {
    var st0 = DB.mobs.pride_stairs ? JSON.parse(JSON.stringify(DB.mobs.pride_stairs)) : { lv: 1, s: 'L', beh: '被動', race: '建築', boss: true, noAutoTeleport: true, e: 'none', hp: 1, ac: 10, mr: 0, exp: 0, goldMin: 0, goldMax: 0, atkSpd: 60, dmg: [1, 1], db: 0, hit: 0 };
    st0.n = '往上的階梯'; st0.afkGdStairs = true; st0.boss = false; st0.noAutoTeleport = true; st0.race = '建築';
    DB.mobs[STAIRS] = st0;
    try { if (typeof MOB_ANIM_ALIAS !== 'undefined' && !MOB_ANIM_ALIAS['往上的階梯']) MOB_ANIM_ALIAS['往上的階梯'] = '往上層的樓梯'; } catch (e) {}
  }
  var floorOf = function (map) { return FLOORS.indexOf(map); };
  var climbing = false;
  if (typeof W.mapOptDisabled === 'function') {
    var oDis = W.mapOptDisabled;
    W.mapOptDisabled = function (m) {
      if (m && on() && !climbing) { var f = floorOf(m.v); if (f >= 1 && !(mapState && mapState.current === m.v)) return true; }   // 2～7 樓只能爬上去
      return oDis.apply(this, arguments);
    };
  }
  var special = function () { return (mapState.mobs || []).some(function (m) { return m && !m._dead && m.curHp > 0 && (m.boss || m.afkGdStairs); }); };
  var mkMob = function (id) { var b = DB.mobs[id]; return Object.assign({}, b, { curHp: b.hp, uid: uid(), _born: ++_mobBornSeq, _bornMs: Date.now(), _magCd: {}, justHit: false, st: newMobStatus() }); };
  if (typeof W.spawnMob === 'function') {
    var oSpawn = W.spawnMob;
    W.spawnMob = function (idx) {
      var f = on() && mapState ? floorOf(mapState.current) : -1;
      if (f < 0) return oSpawn.apply(this, arguments);
      var pool = DB.maps[mapState.current] || [], bosses = pool.filter(function (id) { return DB.mobs[id] && DB.mobs[id].boss; }), normal = pool.filter(function (id) { return DB.mobs[id] && !DB.mobs[id].boss; });
      var r = Math.random(), want = special() ? null : (r < 0.05 && f < FLOORS.length - 1 ? 'stairs' : (r < 0.10 && bosses.length ? 'boss' : null));
      if (want === 'stairs') { mapState.mobs[idx] = mkMob(STAIRS); try { if (!S().ff) renderMobs(); } catch (e) {} return; }
      if (want === 'boss') { mapState.forceBoss = true; return oSpawn.apply(this, arguments); }
      mapState.forceBoss = false;
      var res = oSpawn.apply(this, arguments);
      var m = mapState.mobs[idx];
      if (m && m.boss && normal.length) {   // 不是這次的 5%：原本機率生出來的首領改成一般怪
        mapState.mobs[idx] = mkMob(normal[Math.floor(Math.random() * normal.length)]);
        try { if (typeof applySherineBuff === 'function') applySherineBuff(idx); } catch (e) {}
        try { if (!S().ff) renderMobs(); } catch (e) {}
      }
      return res;
    };
  }
  var goFloor = function (f) {
    climbing = true;
    try { setMapSelectors(FLOORS[f]); changeMap(true); } finally { climbing = false; }
  };
  if (typeof W.killMob === 'function') {
    var oKill2 = W.killMob;
    W.killMob = function (idx) {
      var m = mapState && mapState.mobs ? mapState.mobs[idx] : null;
      if (m && m.afkGdStairs && !m._dead) {
        var f = floorOf(mapState.current);
        m._dead = true; m.curHp = 0; mapState.mobs[idx] = null;
        if (f >= 0 && f < FLOORS.length - 1) {
          sys('<span class="text-amber-300 font-bold">你找到了往上的階梯，前往古魯丁地監 ' + (f + 2) + ' 樓。</span>');
          setTimeout(function () { try { if (mapState.current === FLOORS[f]) goFloor(f + 1); } catch (e) {} }, 300);
        }
        return;
      }
      return oKill2.apply(this, arguments);
    };
  }

  // 7 樓 → 回村：古魯丁村莊出現歐林；出發狩獵就消失
  var ORIN = 'npc_afk_classic_orin', SHOP = { scroll_weapon: 1, scroll_armor: 1 };
  var orinOn = function () { var p = P(); return !!(p && p._afkOrin); };
  var syncOrin = function () {
    try {
      var town = DB.towns.town_gludin; if (!town) return;
      var has = town.npcs.some(function (n) { return n.id === ORIN; });
      if (orinOn() && !has) town.npcs.push({ id: ORIN, n: '歐林', title: '神秘商人', type: 'craft', d: '剛從古魯丁地監深處回來的冒險者才遇得到的商人。他壓低聲音說：「別聲張，這兩張卷軸是我從 7 樓帶出來的。」' });
      if (!orinOn() && has) town.npcs = town.npcs.filter(function (n) { return n.id !== ORIN; });
    } catch (e) {}
  };
  try { if (typeof NPC_SPR_FIXED !== 'undefined' && !NPC_SPR_FIXED[ORIN]) NPC_SPR_FIXED[ORIN] = '1254'; } catch (e) {}
  if (typeof W.changeMap === 'function') {
    var oChange = W.changeMap;
    W.changeMap = function () {
      var from = mapState && mapState.current;
      try {
        var sel = document.getElementById('map-select'), tgt = sel && sel.value;
        if (on() && from && tgt !== from && (!tgt || sealedMap(tgt))) {   // 這個時代還沒有的地方（含 NPC 直接傳送）
          if (typeof syncMapSelectors === 'function') syncMapSelectors();
          sys('<span class="text-red-400">經典世界的這個時代還沒有那個地方。</span>');
          return false;
        }
      } catch (e) {}
      var r = oChange.apply(this, arguments);
      try {
        var p = P(), to = mapState && mapState.current;
        if (p && on() && to !== from) {
          if (to === 'zone_12') p._afkGd7 = true;
          if (to && String(to).indexOf('town_') === 0) {
            if (p._afkGd7) { p._afkGd7 = false; p._afkOrin = { scroll_weapon: 1, scroll_armor: 1 }; sys('<span class="text-yellow-300">從古魯丁地監 7 樓平安歸來——聽說古魯丁村莊來了一位叫「歐林」的商人。</span>'); }
          } else if (p._afkOrin) { p._afkOrin = null; sys('<span class="text-slate-400">你出發了，古魯丁村莊的歐林也不見了蹤影。</span>'); }
        }
      } catch (e) {}
      syncOrin(); syncAncient();
      return r;
    };
  }
  var renderOrin = function (div) {
    var p = P(), st = (p && p._afkOrin) || {};
    var row = function (id) {
      var d = DB.items[id] || {}, left = st[id] || 0, price = Math.max(1, Number(d.p) || 0);
      return '<div class="flex items-center justify-between gap-2"><span>' + (d.n || id) + '（剩 ' + left + ' 張・' + price.toLocaleString() + ' 金幣）</span><button type="button" class="btn" data-orin="' + id + '"' + (left > 0 ? '' : ' disabled') + '>購買</button></div>';
    };
    div.innerHTML = '<div class="text-sm space-y-2"><div class="text-slate-300">「別聲張，這兩張卷軸是我從 7 樓帶出來的。你一出發，我就得走了。」</div>' + Object.keys(SHOP).map(row).join('') + '</div>';
    div.onclick = function (e) {
      var b = e.target.closest('[data-orin]'); if (!b || b.disabled || !p || !p._afkOrin) return;
      var id = b.getAttribute('data-orin'), d = DB.items[id] || {}, price = Math.max(1, Number(d.p) || 0);
      if ((p._afkOrin[id] || 0) < 1) return;
      if ((p.gold || 0) < price) { sys('<span class="text-red-400">金幣不足。</span>'); return; }
      p.gold -= price; p._afkOrin[id]--; gainItem(id, 1, true);
      sys('<span class="text-amber-200">向歐林買了一張' + d.n + '。</span>');
      try { updateUI(); renderTabs(true); saveGame(); } catch (e2) {}
      renderOrin(div);
    };
  };
  if (typeof W.interactNPC === 'function') {
    var oNpc = W.interactNPC;
    W.interactNPC = function (npcId) {
      var r = oNpc.apply(this, arguments);
      try { var div = document.getElementById('interaction-content'); if (div && npcId === ORIN) renderOrin(div); if (div && npcId === 'npc_afk_trilogy') renderTrilogy(div); if (div && npcId === ANC) renderAncient(div);  } catch (e) {}
      return r;
    };
  }
  if (typeof W.loadGame === 'function') { var oLoad = W.loadGame; W.loadGame = function () { var r = oLoad.apply(this, arguments); try { if (pendingConvert) { var _tri = pendingConvert === 2; pendingConvert = false; convertToClassic(_tri); } syncProxy(); syncOrin(); syncAncient(); migrateAll(); sealAll(P()); } catch (e) {} return r; }; }

  // ── 四、只有黑暗妖精之前的版本：職業封印 ──
  var OPEN = { royal: 1, knight: 1, elf: 1, mage: 1 };
  var openCls = function (c) { return !!OPEN[c] || (c === 'dark' && trilogyUnlocked()); };
  var SEAL_ALL = ['dark', 'illusionist', 'Dknight', 'warrior'];
  var sealBtns = function () { return SEAL_ALL.filter(function (k) { return !(k === 'dark' && trilogyUnlocked()); }); };
  var classicChecked = function () { var el = document.getElementById('create-classic-toggle'); return !!(el && el.checked); };
  var paintSeal = function () {
    var c = classicChecked();
    SEAL_ALL.forEach(function (k) { var b = document.getElementById('btn-class-base-' + k); if (!b) return; if (sealBtns().indexOf(k) < 0) { b.style.opacity = ''; b.style.filter = ''; b.title = b.getAttribute('data-afk-title') || b.title; return; } b.style.opacity = c ? '.3' : ''; b.style.filter = c ? 'grayscale(1)' : ''; b.title = c ? '經典模式：黑暗妖精之後的職業尚未登場（封印）' : (b.getAttribute('data-afk-title') || b.title); });
  };
  try { SEAL_ALL.forEach(function (k) { var b = document.getElementById('btn-class-base-' + k); if (b) b.setAttribute('data-afk-title', b.title); }); } catch (e) {}
  document.addEventListener('change', function (e) { if (e.target && e.target.id === 'create-classic-toggle') { paintSeal(); if (classicChecked() && typeof curCreate !== 'undefined' && curCreate.cls && !openCls(curCreate.cls) && typeof selectClass === 'function') selectClass('m_royal'); } });
  if (typeof W.selectClassBase === 'function') {
    var oSel = W.selectClassBase;
    W.selectClassBase = function (base) { if (classicChecked() && sealBtns().indexOf(base) >= 0) { alert(trilogyUnlocked() ? '經典模式只有王族、騎士、妖精、法師、黑暗妖精。' : '經典模式一開始是序章，只有王族、騎士、妖精、法師。要有經典角色在席琳神殿進入黑妖三部曲，才能創黑暗妖精。'); return; } return oSel.apply(this, arguments); };
  }
  if (typeof W.startGame === 'function') {
    var oStart = W.startGame;
    W.startGame = function () { if (classicChecked() && typeof curCreate !== 'undefined' && curCreate.cls && !openCls(curCreate.cls)) { alert('經典模式目前的時代不能創這個職業。'); return; } var r = oStart.apply(this, arguments); try { syncProxy(); } catch (e) {} return r; };
  }
  if (typeof W.showCreation === 'function') { var oShow = W.showCreation; W.showCreation = function () { var r = oShow.apply(this, arguments); paintSeal(); return r; }; }


  // ── 五、開服夜爆機：經典角色第一次出門狩獵，伺服器直接爆掉 30 秒 ──
  var launchNight = function () {
    var p = P(); if (!p || p._afkLaunched) return;
    p._afkLaunched = true; net.dc = 300; net.crash = true;
    sys('<span class="text-red-300 font-bold">💥 開服當晚，伺服器爆了！</span>19 台伺服器、每台 4,000 人同時湧入——排隊重連 30 秒。');
  };

  // ── 六、無敵狗：一直下「停留」把寵物卡住，10 秒不會死（沒有寵物就換一位傭兵）──
  var rollDog = function (t) {
    var pets = [];
    try { if (typeof petsOutList === 'function') pets = petsOutList().filter(function (x) { return x && (x.hp || 0) > 0; }); } catch (e) {}
    if (pets.length) { var d = pets[Math.floor(Math.random() * pets.length)]; net.dogUid = 'pet:' + d.uid; net.dogUntil = t + NET.dur; sys('<span class="text-orange-300 font-bold">🐕 無敵狗！</span>你一直對 ' + (d.name || d.form) + ' 下「停留」，牠卡住了——10 秒內不會受傷。'); return; }
    var al = ((P() && P().allies) || []).filter(function (a) { return a && (a.curHp || 0) > 0; });
    if (al.length) { var a = al[Math.floor(Math.random() * al.length)]; net.dogUid = 'ally:' + (a._allyName || a.n || ''); net.dogUntil = t + NET.dur; sys('<span class="text-orange-300 font-bold">🐕 無敵狗！</span>' + (a._allyName || '傭兵') + ' 被你卡在原地——10 秒內不會受傷。'); }
  };
  var dogOn = function (key) { return bugsOn() && net.dogUid === key && tk() < net.dogUntil; };
  if (typeof W.petDevotionGuardOn === 'function') {
    var oGuard = W.petDevotionGuardOn;
    W.petDevotionGuardOn = function (pt) { if (pt && dogOn('pet:' + pt.uid)) return true; return oGuard.apply(this, arguments); };
  }
  var mobsIdle = function () { var t = tk(); return bugsOn() && hunting() && (t < net.shadowUntil || t < net.orinUntil); };
  var oTaken = W.__afkTaken;
  W.__afkTaken = function (ent, dmg) {
    var v = typeof oTaken === 'function' ? oTaken.apply(this, arguments) : dmg;
    try {
      if (on() && ent) {
        var p = P(), isAlly = ent !== p && !!ent._allyName;
        if ((ent === p || isAlly) && mobsIdle()) return 0;
        if (isAlly && dogOn('ally:' + ent._allyName)) return 0;
      }
    } catch (e) {}
    return v;
  };

  // ── 七、時代：序章（1998～2003）／黑妖三部曲（光與影＋天與地＋生與死，2003～2004 韓版）──
  // 每個角色自己的時代：一開始都是序章；在席琳神殿問「席琳的女祭司」要不要進入黑妖三部曲（單行道）。
  // 只要有一個經典角色進入過三部曲，帳號就能創黑暗妖精；黑暗妖精一出生就在三部曲。
  var TRI_KEY = 'afk_classic_trilogy';
  try { var _old = Number(localStorage.getItem('afk_classic_era')); if (_old >= 1) localStorage.setItem(TRI_KEY, '1'); localStorage.removeItem('afk_classic_era'); } catch (e) {}
  var trilogyUnlocked = function () { try { return localStorage.getItem(TRI_KEY) === '1'; } catch (e) { return false; } };
  var era = function (p) { p = p || P(); return (p && (p.cls === 'dark' || p._afkEra >= 1)) ? 1 : 0; };
  var setEra = function (n, p) { p = p || P(); if (!p) return; p._afkEra = n >= 1 ? 1 : 0; if (n >= 1) { try { localStorage.setItem(TRI_KEY, '1'); } catch (e) {} } };
  var CHAPTERS = [
    { n: '光與影（빛과 그림자）', kr: '2003-08-06', tw: '2003-11', d: '黑暗妖精登場；故鄉沉默洞穴；夢幻之島；傲慢之塔 11～50 樓；鋼爪爆擊、雙刀雙擊' },
    { n: '天與地（하늘과 땅）', kr: '2004-05-27', tw: '2004-07', d: '拉斯塔巴德從地道入侵古魯丁周邊；地下洞穴 1～3 樓；古代物品商人；傲慢之塔到 100 樓' },
    { n: '生與死（생과 사）', kr: '2004-12-16', tw: '2005-02', d: '人類反攻：拉斯塔巴德正門、歐姆的大洞穴、魔獸訓練場、黑魔法研究室、古代巨人之墓、魔獸君王之室；法師高階魔法開放' }
  ];
  var ERAS = [
    { key: 'part1', n: '序章', kr: '1998～2003', tw: '2000～2003', lvCap: 50, maps: [],
      d: '說話之島到亞丁的 12 個章節（傲慢之塔 1～10 樓）；王族、騎士、妖精、法師四個職業；256K 撥接的各種 BUG。' },
    { key: 'trilogy', n: '黑妖三部曲', kr: '2003～2004', tw: '2003-11～2005-02', lvCap: 80,
      maps: ['town_silent', 'silent_outer', 'dream_island', 'pride_11_20', 'pride_21_30', 'pride_31_40', 'pride_41_50',
        'rastabad_cave1', 'rastabad_cave2', 'rastabad_cave3', 'pride_51_60', 'pride_61_70', 'pride_71_80', 'pride_81_90', 'pride_91_100',
        'rastabad_gate', 'hidden_cave', 'rastabad_beast', 'dark_magic_lab', 'giant_tomb', 'king_baranka_room'],
      d: CHAPTERS.map(function (c) { return c.n + '：' + c.d; }).join('。') + '。撥接那一類 BUG 全部消失。' }
  ];
  var eraDef = function (n) { return ERAS[n == null ? era() : n] || { lvCap: 50, maps: [] }; };

  // 等級上限：序章 50；已經超過的舊角色維持現有等級（不倒扣）
  var oCap = W.__afkLvCap;
  W.__afkLvCap = function (p) {
    var base = typeof oCap === 'function' ? oCap(p) : 100;
    var cp = P();
    if (!(cp && cp.classicMode) || !p) return base;
    var cap = eraDef().lvCap || 50;
    if ((p.lv || 1) > cap && !(p._afkGrandLv >= p.lv)) p._afkGrandLv = p.lv;   // 補丁上線前就超過上限的角色：鎖在目前等級
    return Math.min(base, Math.max(cap, p._afkGrandLv || 0));
  };

  // 地圖：只開放當時已經存在的地方
  var PART1 = ('town_silver_knight silver_knight training town_elf zone_01 zone_15 zone_16 zone_17 town_talking talking_island_port talking_island zone_13 zone_14 ' +
    'town_gludio elf_forest town_gludin gludio zone_06 zone_07 zone_08 zone_09 zone_10 zone_11 zone_12 kent ' +
    'windwood desert zone_22 zone_23 zone_24 zone_25 zone_32 zone_33 town_heine heine mirror_forest zone_34 zone_35 zone_36 eva_kingdom fafurion_lair ' +
    'town_giran giran zone_18 zone_19 zone_20 zone_21 dragon_valley zone_26 zone_27 zone_28 zone_29 zone_30 zone_31 antaras_lair ' +
    'town_witon fire_dragon valakas_lair town_oren zone_02 zone_03 zone_04 zone_05 town_ivory_tower zone_37 zone_38 zone_39 zone_40 zone_41 crystal_cave1 crystal_cave2 crystal_cave3 ' +
    'town_aden twilight_mt town_pride pride_2_10 town_sherine').split(' ');   // 傲慢之塔 1～10 樓：韓版 2003 年初第 12 章「亞丁」、台版 2003/04「亞丁王國」就開了
  var allowedSet = function () { var o = {}; PART1.forEach(function (k) { o[k] = 1; }); if (era() >= 1) (eraDef(1).maps || []).forEach(function (k) { o[k] = 1; }); return o; };
  var regionKeys = null;
  var staticMaps = function () { if (regionKeys) return regionKeys; regionKeys = {}; try { MAP_REGIONS.forEach(function (r) { r.maps.forEach(function (m) { regionKeys[m.v] = 1; }); }); } catch (e) {} return regionKeys; };
  var sealedMap = function (v) { if (!on() || !v) return false; if (!staticMaps()[v]) return false; return !allowedSet()[v]; };   // 只管選單上的固定地圖；攻城動態地圖不受限
  if (typeof W.regionMapList === 'function') {
    var oRML = W.regionMapList;
    W.regionMapList = function () {
      var list = oRML.apply(this, arguments);
      if (!on()) return list;
      var cur = mapState && mapState.current;
      return list.filter(function (m) { return !sealedMap(m.v) || m.v === cur; }).map(function (m) { if (m.v === 'town_sherine' && m.classicHide) { m = Object.assign({}, m); delete m.classicHide; } return m; });
    };
  }
  if (typeof W.mapOptDisabled === 'function') {
    var oDis2 = W.mapOptDisabled;
    W.mapOptDisabled = function (m) {
      if (m && on()) {
        if (m.v === 'town_sherine') return false;   // 經典模式也能進席琳神殿（只有女祭司，選三部曲）
        if (sealedMap(m.v) && !(mapState && mapState.current === m.v)) return true;
      }
      return oDis2.apply(this, arguments);
    };
  }
  // 席琳神殿：經典模式只見「席琳的女祭司」（席琳與伊奧不出現）
  try {
    var ts = DB.towns.town_sherine;
    ts.npcs.forEach(function (n) { if (n.id !== 'npc_afk_trilogy') n.classicHide = true; });
    if (!ts.npcs.some(function (n) { return n.id === 'npc_afk_trilogy'; }))
      ts.npcs.push({ id: 'npc_afk_trilogy', n: '席琳的女祭司', title: '黑妖三部曲', type: 'craft', classicOnly: true, d: '來自未來時代、侍奉死亡女神 席琳的黑暗妖精祭司。她問：「要進入黑妖的三部曲嗎？」' });
    if (typeof NPC_SPR_FIXED !== 'undefined' && !NPC_SPR_FIXED.npc_afk_trilogy) NPC_SPR_FIXED.npc_afk_trilogy = NPC_SPR_FIXED.npc_sherine || '914';
  } catch (e) {}


  // 女祭司：要進入黑妖的三部曲嗎？（每個角色自己決定，進入後不能回到序章）
  var renderTrilogy = function (div) {
    var p = P(), cur = era(p);
    var chap = '<div class="text-xs space-y-1">' + CHAPTERS.map(function (c) { return '<div class="p-2 rounded border border-slate-600"><b>' + c.n + '</b><div class="text-slate-400">韓版 ' + c.kr + '・台版 ' + c.tw + '</div><div class="text-slate-300">' + c.d + '</div></div>'; }).join('') + '</div>';
    div.innerHTML = '<div class="text-sm space-y-2">' + (cur >= 1
      ? '<div class="text-amber-300">「你已經走在黑妖三部曲的時代裡了。」</div>' + chap
      : '<div class="text-slate-300">「要進入黑妖的三部曲嗎？光與影、天與地、生與死會一起到來——黑暗妖精、拉斯塔巴德、傲慢之塔到 100 樓、等級上限 80。<b class=\"text-red-300\">進去之後就回不到序章了。</b>」</div>' + chap +
        '<button type="button" class="btn w-full" data-tri="1">進入黑妖三部曲</button>') + '</div>';
    div.onclick = function (ev) {
      if (!ev.target.closest('[data-tri]') || era(p) >= 1) return;
      if (!confirm('要進入黑妖的三部曲嗎？\n進入後這個角色就回不到序章。')) return;
      setEra(1, p); regionKeys = null;
      net.dc = 0; net.crash = false; net.lagUntil = 0; net.shadowUntil = 0; net.orinUntil = 0; net.dogUntil = 0; banner(null);
      sys('<span class="text-violet-300 font-bold">🌘 你進入了黑妖三部曲的時代。</span>' + ERAS[1].d + '帳號從此可以創黑暗妖精。');
      try { syncAncient(); rebuildMapCategoryOptions(); setMapSelectors(mapState.current); calcStats(); saveGame(); } catch (e) {}
      renderTrilogy(div);
    };
  };

  // 天與地：拉斯塔巴德入侵古魯丁周邊（出怪 10% 換成拉斯塔巴德的部隊）
  if (typeof W.spawnMob === 'function') {
    var oSpawn2 = W.spawnMob;
    W.spawnMob = function (idx) {
      var r = oSpawn2.apply(this, arguments);
      try {
        if (on() && era() >= 1 && mapState.current === 'gludio' && Math.random() < 0.10) {
          var pool = (DB.maps.rastabad_cave1 || []).filter(function (id) { return DB.mobs[id] && !DB.mobs[id].boss; });
          var m0 = mapState.mobs[idx];
          if (pool.length && m0 && !m0.boss) {
            var m = mkMob(pool[Math.floor(Math.random() * pool.length)]); m._afkRasta = true; mapState.mobs[idx] = m;
            if (!S().ff) { sys('<span class="text-red-300">⚔️ 拉斯塔巴德的部隊從地道冒出來了：' + m.n + '</span>'); try { renderMobs(); } catch (e) {} }
          }
        }
      } catch (e) {}
      return r;
    };
  }

  // 天與地：古代物品商人（古魯丁、歐瑞、亞丁）：每天 3 把隨機武器，強化值 -2～+7
  var ANC = 'npc_afk_classic_ancient', ANC_TOWNS = ['town_gludin', 'town_oren', 'town_aden'];
  var ancOn = function () { return on() && era() >= 1; };
  var syncAncient = function () {
    ANC_TOWNS.forEach(function (tk2) {
      try {
        var town = DB.towns[tk2]; if (!town) return;
        var has = town.npcs.some(function (n) { return n.id === ANC; });
        if (ancOn() && !has) town.npcs.push({ id: ANC, n: '古代物品商人', title: '古代武器', type: 'craft', classicOnly: true, d: '從廢墟裡挖出古代武器的商人。每把的強化值都不一樣，從 -2 到 +7——買之前看清楚。' });
        if (!ancOn() && has) town.npcs = town.npcs.filter(function (n) { return n.id !== ANC; });
      } catch (e) {}
    });
  };
  try { if (typeof NPC_SPR_FIXED !== 'undefined' && !NPC_SPR_FIXED[ANC]) NPC_SPR_FIXED[ANC] = '1254'; } catch (e) {}
  var wpnPool = null;
  var ancPool = function () {
    if (wpnPool) return wpnPool;
    wpnPool = Object.keys(DB.items).filter(function (id) { var d = DB.items[id]; return d && d.type === 'wpn' && !d.relic && !d.unique && !d.noEnhance && !/^relic_|^afk_|_hidden/.test(id) && (d.p || 0) >= 500 && (d.p || 0) <= 300000; });
    return wpnPool;
  };
  var today = function () { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  var ancStock = function (town) {
    var p = P(); if (!p) return [];
    if (!p._afkAnc || p._afkAnc.day !== today()) p._afkAnc = { day: today(), stock: {} };
    if (!p._afkAnc.stock[town]) {
      var pool = ancPool(), st = [];
      for (var i = 0; i < 3 && pool.length; i++) {
        var id = pool[Math.floor(Math.random() * pool.length)], en = Math.floor(Math.random() * 10) - 2, d = DB.items[id];
        st.push({ id: id, en: en, price: Math.max(100, Math.floor((d.p || 1000) * (en > 0 ? 1 + en * 0.6 : 1))), sold: false });
      }
      p._afkAnc.stock[town] = st;
    }
    return p._afkAnc.stock[town];
  };
  var renderAncient = function (div) {
    var p = P(), town = mapState.current, st = ancStock(town);
    var nm2 = function (x) { var d = DB.items[x.id] || {}; return (x.en > 0 ? '+' + x.en + ' ' : (x.en < 0 ? x.en + ' ' : '')) + (d.n || x.id); };
    div.innerHTML = '<div class="text-sm space-y-2"><div class="text-slate-300">「都是從拉斯塔巴德的廢墟裡挖出來的。好壞看運氣，一天只有三把。」</div>' +
      st.map(function (x, i) { return '<div class="flex items-center justify-between gap-2"><span class="' + (x.en < 0 ? 'text-red-300' : (x.en >= 5 ? 'text-amber-300' : '')) + '">' + nm2(x) + '（' + x.price.toLocaleString() + ' 金幣）</span><button type="button" class="btn" data-anc="' + i + '"' + (x.sold ? ' disabled' : '') + '>' + (x.sold ? '已售出' : '購買') + '</button></div>'; }).join('') + '</div>';
    div.onclick = function (e) {
      var b = e.target.closest('[data-anc]'); if (!b || b.disabled) return;
      var x = st[Number(b.getAttribute('data-anc'))]; if (!x || x.sold) return;
      if ((p.gold || 0) < x.price) { sys('<span class="text-red-400">金幣不足。</span>'); return; }
      var had = {}; p.inv.forEach(function (i) { had[i.uid] = 1; });
      p.gold -= x.price; x.sold = true; gainItem(x.id, 1, true, true);
      var it = p.inv.find(function (i) { return i.id === x.id && !had[i.uid]; }); if (it) it.en = x.en;
      sys('<span class="text-amber-200">向古代物品商人買了 ' + nm2(x) + '。</span>');
      try { updateUI(); renderTabs(true); saveGame(); } catch (e2) {}
      renderAncient(div);
    };
  };


  // 光與影之後：鋼爪隨機爆擊、雙刀雙擊（天堂原本的設計，跟黑暗妖精一起登場）
  W.__afkClassicDE = function () { return on() && era() >= 1; };
  if (typeof W.filterClassicEffLabels === 'function') {
    var oEff = W.filterClassicEffLabels;
    W.filterClassicEffLabels = function (effArr) {
      var r = oEff.apply(this, arguments);
      try { if (W.__afkClassicDE() && Array.isArray(effArr)) effArr.forEach(function (e) { if (typeof e === 'string' && e.indexOf('雙刃') === 0 && r.indexOf(e) < 0) r.push(e); }); } catch (e2) {}
      return r;
    };
  }


  // ── 八、原版經驗、死亡與掉落（天堂原版／L1J 反推的官服數值；只對經典模式）──
  // 經驗值表：Lv1～48 用原版表（約 Lv⁴ 曲線＋45～48 級之牆），Lv49 起每級 36,065,092；65 起 ×2、70 ×4、75 ×8、79 ×16、80 起 ×32
  var EXP_ORIG = (typeof EXP_T !== 'undefined' && EXP_T.length >= 50) ? EXP_T.slice(0, 50) : null;
  var LV49 = 36065092;
  var expMul = function (lv) { return lv >= 80 ? 32 : lv >= 79 ? 16 : lv >= 75 ? 8 : lv >= 70 ? 4 : lv >= 65 ? 2 : 1; };
  var classicReq = function (lv) { if (lv >= 100) return Infinity; if (lv < 49) return EXP_ORIG[lv] || Infinity; return LV49 * expMul(lv); };
  var oReq = W.getExpReq;
  if (EXP_ORIG && typeof oReq === 'function') {
    W.getExpReq = function (lv) { return on() ? classicReq(lv) : oReq.apply(this, arguments); };
    if (typeof W.petExpReq === 'function') W.petExpReq = function (lv) { return Math.max(1, Math.floor(oReq(lv) / 10)); };   // 寵物照舊表
  }
  // 換表：保留當級進度百分比（玩家與傭兵各換一次）
  var migrateExp = function (x) {
    if (!x || x._afkExpOrig || !EXP_ORIG) return;
    var lv = x.lv || 1, a = oReq(lv), b = classicReq(lv);
    if (isFinite(a) && isFinite(b) && a > 0) x.exp = Math.min(b - 1, Math.floor((x.exp || 0) / a * b));
    x._afkExpOrig = 1;
  };
  var migrateAll = function () { var p = P(); if (!p || !p.classicMode) return; migrateExp(p); (p.allies || []).forEach(migrateExp); };

  // 組隊經驗：依等級²分配（每位隊員拿 自己Lv² ÷ 全隊Lv²總和），每多一位隊員 +4%，隊伍有王族再 +5.9%
  W.__afkExpShare = function (x) {
    var p = P(); if (!(p && p.classicMode) || !x) return 1;
    var mem = [p].concat(GiranPartyView.combatAllies(p).filter(function (a) { return a && !a._downed; }));
    if (mem.length <= 1) return 1;
    var sum = mem.reduce(function (s2, m) { var l = m.lv || 1; return s2 + l * l; }, 0), l2 = (x.lv || 1) * (x.lv || 1);
    return sum > 0 ? l2 / sum : 1;
  };
  // 小數累積（玩家 2026-11-01 06:06：Lv1 四人隊掛 12 小時，有人卡在 1～2 級）：原版依等級²分配，低等隊員每隻只分到 0.x 點，
  //   核心取整數後永遠是 0——先升級的人分得更多、落後的人一點都拿不到。改成把小數記在角色身上，累積滿 1 點就給（期望值跟原版一樣）。
  //   核心補丁：scripts/apply-core-patches.mjs patchClassicExpCarry。
  W.__afkExpCarry = function (x, raw) {
    raw = Number(raw) || 0; if (!(raw > 0)) return 0;
    if (!on() || !x) return Math.floor(raw);
    var t = raw + (Number(x._afkExpFrac) || 0), n = Math.floor(t);
    x._afkExpFrac = Math.round((t - n) * 1e6) / 1e6;
    return n;
  };
  if (typeof W.partyExpBonusPct === 'function') {
    var oPEB = W.partyExpBonusPct;
    W.partyExpBonusPct = function () {
      var p = P(); if (!(p && p.classicMode)) return oPEB.apply(this, arguments);
      var al = GiranPartyView.combatAllies(p).filter(function (a) { return a && !a._downed; });
      if (!al.length) return 0;
      return al.length * 4 + ((p.cls === 'royal' || al.some(function (a) { return a.cls === 'royal'; })) ? 5.9 : 0);
    };
  }
  // 掉寶、掉錢不再乘隊伍人數（原版沒有這種倍率）
  if (typeof W.partyRewardMult === 'function') { var oPRM = W.partyRewardMult; W.partyRewardMult = function () { return on() ? 1 : oPRM.apply(this, arguments); }; }
  // 金幣：一般怪 100% 掉；數量照原版同級範圍（下限 0.13L²＋1.16L、上限 0.20L²＋1.84L＋13）
  W.__afkGoldRate = function () { return on() ? 1 : 0.7; };
  if (typeof W.monsterGoldRange === 'function') {
    var oGold = W.monsterGoldRange;
    W.monsterGoldRange = function (mob) {
      if (!on() || !mob || (mob.boss && Number(mob.goldMin) > 0 && Number(mob.goldMax) >= Number(mob.goldMin))) return oGold.apply(this, arguments);
      var L = Math.max(1, Number(mob.lv) || 1), lo = Math.max(1, Math.round(0.13 * L * L + 1.16 * L)), hi = Math.max(lo, Math.round(0.20 * L * L + 1.84 * L + 13));
      if (mob.hard && !mob.boss) { lo = Math.round(lo * 1.25); hi = Math.round(hi * 1.25); }
      return { min: lo, max: hi };
    };
  }

  // 死亡：Lv10 以下不扣；11～44 扣 10%；45 9%、46 8%、47 7%、48 6%、49 起 5%（65 起依需求倍數折算）；會掉等級。夢幻之島不扣
  var deathPct = function (lv) { if (lv <= 10) return 0; if (lv <= 44) return 0.10; if (lv <= 48) return 0.10 - (lv - 44) * 0.01; return 0.05 / expMul(lv); };
  var noPenaltyMap = function () { try { return mapState.current === 'dream_island'; } catch (e) { return false; } };
  W.__afkClassicDeath = function (p) {
    if (!p || noPenaltyMap()) return 0;
    var lv0 = p.lv || 1, loss = Math.floor(classicReq(lv0) * deathPct(lv0)); if (!(loss > 0) || !isFinite(loss)) return 0;
    var before = p.exp || 0; p.exp = before - loss;
    var down = 0;
    while (p.exp < 0 && (p.lv || 1) > 1) {
      if (p.lv >= 50) p._afkBonusDebt = (p._afkBonusDebt || 0) + 1;   // 50 級以上掉一級：之後重新升回這一級不再給加點
      p.lv--; down++; p.exp += classicReq(p.lv);
    }
    if (p.exp < 0) p.exp = 0;
    if (down) {
      try { calcStats(); } catch (e) {}
      sys('<span class="text-red-400 font-bold">💀 經驗值不夠扣，你掉到了 Lv.' + p.lv + '！</span>');
    }
    return loss;
  };
  if (typeof W.checkLvUp === 'function') {
    var oLvUp = W.checkLvUp;
    W.checkLvUp = function () {
      var p = P(), lv0 = p && p.lv;
      var r = oLvUp.apply(this, arguments);
      try {
        if (p && p._afkBonusDebt > 0 && p.lv > lv0) {
          var gained = 0; for (var l = lv0 + 1; l <= p.lv; l++) if (l >= 50) gained++;
          var take = Math.min(p._afkBonusDebt, gained, p.bonus || 0);
          if (take > 0) { p.bonus -= take; p._afkBonusDebt -= take; }
        }
      } catch (e) {}
      return r;
    };
  }
  // 聖使阿卡塔買回經驗：原版神官價——Lv45 以下 Lv²×100、以上 Lv²×200，正義值 0 以上半價
  W.__afkBuybackCost = function (r) {
    var lv = (r && r.lv) || 1, p = P();
    if (!(p && p.classicMode)) return lv * lv * 1000;
    var c = lv * lv * (lv < 45 ? 100 : 200);
    if ((Number(p.alignmentValue) || 0) >= 0) c = Math.floor(c / 2);
    return Math.max(1, c);
  };
  // 死亡掉物品：依正義值（原版公式），每次死亡判定一次；越邪惡掉越多件，穿在身上的也會掉
  var dropRate = function (law) {   // 千分率
    var rate = Math.floor(((law + 32768) / 1000 - 65) * 4);
    if (rate >= 0) return 0;
    rate = -rate; if (law < 0) rate *= 2;
    return rate;
  };
  var dropCount = function (law) { var n = law <= -30000 ? 4 : law <= -20000 ? 3 : law <= -10000 ? 2 : 1; return 1 + Math.floor(Math.random() * n); };
  if (typeof W.pvpChaoticDeathItemLoss === 'function') {
    var oLoss = W.pvpChaoticDeathItemLoss;
    W.pvpChaoticDeathItemLoss = function () {
      var p = P();
      if (!(p && p.classicMode)) return oLoss.apply(this, arguments);
      try { if (typeof isSiegeArea === 'function' && isSiegeArea(mapState.current)) return; } catch (e) {}
      if (noPenaltyMap()) return;
      var law = Math.max(-32768, Math.min(32767, Math.round(Number(p.alignmentValue) || 0)));
      if (Math.floor(Math.random() * 1000) + 1 > dropRate(law)) return;
      var n = dropCount(law), keep = p.alignmentValue, R = Math.random;
      for (var i = 0; i < n; i++) {
        var first = true;
        Math.random = function () { if (first) { first = false; return 0; } return R(); };   // 借用原本的「掉一件並記錄」流程
        p.alignmentValue = -20000;
        try { oLoss.apply(this, arguments); } catch (e) {} finally { Math.random = R; p.alignmentValue = keep; }
      }
    };
  }


  // ── 九、一般角色轉經典（不可逆）：選角畫面勾「轉為經典模式」再按進入遊戲，確認兩次 ──
  // 轉換：等級壓到這個時代的上限（序章 50、三部曲 80）、經驗歸零；六大屬性全部 18；
  //       可分配點數＝等級 − 50；萬能藥歸零重喝；轉生、精通、傭兵、血盟、席琳的世界都不跟過去。裝備、背包保留。
  var convertToClassic = function (toTrilogy) {
    var p = P(); if (!p || p.classicMode) return false;
    p._afkEra = (toTrilogy && trilogyUnlocked()) ? 1 : 0;
    (p.allies || []).forEach(function (a) { try { snapshotMercPrefs(a); var m = _settleAllyExp(a, 'dismiss'); if (m) sys(m); } catch (e) {} });
    p.allies = [];
    try { syncMercenaryEmploymentRegistry(true); } catch (e) {}
    p._afkPreClassic = { at: Date.now(), lv: p.lv, rebirth: p.rebirth || 0, base: p.base, alloc: p.alloc, panacea: p.panacea, panaceaUsed: p.panaceaUsed || 0, mastery: p.mastery || null };
    p.sherineWorld = false; p.sherineMad = false; p.sherineDream = false;
    p.bloodPledge = null;
    p.classicMode = true; syncProxy();
    p.rebirth = 0; delete p._afkGrandLv;
    p.mastery = null; p.masteryQuest = null;
    var cap = eraDef().lvCap || 50;
    p.lv = Math.max(1, Math.min(p.lv || 1, cap)); p.exp = 0; p._afkExpOrig = 1;
    p.base = { str: 18, dex: 18, con: 18, int: 18, wis: 18, cha: 18 };
    p.alloc = { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 };
    var back = panaceaBack(p);
    p.panacea = { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 }; p.panaceaUsed = 0;
    p.bonus = Math.max(0, p.lv - 50);
    p.rebirthHpKeep = 0; p.rebirthMpKeep = 0; p._afkPanaceaBack = 1; p._afkClassicMig = CLASSIC_MIG;
    p._afkBonusDebt = 0;
    try { sealAll(p); } catch (e) {}
    try { if (typeof clanSyncCurrentPlayer === 'function') clanSyncCurrentPlayer(); } catch (e) {}
    try { calcStats(); p.hp = p.mhp; p.mp = p.mmp; } catch (e) {}
    if (back) sys('<span class="text-violet-300">喝過的萬能藥 ' + back + ' 瓶已退回背包，可以重新喝（經典模式最多 5 瓶）。</span>');
    sys('<span class="text-violet-300 font-bold">🕰️ 你回到了天堂最初的時代：Lv.' + p.lv + '、六大屬性全部 18，還有 ' + p.bonus + ' 點可以分配。這個角色從此是經典模式，永遠不能轉回來。</span>');
    try { saveGame(); } catch (e) {}
    return true;
  };
  // 選角畫面：勾選框
  var CONV_ID = 'afk-classic-convert';
  var selSlotPlayer = function () { try { return typeof _roleReadSavePlayer === 'function' && typeof _loadSelectedSlot !== 'undefined' ? _roleReadSavePlayer(_loadSelectedSlot) : null; } catch (e) { return null; } };
  var paintConv = function () {
    var panel = document.getElementById('load-action-panel'); if (!panel) return;
    var box = document.getElementById(CONV_ID + '-wrap');
    if (!box) {
      box = document.createElement('label'); box.id = CONV_ID + '-wrap';
      box.style.cssText = 'display:flex;align-items:center;gap:6px;font-size:13px;color:#fca5a5;cursor:pointer;padding:4px 2px';
      box.innerHTML = '<input type="checkbox" id="' + CONV_ID + '"> 轉為經典模式進入（不可逆）';
      var enter = document.getElementById('load-btn-enter');
      panel.insertBefore(box, enter || panel.firstChild);
    }
    var sp = selSlotPlayer(), show = !!(sp && !sp.classicMode);
    box.style.display = show ? 'flex' : 'none';
    if (!show) { var cb = document.getElementById(CONV_ID); if (cb) cb.checked = false; }
  };
  // 2026-11-28 Ping：一般角色不能轉經典，經典只能建角時選；選角畫面的「轉為經典模式」拿掉。
  var pendingConvert = false;

  // ── 十一、聖使阿卡塔贖回裝備：經典模式一次一件，冷卻現實時間 12 小時 ──
  var REDEEM_CD = 12 * 3600 * 1000;
  var redeemLeft = function () { var p = P(); return p && p.classicMode ? Math.max(0, (p._afkRedeemAt || 0) + REDEEM_CD - Date.now()) : 0; };
  var fmtLeft = function (ms) { var m = Math.ceil(ms / 60000); return Math.floor(m / 60) + ' 小時 ' + (m % 60) + ' 分'; };
  if (typeof W.arkataRedeemItem === 'function') {
    var oRedeem = W.arkataRedeemItem;
    W.arkataRedeemItem = function () {
      var p = P(), left = redeemLeft();
      if (left > 0) { sys('<span class="text-red-400">聖使阿卡塔還在恢復聖力：' + fmtLeft(left) + '後才能再贖回一件。</span>'); return; }
      var n0 = (p && Array.isArray(p.pvpLostItems)) ? p.pvpLostItems.length : 0;
      var r = oRedeem.apply(this, arguments);
      try { if (p && p.classicMode && Array.isArray(p.pvpLostItems) && p.pvpLostItems.length < n0 && (p.inv || []).length) { p._afkRedeemAt = Date.now(); saveGame(); var h = document.getElementById('interaction-content'); if (h) renderArkataBuyback(h); } } catch (e) {}
      return r;
    };
  }
  if (typeof W.renderArkataBuyback === 'function') {
    var oRAB = W.renderArkataBuyback;
    W.renderArkataBuyback = function (el) {
      var r = oRAB.apply(this, arguments);
      try { var p = P(); if (el && p && p.classicMode) { var d = document.createElement('div'); d.className = 'text-xs mt-2 ' + (redeemLeft() > 0 ? 'text-red-300' : 'text-emerald-300'); d.textContent = redeemLeft() > 0 ? '經典模式：裝備贖回冷卻中（還要 ' + fmtLeft(redeemLeft()) + '）。每次只能贖回一件，冷卻 12 小時。' : '經典模式：裝備贖回每次只能一件，贖回後冷卻現實時間 12 小時。'; el.appendChild(d); } } catch (e) {}
      return r;
    };
  }


  // ── 十二、經典模式＝很正常的天堂：魔改部分全部封印 ──
  var CORE = W.__afkClassicCore || {};
  var HP_CONVERTED = 0.15;
  // 能力值：角色本身＝基礎＋配點＋萬能藥（最多 5 瓶），單項最高 35；其他直接加能力值的效果全部封印
  var STAT_KEYS = ['str', 'dex', 'con', 'int', 'wis', 'cha'], STAT_MAX = 35, ELIXIR_MAX = 5;
  var shrink = function (parts, allowed) {   // 按比例縮到總和 ≤ allowed（最大餘數法）
    var tot = 0; STAT_KEYS.forEach(function (k) { tot += parts[k]; });
    if (tot <= allowed) return parts;
    var out = {}, rem = [], used = 0;
    STAT_KEYS.forEach(function (k) { var v = parts[k] * allowed / tot; out[k] = Math.floor(v); used += out[k]; rem.push([v - out[k], k]); });
    rem.sort(function (x, y) { return y[0] - x[0]; });
    for (var i = 0; used < allowed && i < rem.length; i++, used++) out[rem[i][1]]++;
    return out;
  };
  var ownStats = function (p) {
    var b = p.base || {}, a = p.alloc || {}, pn = p.panacea || {}, elix = {};
    STAT_KEYS.forEach(function (k) { elix[k] = Math.max(0, Number(pn[k]) || 0); });
    elix = shrink(elix, ELIXIR_MAX);
    var out = {}; STAT_KEYS.forEach(function (k) { out[k] = Math.max(1, Math.min(STAT_MAX, (Number(b[k]) || 0) + (Number(a[k]) || 0) + elix[k])); });
    return out;
  };
  W.__afkOwnStats = function (p, d) {
    if (!(p && p.classicMode) || p !== P()) return;
    var o = ownStats(p); STAT_KEYS.forEach(function (k) { d[k] = o[k]; });
  };
  if (typeof W.__afkAttrBoost === 'function') {
    var oBoost = W.__afkAttrBoost;
    W.__afkAttrBoost = function (p) { if (p && p.classicMode && p === P()) return; return oBoost.apply(this, arguments); };
  }
  var oAllocCap = W.__afkAllocCap;
  W.__afkAllocCap = function () { if (on()) return STAT_MAX; return typeof oAllocCap === 'function' ? oAllocCap.apply(this, arguments) : 60; };
  // 萬能藥：經典模式最多 5 瓶、單項 35 以上不能喝（一次只喝一瓶）
  var elixirBlocked = function (d) {
    var p = P(); if (!(p && p.classicMode) || !d || d.eff !== 'panacea') return false;
    if ((p.panaceaUsed || 0) >= ELIXIR_MAX) { sys('<span class="text-red-400">經典模式萬能藥每個角色最多只能喝 5 瓶。</span>'); return true; }
    try { if (naturalStat(d.pstat) >= STAT_MAX) { sys('<span class="text-red-400">這項能力值已經 35，萬能藥沒有效果。</span>'); return true; } } catch (e) {}
    return false;
  };
  var defOfUid = function (u) { var p = P(), it = p && (p.inv || []).find(function (i) { return i.uid === u; }); return it ? DB.items[it.id] : null; };
  if (typeof W.useItem === 'function') { var oUse2 = W.useItem; W.useItem = function (u) { if (elixirBlocked(defOfUid(u))) return; return oUse2.apply(this, arguments); }; }
  if (typeof W.batchUseItem === 'function') {
    var oBatch = W.batchUseItem;
    W.batchUseItem = function (u) { var d = defOfUid(u); if (on() && d && d.eff === 'panacea') { if (!elixirBlocked(d)) W.useItem(u); return; } return oBatch.apply(this, arguments); };
  }

  // 裝備：只剩武器大小傷害、防具 AC、強化值（強化給的傷害／AC／魔防照算）；其他屬性、特效、詞條、套裝全部封印
  var KEEP = {};
  ('n type p gachaWeight req d safe slot ac c img ttmiSourceId ttmiWeight noEnhance dmgS dmgL spd relic w2h legend ranged isBow isWand isArrow isThrowing oneHand maxEn ' +
   'noSell noJunk noTrade unique reqAvatar strictAvatar ttmiMinLevel ttmiMaxLevel classicOk animFam _spdFam remains mrPerEn dollTier ttmiTags batchUse noConsume').split(' ').forEach(function (k) { KEEP[k] = 1; });
  var isEquipDef = function (d) { return !!(d && typeof d === 'object' && (d.type === 'wpn' || d.slot)); };
  var sealCache = {};
  // 遺物、傳說裝備（非原版）：武器大小傷 ×0.5；命中、傷害等面板數值 ×0.3；AC（含強化）×0.3 在能力值計算時處理
  var SPECIAL_STATS = ['meleeDmg', 'meleeHit', 'rangedDmg', 'rangedHit', 'dmgBonus', 'hit', 'extraDmg', 'extraHit', 'mdmg', 'magicHit', 'er', 'dr'];
  var isSpecial = function (d) { return !!(d && (d.relic || d.legend)); };
  var stripDef = function (id, d) {
    var c = sealCache[id]; if (c && c.__src === d) return c;
    c = {}; for (var k in KEEP) if (k in d) c[k] = d[k];
    if (isSpecial(d)) {
      if (c.dmgS) c.dmgS = Math.max(1, Math.floor(c.dmgS * 0.5)); if (c.dmgL) c.dmgL = Math.max(1, Math.floor(c.dmgL * 0.5));
      SPECIAL_STATS.forEach(function (f) { if (typeof d[f] === 'number' && d[f]) c[f] = Math.trunc(d[f] * 0.3); });
    }
    Object.defineProperty(c, '__src', { value: d }); Object.defineProperty(c, '__sealed', { value: true });
    sealCache[id] = c; return c;
  };
  // 代理只在「目前角色是經典模式」時掛上（一般角色讀 DB.items 零負擔）；換角色時切換
  var RAW = DB.items, PROXY = null;
  try {
    PROXY = new Proxy(RAW, { get: function (t, k) {
      var v = t[k];
      if (k === '__afkSealProxy') return true;
      if (typeof k !== 'string' || !isEquipDef(v)) return v;
      return stripDef(k, v);
    } });
  } catch (e) { console.warn('[AFK-classic] 裝備封印代理失敗', e); }
  var syncProxy = function () { var p = P(); var want = !!(p && p.classicMode && PROXY); if (want && DB.items !== PROXY) { sealCache = {}; DB.items = PROXY; } else if (!want && DB.items !== RAW) DB.items = RAW; };
  // 物品身上的祝福、遠古、屬性、套裝、願望等附加值：搬進 _afkSeal（封印，不刪）
  var SEAL_FIELDS = ['bless', 'anc', 'attr', 'attrMagic', 'attrMagicStar', 'seteff', 'gw', 'affixes'];
  var sealItem = function (it) {
    if (!it || !it.id) return;
    var d = RAW && RAW[it.id]; if (!isEquipDef(d)) return;
    SEAL_FIELDS.forEach(function (f) { if (it[f]) { it._afkSeal = it._afkSeal || {}; it._afkSeal[f] = it[f]; it[f] = (f === 'bless' ? false : (f === 'attr' ? false : null)); } });
  };
  var sealAll = function (p) {
    if (!(p && p.classicMode)) return;
    if (p.eq) Object.keys(p.eq).forEach(function (k) { sealItem(p.eq[k]); });
    (p.inv || []).forEach(sealItem);
  };
  // 能力值計算：經典角色只走原版計算（外掛疊上去的加成：卡冊、遺物、套裝、轉生、抗性……全部不算）
  if (typeof W.recomputeStats === 'function') {
    var oRecalc = W.recomputeStats;
    W.recomputeStats = function () {
      var p = P();
      if (p && p.classicMode && typeof CORE.recomputeStats === 'function') {
        try { if (p.eq) Object.keys(p.eq).forEach(function (k) { sealItem(p.eq[k]); }); } catch (e) {}
        var self = this, args = arguments;
        // 遺物／傳說裝備的 AC（含強化）只算 3 成：先算一次「拿掉這些裝備」的 AC，再算完整的，差額 ×0.3
        var spSlots = p.eq ? Object.keys(p.eq).filter(function (k) { var it = p.eq[k]; return it && isSpecial(RAW[it.id]); }) : [];
        var acBase = null;
        if (spSlots.length) {
          var keep = {}; spSlots.forEach(function (k) { keep[k] = p.eq[k]; p.eq[k] = null; });
          try { CORE.recomputeStats.apply(self, args); acBase = p.d.ac; } catch (e) {} finally { spSlots.forEach(function (k) { p.eq[k] = keep[k]; }); }
        }
        var r = CORE.recomputeStats.apply(self, args);
        try {
          if (acBase != null) p.d.ac = Math.round(acBase + (p.d.ac - acBase) * 0.3);
          if (p._afkPreClassic && !(p._afkClassicMig >= 1)) { p.mhp = Math.max(1, Math.floor(p.mhp * HP_CONVERTED)); if (p.hp > p.mhp) p.hp = p.mhp; }   // 一般模式轉來的角色：HP ×0.15
        } catch (e) {}
        return r;
      }
      return oRecalc.apply(this, arguments);
    };
  }
  // 變身：只用原版變身表（最高 Lv80）；變身卡指定、套裝變身都不算
  if (typeof W.__afkPolyOverride === 'function') {
    var oPoly = W.__afkPolyOverride;
    W.__afkPolyOverride = function (p) { if (p && p.classicMode) return false; return oPoly.apply(this, arguments); };
  }
  // 外掛加的 NPC：經典模式一律灰掉、不能用
  var OWN_NPC = { npc_afk_trilogy: 1, npc_afk_classic_orin: 1, npc_afk_classic_ancient: 1 };
  var BASIC_NPC = /^(npc_wh_|npc_ally_|npc_esti$|npc_tros$)/;   // 城堡的倉庫、傭兵、血盟（攻城、亞丁城照常）
  var modNpc = function (id) { return !!(CORE.npcIds && id && !CORE.npcIds[id] && !OWN_NPC[id] && !BASIC_NPC.test(id)); };
  if (typeof W.interactNPC === 'function') {
    var oNpc2 = W.interactNPC;
    W.interactNPC = function (npcId) {
      if (on() && modNpc(npcId)) { sys('<span class="text-slate-400">經典模式沒有這個功能（已封印）。</span>'); return; }
      return oNpc2.apply(this, arguments);
    };
  }
  if (typeof W.renderTownNPCMap === 'function') {
    var oTown = W.renderTownNPCMap;
    W.renderTownNPCMap = function (townId) {
      var r = oTown.apply(this, arguments);
      try {
        if (on()) {
          var names = {}; ((DB.towns[townId] && DB.towns[townId].npcs) || []).forEach(function (n) { if (modNpc(n.id)) names[n.n + '|' + n.title] = 1; });
          document.querySelectorAll('#town-npc-map .town-npc').forEach(function (el) {
            var nm = el.querySelector('.tn-name'), tt = el.querySelector('.tn-title');
            if (nm && names[nm.textContent + '|' + (tt ? tt.textContent : '')]) { el.style.filter = 'grayscale(1)'; el.style.opacity = '.45'; el.title = '經典模式沒有這個功能（已封印）'; if (tt) tt.textContent = '已封印'; }
          });
        }
      } catch (e) {}
      return r;
    };
  }


  // 經典模式：畫面上最多 3 隻怪（後排兩格不開）
  if (typeof W.backSlotsActive === 'function') { var oBack = W.backSlotsActive; W.backSlotsActive = function () { return on() ? false : oBack.apply(this, arguments); }; }


  // ── 十三、法術依黑橘當年鎖住：生與死（2005/02）才開放的法師高階魔法；騎士技能（2005/08 以後才有）整個時代都沒有 ──
  var LIFE_SPELLS = ['sk_berserk', 'sk_holy_dash', 'sk_fire_prison', 'sk_thunder_storm', 'sk_sleep_mist', 'sk_holy_barrier', 'sk_abs_barrier', 'sk_soul_up', 'sk_blizzard_storm'];
  var knightOnly = function (sk) { return !!(sk && sk.reqK && !sk.reqM && !sk.reqE && !sk.reqRoy && !sk.reqD && !sk.reqI && !sk.reqDk && !sk.reqW); };
  var skillLocked = function (id) {
    if (!on() || !id) return false;
    var sk = DB.skills[id]; if (!sk) return false;
    if (era() < 1 && LIFE_SPELLS.indexOf(id) >= 0) return true;
    return knightOnly(sk);
  };
  var skIdOf = function (sk) { if (!sk) return null; if (typeof sk === 'string') return sk; for (var k in DB.skills) if (DB.skills[k] === sk) return k; return null; };
  var lockMsg = function (id) { var sk = DB.skills[id] || {}; return '<span class="text-slate-400">經典模式這個時代還沒有「' + (sk.n || id) + '」。</span>'; };
  if (typeof W.castSkill === 'function') {
    var oCast3 = W.castSkill;
    W.castSkill = function (skId) { if (skillLocked(skId)) return false; return oCast3.apply(this, arguments); };
  }
  ['allyCastMagic', 'allyCastNonDamage', 'allyCastPhysicalSkill', 'allyCastCrush', 'allyCastFixedStatus', 'allyCastSlaughter', 'allyCastMpDmg', 'allyCastConvert'].forEach(function (fn) {
    var o = W[fn]; if (typeof o !== 'function') return;
    W[fn] = function (ally, sk) { if (on() && skillLocked(skIdOf(sk))) return false; return o.apply(this, arguments); };
  });
  if (typeof W.allySkillElementOk === 'function') {
    var oElOk = W.allySkillElementOk;
    W.allySkillElementOk = function (ally, sid) { if (skillLocked(sid)) return false; return oElOk.apply(this, arguments); };
  }
  if (typeof W.useItem === 'function') {
    var oUse3 = W.useItem;
    W.useItem = function (u) { var d = defOfUid(u); if (d && d.type === 'skillbk' && skillLocked(d.sk)) { sys(lockMsg(d.sk)); return; } return oUse3.apply(this, arguments); };
  }

  // ── 十四、物品依時代：經典模式打怪不會掉當年還沒有的東西 ──
  // 遺物、傳說、遠方（ttmi）物品、魔法娃娃、席琳遺骸、外掛新增物品；黑暗妖精的鋼爪、雙刀、十字弓要「光與影」以後才掉
  var itemOutOfEra = function (id) {
    var d = RAW && RAW[id]; if (!d) return false;
    if (d.relic || d.legend || d.ttmiSourceId || d.doll || d.dollTier || /^(relic_|ttmi_|afk_|doll_|rem_)/.test(id) || /~/.test(id)) return true;
    if (/魔法娃娃|龍之鑽石|屬性.*卷軸|席琳/.test(d.n || '')) return true;
    if (era() < 1) { try { var tg = getWeaponTags(id) || []; if (tg.indexOf('鋼爪') >= 0 || tg.indexOf('雙刀') >= 0 || tg.indexOf('十字弓') >= 0) return true; } catch (e) {} if (/黑暗精靈水晶|黑魔石/.test(d.n || '')) return true; }
    return false;
  };
  var inKill = 0;
  if (typeof W.killMob === 'function') {
    var oKill4 = W.killMob;
    W.killMob = function () { inKill++; try { return oKill4.apply(this, arguments); } finally { inKill--; } };
  }
  if (typeof W.gainItem === 'function') {
    var oGain = W.gainItem;
    W.gainItem = function (id) { if (inKill > 0 && on() && itemOutOfEra(id)) return null; return oGain.apply(this, arguments); };
  }


  // ── 十五、商店依時代：當年還沒有的東西不賣（遺物、魔法娃娃、遠方物品、鎖住的技能書；序章不賣黑妖武器）──
  var shopBlocked = function (id) {
    if (!on()) return false;
    var d = RAW && RAW[id]; if (!d) return false;
    if (itemOutOfEra(id)) return true;
    if (d.type === 'skillbk' && d.sk && skillLocked(d.sk)) return true;
    return false;
  };
  if (typeof W.getShopItemsForNpc === 'function') {
    var oShop = W.getShopItemsForNpc;
    W.getShopItemsForNpc = function () { var list = oShop.apply(this, arguments); return on() ? list.filter(function (id) { return !shopBlocked(id); }) : list; };
  }
  if (typeof W.buyItem === 'function') {
    var oBuy = W.buyItem;
    W.buyItem = function (id) { if (shopBlocked(id)) { sys('<span class="text-slate-400">經典模式這個時代還沒有這樣東西。</span>'); return; } return oBuy.apply(this, arguments); };
  }

  // ── 給小百科／掉落查詢用（不看目前角色，回答「經典模式的哪個時代」）（玩家 2026-10-28）──
  //   mapEra(v)：0＝序章起、1＝黑妖三部曲才開放、-1＝經典模式進不去、null＝不受時代限制（攻城等動態地圖）
  //   itemEra(id)：0＝經典照常會掉、1＝黑妖三部曲才會掉（黑妖武器、黑暗精靈水晶、黑魔石）、-1＝經典不會掉（遺物、魔法娃娃、新增物品…）
  var mapEra = function (v) {
    if (!v) return null;
    if (PART1.indexOf(v) >= 0) return 0;
    if ((ERAS[1].maps || []).indexOf(v) >= 0) return 1;
    return staticMaps()[v] ? -1 : null;
  };
  var itemEra = function (id) {
    var d = RAW && RAW[id]; if (!d) return -1;
    if (d.card || d.cardTier || /card/.test(String(d.eff || ''))) return -1;   // 經典模式不掉卡片（玩家 2026-10-28）
    if (d.relic || d.legend || d.ttmiSourceId || d.doll || d.dollTier || /^(relic_|ttmi_|afk_|doll_|rem_)/.test(id) || /~/.test(id)) return -1;
    if (/魔法娃娃|龍之鑽石|屬性.*卷軸|席琳/.test(d.n || '')) return -1;
    try { var tg = getWeaponTags(id) || []; if (tg.indexOf('鋼爪') >= 0 || tg.indexOf('雙刀') >= 0 || tg.indexOf('十字弓') >= 0) return 1; } catch (e) {}
    if (/黑暗精靈水晶|黑魔石/.test(d.n || '')) return 1;
    return 0;
  };
  var ERA_TXT = { '0': '序章起', '1': '黑妖三部曲起', '-1': '經典沒有' };
  W.AFK_CLASSIC = { mapEra: mapEra, itemEra: itemEra, eraText: function (n) { return ERA_TXT[String(n)] || ''; }, shopBlocked: shopBlocked, trilogyUnlocked: trilogyUnlocked, CHAPTERS: CHAPTERS, skillLocked: skillLocked, itemOutOfEra: itemOutOfEra, ownStats: ownStats, convertToClassic: convertToClassic, redeemLeft: redeemLeft, classicReq: classicReq, deathPct: deathPct, dropRate: dropRate, migrateAll: migrateAll, rollDog: rollDog, era: era, setEra: setEra, ERAS: ERAS, part1: PART1, sealedMap: sealedMap, openCls: openCls, ancStock: ancStock, syncAncient: syncAncient, net: net, NET: NET, lagging: lagging, bugged: bugged, floors: FLOORS, stairs: STAIRS, orin: ORIN, syncOrin: syncOrin, open: OPEN, rollNet: rollNet, goFloor: goFloor };

  // ── 十六、（Ping 11-28 18:03）一般模式轉來的經典角色：轉生紀錄全部消除 ──
  //   等級＝這個時代的最高等級（序章 50／三部曲 80）、經驗歸零；六大屬性回到 18、配點全部退回重新分配（可分配＝等級−50）；
  //   喝過的萬能藥全部退回背包；精通、轉生保留的 HP／MP 都不算，HP／MP 照經典的算法重算。每個角色只做一次。
  var CLASSIC_MIG = 1;
  var NUM = function (x) { return Number(x) || 0; };
  function panaceaBack(p, extra) {
    var n = 0;
    STAT_KEYS.forEach(function (k) {
      var c = Math.max(0, Math.floor(NUM(p.panacea && p.panacea[k]) + NUM(extra && extra[k])));
      if (c > 0 && typeof gainItem === 'function' && RAW && RAW['panacea_' + k]) { try { gainItem('panacea_' + k, c, true, false); n += c; } catch (e) {} }
    });
    return n;
  }
  var migrate = function () {
    var p = P(); if (!p || !p.classicMode || p._afkClassicMig >= CLASSIC_MIG || !state.running) return;
    var conv = !!(p._afkPreClassic || NUM(p.rebirth) > 0 || p._afkGrandLv);
    if (!conv) { p._afkClassicMig = CLASSIC_MIG; return; }
    var pre = p._afkPreClassic || {}, cap = eraDef(era(p)).lvCap || 50;
    var back = panaceaBack(p, p._afkPanaceaBack ? null : pre.panacea);
    p.rebirth = 0; delete p._afkGrandLv; p.rebirthHpKeep = 0; p.rebirthMpKeep = 0;
    p.mastery = null; p.masteryQuest = null;
    p.lv = cap; p.exp = 0;
    p.base = { str: 18, dex: 18, con: 18, int: 18, wis: 18, cha: 18 };
    p.alloc = { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 };
    p.panacea = { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 }; p.panaceaUsed = 0;
    p.bonus = Math.max(0, cap - 50); p._afkBonusDebt = 0;
    p._afkPanaceaBack = 1; p._afkClassicMig = CLASSIC_MIG;
    try { calcStats(); p.hp = p.mhp; p.mp = p.mmp; updateUI(); } catch (e) {}
    sys('<span class="text-violet-300 font-bold">🕰️ 經典模式整理：轉生紀錄已消除，等級 ' + cap + '，六大屬性回到 18，' + p.bonus + ' 點可以重新分配' + (back ? '；喝過的萬能藥 ' + back + ' 瓶已退回背包' : '') + '。HP／MP 照經典的算法重算。</span>');
    try { saveGame(); } catch (e) {}
  };
  setInterval(function () { try { migrate(); } catch (e) {} }, 2000);
  // 精通：經典角色只算自己學的那一個（轉生送的四種精通不算）
  if (typeof W._afkM === 'function') {
    var oM = W._afkM;
    W._afkM = function (p, id) { if (p && p.classicMode) return p.mastery === id; return oM.apply(this, arguments); };
    try { (0, eval)('_afkM = window._afkM'); } catch (e) {}
  }
  // 上限加成（轉生保留 HP／MP、各種外掛的 HP／MP 加成）：經典角色一律不算
  if (typeof W.__afkMaxAdd === 'function') {
    var oMax = W.__afkMaxAdd, adds = oMax.add;
    W.__afkMaxAdd = function (p) { if (p && p.classicMode) return; return oMax.apply(this, arguments); };
    W.__afkMaxAdd.add = adds;
  }
  // 總閘：移到 afk-toggles（經典模式開機分流，2026-11-28），這裡不再重複包 enabled。
  console.log('[AFK-classic] 已啟用：經典模式補正（256K 撥接、不死系頭目、古魯丁地監攀爬、歐林、職業封印）');
})();

}catch(e){try{console.error("[pack] afk-classic.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-hotbar.js */
/* ============================================================================
 * afk-hotbar.js — 道具熱鍵列 F5～F12（玩家 2026-10-27 指定）
 *
 * ‧左欄最底下一塊天堂風格的熱鍵面板：兩組四格，左右滑動，F5～F12
 * ‧任何背包裡的東西都能放：藥水、勇水、綠水、變形卷軸、卷軸、裝備……（每格記物品 id，疊放的數量會跟著顯示）
 * ‧點空格＝選要放什麼；點已放的格子＝使用（裝備類＝穿上／卸下切換）；右鍵或長按＝重新選擇；🔒 鎖住時不能改
 * ‧鍵盤 F5～F12 同樣觸發（打字中、按住 Ctrl／Alt 時不攔，瀏覽器的 Ctrl+F5 照常）
 * ‧每個角色各自記住（player._afkHotbar）
 * ‧魔法也能放（玩家 2026-10-30 22:21）：格子記 'sk:<技能 id>'，按下去＝施放（手動技能走 manualCast，其他走 castSkill，MP、冷卻照原本）
 * ‧自動施法（玩家 2026-11-01 15:18 定案；外掛開關 hotcast，預設開）：
 *     攻擊類魔法（技能類型 atk）的格子可以勾「自動」，並選條件（一律／2 隻以上／只對頭目）。
 *     共用施法間隔：熱鍵自動格與技能設定的「攻擊技能」走同一條施法間隔（職業／變身決定），間隔到了只放一個。
 *     順序（玩家 2026-11-01 17:05）：排隊中的 →「攻擊技能」→ F5 → F6 → F7 → F8，放第一個「現在可以放」的。
 *     法系輸出（攻擊類而且是魔法傷害）放出去後自己有 1.5 秒冷卻，冷卻中跳過換下一個；攻擊技能也算（有勾自動格時才排輪替）。
 *       範圍魔法（打全體）是 3 秒，而且所有人都套用（afk-balance1101，2026-11-01 17:36）。
 *       全部都在冷卻時，照樣放「攻擊技能」補上這一次——施法次數不會比原本少，也不會比原本多。
 *       物理類技能（三重矢、屠宰者、咆哮…）沒有這個冷卻。沒有勾任何自動格時，跟原本完全一樣。
 *     手動按熱鍵的攻擊類魔法＝插隊：施法間隔與它自己的冷卻都好了就立刻放，否則排在下一次第一個放（最多等 5 秒，過了就取消）。
 *       （實測：原本手動按也會被核心的攻擊魔法冷卻擋住，連點不會多放；改成插隊是為了跟自動格排在同一條間隔、不互搶。）
 *     顯示（玩家 2026-11-01 18:23）：自動施放的格子右上角標「AUTO」，沒標的就是放著手點。
 *       選擇要放什麼的視窗最上面有「自動施放」勾選與條件：選攻擊類魔法的同時就決定好是自動還是手點（其他東西不受影響）。
 *     自動格吃技能設定「攻擊技能」的 MP 門檻（MP 低於門檻不自動放）；手動插隊不看門檻。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'hotbar', name: '道具熱鍵列 F5～F12', desc: '兩組四格熱鍵，任何道具、裝備、魔法都能放，鍵盤 F5～F12 可用', group: '遊戲介面' });
  var on = function () { return !T || T.enabled('hotbar'); };
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var KEYS = ['F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12'], N = 8;
  var pageIndex=0,pageOwner=null,dragging=false,touchBusy=false,suppressClickUntil=0;
  var esc = function (x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var sys = function (h) { try { if (typeof logSys === 'function') logSys(h); } catch (e) {} };

  // ── 樣式（原創的暗金屬框，仿天堂熱鍵列的排法）──
  var css = function () {
    if (document.getElementById('afk-hotbar-css')) return;
    var st = document.createElement('style'); st.id = 'afk-hotbar-css';
    st.textContent = [
      '#afk-hotbar{position:relative;border-radius:6px;padding:6px 8px 8px;background:linear-gradient(180deg,#2b2a30 0%,#1b1a1f 60%,#121115 100%);border:2px solid transparent;',
      'background-clip:padding-box;box-shadow:inset 0 0 0 1px rgba(0,0,0,.8),inset 0 1px rgba(220,177,116,.12),0 6px 14px rgba(0,0,0,.55);user-select:none}',
      '#afk-hotbar::before{content:"";position:absolute;inset:-2px;border-radius:7px;z-index:-1;background:linear-gradient(135deg,#6b4a2e,#95633f 25%,#3a2a22 50%,#8a5a3a 75%,#4a3024)}',
      '#afk-hotbar .hb-top{display:flex;align-items:center;justify-content:space-between;height:22px;margin-bottom:6px}',
      '#afk-hotbar .hb-emblem{width:22px;height:22px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#f1d9a8,#8a5a2a 55%,#3a2415);box-shadow:0 0 0 1px #000,inset 0 0 4px #000;position:relative}',
      '#afk-hotbar .hb-emblem::after{content:"";position:absolute;left:7px;top:7px;width:8px;height:8px;border-radius:50%;background:radial-gradient(circle at 40% 40%,#fff4,#7a1b1b 40%,#2a0606);box-shadow:0 0 4px #b91c1c}',
      '#afk-hotbar .hb-title{flex:1;text-align:center;font-size:12px;letter-spacing:2px;color:#d9c08c;text-shadow:1px 1px 0 #000}',
      '#afk-hotbar .hb-lock{width:22px;height:22px;border-radius:4px;border:1px solid #5b4632;background:linear-gradient(180deg,#3a3238,#1d1a1f);color:#cbb58a;font-size:12px;line-height:20px;text-align:center;cursor:pointer}',
      '#afk-hotbar .hb-moon{width:22px;height:22px;border-radius:4px;border:1px solid #5b4632;background:linear-gradient(180deg,#3a3238,#1d1a1f);font-size:12px;line-height:20px;text-align:center;cursor:pointer}',
      '#afk-hotbar .hb-lock.on{color:#f87171;border-color:#7f1d1d;box-shadow:0 0 6px #7f1d1d inset}',
      '#afk-hotbar .hb-row{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}',
      '#afk-hotbar .hb-pages{display:flex;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;scrollbar-width:none;touch-action:pan-x;overscroll-behavior-x:contain;min-width:0;width:100%}',
      '#afk-hotbar .hb-pages::-webkit-scrollbar{display:none}#afk-hotbar .hb-page{flex:0 0 100%;min-width:0;scroll-snap-align:start;scroll-snap-stop:always}',
      '#afk-hotbar .hb-pager{display:flex;justify-content:center;gap:2px;flex:1}#afk-hotbar .hb-pager button{display:grid;place-items:center;width:28px;height:28px;min-width:28px;padding:0;border:0;background:transparent;box-shadow:none;cursor:pointer}#afk-hotbar .hb-pager button::before{content:"";width:6px;height:6px;border-radius:50%;background:#5b6b60;box-shadow:0 0 0 1px #17221b}#afk-hotbar .hb-pager button[aria-selected=true]::before{background:#e4cf91;box-shadow:0 0 5px #d6bd6955}#afk-hotbar .hb-pager button:focus-visible{outline:1px solid #d0b56b;outline-offset:-3px}',
      '#afk-hotbar .hb-names{display:none}#afk-hotbar.hb-mobile{flex:0 0 auto;margin:0 2px}#afk-hotbar.hb-mobile .hb-row,#afk-hotbar.hb-mobile .hb-names{grid-template-columns:repeat(4,minmax(0,68px));justify-content:center;gap:10px 14px}',
      // 手機：熱鍵固定在下方導覽列上面、不被蓋住（玩家 2026-10-27：有非官方橫幅時名字被導覽列遮住）——戰鬥畫面讓出高度（最少 130px），熱鍵本身不縮
      '#col-center.hb-host{flex:1 1 0!important;min-height:0!important}#col-center.hb-host>#map-view-panel{flex:1 1 0!important;min-height:0!important}#col-center.hb-host #battle-view{flex:0 1 auto!important;min-height:130px!important}#afk-hotbar.hb-mobile .hb-top{height:18px;margin-bottom:3px}',
      // 手機橫拿（高度 ≤520px，玩家 2026-10-31 14:11：熱鍵面板蓋住地圖列和戰場）：熱鍵縮成一列——左邊月亮／鎖、右邊四格 40px，不顯示標題與名字
      '@media (orientation:landscape) and (max-height:520px){#afk-hotbar.hb-mobile{display:flex;align-items:center;justify-content:center;gap:10px;padding:3px 8px}#afk-hotbar.hb-mobile .hb-top{height:auto;margin:0;gap:4px;flex-direction:column}#afk-hotbar.hb-mobile .hb-title,#afk-hotbar.hb-mobile .hb-names{display:none!important}#afk-hotbar.hb-mobile .hb-row{grid-template-columns:repeat(4,40px);gap:8px}#col-center.hb-host #battle-view{min-height:110px!important}}',
      '#afk-hotbar.hb-mobile .hb-names{display:grid;margin-top:4px}#afk-hotbar.hb-mobile .hb-names span{font-size:11px;line-height:1.25;color:#cbb58a;text-align:center;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-shadow:1px 1px 0 #000}',
      '#afk-hotbar .hb-slot{position:relative;aspect-ratio:1/1;border-radius:4px;background:linear-gradient(180deg,#141318,#0b0a0d);border:1px solid #3b3238;box-shadow:inset 0 0 0 1px #000,inset 0 2px 6px rgba(0,0,0,.9);cursor:pointer;overflow:hidden;display:flex;align-items:center;justify-content:center}',
      '#afk-hotbar .hb-slot:hover{border-color:#a67c52}',
      '#afk-hotbar .hb-slot.empty .hb-key{position:static;font-size:16px;color:#4b4650;text-shadow:none}',
      '#afk-hotbar .hb-slot img{width:72%;height:72%;object-fit:contain;image-rendering:pixelated;filter:drop-shadow(0 1px 1px #000)}',
      '#afk-hotbar .hb-slot.none img{filter:grayscale(1) brightness(.4)}',
      '#afk-hotbar .hb-slot.worn{box-shadow:inset 0 0 0 1px #000,inset 0 0 0 2px #22c55e66}',
      '#afk-hotbar .hb-key{position:absolute;left:3px;top:1px;font-size:10px;color:#cbb58a;text-shadow:1px 1px 0 #000;font-weight:700}',
      '#afk-hotbar .hb-cnt{position:absolute;right:3px;bottom:1px;font-size:11px;color:#fde68a;text-shadow:1px 1px 0 #000;font-weight:700}',
      '#afk-hotbar .hb-slot.flash{animation:afkHbFlash .25s}',
      '#afk-hotbar .hb-auto{position:absolute;right:1px;top:1px;font-size:8px;letter-spacing:.2px;line-height:11px;padding:0 2px;border-radius:3px;background:#14532d;color:#bbf7d0;font-weight:700;box-shadow:0 0 0 1px #000}',
      '#afk-hotbar .hb-cdv{position:absolute;inset:0;background:#171222b8;z-index:2;transform-origin:bottom;transform:scaleY(0);transition:transform .1s linear;pointer-events:none}#afk-hotbar .hb-remaining{position:absolute;inset:0;z-index:3;display:grid;place-items:center;font:bold 13px/1 Arial;color:white;text-shadow:0 1px 3px black;pointer-events:none}#afk-hotbar :is(.hb-key,.hb-auto,.hb-cnt){z-index:4}',
      '#afk-hotbar .hb-slot.hb-q{border-color:#fbbf24;box-shadow:inset 0 0 0 1px #000,0 0 6px #fbbf24}',
      '#afk-hotbar-pick .hc{padding:8px 14px;border-bottom:1px solid #3b3238;display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:12px;color:#d9c08c}',
      '#afk-hotbar-pick .hc select{background:#0f0e12;border:1px solid #3b3238;border-radius:4px;color:#e5e7eb;padding:2px 6px;font-size:12px}',
      '#afk-hotbar-pick .hc small{flex-basis:100%;color:#8f877d}',
      '@keyframes afkHbFlash{0%{box-shadow:inset 0 0 0 2px #fde68a}100%{box-shadow:inset 0 0 0 1px #000}}',
      '#afk-hotbar-pick{position:fixed;inset:0;top:var(--orig-bar-h,0px);z-index:9900;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:12px}',
      '#afk-hotbar-pick .box{width:min(560px,100%);max-height:min(calc((100dvh - var(--orig-bar-h,0px)) * .85),640px);display:flex;flex-direction:column;background:#1b1a1f;border:1px solid #805839;border-radius:8px;box-shadow:0 10px 30px #000}',
      '#afk-hotbar-pick .hd{padding:10px 14px;border-bottom:1px solid #805839;font-weight:700;color:#ddd8d2;display:flex;align-items:center;gap:8px}',
      '#afk-hotbar-pick .hd input{flex:1;background:#0f0e12;border:1px solid #3b3238;border-radius:4px;color:#e5e7eb;padding:4px 8px;font-size:13px}',
      '#afk-hotbar-pick .ls{overflow:auto;padding:6px;display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px}',
      '#afk-hotbar-pick .it{display:flex;align-items:center;gap:6px;padding:4px 6px;border:1px solid #3b3238;border-radius:4px;background:#121115;cursor:pointer;font-size:12px;color:#e5e7eb;min-width:0}',
      '#afk-hotbar-pick .it:hover{border-color:#a67c52;background:#1f1b22}',
      '#afk-hotbar-pick .it img{width:28px;height:28px;object-fit:contain;image-rendering:pixelated;flex:none}',
      '#afk-hotbar-pick .it span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '#afk-hotbar-pick .grp{grid-column:1/-1;font-size:12px;color:#d9c08c;padding:4px 2px 0;border-bottom:1px solid #3b3238}',
      '#afk-hotbar-pick .ft{padding:8px 14px;border-top:1px solid #805839;display:flex;gap:8px;justify-content:flex-end}',
      '#afk-hotbar-pick .ft button{padding:4px 12px;border-radius:4px;border:1px solid #805839;background:#2b2a30;color:#ddd8d2;cursor:pointer}'
    ].join('\n');
    document.head.appendChild(st);
  };

  // ── 資料 ──
  var slots=function(key,empty){var p=P();if(!p)return Array(N).fill(empty);if(!Array.isArray(p[key]))p[key]=[];while(p[key].length<N)p[key].push(empty);return p[key];};
  var bar = function () { return P()?slots('_afkHotbar',null):null; };
  var locked = function () { var p = P(); return !!(p && p._afkHotbarLock); };
  // 自動施法設定（每格）：auto＝是否自動；cond＝'all'｜'multi'｜'boss'
  var autoArr = function () { return slots('_afkHotbarAuto',false); };
  var condArr = function () { return slots('_afkHotbarCond','all'); };
  var itemAuto=function(id){return W.AFK_HOTBAR_ITEMS&&W.AFK_HOTBAR_ITEMS.describe(id);};
  var autoLabels=function(id){var info=itemAuto(id);return info?W.AFK_HOTBAR_ITEMS.conditions(info):COND_N;};
  var findInv = function (id) { var p = P(); if (!p) return null; var list = (p.inv || []).filter(function (i) { return i && i.id === id; }); if (!list.length) return null; list.sort(function (a, b) { return (b.cnt || 1) - (a.cnt || 1); }); return list[0]; };
  var countOf = function (id) { var p = P(); return p ? (p.inv || []).reduce(function (s, i) { return s + ((i && i.id === id) ? (i.cnt || 1) : 0); }, 0) : 0; };
  var wornSlot = function (id) { var p = P(); if (!p || !p.eq) return null; for (var k in p.eq) if (p.eq[k] && p.eq[k].id === id) return k; return null; };
  var isEquip = function (d) { return !!d && (d.type === 'wpn' || d.type === 'arm' || d.type === 'acc'); };
  var skOf = function (id) { return (typeof id === 'string' && id.indexOf('sk:') === 0) ? (DB.skills[id.slice(3)] || null) : null; };
  var learned = function (skId) { var p = P(); return !!(p && (p.skills || []).indexOf(skId) >= 0); };
  var skIcon = function (sk) { try { return getIconUrl(sk, true); } catch (e) { return ''; } };
  var castable = function (id) { var sk = DB.skills[id]; return !!(sk && sk.type !== 'passive' && !sk.passive && sk.n); };

  // ── 觸發 ──
  var fire = function (i) {
    if (!on()||!Number.isInteger(i)||i<0||i>=N) return;
    var p = P(), b = bar(); if (!p || !b) return;
    var id = b[i]; if (!id) { pick(i); return; }
    var sk = skOf(id);
    if (sk) {   // 魔法
      var skId = id.slice(3);
      if (!learned(skId)) { sys('<span class="text-slate-400">還沒學會 ' + esc(sk.n) + '。</span>'); return; }
      var el0 = document.querySelector('#afk-hotbar .hb-slot[data-i="' + i + '"]'); if (el0) { el0.classList.remove('flash'); void el0.offsetWidth; el0.classList.add('flash'); }
      if (HC.on() && HC.lane(sk)) { HC.press(skId); schedule(true); return; }   // 攻擊類魔法：插隊（共用施法間隔）
      try { if (sk.type === 'manual') manualCast(skId); else if (typeof castSkill === 'function' && !castSkill(skId)) sys('<span class="text-slate-400">' + esc(sk.n) + ' 現在無法施放（MP、冷卻或目標）。</span>'); } catch (e) { console.warn('[AFK-hotbar]', e); }
      try { if (typeof updateUI === 'function') updateUI(); } catch (e) {}
      schedule(true); return;
    }
    var d = DB.items[id]; if (!d) { b[i] = null; render(); return; }
    var el = document.querySelector('#afk-hotbar .hb-slot[data-i="' + i + '"]'); if (el) { if (el.classList.contains('flash')) { el.classList.remove('flash'); (window.requestAnimationFrame || setTimeout)((function (x) { return function () { x.classList.add('flash'); }; })(el)); } else el.classList.add('flash'); }
    if (isEquip(d)) {
      var ws = wornSlot(id);
      if (ws) { try { unequipItem(ws); } catch (e) {} }
      else { var it = findInv(id); if (!it) { sys('<span class="text-slate-400">背包裡沒有 ' + esc(d.n) + '。</span>'); return; } try { equipItem(it); } catch (e) {} }
      try { if (typeof renderTabs === 'function') renderTabs(true); } catch (e) {}
    } else {
      var it2 = findInv(id); if (!it2) { sys('<span class="text-slate-400">背包裡沒有 ' + esc(d.n) + '。</span>'); return; }
      try { useItem(it2.uid, false, true); } catch (e) { console.warn('[AFK-hotbar]', e); }
    }
    schedule(true);
  };

  // ── 選擇要放什麼 ──
  var layer = null;
  var closePick = function () { var m = document.getElementById('afk-hotbar-pick'); if (m) m.remove(); if (layer && W.AFK_UI && AFK_UI.closeLayer) { var l = layer; layer = null; try { AFK_UI.closeLayer(l); } catch (e) {} } layer = null; };
  var groupOf = function (d) { if (d.type === 'wpn') return '武器'; if (d.type === 'arm') return '防具'; if (d.type === 'acc') return '飾品'; if (d.type === 'pot') return '藥水'; if (d.type === 'scroll') return '卷軸'; if (d.type === 'skillbk') return '技能書'; return '道具'; };
  var ORDER = ['魔法', '藥水', '卷軸', '道具', '武器', '防具', '飾品', '技能書'];
  var pick = function (i) {
    if(!Number.isInteger(i)||i<0||i>=N)return;
    if (locked()) { sys('<span class="text-amber-300">熱鍵列已鎖住，先解鎖再改。</span>'); return; }
    var p = P(); if (!p) return; css(); closePick();
    var m = document.createElement('div'); m.id = 'afk-hotbar-pick';
    m.innerHTML = '<div class="box"><div class="hd">F' + (5 + i) + ' 要放什麼？<input type="text" placeholder="輸入名稱篩選"></div><div class="ls"></div><div class="ft"><button type="button" data-clear="1">清空這格</button><button type="button" data-close="1">取消</button></div></div>';
    document.body.appendChild(m);
    var curSk = skOf(bar()[i]), curLane = !!(curSk && HC.lane(curSk)), curItem=itemAuto(bar()[i]), hc = null;
    if (HC.on()) {   // 自動施法設定：放攻擊類魔法時一起決定「自動」還是「手點」
      hc = document.createElement('div'); hc.className = 'hc';
      var labels=autoLabels(bar()[i]);
      hc.innerHTML = '<label><input type="checkbox" data-auto="1"' + ((curLane||curItem) && autoArr()[i] ? ' checked' : '') + '> 自動使用／施放</label>'
        + '<span>條件</span><select data-cond="1">' + Object.keys(labels).map(function (k) { return '<option value="' + k + '"' + (condArr()[i] === k ? ' selected' : '') + '>' + labels[k] + '</option>'; }).join('') + '</select>'
        + '<small>補血／補魔依比例，增益藥水、料理及輔助卷軸在效果結束後補用。勾選後再選道具即可；長按已配置格可調整。只使用背包未鎖定物品、不自動購買；沒有 AUTO 的道具保持手動。攻擊魔法沿用原本施法間隔與 MP 門檻。</small>';
      m.querySelector('.box').insertBefore(hc, m.querySelector('.ls'));
      hc.addEventListener('change', function (ev) {
        var cs = skOf(bar()[i]); if (!(cs && HC.lane(cs))&&!itemAuto(bar()[i])) return;
        if (ev.target.matches('[data-auto]')) autoArr()[i] = !!ev.target.checked;
        if (ev.target.matches('[data-cond]')) condArr()[i] = ev.target.value;
        render(); save();
      });
    }
    var ls = m.querySelector('.ls'), inp = m.querySelector('input');
    var build = function (q) {
      q = (q || '').trim().toLowerCase();
      var seen = {}, rows = [];
      (p.inv || []).forEach(function (it) { if (!it || !it.id || seen[it.id]) return; var d = DB.items[it.id]; if (!d) return; seen[it.id] = 1; if (q && String(d.n).toLowerCase().indexOf(q) < 0) return; rows.push({ id: it.id, d: d, g: groupOf(d), cnt: countOf(it.id) }); });
      if (p.eq) Object.keys(p.eq).forEach(function (k) { var it = p.eq[k]; if (!it || !it.id || seen[it.id]) return; var d = DB.items[it.id]; if (!d) return; seen[it.id] = 1; if (q && String(d.n).toLowerCase().indexOf(q) < 0) return; rows.push({ id: it.id, d: d, g: groupOf(d), cnt: 0, worn: true }); });
      (p.skills || []).forEach(function (sid) { if (!castable(sid)) return; var sk = DB.skills[sid]; if (q && String(sk.n).toLowerCase().indexOf(q) < 0) return; rows.push({ id: 'sk:' + sid, d: sk, g: '魔法', sk: true }); });
      rows.sort(function (a, b) { return (ORDER.indexOf(a.g) - ORDER.indexOf(b.g)) || String(a.d.n).localeCompare(String(b.d.n), 'zh-Hant'); });
      var h = '', last = null;
      rows.forEach(function (r) {
        if (r.g !== last) { last = r.g; h += '<div class="grp">' + r.g + '</div>'; }
        h += '<div class="it" data-id="' + esc(r.id) + '" title="' + esc(r.d.n) + '"><img src="' + esc(r.sk ? skIcon(r.d) : getIconUrl(r.d)) + '" alt="" onerror="this.style.visibility=\'hidden\'"><span>' + esc(r.d.n) + (r.worn ? '（裝備中）' : (r.cnt > 1 ? ' ×' + r.cnt : '')) + '</span></div>';
      });
      ls.innerHTML = h || '<div class="grp">背包裡沒有東西</div>';
    };
    build('');
    inp.addEventListener('input', function () { build(inp.value); });
    m.addEventListener('click', function (ev) {
      if (ev.target === m || ev.target.closest('[data-close]')) { closePick(); return; }
      if (ev.target.closest('[data-clear]')) { bar()[i] = null;autoArr()[i]=false;condArr()[i]='all'; closePick(); render(); save(); return; }
      var it = ev.target.closest('.it'); if (!it) return;
      var id = it.getAttribute('data-id'); var b = bar();
      for (var k = 0; k < N; k++) if (k !== i && b[k] === id) {b[k] = null;autoArr()[k]=false;condArr()[k]='all';}   // 同一樣東西只放一格
      var nsk = skOf(id), nLane = !!(nsk && HC.on() && HC.lane(nsk)), wantAuto = false, wantCond = 'all';
      var nItem=itemAuto(id),names=autoLabels(id);
      if ((nLane||nItem) && hc) { var cb = hc.querySelector('[data-auto]'), sl = hc.querySelector('[data-cond]'); wantAuto = !!(cb && cb.checked); wantCond = (sl && sl.value) || 'all'; }
      autoArr()[i] = !!((nLane||nItem) && wantAuto); condArr()[i] = Object.hasOwn(names,wantCond)?wantCond:(nItem?'smart':'all');
      b[i] = id; closePick(); render(); save();
      sys('<span class="text-emerald-300">F' + (5 + i) + ' 設為 ' + esc((nsk || DB.items[id] || {}).n || id) + (autoArr()[i] ? '（自動：'+esc(names[condArr()[i]])+'）':'（手動）') + '。</span>');
    });
    layer = (W.AFK_UI && AFK_UI.openLayer) ? AFK_UI.openLayer(closePick) : null;
    try { inp.focus(); } catch (e) {}
  };
  var save = function () { try { if (typeof saveGame === 'function') saveGame(); } catch (e) {} };

  // ── 畫面 ──
  var MQ = '(max-width: 768px), (max-height: 520px) and (pointer: coarse)';
  var mobileGeom = function () { try { return document.body.classList.contains('m-unified') || (document.body.classList.contains('m-mobile') && W.matchMedia(MQ).matches); } catch (e) { return false; } };
  var lastHtml = '';
  var lockButton;
  function placeLock(host, isLocked) {
    if (!lockButton) {
      lockButton = document.createElement('button');
      lockButton.type = 'button';
      lockButton.className = 'hb-lock';
      lockButton.setAttribute('aria-label', '鎖定熱鍵配置');
      var icon = document.createElement('i');
      icon.setAttribute('aria-hidden', 'true');
      lockButton.appendChild(icon);
      lockButton.addEventListener('click', function () {
        var current = P();
        if (!current || !on()) return;
        current._afkHotbarLock = !current._afkHotbarLock;
        render();
        save();
      });
    }
    var vitals = document.body.classList.contains('m-unified') && document.body.classList.contains('giran-chrome') && document.getElementById('giran-vitals');
    var parent = vitals || host.firstElementChild;
    if (lockButton.parentElement !== parent) {
      parent.insertBefore(lockButton, vitals ? vitals.querySelector('.ga-mp') : null);
    }
    if (lockButton.getAttribute('aria-pressed') !== String(isLocked)) {
      lockButton.setAttribute('aria-pressed', String(isLocked));
      lockButton.classList.toggle('on', isLocked);
      lockButton.firstChild.textContent = isLocked ? '🔒' : '🔓';
      lockButton.title = isLocked ? '已鎖住：F5～F12 交還瀏覽器；仍可點格子使用及滑動，但不能換內容。' : '右鍵或長按格子可配置；點鎖頭避免誤改。';
    }
  }
  // 流派自動施放 8 格（Ping 11-13 03:22）：有流派時熱鍵變四組，第三、四組是流派專用（merged/class-ui 的 hotbarPages 給內容、處理點擊與冷卻）
  var clsPages = function () { try { var U = W.LineageClassUI; return U && U.hotbarPages ? U.hotbarPages() : null; } catch (e) { return null; } };
  var nPages = function () { return clsPages() ? 4 : 2; };
  var pageTo=function(index,fresh){
    pageIndex=Math.max(0,Math.min(nPages()-1,index));
    var host=document.getElementById('afk-hotbar'),pages=host&&host.querySelector('.hb-pages');
    // 12-02 效能：快捷列剛重畫、而且停在第一頁時，捲動位置本來就是 0，不用再量寬度（每量一次就逼瀏覽器重排版面，戰鬥中約每秒一次）
    if(pages&&!(fresh&&pageIndex===0))pages.scrollLeft=pageIndex*pages.clientWidth;
    if(host)host.querySelectorAll('[data-hb-page]').forEach(function(b){b.setAttribute('aria-selected',String(Number(b.dataset.hbPage)===pageIndex));});
  };
  var render = function () {
    var host = document.getElementById('afk-hotbar'); var p = P();
    if (!on() || !p) { if (host) host.style.display = 'none'; if (lockButton) lockButton.remove(); return; }
    if(p!==pageOwner){pageOwner=p;pageIndex=0;lastHtml='';if(HC)HC.reset();}
    if(dragging||touchBusy)return;
    if (!host) {
      var col = document.getElementById('col-left'); if (!col) return; css();
      host = document.createElement('div'); host.id = 'afk-hotbar'; col.appendChild(host);
      host.addEventListener('click', function (ev) {
        if(Date.now()<suppressClickUntil&&ev.target.closest('.hb-pages')){ev.preventDefault();return;}
        var pg=ev.target.closest('[data-hb-page]');if(pg){pageTo(Number(pg.dataset.hbPage));return;}
        if (ev.target.closest('.hb-cls')) return;   // 流派格：class-ui 自己處理
        if (ev.target.closest('.hb-moon')) { if (W.AFK_SCREEN) W.AFK_SCREEN.start(); return; }
        var s = ev.target.closest('.hb-slot'); if (!s) return; fire(Number(s.getAttribute('data-i')));
      });
      host.addEventListener('contextmenu', function (ev) { if (ev.target.closest('.hb-cls')) return; var s = ev.target.closest('.hb-slot'); if (!s) return; ev.preventDefault(); pick(Number(s.getAttribute('data-i'))); });
      var pressT = null, pressI = -1;
      host.addEventListener('touchstart', function (ev) { if (ev.target.closest('.hb-cls')) return; var s = ev.target.closest('.hb-slot'); if (!s) return;touchBusy=true; pressI = Number(s.getAttribute('data-i')); pressT = setTimeout(function () { pressT = null;suppressClickUntil=Date.now()+700; pick(pressI); }, 550); }, { passive: true });
      ['touchend', 'touchmove', 'touchcancel'].forEach(function (t) { host.addEventListener(t, function () { if (pressT) { clearTimeout(pressT); pressT = null; } }, { passive: true }); });
      ['touchend','touchcancel'].forEach(function(t){host.addEventListener(t,function(){touchBusy=false;schedule();},{passive:true});});
      var pointer=null;
      host.addEventListener('pointerdown',function(ev){
        var pages=ev.target.closest('.hb-pages');if(!pages||ev.button!==0||!ev.isPrimary)return;
        // A fresh press can use the new group's slot immediately after a swipe.
        suppressClickUntil=0;pointer={x:ev.clientX,left:pages.scrollLeft,pages:pages,type:ev.pointerType};
      });
      W.addEventListener('pointermove',function(ev){if(!pointer)return;var dx=ev.clientX-pointer.x;if(Math.abs(dx)>10){dragging=true;suppressClickUntil=Date.now()+700;if(pressT){clearTimeout(pressT);pressT=null;}}if(dragging&&pointer.type==='mouse'){pointer.pages.scrollLeft=pointer.left-dx;ev.preventDefault();}},{passive:false});
      var endDrag=function(){if(!pointer)return;var was=dragging,type=pointer.type,left=pointer.pages.scrollLeft,width=pointer.pages.clientWidth;pointer=null;dragging=false;if(was){suppressClickUntil=Date.now()+400;if(type==='mouse')pageTo(Math.round(left/Math.max(1,width)));}schedule();};
      W.addEventListener('pointerup',endDrag);W.addEventListener('pointercancel',endDrag);
      host.addEventListener('wheel',function(ev){if(!ev.target.closest('.hb-pages')||ev.ctrlKey)return;var delta=Math.abs(ev.deltaX)>Math.abs(ev.deltaY)?ev.deltaX:ev.deltaY;if(Math.abs(delta)<8)return;var next=Math.max(0,Math.min(nPages()-1,pageIndex+(delta>0?1:-1)));if(next!==pageIndex){ev.preventDefault();pageTo(next);}},{passive:false});
    }
    host.style.display = '';
    // 手機（玩家 2026-10-27）：放到戰鬥畫面正下方那塊空白，戰鬥時一眼看到藥水等道具還剩多少；桌機照舊在左欄最底下
    var want = document.getElementById('ga-hot-dock') || (mobileGeom() ? document.getElementById('col-center') : document.getElementById('col-left'));
    if (want && host.parentElement !== want) { want.appendChild(host); host.classList.toggle('hb-mobile', want.id === 'col-center'); }
    try { var cc = document.getElementById('col-center'); if (cc) cc.classList.toggle('hb-host', host.parentElement === cc); } catch (e) {}
    var b = bar(), lk = locked();
    var cp = clsPages(); if (!cp && pageIndex > 1) pageIndex = 0;
    var h = '<div class="hb-top">' + (W.AFK_SCREEN ? '<button type="button" class="hb-moon" aria-label="休眠掛網" title="休眠掛網">☾</button>' : '<div style="width:22px"></div>') + '<div class="hb-pager" role="tablist" aria-label="左右滑動切換熱鍵"><button type="button" role="tab" data-hb-page="0" aria-label="第一組熱鍵 F5 至 F8" title="第一組 F5–F8" aria-selected="'+(pageIndex===0)+'"></button><button type="button" role="tab" data-hb-page="1" aria-label="第二組熱鍵 F9 至 F12" title="第二組 F9–F12" aria-selected="'+(pageIndex===1)+'"></button>'+(cp?'<button type="button" role="tab" data-hb-page="2" aria-label="流派自動施放 1 至 4" title="流派 1–4" aria-selected="'+(pageIndex===2)+'"></button><button type="button" role="tab" data-hb-page="3" aria-label="流派自動施放 5 至 8" title="流派 5–8" aria-selected="'+(pageIndex===3)+'"></button>':'')+'</div></div><div class="hb-pages"><div class="hb-page" aria-label="第一組 F5 至 F8"><div class="hb-row">';
    for (var i = 0; i < N; i++) {
      if(i===4)h+='</div><div class="hb-names">'+b.slice(0,4).map(function(id){var d=id&&(skOf(id)||DB.items[id]);return '<span>'+(d?esc(d.n):'')+'</span>';}).join('')+'</div></div><div class="hb-page" aria-label="第二組 F9 至 F12"><div class="hb-row">';
      var id = b[i], skd = skOf(id);
      if (skd) {
        var lr = learned(id.slice(3)), mpc = 0; try { mpc = P().d && P().d.getMpCost ? P().d.getMpCost(skd.mp || 0, skd.tier) : (skd.mp || 0); } catch (e) { mpc = skd.mp || 0; }
        var au = HC.on() && HC.lane(skd) && autoArr()[i], qd = HC.on() && HC.queued() === id.slice(3);
        h += '<div class="hb-slot' + (lr ? '' : ' none') + (qd ? ' hb-q' : '') + '" data-i="' + i + '" data-sk="' + esc(id.slice(3)) + '" title="' + esc(skd.n) + '（魔法' + (mpc ? '，MP ' + mpc : '') + (au ? '，自動：' + COND_N[condArr()[i]] : '') + '）"><span class="hb-key">F' + (5 + i) + '</span>' + (au ? '<span class="hb-auto">AUTO</span>' : '') + '<i class="hb-cdv"></i><span class="hb-remaining"></span><img src="' + esc(skIcon(skd)) + '" alt="" onerror="this.style.visibility=\'hidden\'">' + (mpc ? '<span class="hb-cnt">' + mpc + '</span>' : '') + '</div>';
        continue;
      }
      var d = id ? DB.items[id] : null;
      if (!d) { h += '<div class="hb-slot empty" data-i="' + i + '" title="點一下放東西"><span class="hb-key">F' + (5 + i) + '</span></div>'; continue; }
      var cnt = countOf(id), ws = wornSlot(id), none = !cnt && !ws;
      var ia=autoArr()[i]&&itemAuto(id);
      h += '<div class="hb-slot' + (none ? ' none' : '') + (ws ? ' worn' : '') + '" data-i="' + i + '" title="' + esc(d.n) + (ia?'（自動使用）':ws ? '（裝備中，按一下卸下）' : (isEquip(d) ? '（按一下裝備）' : '')) + '"><span class="hb-key">F' + (5 + i) + '</span>'+(ia?'<span class="hb-auto">AUTO</span>':'')+'<img src="' + esc(getIconUrl(d)) + '" alt="" onerror="this.style.visibility=\'hidden\'">' + (isEquip(d) ? '' : '<span class="hb-cnt">' + cnt + '</span>') + '</div>';
    }
    h += '</div><div class="hb-names">' + b.slice(4,8).map(function (id) { var dd = id && (skOf(id) || DB.items[id]); return '<span>' + (dd ? esc(dd.n) : '') + '</span>'; }).join('') + '</div></div>' + (cp ? cp.pages.map(function (ph, k) { return '<div class="hb-page hb-cls-page" aria-label="流派自動施放第 ' + (k + 1) + ' 組"><div class="hb-row">' + ph + '</div><div class="hb-names">' + cp.names[k].map(function (n) { return '<span>' + esc(n) + '</span>'; }).join('') + '</div></div>'; }).join('') : '') + '</div>';
    if (h !== lastHtml) { host.innerHTML = h; lastHtml = h;
      host.querySelector('.hb-pages').addEventListener('scroll',function(){if(!this.clientWidth)return;pageIndex=Math.round(this.scrollLeft/this.clientWidth);host.querySelectorAll('[data-hb-page]').forEach(function(b){b.setAttribute('aria-selected',String(Number(b.dataset.hbPage)===pageIndex));});},{passive:true});
      pageTo(pageIndex,true);
    }
    placeLock(host, lk);
  };
  var pending = false;
  // 11-28 Ping：遊戲每次更新介面都會叫快捷列重組一次（每秒數十次）。非玩家操作的重組最多每 0.25 秒一次；按鍵、點擊照舊立即更新。
  var lastRender = 0, timer = 0;
  var run = function () { pending = false; timer = 0; lastRender = performance.now(); try { render(); } catch (e) {} };
  var schedule = function (urgent) {
    if (urgent === true) { if (timer) { clearTimeout(timer); timer = 0; pending = false; } if (pending) return; pending = true; requestAnimationFrame(run); return; }
    if (pending) return; pending = true;
    var wait = 250 - (performance.now() - lastRender);
    if (wait > 0) timer = setTimeout(function () { requestAnimationFrame(run); }, wait); else requestAnimationFrame(run);
  };
  ['renderTabs', 'updateUI', 'loadGame'].forEach(function (fn) { var o = W[fn]; if (typeof o !== 'function') return; W[fn] = function () { var r = o.apply(this, arguments); schedule(); return r; }; });

  // ── 自動施法引擎（共用施法間隔＋法系 1.5 秒冷卻＋插隊）──
  var COND_N = { all: '一律', multi: '2 隻以上', boss: '只對頭目' };
  var HC = (function () {
    if (T && T.register) T.register({ id: 'hotcast', name: '熱鍵自動施法', group: '遊戲玩法', seal: true, parent: 'hotbar',
      desc: '熱鍵上的攻擊類魔法可以勾「自動」：跟攻擊技能共用施法間隔（次數不變），法系輸出從熱鍵放出後各自 1.5 秒冷卻；手動按＝插隊到下一次施法' });
    var hcOn = function () { return on() && (!T || T.enabled('hotcast')); };
    var CD = 15, QWAIT = 50;   // 1.5 秒；插隊最多等 5 秒（tick＝0.1 秒）
    var cdUntil = Object.create(null), queue = null, stats = { lane: 0, hot: 0, queued: 0 };
    var displayed = new Map(), previousSpell = '';
    var tk = function () { return (typeof state !== 'undefined' && state && Number(state.ticks)) || 0; };
    var lane = function (sk) { return !!(sk && sk.type === 'atk'); };
    var magic = function (sk) { return !!(sk && sk.type === 'atk' && sk.dmgType === 'magic'); };
    var BAL = function () { return W.__afkBalance1101 || null; };
    var cdLen = function (sid) { var b = BAL(), sk = DB.skills[sid]; return (b && (b.cdOn ? b.cdOn(sk, player) : (b.isAoe(sk) && b.aoeOn(player)))) ? (b.cdLen ? b.cdLen(sk, player) : b.AOE_CD) : CD; };   // 範圍魔法、粉碎能量 3 秒（afk-balance1101），其他法系 1.5 秒
    var cdLeft = function (sid) {
      var u = cdUntil[sid] || 0, t = tk(); if (u - t > cdLen(sid)) { delete cdUntil[sid]; u = 0; }
      var own = Math.max(0, u - t), b = BAL(), g = b ? b.aoeLeft(player, sid) : 0;   // 範圍魔法的冷卻記在施法者身上（攻擊技能、手動放的也算）
      return Math.max(own, g);
    };
    function observed(sid) {
      var sk=DB.skills[sid], p=P();
      if(!p||!sk)return;
      var laneName={atk:'atkSk',heal:'healSk',convert:'convertSk',purify:'purifySk',buff:'buffSk'}[sk.type];
      var ticks=Math.max(p.manualCd?.[sid]||0,p.cds?.[laneName]||0,cdLeft(sid));
      if(ticks>0)displayed.set(sid,{end:tk()+ticks,duration:ticks});
    }
    var targetOk = function (sid, tg) {   // 照核心自動施法的判斷（即死標籤、標籤需求、不重複上狀態）
      var sk = DB.skills[sid]; if (!sk || !tg) return false;
      var ik = sk.instakill && sk.instakill.tag, need = sk.tagReq;
      if (sk.noRecastStatus && tg.st && tg.st[sk.noRecastStatus] > 0) return false;
      try { if (ik && (tg.boss || !mobHasTag(tg, ik))) return false; if (need && !mobHasTag(tg, need)) return false; } catch (e) { return false; }
      return true;
    };
    var condOk = function (c, tg) {
      if (c === 'boss') return !!(tg && tg.boss);
      if (c === 'multi') return (mapState.mobs || []).filter(function (m) { return m && !m._dead && m.curHp > 0; }).length >= 2;
      return true;
    };
    var cast = function (sid, auto) {
      var ok = false;
      try { (0, eval)('_autoCastNow = ' + (auto ? 'true' : 'false')); } catch (e) {}
      try { ok = !!castSkill(sid); } catch (e) { ok = false; }
      finally { try { (0, eval)('_autoCastNow = false'); } catch (e) {} }
      if (ok) {
        try { player.cds.castLock = getAutoCastInterval(player, false, player.cds.castLock); } catch (e) { player.cds.castLock = 10; }
        var _bf = BAL(); if (magic(DB.skills[sid]) && !(_bf && _bf.freeNow && _bf.freeNow(player, sid))) cdUntil[sid] = tk() + cdLen(sid);   // 這一次免 3 秒冷卻（背神者、聖紋 E）就不記
        observed(sid);stats.lane++; stats.hot++;
        var el = document.querySelector('#afk-hotbar .hb-slot[data-sk="' + sid + '"]'); if (el) { if (el.classList.contains('flash')) { el.classList.remove('flash'); (window.requestAnimationFrame || setTimeout)((function (x) { return function () { x.classList.add('flash'); }; })(el)); } else el.classList.add('flash'); }
      }
      return ok;
    };
    var laneFree = function () { return (player.cds.castLock || 0) <= 0; };
    var canAct = function () { return state.running && player && !player.dead && (player.d.loadTier || 0) < 2 && !(typeof inAbsBarrier === 'function' && inAbsBarrier()); };
    var step = function () {   // 每 tick、原本自動施法之前
      if (!hcOn() || !canAct() || !laneFree()) return;
      var tg = null; try { tg = getTarget(); } catch (e) {}
      if (queue) {
        if (tk() > queue.until || !learned(queue.sk)) { queue = null; schedule(); }
        else if (tg && !cdLeft(queue.sk) && targetOk(queue.sk, tg)) { var qs = queue.sk; if (cast(qs, false)) { queue = null; schedule(); return; } }
        else return;   // 排隊中：這次間隔留給它（冷卻／目標還沒好就等）
      }
      if (!tg) return;
      var b = bar(), au = autoArr(), cd = condArr();
      if (!au.some(function (x, j) { return x && lane(skOf(b[j])); })) return;   // 沒有勾自動格：完全照原本
      var mpPct = (player.mp / Math.max(1, player.mmp)) * 100, thr = 0;
      try { thr = parseInt(document.getElementById('set-mp-atk').value, 10) || 0; } catch (e) {}
      if (mpPct < thr) return;
      var atk = ''; try { atk = document.getElementById('sel-atk-skill').value || ''; } catch (e) {}
      // 11-28 Ping：「自動施放設定」選的攻擊技能優先；它這次放不了（冷卻、目標不合）才輪到熱鍵上勾自動的格子。
      if(atk && lane(DB.skills[atk]) && learned(atk) && !cdLeft(atk) && targetOk(atk,tg) && cast(atk,true)){previousSpell=atk;return;}
      var choices=[];
      for(var i=0;i<N;i++){
        var id=b[i], sk=skOf(id);
        if(au[i]&&lane(sk)&&condOk(cd[i],tg)&&!choices.includes(id.slice(3)))choices.push(id.slice(3));
      }
      var start=choices.indexOf(previousSpell)+1;
      for(var offset=0;offset<choices.length;offset++){
        var sid=choices[(start+offset)%choices.length];
        if(learned(sid)&&!cdLeft(sid)&&targetOk(sid,tg)&&cast(sid,true)){
          previousSpell=sid;return;
        }
      }
    };
    var press = function (sid) {
      if (!learned(sid)) return;
      var tg = null; try { tg = getTarget(); } catch (e) {}
      if (canAct() && laneFree() && !cdLeft(sid) && tg && targetOk(sid, tg) && !queue) { if (cast(sid, false)) return; }
      queue = { sk: sid, until: tk() + QWAIT }; stats.queued++;
    };
    // ── 11-28 Ping：流派／職業轉職的技能也能在「自動施放設定 → 攻擊技能」選（選項值 cp:技能編號），而且最優先 ──
    var CP = 'cp:';
    var cpList = function (p) {
      var C = W.LineageClasses && W.LineageClasses.C; if (!C || !C.skills || !p || !p.classPath) return [];
      var out = []; C.skills.forEach(function (s, id) { try { if ((s.type === '法術' || s.type === '龍魔法') && C.canUse(p, id)) out.push(s); } catch (e) {} });
      return out;
    };
    var cpStep = function () {
      var el = document.getElementById('sel-atk-skill'), v = el && el.value; if (!v || v.indexOf(CP) !== 0) return;
      if (!canAct() || !laneFree()) return;
      var tg = null; try { tg = getTarget(); } catch (e) {} if (!tg) return;
      var thr = 0; try { thr = parseInt(document.getElementById('set-mp-atk').value, 10) || 0; } catch (e) {}
      if ((player.mp / Math.max(1, player.mmp)) * 100 < thr) return;
      var CC = W.LineageClassCombat, C = W.LineageClasses && W.LineageClasses.C, id = v.slice(CP.length);
      if (!CC || !C || !player.classPath || !C.skills.get(id)) return;
      try { if (!C.canUse(player, id)) return; var r = CC.cast(id, tg); if (r && r.ok) { try { player.cds.castLock = getAutoCastInterval(player, false, player.cds.castLock); } catch (e) { player.cds.castLock = 10; } stats.lane++; } } catch (e) {}
    };
    var hookCpSel = function () {
      var o = W.renderSkillSelects; if (typeof o !== 'function' || o.__afkCp) return;
      var f = function () {
        var el = document.getElementById('sel-atk-skill'), prev = el ? el.value : '', p = P();
        if (el && el.__cpFor !== p) { el.__cpFor = p; var c = p && p.config && p.config.selAtkSkill; if (c && String(c).indexOf(CP) === 0) prev = c; }   // 剛讀檔：選項還沒建好時存檔裡的設定先記著
        var r = o.apply(this, arguments);
        try {
          el = document.getElementById('sel-atk-skill'); if (!el) return r;
          var old = el.querySelector('optgroup[data-cp]'); if (old) old.remove();
          var list = cpList(P());
          if (list.length) {
            var g = document.createElement('optgroup'); g.label = '流派技能'; g.setAttribute('data-cp', '1');
            list.forEach(function (s) { var op = document.createElement('option'); op.value = CP + s.id; op.textContent = s.name; g.appendChild(op); });
            el.appendChild(g);
          }
          if (prev && prev.indexOf(CP) === 0) el.value = el.querySelector('option[value="' + prev.replace(/"/g, '\\"') + '"]') ? prev : '';
        } catch (e) {}
        return r;
      };
      f.__afkCp = true; W.renderSkillSelects = f; try { (0, eval)('renderSkillSelects = window.renderSkillSelects'); } catch (e) {}
    };
    hookCpSel(); W.addEventListener('load', function () { hookCpSel(); try { if (P()) renderSkillSelects(); } catch (e) {} });
    if (typeof W.autoCastSpells === 'function') {
      var oACS = W.autoCastSpells;
      W.autoCastSpells = function () {
        try { cpStep(); } catch (e) {}
        try { step(); } catch (e) { console.warn('[AFK-hotcast]', e); }
        var el = document.getElementById('sel-atk-skill'), v = el && el.value;
        if (v && v.indexOf(CP) === 0) { el.value = ''; try { return oACS.apply(this, arguments); } finally { el.value = v; } }   // 原生自動施法不認得流派技能：這段期間當作「無」
        return oACS.apply(this, arguments);
      };
      try { (0, eval)('autoCastSpells = window.autoCastSpells'); } catch (e) {}
    }
    setInterval(function () {   // 冷卻遮罩
      if (!hcOn()) return;
      document.querySelectorAll('#afk-hotbar .hb-slot[data-sk]').forEach(function (el) {
        var sid=el.dataset.sk, v=el.querySelector('.hb-cdv');if(!v)return;
        var record=displayed.get(sid), remaining=Math.max(0,cdLeft(sid),P()?.manualCd?.[sid]||0,(record?.end||0)-tk());
        var total=Math.max(remaining,record?.duration||cdLen(sid));
        var sc='scaleY('+(remaining/total).toFixed(3)+')';if(v._sc!==sc){v.style.transform=sc;v._sc=sc;}   // 11-29：沒變就不寫
        var label=el.querySelector('.hb-remaining');
        var lt=remaining>0?String(remaining>=10?Math.ceil(remaining/10):(remaining/10).toFixed(1)):'';
        if(label&&label.textContent!==lt)label.textContent=lt;
        if(!remaining)displayed.delete(sid);
        var qq=!!(queue && queue.sk === el.getAttribute('data-sk'));if(el.classList.contains('hb-q')!==qq)el.classList.toggle('hb-q', qq);
      });
    }, 100);
    return { on: hcOn, lane: lane, magic: magic, press: press, step: step, queued: function () { return queue && queue.sk; }, cdLeft: cdLeft, stats: stats, CD: CD, observed: observed,
      reset: function () { cdUntil = Object.create(null); displayed.clear();previousSpell='';queue = null; } };
  })();
  W.__afkHotcast = HC;

  // ── 鍵盤 ──
  document.addEventListener('keydown', function (e) {
    if (!on()) return;
    var i = KEYS.indexOf(e.key); if (i < 0) return;
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    var gs = document.getElementById('game-screen'); if (!gs || gs.classList.contains('hidden') || !P()) return;
    var t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
    if (locked()) return;   // 熱鍵列鎖住時 F5～F12 交還給瀏覽器（F5 可以重新整理網頁；玩家 2026-11-04 11:53）
    e.preventDefault(); if(!e.repeat)fire(i);
  }, true);

  W.addEventListener('resize', schedule);
  W.addEventListener('giran-mobile-layout', schedule);
  W.AFK_HOTBAR = { fire: fire, pick: pick, render: render, bar: bar, page:pageTo };
  schedule();
  console.log('[AFK-hotbar] 已啟用：道具熱鍵列 F5～F12');
})();

}catch(e){try{console.error("[pack] afk-hotbar.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ merged/hotbar-items.js */
/* Consumable hotkeys: use the native item path, cooldowns and restrictions. */
(function () {
  'use strict';
  const W=window;
  function describe(id) {
    const d=DB.items[id];if(!d||d.noUse||d.gmOnly)return null;
    const info={kind:'buff',keys:[],label:'效果結束後補用',manual:false};
    if(/potion_heal/.test(id)||['potion_strong','potion_ult'].includes(id)||d.ttmiHealPotion)return {...info,kind:'hp',label:'HP 低於設定比例'};
    if(d.ttmiAction==='mp')return {...info,kind:'mp',label:'MP 低於設定比例'};
    if(d.eff==='teleport_scroll'||d.ttmiAction==='returnTown')return {...info,kind:'escape',label:'HP 過低時脫離戰鬥',manual:d.ttmiAction==='returnTown'};
    if(d.ttmiAction==='antidote')return {...info,kind:'cleanse',label:'中毒時使用'};
    if(d.ttmiAction==='scroll'){
      const sk=DB.skills[d.ttmiSkill];if(!sk||sk.type!=='buff'||sk.summon||sk.awaken)return null;
      info.manual=true;info.keys=[sk.haste?'haste':d.ttmiSkill];return info;
    }
    if(d.ttmiAction&&!['buff','blue','thirdHaste','poly'].includes(d.ttmiAction))return null;
    if(d.ttmiBuff)info.keys.push(d.ttmiBuffFamily==='food'?'ttmi_food:'+id:'ttmi_'+(d.ttmiBuffFamily||'combat'));
    (d.ttmiHaste||[]).forEach(h=>info.keys.push(h.moveOnly?'ttmi_walk2':h.stage===1?'haste':h.stage===2?(h.mult>=1.3?'brave':'elfcookie'):'ttmi_haste3'));
    if(d.ttmiAction==='blue')info.keys.push('ttmi_blue');
    if(d.ttmiAction==='thirdHaste')info.keys.push('ttmi_haste3');
    if(d.ttmiAction==='poly'||d.eff==='poly')info.keys.push('poly');
    if(d.eff==='magicbarrier')info.keys.push('sk_magic_shield');
    if(d.type==='pot'&&d.dur>0&&['haste','brave','blue','cautious','elfcookie'].includes(d.eff))info.keys.push(d.eff);
    return info.keys.length?info:null;
  }
  function conditions(info){
    if(!info)return {};
    const base={smart:info.kind==='hp'?'HP ≤ 70%':info.kind==='mp'?'MP ≤ 50%':info.kind==='escape'?'HP ≤ 30%':info.label};
    if(['hp','mp','escape'].includes(info.kind))for(const n of [20,30,50,70,90])base[(info.kind==='mp'?'mp':'hp')+n]=(info.kind==='mp'?'MP':'HP')+' ≤ '+n+'%';
    return base;
  }
  function active(p,key){
    if(key==='haste'&&p._equipHaste)return true;
    if(['brave','elfcookie'].includes(key))return (p.buffs.brave||0)>0||(p.buffs.elfcookie||0)>0;
    if(key==='blue'&&(p.buffs.ttmi_blue||0)>0)return true;
    return (p.buffs[key]||0)>0;
  }
  function ready(p,id,info,cond){
    const d=DB.items[id];
    if(typeof reqAllowsClass==='function'&&!reqAllowsClass(d,p.cls))return false;
    if((d.ttmiMinLevel&&p.lv<d.ttmiMinLevel)||(d.ttmiMaxLevel&&p.lv>d.ttmiMaxLevel))return false;
    if(d.ttmiRiftOnly&&!(W.AFK_TTMI_ITEMS?.inRift?.()))return false;
    if(['hp','mp'].includes(info.kind)){
      if((p.cds?.pot||0)>0||(p.ttmiPotionRemaining||0)>0)return false;
      if(info.kind==='hp'&&typeof pvpArenaPotionBlocked==='function'&&pvpArenaPotionBlocked())return false;
    }
    if(['hp','mp','escape'].includes(info.kind)){
      const mp=info.kind==='mp',v=mp?p.mp:p.hp,max=mp?p.mmp:p.mhp,threshold=/^(hp|mp)(20|30|50|70|90)$/.test(cond||'')?Number(cond.slice(2)):mp?50:info.kind==='escape'?30:70;
      if(!(max>0&&v<max&&v/max*100<=threshold))return false;
      if(info.kind==='escape'){
        if(!(mapState.mobs||[]).some(m=>m&&!m._dead&&m.curHp>0))return false;
        if(state.ticks<(state._manualTpUntil||0))return false;
      }
      return true;
    }
    if(info.kind==='cleanse')return ['poison','venom','deadlyPoison'].some(k=>(p.statuses?.[k]||0)>0);
    if(info.keys.includes('sk_magic_shield')&&(p.magicShieldCd||0)>0)return false;
    return info.keys.some(k=>!active(p,k));
  }
  let owner=null,next=0,lastTick=-1;
  function step(){
    const p=typeof player!=='undefined'?player:null,t=Number(typeof state!=='undefined'&&state.ticks)||0;
    if(owner!==p||t<lastTick){owner=p;next=0;}lastTick=t;
    if(!p||!p.cls||!state.running||p.dead||!(p.hp>0)||t<next||!W.AFK_HOTBAR)return;
    if(W.AFK_TOGGLES&&!W.AFK_TOGGLES.enabled('hotbar'))return;
    if(typeof inAbsBarrier==='function'&&inAbsBarrier())return;
    if(['stone','paralyze','freeze','stun','sleep'].some(k=>(p.statuses?.[k]||0)>0))return;
    const b=W.AFK_HOTBAR.bar(),au=p._afkHotbarAuto||[],cond=p._afkHotbarCond||[];
    for(let i=0;i<8;i++){
      if(!au[i])continue;
      const info=describe(b[i]);if(!info||!ready(p,b[i],info,cond[i]))continue;
      const it=(p.inv||[]).find(x=>x.id===b[i]&&!x.lock&&(x.cnt==null||x.cnt>0));if(!it)continue;
      // Never buy supplies here. Preserve all native class, map, PvP and item guards.
      const before=it.cnt==null?1:it.cnt;next=t+(info.kind==='escape'?50:10);
      useItem(it.uid,!info.manual,true);
      const left=p.inv.find(x=>x.uid===it.uid);
      if(!left||(left.cnt==null?1:left.cnt)<before)W.AFK_HOTBAR.render();
      return;
    }
  }
  const original=W.autoActions;
  if(typeof original==='function')W.autoActions=function(){const r=original.apply(this,arguments);step();return r;};
  W.AFK_HOTBAR_ITEMS={describe,conditions,ready,step};
})();

}catch(e){try{console.error("[pack] merged/hotbar-items.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-npcspace.js */
/* ============================================================================
 * afk-npcspace.js — 村莊 NPC 不擠在一起（玩家 2026-10-27：燃柳村 NPC 疊成一團）
 *
 * 原因：核心每個村莊有一組 NPC 站位（TOWN_NPC_SPOTS），外掛後來加的 NPC 超過站位數時，
 *   核心只把它們「往右下挪 3%／2%」疊在原站位旁邊（燃柳村只有 1 個站位、卻有 5 個 NPC）。
 * 做法：
 *   ① 站位太少的村莊補上手調的站位（依背景圖的空地挑）
 *   ② 每次畫完村莊，檢查名牌有沒有互相重疊（左右 13%、上下 6% 以內算重疊）；
 *      重疊的那一個改站到「附近、不跟任何人重疊」的空位（先找該村還沒用到的站位，再找附近格點）
 *   只動畫面上的位置，不動資料。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'npcspace', name: '村莊 NPC 不擠在一起', desc: 'NPC 名牌重疊時自動換到附近的空位', group: '遊戲介面' });
  var on = function () { return !T || T.enabled('npcspace'); };

  // ① 補站位（x%, y%；依背景空地）
  var EXTRA = {
    // 燃柳村莊：歐斯＝鍛造屋前院（核心）｜廣場中央偏左｜廣場下方｜下方右側路口｜左側屋前空地｜右側小屋前
    town_gludio: [[62, 36], [30, 62], [44, 76], [60, 70], [22, 46], [66, 50]],
    // 長老會議廳：補議場左右兩側石板
    town_elder_council: [[50, 38], [63, 60], [36, 62], [50, 76]],
    // 沉默洞穴：補右下與上方
    town_silent: null
  };
  try {
    if (typeof TOWN_NPC_SPOTS !== 'undefined') Object.keys(EXTRA).forEach(function (t) {
      var add = EXTRA[t]; if (!add) return;
      var cur = TOWN_NPC_SPOTS[t] || [];
      if (cur.length < add.length) TOWN_NPC_SPOTS[t] = add.map(function (p, i) { return cur[i] || p; }).concat(cur.slice(add.length));
    });
  } catch (e) {}

  // ①b 指定站位（玩家 2026-10-27：奇岩右半邊 NPC 擠成一團）：外掛新增的 NPC 改站到廣場空地
  var PIN = {
    town_giran: { npc_junk_scholar: [36, 47], npc_ttmi_workshop: [46, 24] },
    town_aden: { npc_ttmi_archive: [24, 82] }
  };
  try {
    if (typeof TOWN_NPC_POS_OVERRIDE !== 'undefined') Object.keys(PIN).forEach(function (t) {
      var o = TOWN_NPC_POS_OVERRIDE[t] = TOWN_NPC_POS_OVERRIDE[t] || {};
      Object.keys(PIN[t]).forEach(function (id) { if (!o[id]) o[id] = PIN[t][id]; });
    });
  } catch (e) {}

  // ①c 散開站位（玩家 2026-10-28：每張地圖的 NPC 不要過度集中）——依背景圖空地手挑，蓋過核心與各外掛給的位置
  //   新四城（奇岩城、妖魔堡、侏儒城、亞丁城）原本沒有站位表，全擠在畫面中央一排；亞丁城鎮外掛加的 NPC 集中在左下廣場
  var LAYOUT = {
    town_giran_castle: { npc_wh_giran: [20, 50], npc_ally_giranc: [42, 32], npc_giran_guard: [68, 46], npc_esti: [24, 80], npc_tros: [24, 80], npc_track_giran: [60, 86] },
    town_orc_fortress_castle: { npc_wh_orc_fortress: [24, 46], npc_ally_orc_fortressc: [56, 40], npc_orc_fortress_guard: [46, 62], npc_esti: [78, 50], npc_tros: [78, 50], npc_track_orc_fortress: [74, 80] },
    town_dwarf_castle_castle: { npc_wh_dwarf_castle: [76, 30], npc_ally_dwarf_castlec: [84, 62], npc_dwarf_castle_guard: [68, 80], npc_esti: [40, 88], npc_tros: [40, 88], npc_track_dwarf_castle: [90, 86] },
    town_aden_castle: { npc_wh_aden: [32, 44], npc_ally_adenc: [58, 36], npc_aden_guard: [48, 56], npc_esti: [56, 80], npc_tros: [56, 80], npc_track_aden: [32, 70], npc_traitor_ira: [80, 72] },
    // 席琳神殿（Ping 11-12：人太多，米恩拿掉、守墓人搬去貝希摩斯，剩下的重新排）：右邊圓形廣場＝席琳與次元相關，左邊石板路＝其他
    town_sherine: { npc_sherine: [70, 46], npc_afk_riftgate: [90, 38], npc_afk_dimsmith: [86, 60], npc_afk_elena: [56, 54], npc_afk_trilogy: [66, 60], npc_afk_zal: [76, 68], npc_afk_storyteller: [60, 72],
      npc_afk_josda: [46, 64], npc_ally_sherine: [34, 76], npc_kyo_sigh: [26, 60], npc_afk_skillup: [36, 48], npc_io: [22, 40], npc_afk_brace: [30, 32] },
    town_aden: { npc_aden_leo: [40, 33], npc_dragon_lindvior: [64, 60], npc_zomg: [56, 68], npc_ttmi_archive: [28, 76], npc_ally_aden: [46, 76] }
  };
  try {
    if (typeof TOWN_NPC_POS_OVERRIDE !== 'undefined') Object.keys(LAYOUT).forEach(function (t) {
      var o = TOWN_NPC_POS_OVERRIDE[t] = TOWN_NPC_POS_OVERRIDE[t] || {};
      Object.keys(LAYOUT[t]).forEach(function (id) { o[id] = LAYOUT[t][id]; });
    });
  } catch (e) {}
  W.__afkNpcLayout = LAYOUT;

  // ② 名牌重疊就換位
  var DX = 13, DY = 6;
  var clash = function (a, b) { return Math.abs(a.x - b.x) < DX && Math.abs(a.y - b.y) < DY; };
  var candidates = function (townId, p) {
    var out = [];
    try { (TOWN_NPC_SPOTS[townId] || []).forEach(function (s) { out.push({ x: s[0], y: s[1], spot: 1 }); }); } catch (e) {}
    for (var r = 1; r <= 6; r++) {
      for (var a = 0; a < 12; a++) {
        var ang = a / 12 * Math.PI * 2, x = p.x + Math.cos(ang) * r * 6, y = p.y + Math.sin(ang) * r * 4;
        if (x >= 10 && x <= 90 && y >= 28 && y <= 88) out.push({ x: Math.round(x), y: Math.round(y) });
      }
    }
    return out;
  };
  var spread = function (townId) {
    var map = document.getElementById('town-npc-map'); if (!map) return;
    var els = Array.prototype.slice.call(map.querySelectorAll('.town-npc'));
    if (els.length < 2) return;
    var placed = [];
    els.forEach(function (el) {
      var p = { x: parseFloat(el.style.left), y: parseFloat(el.style.top) };
      if (!isFinite(p.x) || !isFinite(p.y)) return;
      if (!placed.some(function (q) { return clash(p, q); })) { placed.push(p); return; }
      var best = null, bd = Infinity;
      candidates(townId, p).forEach(function (c) {
        if (placed.some(function (q) { return clash(c, q); })) return;
        var d = Math.hypot((c.x - p.x) * 16 / 9, c.y - p.y) - (c.spot ? 8 : 0);   // 優先用村莊原本的站位
        if (d < bd) { bd = d; best = c; }
      });
      if (!best) { placed.push(p); return; }
      el.style.left = best.x + '%'; el.style.top = best.y + '%'; el.style.zIndex = Math.round(best.y * 10);
      placed.push(best);
    });
  };
  if (typeof W.renderTownNPCMap === 'function') {
    var o = W.renderTownNPCMap;
    W.renderTownNPCMap = function (townId) {
      var r = o.apply(this, arguments);
      try { if (on()) spread(townId || (typeof mapState !== 'undefined' && mapState.current)); } catch (e) {}
      return r;
    };
  }
  W.AFK_NPCSPACE = { spread: spread };
})();

}catch(e){try{console.error("[pack] afk-npcspace.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-dex-extra.js */
/* ============================================================================
 * afk-dex-extra.js — 掉落查詢「外掛掉落」登記表（玩家 2026-10-27：怪物掉落查詢沒有同步更新）
 *
 * 原因：掉落查詢只讀遊戲的掉落表（MOB_DROPS 等 6 張）。後來加的副本與模式（席琳夢域鏡、吉爾塔斯、
 *   謀叛者的低語、暗夢星迴、失去光輝的碎片、詞綴擴充、套裝活動品…）是在「打倒怪物時」用程式直接發東西，
 *   不在掉落表裡 → 查詢顯示「沒有固定取得途徑」、頭目卡寫「無專屬掉落表」。
 * 做法：在這裡統一登記，掉落查詢與小百科讀這張表：
 *   drop(怪物名, 物品id, 機率%, 附註, 固定機率)  → 列進該怪的掉落表（固定機率＝不吃席琳倍率）
 *   acq(物品id, 一行取得方式)                    → 物品詳情的「取得方式」
 *   sellLike([物品id…], 既有商品id)              → 跟著某件既有商品一起賣（外掛包了商店函式、不在 SHOP_LISTS 的）
 * 以後新增「程式發放」的掉落，記得在這裡補一行。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window;
  var X = W.AFK_DEX_EXTRA = W.AFK_DEX_EXTRA || { drops: {}, acquire: {}, shopLike: [], rev: 0 };
  X.drop = function (mob, id, pct, note, fixed) { (X.drops[mob] = X.drops[mob] || []).push([id, pct, note || null, !!fixed]); X.rev++; };
  X.acq = function (id, txt) { X.acquire[id] = txt; X.rev++; };
  X.sellLike = function (ids, like) { X.shopLike.push({ ids: ids, like: like }); X.rev++; };
  X.dropsOf = function (mob) { return (X.drops[mob] || []).filter(function (e) { return typeof DB !== 'undefined' && DB.items[e[0]]; }); };
  if (typeof DB === 'undefined' || !DB.items || !DB.mobs) return;
  var antFinal = function () { return W.__afkAntFinal || '被侵蝕的時空安塔瑞斯'; };

  // ── 吉爾塔斯副本「異界祭壇」（afk-giltas）──
  X.drop('吉爾塔斯', 'afk_gt_frag_up', 100, '受詛咒的聖地才掉', true);
  X.drop('冥皇丹特斯', 'afk_gt_frag_down', 100, '謀叛者的低語', true);
  X.drop('真‧死亡騎士 冥皇丹特斯', 'afk_gt_orb', 100, '崩壞的長老會議廳・身上沒有才掉', true);
  X.drop('真‧吉爾塔斯', 'sherine_crystal', 100, '50～100 顆', true);
  X.drop('真‧吉爾塔斯', 'afk_asc_shard', 100, '2～5 個', true);
  X.drop('真‧吉爾塔斯', 'wpn_gt_sword', 1, '唯一', true);
  X.drop('真‧吉爾塔斯', 'afk_asc_card_spacetime_giltas', 1, '唯一', true);
  X.acq('afk_gt_frag_up', '受詛咒的黑暗妖精聖地「吉爾塔斯」必掉。');
  X.acq('afk_gt_frag_down', '謀叛者的低語（亞丁城副本）第三層「冥皇丹特斯」必掉。');
  // ── 次元裂縫的材料（11-18 Ping：寫清楚從哪裡來、拿去做什麼；機率與公式不寫）──
  var RG = '次元裂縫', GATE = '席琳神殿「裂縫之門」';
  X.acq('afk_dim_crystal', RG + '裡打倒怪物偶爾會留下。用在守護者之戒、席琳遺骸淬鍊、次元遺物。');
  X.acq('afk_rift_shard', RG + '的頭目一定會留下幾個，一般怪偶爾掉。無盡的裂縫入場、守護者之戒都要用。');
  X.acq('afk_star_dust', RG + '裡的怪偶爾掉。在席琳神殿「次元的鍛造師」加上血龍鑽合成異化星塵。');
  X.acq('afk_split_dust', RG + '裡的怪偶爾掉。在席琳神殿「次元的鍛造師」加上血龍鑽合成聚合的蔑視塵埃。');
  X.acq('afk_star_core', RG + '裡的怪很少掉；無盡的裂縫越往深處越常見。無盡的裂縫入場要用。');
  X.acq('afk_mio_dim', RG + '裡極少見，頭目比一般怪容易，隊伍人越多越容易。密奧之卡升到第五、六階，以及解放起源、解放創世要用。');
  X.acq('afk_dim_xcrystal', GATE + '的副本頭目偶爾留下，隊伍人越多越容易遇到。製作與強化次元遺物、覺醒神話技能書都要用。');
  X.acq('afk_alien_dust', '席琳神殿「次元的鍛造師」：破碎星光塵埃加上血龍鑽合成。強化次元遺物與次元支配（縫天★）要用。');
  X.acq('afk_merge_dust', '席琳神殿「次元的鍛造師」：分裂的蔑視塵埃加上血龍鑽合成。刻幻聖紋要用。');
  X.acq('afk_dimlib_stone', '席琳神殿「次元的鍛造師」：用昇華支配強化石換。強化阿納金的號角要用。');
  X.acq('afk_time_mirror', '佩特拉後裔村「時光的引路人」：用倒影之鏡換。開啟時光副本、強化次元遺物、重抽次元遺物的套裝都要用。');
  X.acq('afk_rd_sand', GATE + '的「哈汀的時空・裂縫」「謀叛者的低語・裂縫」「回到過去的時光・裂縫」，以及時光副本。席琳遺骸淬鍊、之魂憶起要用。');
  X.acq('afk_rd_water', GATE + '的「謀叛者的低語・裂縫」「回到過去的時光・裂縫」偶爾撿到，時光副本也有機會。席琳遺骸淬鍊、之魂憶起要用。');
  X.acq('afk_rd_scale', GATE + '的「四龍副本・裂縫」：打倒龍時取得。');
  X.acq('afk_rd_feather', RG + '開著時，傲慢之塔 91～100 樓的怪偶爾掉；墮光天使 阿納金也會留下。10 片可以召喚阿納金。');
  X.acq('afk_rd_echo', GATE + '的墮光天使 阿納金第 3～5 形態留下。50 個可以進次元藝能「號角」的副本。');
  X.acq('afk_rd_pick', GATE + '的墮光天使 阿納金留下。在席琳神殿「次元的鍛造師」換成武器、防具或飾品用的昇華支配強化石。');
  X.acq('afk_rd_mirror', GATE + '的「倒影迴廊」，時光副本也有機會。次元時空進化要用；在佩特拉後裔村「時光的引路人」換時光之鏡。');
  X.acq('afk_rd_ember', GATE + '的「燃燼礦坑」：鑽機撐得越久挖得越多。50 個可以進次元藝能「熾燼」的副本。');
  X.acq('afk_rd_ink', GATE + '的「漂流的墓船」：深淵的大王烏賊留下，時光副本也有機會。50 個可以進次元藝能「墨」的副本。');
  X.acq('afk_rd_neptune', GATE + '的「漂流的墓船」深處撿到，時光副本也有機會。50 個可以進次元藝能「海」的副本。');
  X.acq('afk_rd_eclipse', GATE + '的「星墜的祭壇」：星蝕者留下。黃道星卡升到歸一要用。');
  X.acq('afk_rd_hmark', GATE + '的「哈汀的時空・裂縫」，時光副本也有機會。50 個可以進次元藝能「哈汀」的副本。');
  X.acq('afk_rd_thread', GATE + '的「封印戰」與「無盡的裂縫」留下。');
  X.acq('afk_rd_remnant', GATE + '的「封印戰」與「無盡的裂縫」深處留下，時光副本也有機會。50 個可以進次元藝能「殘光」的副本。');
  X.acq('afk_anakin_horn', GATE + '：第一次打倒墮光天使 阿納金第 5 形態時取得（每個角色一支）。');
  [['afk_guard_rift_glim', '裂縫碎光'], ['afk_guard_rift_memory', '席琳的水之記憶'], ['afk_guard_rift_thread', '天空的縫線'], ['afk_guard_rift_sand', '凝結的時之沙'], ['afk_guard_rift_scale', '侵蝕龍鱗']].forEach(function (x) {
    X.acq(x[0], '開了守護者之戒的欄位後，在次元裂縫拿到「' + x[1] + '」時，會同時拿到一樣多的這個。只用在守護者之戒。');
  });
  X.acq('afk_dim_essence', '席琳神殿「藝能的守門人」：用地獄精華換。解放、升星次元藝能要用。');
  X.acq('afk_dim_stardust', '席琳神殿「藝能的守門人」：用至暗星塵換。解放、升星次元藝能要用。');
  ['horn', 'light', 'ember', 'ink', 'sea', 'hardin'].forEach(function (k) { X.acq('afk_art_' + k, '席琳神殿「藝能的守門人」的藝能副本：打倒你自己的倒影時留下。解放、升星對應的次元藝能要用。'); });
  X.acq('afk_rune_dim', 'GD之子的期待的頭目很少留下；佩特拉後裔村「時光的引路人」的時光副本偶爾撿到。符文升星要用。');
  ['afk_rune_dim2', 'afk_rune_dim3'].forEach(function (id) { X.acq(id, '佩特拉後裔村「時光的引路人」的時光副本偶爾撿到。符文升星要用。'); });
  X.acq('afk_eye_four', '威頓村「米米」：四種次元魔眼合成（每個角色一顆）。');
  // ── 劇情「吞噬天空的光」「伊娃的水」的任務道具（afk-riftquest）──
  (function () {
    var H1 = '劇情任務「吞噬天空的光」進行到該章時，', H2 = '劇情任務「伊娃的水」進行到該章時，', T = '收齊為止。';
    X.acq('afk_rq_ero', H1 + '次元裂縫開著、在野外打倒一般怪必定取得，' + T);
    X.acq('afk_rq_stay', H1 + '次元裂縫開著、在村莊以外連續撐過 10 分鐘取得（回村、倒下、關掉裂縫會重算）。');
    X.acq('afk_rq_root', H1 + '次元裂縫開著、在精靈墓穴打倒一般怪必定取得，' + T);
    X.acq('afk_rq_heart', H1 + '次元裂縫開著、打倒深淵之主必定取得，' + T);
    X.acq('afk_rq_seed', H1 + '次元裂縫開著、在日出之國的東之地、西之地、北之地、城墎各打倒一隻怪取得一顆。');
    X.acq('afk_rq_charm', H1 + '次元裂縫開著、在日出之國的東之地、西之地、北之地、城墎打倒一般怪必定取得，' + T);
    X.acq('afk_rq_plume', H1 + '次元裂縫開著、在傲慢之塔 91～100 樓打倒一般怪必定取得，' + T);
    X.acq('afk_rq_oracle', H1 + '每打倒一次墮光天使 阿納金（任一形態）取得一份，' + T);
    X.acq('afk_rq_assent', H1 + '在次元裂縫裡打倒安塔瑞斯、法利昂、巴拉卡斯、林德拜爾（巢穴或四龍副本・裂縫都算），每條龍一片。');
    X.acq('afk_rq_log', H1 + '在「漂流的墓船」打倒深淵的大王烏賊取得。');
    X.acq('afk_rq_page', H1 + '在「星墜的祭壇」打倒星蝕者 艾斯崔亞取得。');
    X.acq('afk_rq_evaw', H2 + '次元裂縫開著、在伊娃王國打倒一般怪必定取得，' + T);
    X.acq('afk_rq_refl', H2 + '在「倒影迴廊」打倒映照者 米菈取得。');
    X.acq('afk_rq_oath', H2 + '次元裂縫開著、在傲慢之塔頂打倒土、水、風、火精靈王，每位一份。');
    X.acq('afk_rq_tear', H2 + '次元裂縫開著、在伊娃王國打倒一般怪必定取得，' + T);
    X.acq('afk_rq_word', H2 + '打倒墮光天使 阿納金（任一形態）取得。');
  })();
  X.acq('afk_gt_key', '長老會議廳 NPC「次元裂隙」：次元時空鑰匙碎片(上)＋(下) 組成。交出鑰匙進入異界祭壇（席琳夢域鏡限定、每個角色每天通關一次）。');
  X.acq('afk_gt_orb', '崩壞的長老會議廳「真‧死亡騎士 冥皇丹特斯」：身上沒有寶珠時必掉。帶在身上＝全隊免疫真‧吉爾塔斯的致死圓形結界。');
  X.acq('wpn_gt_sword', '吉爾塔斯副本・異界祭壇：打倒第三層「真‧吉爾塔斯」通關時很少見地出現（唯一）。');

  // ── 謀叛者的低語（afk-traitor）：主謀三人另外掉 ──
  ['冥皇丹特斯', '反王肯恩(謀叛)', '魔女賽尼斯(謀叛)'].forEach(function (n) {
    X.drop(n, 'sherine_crystal', 100, '20～40 顆', true);
    X.drop(n, 'afk_asc_shard', 30, '1～3 個', true);
  });

  // ── 席琳夢域鏡（afk-dreamhell）──
  X.acq('afk_dream_crystal', '席琳夢域鏡：一般怪常常掉 1 顆，頭目一定掉 3 顆。暗夢星迴的頭目有時會留下三個隨機的昇華支配材料，也可能是這個。');
  X.acq('afk_hell_essence', '席琳夢域鏡：頭目一定掉 1 個。暗夢星迴的頭目有時會留下三個隨機的昇華支配材料，也可能是這個。');
  ['earth', 'water', 'wind', 'fire'].forEach(function (k) {
    X.acq('afk_contempt_' + k, function () {
      return '席琳夢域鏡：Lv80 以上頭目必掉一顆（四屬性隨機）；滅魔蔑視水晶碎片 100 個合成 1 顆。' + (k === 'earth' ? '「' + antFinal() + '」（任何模式）必掉。' : '') + '暗夢星迴頭目的隨機材料也可能抽到。';
    });
  });
  X.acq('afk_contempt_shard', '席琳夢域鏡的一般怪偶爾掉。100 個合成 1 顆滅魔蔑視水晶。');
  X.acq('afk_abyss_key', '四大龍副本裡的怪偶爾掉（席琳夢域鏡比較常見，瘋狂的席琳世界極少）。暗夢星迴頭目的隨機材料也可能是這個。');
  X.acq('afk_dark_stardust', '燃柳村「哈瑪大師」：地獄精華 20 個合成（有機會失敗）。暗夢星迴頭目的隨機材料也可能是這個。');
  X.acq('afk_dream_dust', '暗夢星迴的頭目有時會留下三個隨機的昇華支配材料，這是其中最難抽到的幾種之一。');
  ['wpn', 'arm', 'acc'].forEach(function (k) {
    X.acq('afk_asc_stone_' + k, '席琳夢域鏡：白金卡全部收集滿以後，打怪極少見地掉（三種隨機一種）；也可以在萊利的輔佐官用 500 積分指定兌換。');
  });
  X.acq('afk_asc_shard', '席琳夢域鏡：白金卡全部收集滿以後，打怪很少見地掉；謀叛者的低語（席琳夢域鏡）的主謀三人常常留下 1～3 個；真‧吉爾塔斯通關一定給 2～5 個。');
  X.acq('afk_cancel_scroll', '燃柳村「哈瑪大師」販售（每張 10 顆龍之鑽石）。帶在身上時，暗夢星迴頭目張開聖結界會自動用掉 1 張；隊伍裡有人會魔法相消術時先讓他放，3 秒後聖結界還在才用卷軸。');
  X.acq('sherine_crystal', '席琳的世界：被席琳化的怪會掉；謀叛者的低語的主謀三人一定掉（席琳夢域鏡 20～40、瘋狂席琳 10～20、席琳的世界 5～10、一般 2～5 顆）；真‧吉爾塔斯通關一定給 50～100 顆。');

  // ── 暗夢星迴（afk-dreamstar）：六種時空材料 ──
  ['afk_ts_contempt_earth', 'afk_ts_contempt_water', 'afk_ts_contempt_wind', 'afk_ts_contempt_fire', 'afk_ts_dark_stardust', 'afk_ts_dream_dust'].forEach(function (id) {
    X.acq(id, '暗夢星迴・星迴試煉（時空裂痕入口）：打倒頭目才會掉，必掉六種時空材料其中一種（隨機）；15 分鐘自爆或中途離開都拿不到。六種集齊＋Lv100 → 可進入時空裂痕-冥王域轉生。');
  });
  X.acq('afk_card_pick', '暗夢星迴的頭目、四大龍副本的最終王極少見地掉。使用後可自選任一隻怪的鑽石卡。');

  // ── 失去光輝的碎片（afk-lostshard）──
  Object.keys(DB.items).forEach(function (id) {
    if (!/^afk_lost_/.test(id)) return;
    var base = id.replace(/^afk_lost_/, 'afk_'), bn = (DB.items[base] || {}).n || '對應材料';
    X.acq(id, '席琳夢域鏡：一般怪偶爾掉 1 個，頭目一定掉 5 個（每個隨機一種）；最終頭目決戰不掉。在燃柳村「哈瑪大師」用 100 個，加上龍之鑽石 500、席琳結晶 1,000，換 1 個「' + bn + '」。');
  });

  // ── 詞綴擴充（afk-affix-plus）──
  X.acq('afk_dmark_shard', '燃柳村「龍紋師 艾格尼絲」：同一條龍的心、爪、眼、牙、肉、骨、血、鱗各 1 個換 1 個（龍的材料在四大龍副本掉落）。');
  X.acq('afk_dmark_stone', '燃柳村「龍紋師 艾格尼絲」：龍印碎片 20 個換 1 顆。');
  ['wpn', 'arm'].forEach(function (k) { [[1, 100, '一'], [2, 500, '二'], [3, 800, '三']].forEach(function (t) { X.acq('afk_bless_' + k + '_' + t[0], '燃柳村「龍紋師 艾格尼絲」：' + t[1] + ' 張「祝福的 對' + (k === 'wpn' ? '武器' : '盔甲') + '施法的卷軸」換 1 張（' + t[2] + '階）。'); }); });
  X.acq('afk_dres_shard', '席琳夢域鏡：一般怪很少掉，頭目一定掉 1 個。100 個可以在燃柳村「龍紋師 艾格尼絲」賦予「闇龍的抵抗者」。');

  // ── 符文石與時空裂痕重做（afk-runedata／afk-rift2）──
  X.acq('afk_lament_dust', '時空裂痕（席琳模式）：一般怪偶爾掉，頭目常常掉（等級越高越常見），撐到第 60 分鐘以後頭目一定掉。');
  X.acq('afk_lament_shard', '時空裂痕（瘋狂席琳模式）：一般怪偶爾掉，頭目常常掉（等級越高越常見），撐到第 60 分鐘以後頭目一定掉。');
  X.acq('afk_lament_stone', '時空裂痕（夢域鏡席琳模式）：一般怪偶爾掉，頭目常常掉（等級越高越常見），撐到第 60 分鐘以後頭目一定掉。');
  X.acq('afk_lament_crystal', '燃柳村「符文師 佐爾頓」：哀石塵埃 150 個換 1 個。');
  X.acq('afk_lament_essence', '燃柳村「符文師 佐爾頓」：哀石碎片 150 個換 1 個。');
  X.acq('afk_lament_gem', '燃柳村「符文師 佐爾頓」：哀石 150 個換 1 個。');
  X.acq('afk_miasma_stone', '時空裂痕（席琳模式）撐滿 60 分鐘完全通關：100 個。');
  X.acq('afk_bone_stone', '時空裂痕（瘋狂席琳模式）撐滿 60 分鐘完全通關：50 個。');
  X.acq('afk_void_stone', '時空裂痕（夢域鏡席琳模式）撐滿 60 分鐘完全通關：10 個；夢域鏡撐過 55 分鐘的結算也可能給。');
  X.acq('afk_fate_unlock', '燃柳村「符文師 佐爾頓」：瘴氣魔石 1,000、骸骨魔石 500、破空石 100 換 1 個。');
  X.acq('afk_runebox_1', '時空裂痕（席琳模式）的結算獎勵；頭目也極少見地掉。');
  X.acq('afk_runebox_2', '時空裂痕的結算獎勵（瘋狂席琳撐 9～55 分、夢域鏡撐 9～35 分）；瘋狂席琳模式的頭目也極少見地掉。');
  X.acq('afk_runebox_3', '時空裂痕的結算獎勵（瘋狂席琳撐 55 分以上或完全通關、夢域鏡撐 35～55 分）；夢域鏡模式的頭目也極少見地掉。');
  ((window.__afkRuneData || {}).list || []).forEach(function (r) { X.acq(r.id, '打開「失去光芒的符文石（' + window.__afkRuneData.STAGE_N[r.stage] + '）」隨機取得。'); });

  // ── 遺物第二詞綴重洗（afk-relicreroll）──
  X.acq('afk_reverie_incense', '席琳夢域鏡的四龍巢穴：各區頭目一定掉 2 個、最終龍一定掉 5 個，一般怪偶爾掉 1 個。');
  X.acq('afk_reverie_crystal', '銀騎士村「艾彼迪爾」：回夢香塵 20 個換 1 個。用來重洗遺物的第二詞綴（另需一件 +10 遺物）。');

  // ── 套裝活動品（afk-sets）：所有頭目 0.05% 掉其中一件 ──
  Object.keys(DB.items).forEach(function (id) {
    var d = DB.items[id]; if (!d || !/^afk_(set_vg_|acc_)/.test(id)) return;
    if (!/^afk_acc_(love|miracle|hope|luck|passion|truth|w11|b11|r11|tr|11)_/.test(id) && !/^afk_set_vg_/.test(id)) return;
    X.acq(id, '活動品：打倒任何頭目時極少見地掉一件活動飾品（營養滿分、慈愛、奇蹟、希望、幸運、熱情、真實、11 週年、修練者隨機一件）。攻城的敵人、暗夢星迴不會掉。');
  });

  // ── 生命之葉（afk-ttmi-items，2026-10-27）：所有頭目與首領固定 1%，不吃倍率 ──
  Object.keys(DB.items).forEach(function (id) {
    if (DB.items[id].n !== '生命之葉') return;
    X.acq(id, '所有頭目、名字裡有「首領」的怪偶爾掉（組隊或換世界都一樣，不會變多；攻城守軍與星迴試煉不掉）。工匠薩克復原失去氣息的古物時使用。');
  });

  // ── 劇情「水面下的證詞」（afk-dreamquest）的任務道具：任務進行到該章、在席琳夢域鏡世界打倒指定對象必定取得 ──
  (function () {
    var mn = function (id) { try { return (W.AFK_EXTRA && W.AFK_EXTRA.mapName) ? W.AFK_EXTRA.mapName(id) : id; } catch (e) { return id; } };
    var HEAD = '劇情任務「水面下的證詞」進行到該章時，在席琳夢域鏡世界', TAIL = '必定取得，收齊為止。';
    var byMap = function (id, map, who) { X.acq(id, function () { return HEAD + '的' + mn(map) + '打倒' + who + TAIL; }); };
    var byMobs = function (id, mobs, note) { mobs.forEach(function (m) { X.drop(m, id, 100, '任務進行中', true); }); X.acq(id, HEAD + '打倒' + mobs.join('、') + TAIL + (note || '')); };
    byMap('afk_dq_drop', 'eva_kingdom', '任一怪物');
    byMap('afk_dq_grace', 'pride_91_100', '一般怪');
    byMap('afk_dq_stair', 'pride_91_100', '一般怪');
    byMap('afk_dq_plan', 'zone_41', '任一怪物');
    byMap('afk_dq_dew', 'tikal_deep', '任一怪物');
    byMobs('afk_dq_ledger', ['邪惡的鐮刀死神', '邪惡的鐮刀死神(支配)']);
    byMobs('afk_dq_note', ['哈汀之影']);
    byMobs('afk_dq_book', ['提卡爾杰弗雷庫(雄)', '提卡爾杰弗雷庫(雌)'], '雄、雌各算 2 本。');
    byMobs('afk_dq_echo', ['真‧吉爾塔斯']);
    byMobs('afk_dq_sutra', ['長老．琪娜', '長老．安迪斯', '長老．巴塔斯', '長老．巴洛斯', '長老．巴陸德', '長老．拉曼斯', '長老．泰瑪斯', '長老．艾迪爾'], '每位長老只算一次。');
    X.acq('afk_dq_scar', HEAD + '打倒四龍（安塔瑞斯、法利昂、巴拉卡斯、林德拜爾）' + TAIL + '每條龍只算一次。');
    X.acq('afk_dq_eye', HEAD + '打倒暗夢星迴的夢境者投影' + TAIL);
    X.acq('afk_dq_wedge', '劇情任務「水面下的證詞」進行到該章時，在席琳夢域鏡的時空裂痕撐過 30 分鐘，結算時取得。');
    X.acq('afk_dq_lens', '劇情任務「水面下的證詞」最後一章「監視之眼」第一次完成的獎勵（不會消耗）。');
  })();
  // ── 世界事件「克特的追殺令」（afk-kurt-hunt）──
  X.acq('afk_kurt_order', '世界事件「克特的追殺令」：打倒前來追殺王族的克特必定取得 1 張。');

  // ── 各系統的專屬道具：沒有登記過取得方式的，至少指到小百科講這個系統的分頁（全部外掛載入完才掃一次）──
  var fillByPrefix = function () {
    var see = function (tab) { return '取得方式與用途見小百科「' + tab + '」分頁。'; };
    var RULES = [
      [/^afk_qw40_/, '說話之島「新手指導員 莉娜」的新手任務獎勵：接下後打倒 30 隻怪物交回（Lv50 以下才能接，每個角色一把，可以用到 Lv40）。'],
      [/^afk_qw60_/, '說話之島「新手指導員 莉娜」：完成 30 級職業試煉後領取，或用 5 枚狩獵徽章交換（每個角色一把，可以用到 Lv60）。'],
      [/^afk_arw(bag)?_/, '歐瑞村莊的箭矢工匠「門蘇」製作。'],
      [/^afk_(soul|dull|brace|abyss|will|yin)_/, see('靈魂石')],
      [/^afk_rune_/, see('符文系統')],
      [/^afk_(sigil|mio)_/, see('密奧與聖紋')],
      [/^afk_(zd|rd|dim|cloth)_/, see('次元裂縫')],
      [/^afk_blood_dia$/, '潘朵拉黑市用龍之鑽石兌換。用途見小百科「次元裂縫」分頁。'],
      [/^afk_guard_/, see('守護者之戒')],
      [/^afk_rift_/, see('時空裂痕')],
      [/^afk_(rb|we)_/, see('世界事件與地區霸主')],
      [/^afk_kurt_helm$/, see('世界事件與地區霸主')],
      [/^afk_engrave_/, see('星途遠征')],
      [/^afk_hunter_/, see('冒險者')],
      [/^afk_set_/, see('套裝')],
      [/^afk_(hp|hd)_/, see('劇情任務')]
    ];
    try {
      Object.keys(DB.items).forEach(function (id) {
        if (id.charCodeAt(0) !== 97 || id.indexOf('afk_') !== 0 || id.indexOf('~') >= 0 || X.acquire[id]) return;
        for (var i = 0; i < RULES.length; i++) if (RULES[i][0].test(id)) { X.acquire[id] = RULES[i][1]; break; }
      });
      X.rev++;
    } catch (e) {}
  };
  if (document.readyState === 'complete') setTimeout(fillByPrefix, 0); else W.addEventListener('load', function () { setTimeout(fillByPrefix, 0); });

  // ── 古代藥水（afk-ancient）：跟著終極治癒藥水一起賣 ──
  X.sellLike(Object.keys(DB.items).filter(function (id) { return /^potion_(heal_anc|anc_pack)/.test(id); }), 'potion_ult');
})();

}catch(e){try{console.error("[pack] afk-dex-extra.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-heartbeat.js */
/* ============================================================================
 * afk-heartbeat.js — 旅人頻道（心跳聊天，玩家 2026-10-27 指定）
 *
 * 走路模式從世界對話框的頻道選單切換旅人，沿用同一個對話框。
 *   本機服務提供旅人身分、頻道、寄賣與討伐。更換共用資料夾時會連到該資料庫。
 */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'heartbeat', name: '旅人頻道（真人聊天）', desc: '在對話框切換到旅人頻道，可與其他玩家交談或切換隱身。', group: '遊戲介面' });
  var on = function () { return !T || T.enabled('heartbeat'); };

  var K = { id: 'afk_hb_id', join: 'afk_hb_join', seen: 'afk_hb_seen' };
  var BEAT_MS = 5 * 60 * 1000, FEED_MS = 30000;   // 11-19：15 → 30 秒（D1 每日讀取額度）
  var CLS = { royal: ['王族', '#e8c48a'], knight: ['騎士', '#e57f6c'], elf: ['妖精', '#9bc48a'], mage: ['法師', '#8fb4e8'], dark: ['黑暗妖精', '#b59be0'], dragon: ['龍騎士', '#e09a5b'], illusion: ['幻術士', '#d38fc4'], warrior: ['戰士', '#c9b28a'] };
  var get = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var set = function (k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var api = function () { return W.LineageSite.traveler; };
  var ident = function () { try { var o = JSON.parse(get(K.id) || 'null'); return o && o.uid && o.token ? o : null; } catch (e) { return null; } };
  // 玩家 2026-10-27：由網頁直接統整，不用自己加入——有伺服器就自動連上；玩家可以選「隱身」（K.join='0'）不出現在名冊
  var joined = function () { return get(K.join) !== '0' && !!api(); };
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var me = function () { var p = P(); return p ? { name: String(p.name || '旅人').slice(0, 12), cls: CLS[p.cls] ? p.cls : 'knight', lv: Math.max(1, Math.min(999, Math.floor(Number(p.lv) || 1))) } : null; };

  var st = { online: null, roster: [], msgs: [], lastId: 0, err: '', open: false, feedT: 0, beatT: 0, layer: null, sending: false };

  function req(method, path, body) {
    var u = api(); if (!u) return Promise.reject(new Error('尚未設定伺服器'));
    var o = { method: method, headers: {} };
    if (body) { o.headers['content-type'] = 'application/json'; o.body = JSON.stringify(body); }
    return fetch(u + path, o).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok) { var e = new Error(d.error || ('連線失敗（' + r.status + '）')); e.status = r.status; throw e; } return d; });
    });
  }
  var issuing = null;
  // Web Storage changes can reach another renderer after the Web Lock is released.
  // Publish the first join transactionally for overlapping tabs. Saved identities still take precedence.
  var firstJoinStore;
  async function firstJoin(update) {
    try {
      if (!firstJoinStore) firstJoinStore = new Promise(function (resolve, reject) {
        var open = indexedDB.open('giran-traveler-first-join', 1);
        open.onupgradeneeded = function () { open.result.createObjectStore('join'); };
        open.onerror = function () { reject(open.error); };
        open.onsuccess = function () {
          var db = open.result;
          db.onversionchange = function () { db.close(); firstJoinStore = null; };
          resolve(db);
        };
      });
      var db = await firstJoinStore;
      return await new Promise(function (resolve, reject) {
        var tx = db.transaction('join', 'readwrite'), store = tx.objectStore('join');
        var request = store.get('initial'), result;
        request.onsuccess = function () { result = update(request.result, store); };
        tx.oncomplete = function () { resolve(result); };
        tx.onabort = function () { reject(tx.error); };
      });
    } catch (_) { firstJoinStore = null; return null; }
  }
  function ensureId() {
    var id = ident(); if (id) return Promise.resolve(id);
    var started = Date.now();
    function recent(row) { return row && row.at >= started - 1000 ? row.id : null; }
    async function create() {
      var current = ident();
      if (current) return current;
      current = await firstJoin(recent);
      if (!current) {
        var reply = await req('POST', '/hello', {});
        var candidate = {uid:reply.uid, token:reply.token};
        current = await firstJoin(function (row, store) {
          var existing = recent(row);
          if (existing) return existing;
          store.put({at:Date.now(), id:candidate}, 'initial');
          return candidate;
        }) || candidate;
      }
      localStorage.setItem(K.id, JSON.stringify(current));
      return current;
    }
    if (!issuing) issuing = (navigator.locks ? navigator.locks.request('giran-traveler-identity', create) : create()).finally(function () { issuing = null; });
    return issuing;
  }
  function beat() {
    if (!on() || !joined()) return Promise.resolve();
    var m = me(), sent; if (!m) return Promise.resolve();
    return ensureId().then(function (id) {
      sent = id;
      return req('POST', '/beat', { uid: id.uid, token: id.token, name: m.name, cls: m.cls, lv: m.lv });
    }).then(function (d) {
      st.online = d.online; st.roster = d.roster || []; st.err = '';
      var seen = Number(get(K.seen) || 0); if (d.lastId > seen && !st.open) dot(true);
      paint();
    }).catch(async function (e) {
      if (e.status === 401 && sent && ident()?.uid === sent.uid) {
        await firstJoin(function (row, store) {
          if (row?.id.uid === sent.uid) store.delete('initial');
        });
        if (ident()?.uid === sent.uid) set(K.id, null);
      }
      st.err = e.message; paint();
    });
  }
  function feed() {
    if (!api() || !joined()) return Promise.resolve();
    return req('GET', '/feed?after=' + st.lastId).then(function (d) {
      (d.messages || []).forEach(function (m) { if (m.id > st.lastId) { st.msgs.push(m); st.lastId = m.id; } });
      if (st.msgs.length > 200) st.msgs = st.msgs.slice(-200);
      if (d.online != null) st.online = d.online;
      set(K.seen, String(st.lastId)); dot(false); st.err = ''; paint();
    }).catch(function (e) { st.err = e.message; paint(); });
  }
  function say(text) {
    var id = ident(); if (!id || st.sending) return;
    st.sending = true; paint();
    req('POST', '/say', { uid: id.uid, token: id.token, text: text }).then(function () {
      var inp = document.getElementById('afk-hb-input'); if(inp && inp.value.trim()===text)inp.value='';
      return feed().then(function(){var log=document.getElementById('afk-hb-log');if(log)log.scrollTop=log.scrollHeight;});
    }).catch(function (e) {
      if (e.status === 409) return beat().then(function () { st.err = '已重新連線，請再送一次。'; paint(); });
      st.err = e.message; paint();
    }).then(function () { st.sending = false; paint(); });
  }
  function startBeat() { clearInterval(st.beatT); st.beatT = 0; if (joined()) { beat(); st.beatT = setInterval(beat, BEAT_MS); } }
  function updateFeed() {
    clearInterval(st.feedT); st.feedT=0;
    if(!st.open || !joined())return;
    feed();
    st.feedT=setInterval(function(){if(!document.hidden)feed();},FEED_MS);
  }
  function join() {
    set(K.join, '1'); st.err = '';
    startBeat(); updateFeed(); paint();
  }
  function leave() {
    var id = ident(); set(K.join, '0'); clearInterval(st.beatT); st.beatT = 0;
    if (id && api()) req('POST', '/leave', { uid: id.uid, token: id.token }).catch(function () {});
    st.roster = []; updateFeed(); paint();
  }

  // ── 介面 ──
  function css() {
    if (document.getElementById('afk-hb-css')) return;
    var PANEL = 'linear-gradient(180deg,var(--lineage-panel,#302f39) 0%,#2a2933 55%,var(--lineage-panel-deep,#24232b) 100%)';
    var s = document.createElement('style'); s.id = 'afk-hb-css';
    s.textContent = [
      '#afk-hb-btn{position:relative;margin-left:8px;padding:2px 10px;font-size:13px;font-weight:700;border-radius:.25rem;border:1px solid #765036;background:linear-gradient(180deg,#332c2c 0%,#211e22 55%,#17161a 100%);color:#f1ede8;cursor:pointer;white-space:nowrap;line-height:1.6}',
      '#afk-hb-btn:hover{border-color:#a97a50}',
      '#afk-hb-btn i{position:absolute;top:-3px;right:-3px;width:9px;height:9px;border-radius:50%;background:#e8c48a;box-shadow:0 0 6px #e8c48a;display:none}#afk-hb-btn.unread i{display:block}',
      '#afk-hb-modal{position:fixed;inset:0;top:var(--orig-bar-h,0px);z-index:9650;background:rgba(8,6,8,.72);display:none;align-items:center;justify-content:center;padding:14px;box-sizing:border-box}',
      '#afk-hb-modal.open{display:flex}',
      '.afk-hb-box{width:min(720px,100%);height:min(560px,100%);display:flex;flex-direction:column;background:' + PANEL + ';border:2px solid #765036;border-radius:.35rem;box-shadow:inset 0 0 0 1px rgba(12,10,12,.78),inset 0 1px rgba(220,177,116,.14),0 10px 26px rgba(0,0,0,.7);color:#ddd8d2;font-size:14px;line-height:1.6}',
      '.afk-hb-head{display:flex;align-items:center;gap:10px;padding:9px 12px;border-bottom:1px solid #805839;background:linear-gradient(180deg,#302a29 0%,#211e22 48%,#17161b 100%)}',
      '.afk-hb-head b{color:#e8c48a;font-size:15.5px;letter-spacing:.06em;text-shadow:1px 1px 0 #000}',
      '.afk-hb-head span{color:#b3aa9e;font-size:12.5px}',
      '.afk-hb-head button{margin-left:auto;min-width:36px;min-height:32px;border:1px solid #765036;border-radius:.25rem;background:linear-gradient(180deg,#332c2c,#17161a);color:#f1ede8;cursor:pointer}',
      '.afk-hb-body{flex:1;min-height:0;display:flex}',
      '#afk-hb-modal #afk-hb-main{flex:1;min-height:0;display:flex;flex-direction:column}',   // 11-27：少了這層，訊息列表會撐出視窗底部
      '.afk-hb-log{flex:1;min-width:0;overflow-y:auto;padding:8px 12px;overscroll-behavior:contain}',
      '.afk-hb-msg{padding:2px 0;word-break:break-word}.afk-hb-msg time{color:#7d756b;font-size:11.5px;margin-right:6px;font-variant-numeric:tabular-nums}',
      '.afk-hb-msg .n{font-weight:700;margin-right:4px}.afk-hb-msg .lv{color:#8f867b;font-size:11.5px;margin-right:6px}',
      '.afk-hb-side{flex:0 0 170px;border-left:1px solid #3d2a20;overflow-y:auto;padding:8px 10px;background:rgba(0,0,0,.12)}',
      '.afk-hb-side h5{margin:0 0 6px;color:#e8c48a;font-size:12.5px;letter-spacing:.06em}',
      '.afk-hb-who{display:flex;gap:6px;align-items:baseline;font-size:12.5px;padding:1px 0}.afk-hb-who em{font-style:normal;color:#8f867b;font-size:11px;margin-left:auto}',
      '.afk-hb-foot{display:flex;gap:6px;padding:8px 10px;border-top:1px solid #3d2a20;align-items:center;flex-wrap:wrap}',
      '.afk-hb-foot input{flex:1;min-width:0;font-size:14px;padding:6px 10px;border-radius:.25rem;border:1px solid #765036;background:#17161b;color:#ece6dc;outline:none}',
      '.afk-hb-foot input:focus{border-color:#a97a50}',
      '.afk-hb-box button.go{min-height:34px;padding:4px 14px;font-size:13.5px;font-weight:700;border-radius:.25rem;border:1px solid #765036;background:linear-gradient(180deg,#704b34 0%,#3f2c26 58%,#231b1c 100%);color:#fff3df;cursor:pointer}',
      '.afk-hb-box button.sub{min-height:30px;padding:2px 10px;font-size:12.5px;border-radius:.25rem;border:1px solid #4e3526;background:#1b181c;color:#b3aa9e;cursor:pointer}',
      '.afk-hb-box button[disabled]{opacity:.45;cursor:not-allowed}',
      '.afk-hb-note{padding:14px 16px;color:#b3aa9e;font-size:13.5px;line-height:1.8;overflow-y:auto}.afk-hb-note b{color:#e8c48a}.afk-hb-note code{color:#ece6dc;background:#17161b;padding:0 4px;border-radius:3px}',
      '.afk-hb-note input{width:100%;box-sizing:border-box;margin:6px 0;font-size:13.5px;padding:6px 10px;border-radius:.25rem;border:1px solid #765036;background:#17161b;color:#ece6dc}',
      '.afk-hb-err{color:#e57f6c;font-size:12.5px;padding:0 12px 6px}',
      '.afk-hb-empty{color:#7d756b;text-align:center;padding:30px 0}',
      '@media (max-width:600px){.afk-hb-side{display:none}.afk-hb-box{height:100%}}'
    ].join('\n');
    document.head.appendChild(s);
  }
  function dot(onoff) { var b = document.getElementById('afk-hb-btn'); if (b) b.classList.toggle('unread', !!onoff); }
  function btn() {
    if (!on() || document.getElementById('afk-hb-btn')) return;
    var head = document.querySelector('#syslog-panel .panel-header'); if (!head) return;
    css();
    var b = document.createElement('button'); b.id = 'afk-hb-btn'; b.type = 'button'; b.title = '旅人頻道：跟其他真人玩家聊天';
    b.innerHTML = '💬 旅人<i></i>';
    b.addEventListener('click', open);
    var first = head.querySelector('span'); if (first && first.nextSibling) head.insertBefore(b, first.nextSibling); else head.appendChild(b);
  }
  function bindChannel(m) {
    m.addEventListener('click', function (e) {
      if ((m.id==='afk-hb-modal' && e.target===m) || e.target.id==='afk-hb-x') { close(); return; }
      var t = e.target.closest('[data-hb]'); if (!t || t.disabled) return;
      var act = t.getAttribute('data-hb');
      if (act === 'join') join();
      else if (act === 'leave') leave();
      else if (act === 'diag') { if (typeof W.__afkDiagReport !== 'function') return; if (!confirm('把這個角色目前的狀態摘要（等級、裝備強化、面板數值、所在地圖、最近打怪的命中與傷害）存到本機旅人資料庫，供你查問題。確定送出？')) return; t.disabled = true; W.__afkDiagReport().then(function (r) { st.err = ''; alert(r || '已送出，謝謝！'); }).catch(function (er) { st.err = '回報失敗：' + (er && er.message || er); paint(); }).then(function () { t.disabled = false; }); }
      else if (act === 'send') { var inp = document.getElementById('afk-hb-input'); var v = inp && inp.value.trim(); if (v) say(v); }
    });
    m.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.id === 'afk-hb-input' && !e.isComposing) { e.preventDefault(); var v = e.target.value.trim(); if (v) say(v); } });
  }
  function surface() {
    var inline=document.getElementById('ga-traveler');
    if(inline){
      if(!inline.querySelector('#afk-hb-main')){
        css();
        inline.innerHTML='<div class="ga-traveler-presence"><span id="afk-hb-count"></span><button type="button" data-roster aria-expanded="false">名冊</button></div><div id="afk-hb-main"></div>';
        inline.querySelector('[data-roster]').onclick=function(e){var shown=inline.classList.toggle('show-roster');e.currentTarget.setAttribute('aria-expanded',String(shown));};
        bindChannel(inline);
      }
      return inline;
    }
    var m=document.getElementById('afk-hb-modal'); if(m)return m;
    css();m=document.createElement('div');m.id='afk-hb-modal';
    m.innerHTML='<div class="afk-hb-box" role="dialog" aria-label="旅人頻道"><div class="afk-hb-head"><b>旅人頻道</b><span id="afk-hb-count"></span><button type="button" id="afk-hb-x" aria-label="關閉旅人頻道">×</button></div><div id="afk-hb-main"></div></div>';
    document.body.appendChild(m);bindChannel(m);return m;
  }
  function msgHTML(x) {
    var c = CLS[x.cls] || ['', '#ddd8d2'], d = new Date(x.at), tm = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
    return '<div class="afk-hb-msg"><time>' + tm + '</time><span class="n" style="color:' + c[1] + '">' + esc(x.name) + '</span><span class="lv">' + esc(c[0]) + ' Lv' + esc(x.lv) + '</span>' + esc(x.text) + '</div>';
  }
  function paint(scroll) {
    var cnt = document.getElementById('afk-hb-count');
    if (cnt) cnt.textContent = st.online != null ? '（近 10 分鐘在線 ' + st.online + ' 人）' : '';
    var main = document.getElementById('afk-hb-main'); if (!main || !st.open) return;
    var err = st.err ? '<div class="afk-hb-err">' + esc(st.err) + '</div>' : '';
    if (!joined()) {
      main.innerHTML = '<div class="afk-hb-note">'
        + '<p>你目前是<b>隱身</b>：不會出現在旅人名冊，也不能說話。</p>'
        + '<p>回到頻道後，每 <b>5 分鐘</b>會送一次心跳：<b>角色名、職業、等級</b>（不送裝備、地圖或存檔）。</p>'
        + '<p style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="go" data-hb="join"' + (P() ? '' : ' disabled') + '>回到頻道</button>' + '</p>'
        + (P() ? '' : '<p>請先進入遊戲（選好角色）。</p>') + '</div>' + err;
      return;
    }
    if (!main.querySelector('#afk-hb-input')) {
      main.innerHTML='<div class="afk-hb-body"><div class="afk-hb-log" id="afk-hb-log" role="log" aria-label="旅人訊息"></div><div class="afk-hb-side"><h5>在線旅人</h5><div data-hb-people></div></div></div>'
        + '<div class="afk-hb-err" hidden></div><div class="afk-hb-foot"><input id="afk-hb-input" maxlength="80" aria-label="旅人訊息" autocomplete="off" placeholder="對旅人們說…"><button type="button" class="go" data-hb="send">送出</button>'
        + '<button type="button" class="sub" data-hb="leave" title="不出現在名冊、不送心跳">隱身</button>'
        + (typeof W.__afkDiagReport==='function'?'<button type="button" class="sub" data-hb="diag" title="儲存角色狀態到本機資料庫">回報狀態</button>':'')+'</div>';
    }
    var log=main.querySelector('#afk-hb-log'),last=String(st.lastId);
    var bottom=log.scrollHeight-log.scrollTop-log.clientHeight<20;
    if(log.dataset.last!==last){
      var top=log.scrollTop;
      log.innerHTML=st.msgs.length?st.msgs.map(msgHTML).join(''):'<div class="afk-hb-empty">還沒有人說話，打個招呼吧。</div>';
      log.dataset.last=last;log.scrollTop=bottom?log.scrollHeight:top;
    }
    if(scroll)log.scrollTop=log.scrollHeight;
    var people=main.querySelector('[data-hb-people]'),roster=JSON.stringify(st.roster);
    if(people.dataset.roster!==roster){
      people.dataset.roster=roster;
      people.innerHTML=st.roster.map(function(r){var c=CLS[r.cls]||['','#ddd8d2'];return '<div class="afk-hb-who"><span style="color:'+c[1]+'">'+esc(r.name)+'</span><em>Lv'+esc(r.lv)+'</em></div>';}).join('')||'<div class="afk-hb-who">等待心跳</div>';
    }
    var error=main.querySelector('.afk-hb-err');error.hidden=!st.err;error.textContent=st.err||'';
    main.querySelector('[data-hb="send"]').disabled=st.sending || !ident();
  }
  function open() {
    if (!on()) return;
    if(W.GiranPanels?.traveler && !W.GiranPanels.traveler.active()){W.GiranPanels.traveler.show();return;}
    if(st.open)return;
    var m=surface(), inline=m.id==='ga-traveler';
    if(!inline)m.classList.add('open');
    st.open=true;dot(false);paint(true);
    if(joined())beat();
    updateFeed();
    st.layer = (!inline && W.AFK_UI && AFK_UI.openLayer) ? AFK_UI.openLayer(hide) : null;
    var inp = document.getElementById('afk-hb-input'); if(inp&&!inline)inp.focus();
  }
  function hide() { st.open = false; st.layer = null; clearInterval(st.feedT); st.feedT = 0; var m = document.getElementById('afk-hb-modal'); if (m) m.classList.remove('open'); }
  function close() { if(W.GiranPanels?.traveler?.active()){W.GiranPanels.traveler.back();return;} if (st.layer && W.AFK_UI) AFK_UI.closeLayer(st.layer); else hide(); }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && st.open && !document.getElementById('ga-traveler')) { e.preventDefault(); close(); } });

  var boot = function () { btn(); if (joined()) setTimeout(startBeat, 10000); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  W.AFK_HEARTBEAT = { open: open, close: close, hide: hide, beat: beat, feed: feed, state: st, api: api, ident: ident, ensureId: ensureId };   // 寄賣攤、存檔轉移碼共用同一個旅人身分（afk-trade、afk-fullsave）
})();

}catch(e){try{console.error("[pack] afk-heartbeat.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
