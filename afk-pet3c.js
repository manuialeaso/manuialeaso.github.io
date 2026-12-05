/* ============================================================================
 * afk-pet3c.js — 寵物系統第三版・第五批：新寵物 65 隻與寵物蛋（Ping 2026-12-04；GPT 12-04 交付寫實版美術）
 *   設計稿：專案文件 pet-system-v3-design-1204 第四節。Ping 說「上線」之前只在測試裝置拿得到（__afkPet3.on2）。
 *
 *   新寵物 30 組（一般＋進化）、黃金龍的四種屬性龍、裂縫龍王幼體：資料加進 PET_BOOK（能力曲線借用原本的物理／魔法／特殊三條），
 *     類型與攻擊附加登記到 afk-pet3 的 FORM。圖在 assets/anim/<名字>/d0～d7、圖示在 assets/icons/pet。
 *   寵物蛋：使用後隨機孵出該種蛋的其中一隻，直接進寵物保管（保管滿了不能用）。
 *     野生寵物蛋：一般地圖的怪 0.02%　　地界寵物蛋：地界的怪 0.05%　　時空寵物蛋：扭亂時空、時光屋的怪 0.05%
 *     頭目寵物蛋：頭目 1%　　裂縫龍蛋：世界王徽章 40 個換（afk-worldboss）　　討伐寵物蛋：討伐點數 120 點換（afk-wbraid）
 *     離線補跑期間不掉蛋。野生蛋照地圖分：每張地圖固定對應 10 隻裡的一隻，蛋名會寫。
 *     夢艷蝶的蛋：遊戲廳一局淨贏超過 1,000 萬龍之鑽石送一顆（每個角色每天最多一顆；德州撲克不算）；黃道星獸的蛋：十二宮之印集齊送一顆；裂縫龍王的蛋：世界王遺物袋子 1%（afk-wbrelic）。
 *   新寵物分四階（寵物魅力 6／12／15／20）：出戰一律最多 4 隻；主人魅力到 80／120／160／200 時，該階的寵物才有額外加強——
 *     一階不加、二階傷害與 HP +10%、三階傷害 +18% HP +15%、四階傷害 +30% HP +25%（Ping 12-04 18:32、18:40）。
 *   黃金龍選完分支後，可以再選一種屬性變成炎金龍／水金龍／風金龍／地金龍（一次，不用材料）。
 *   成長造型（GPT 12-04 交付）：有分支或轉生的寵物改用 assets/anim/<名字>＠<特殊|物理|魔法|補助|坦型|轉生>，轉生優先；
 *     只對 STAGE_ART 清單裡有圖的名字生效，沒有圖的照舊用特效表現。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, A = W.__afkPet3; if (!A || typeof PET_BOOK === 'undefined') return;
  var on2 = A.on2, say = A.say;
  var num = function (v) { return Number(v) || 0; };
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };

  // [一般, 進化, 類型, 一般的攻擊附加, 進化後追加, 魅力, 蛋]
  var NEW = [
    ['地裂幼龍', '地裂龍', 'ele:earth', ['weak'], ['rE'], 20, 'rift'], ['水淵幼龍', '水淵龍', 'ele:water', ['weak'], ['rW'], 20, 'rift'],
    ['風嘯幼龍', '風嘯龍', 'ele:wind', ['weak'], ['rA'], 20, 'rift'], ['炎獄幼龍', '炎獄龍', 'ele:fire', ['weak'], ['rF'], 20, 'rift'],
    ['巨蟻兵', '巨蟻衛士', 'phys', ['taunt'], ['inh'], 12, 'under'], ['幽靈貓', '冥府貓', 'mag', ['mdH'], ['rAll'], 12, 'under'],
    ['遺忘之島海龜', '玄甲海龜', 'phys', ['ref'], ['taunt'], 12, 'under'], ['歌唱之島妖精', '詠唱妖精', 'sup', ['mp'], [], 12, 'under'],
    ['沙漏鼠', '時砂鼠', 'sup', ['mp'], [], 15, 'time'], ['裂隙狐', '次元狐', 'mix', ['ddL'], ['mdM'], 15, 'time'],
    ['巨人幼體', '巨人少年', 'phys', ['pdH'], ['taunt'], 15, 'raid'], ['天空雛鳥', '蒼穹之鷹', 'fast', ['pdM'], ['weak'], 15, 'raid'],
    ['史萊姆', '王者史萊姆', 'spec', ['inh'], ['ref'], 6, 'wild'], ['蟾蜍', '毒沼蟾蜍', 'mag', ['mdM'], ['rW'], 6, 'wild'],
    ['黑豹', '影豹', 'fast', ['pdH'], ['ddL'], 12, 'wild'], ['格利芬雛', '格利芬', 'fast', ['pdM'], ['rA'], 12, 'wild'],
    ['哈維', '風暴哈維', 'ele:wind', ['rA'], ['mp'], 6, 'wild'], ['雪怪幼體', '雪原巨怪', 'phys', ['taunt'], ['rW'], 12, 'wild'],
    ['小歐吉', '歐吉勇士', 'phys', ['pdH'], ['ref'], 12, 'wild'], ['蜥蜴人幼兵', '蜥蜴人戰士', 'mix', ['ddL'], ['pdM'], 6, 'wild'],
    ['巨大蜘蛛幼體', '劇毒蛛后', 'mix', ['mdM'], ['rAll'], 12, 'wild'], ['獨角獸幼駒', '獨角獸', 'sup', ['mp'], [], 15, 'wild'],
    ['小巴風特', '巴風特之子', 'mix', ['mdH'], ['rAll'], 15, 'boss'], ['見習死亡騎士', '死亡騎士侍從', 'phys', ['pdH'], ['inh'], 15, 'boss'],
    ['不死鳥雛', '星燼鳥', 'ele:fire', ['rF'], [], 15, 'boss'], ['雪精', '永夜雪靈', 'ele:water', ['rW'], ['mdM'], 15, 'boss'],
    ['伊弗利特火靈', '伊弗利特', 'ele:fire', ['rAll'], ['weak'], 15, 'boss'], ['卡司特幼鱷', '卡司特巨鱷', 'phys', ['ref'], ['taunt'], 15, 'boss'],
    ['夢艷蝶', '夢艷鳳蝶', 'sup', ['mp'], [], 12, null], ['黃道星獸', '黃道聖獸', 'mix', ['weak'], ['ddL'], 20, null]
  ];
  var GOLD = { fire: '炎金龍', water: '水金龍', wind: '風金龍', earth: '地金龍' }, ELE_N = { fire: '火', water: '水', wind: '風', earth: '地' };
  var RK = { fire: 'rF', water: 'rW', wind: 'rA', earth: 'rE' };
  // 能力曲線：借用原本三種（PET_BOOK 的 kind 只有 phys／mag／spec）
  var KIND = { phys: 'phys', fast: 'phys', mag: 'mag', ele: 'mag', sup: 'mag', mix: 'spec', spec: 'spec' };
  var BASE = {   // 一般型態（Lv5 起）
    phys: { hp0: 45, mp0: 5, hpUp: [8, 13], mpUp: [1, 2], hpReg: 6, mpReg: 0, apm: 50, capm: 0 },
    fast: { hp0: 28, mp0: 5, hpUp: [3, 8], mpUp: [1, 2], hpReg: 5, mpReg: 0, apm: 62, capm: 0 },
    mag: { hp0: 22, mp0: 30, hpUp: [3, 7], mpUp: [3, 5], hpReg: 2, mpReg: 5, apm: 52, capm: 50 },
    ele: { hp0: 25, mp0: 30, hpUp: [3, 8], mpUp: [2, 5], hpReg: 2, mpReg: 5, apm: 50, capm: 45 },
    sup: { hp0: 25, mp0: 35, hpUp: [4, 8], mpUp: [3, 5], hpReg: 3, mpReg: 6, apm: 45, capm: 45 },
    mix: { hp0: 32, mp0: 25, hpUp: [4, 8], mpUp: [3, 5], hpReg: 4, mpReg: 5, apm: 52, capm: 51.43 },
    spec: { hp0: 40, mp0: 10, hpUp: [8, 12], mpUp: [2, 4], hpReg: 4, mpReg: 3, apm: 60, capm: 0 }
  };
  var EVO = {   // 進化型態（Lv1 起）
    phys: { hpUp: [10, 15], mpUp: [1, 2], hpReg: 9, mpReg: 0, apm: 55.38, capm: 0 },
    fast: { hpUp: [4, 8], mpUp: [1, 2], hpReg: 8, mpReg: 0, apm: 67, capm: 0 },
    mag: { hpUp: [3, 7], mpUp: [3, 5], hpReg: 2, mpReg: 10, apm: 57.6, capm: 51.43 },
    ele: { hpUp: [4, 9], mpUp: [2, 5], hpReg: 2, mpReg: 9, apm: 55.38, capm: 50 },
    sup: { hpUp: [5, 9], mpUp: [3, 5], hpReg: 4, mpReg: 10, apm: 50, capm: 50 },
    mix: { hpUp: [4, 9], mpUp: [3, 5], hpReg: 3, mpReg: 9, apm: 60, capm: 51.43 },
    spec: { hpUp: [9, 15], mpUp: [2, 4], hpReg: 5, mpReg: 5, apm: 65, capm: 55 }
  };
  var skillOf = function (name, type, ele, evo) {
    if (type === 'phys' || type === 'fast' || (type === 'spec' && !evo)) return [];
    var e = ele || 'none', word = type === 'ele' ? '吐息' : type === 'sup' ? '祈光' : type === 'mag' ? '咒擊' : '混沌擊';
    return [{ n: name + word, mp: evo ? 10 : 7, kind: 'magic', d: evo ? [2, 15] : [1, 15], ele: e }];
  };
  var EGG_POOL = { rift: [], under: [], time: [], raid: [], wild: [], boss: [], dream: ['夢艷蝶'], zodiac: ['黃道星獸'], king: ['裂縫龍王幼體'] };
  NEW.forEach(function (r) {
    var t = String(r[2]).split(':'), type = t[0], ele = t[1] || null, kind = KIND[type];
    if (!PET_BOOK[r[0]]) PET_BOOK[r[0]] = Object.assign({ kind: kind, tier: 0, lv0: 5, stun: 0.58, cha: r[5], evo: r[1], sk: skillOf(r[0], type, ele, false) }, BASE[type]);
    if (!PET_BOOK[r[1]]) PET_BOOK[r[1]] = Object.assign({ kind: kind, tier: 1, lv0: 1, stun: 0.58, cha: r[5], evo: null, sk: skillOf(r[1], type, ele, true) }, EVO[type]);
    A.FORM[r[0]] = { type: type, ele: ele, riders: r[3].slice() };
    var ev = r[3].slice(); r[4].forEach(function (k) { if (k === 'pdH') ev = ev.filter(function (x) { return x !== 'pdM'; }); if (k === 'mdH') ev = ev.filter(function (x) { return x !== 'mdM'; }); if (ev.indexOf(k) < 0) ev.push(k); });
    A.FORM[r[1]] = { type: type, ele: ele, riders: ev };
    if (r[6] && EGG_POOL[r[6]]) EGG_POOL[r[6]].push(r[0]);
  });
  var gd = PET_BOOK['黃金龍'];
  if (gd) {
    Object.keys(GOLD).forEach(function (e) {
      var n = GOLD[e];
      if (!PET_BOOK[n]) PET_BOOK[n] = Object.assign({}, gd, { sk: [{ n: ELE_N[e] + '龍吐息', mp: 15, kind: 'magic', d: [1, 15], ele: e, aoe: true, w: 50 }, { n: ELE_N[e] + '龍彈', mp: 10, kind: 'magic', d: [2, 10], ele: e, w: 50 }] });
      A.FORM[n] = { type: 'ele', ele: e, riders: ['weak', RK[e]] };
    });
    if (!PET_BOOK['裂縫龍王幼體']) PET_BOOK['裂縫龍王幼體'] = Object.assign({}, gd, { goldenAtk: 1.6, goldenMagic: 1.6, cha: 20, sk: gd.sk.map(function (s) { return Object.assign({}, s, { n: '裂縫' + s.n }); }) });
    A.FORM['裂縫龍王幼體'] = { type: 'mix', ele: null, riders: ['rAll', 'ddL'] };
  }

  /* ---------- 道具：蛋與圖示 ---------- */
  var EGG = { wild: ['afk_egg_wild', '野生寵物蛋', '野生'], under: ['afk_egg_under', '地界寵物蛋', '地界'], time: ['afk_egg_time', '時空寵物蛋', '時空'], boss: ['afk_egg_boss', '頭目寵物蛋', '頭目'], rift: ['afk_egg_rift', '裂縫龍蛋', '裂縫龍'], raid: ['afk_egg_raid', '討伐寵物蛋', '頭目'],
    dream: ['afk_egg_dream', '夢艷蝶的蛋', '時空'], zodiac: ['afk_egg_zodiac', '黃道星獸的蛋', '裂縫龍'], king: ['afk_egg_king', '裂縫龍王的蛋', '裂縫龍'] };
  var ICON = function (n) { return 'assets/icons/items/afkpet_' + n + '.png'; };
  (function () {
    var L = W.__afkLore; if (!L || !L.addItem) return;
    Object.keys(EGG).forEach(function (k) {
      var e = EGG[k];
      L.addItem(e[0], { n: e[1], type: 'misc', c: 'text-amber-200', img: ICON(e[2] + (e[2] === '裂縫龍' ? '蛋' : '寵物蛋')), d: '使用後孵出一隻寵物，直接送到寵物保管：' + EGG_POOL[k].join('、') + '（隨機一隻）。' });
      DB.items[e[0]].noUse = false; DB.items[e[0]].eff = 'afk_pet_egg'; DB.items[e[0]].eggKind = k;
    });
    // 野生蛋照地區分：每張地圖固定對應一隻（用地圖代號算出來），蛋的名字會寫是哪一隻
    EGG_POOL.wild.forEach(function (form, i) {
      var id = 'afk_egg_wild_' + i;
      L.addItem(id, { n: '野生寵物蛋（' + form + '）', type: 'misc', c: 'text-amber-200', img: ICON('野生寵物蛋'), d: '使用後孵出' + form + '，直接送到寵物保管。' });
      DB.items[id].noUse = false; DB.items[id].eff = 'afk_pet_egg'; DB.items[id].eggForm = form;
    });
    var I = A.ITEM, set = function (id, n) { if (DB.items[id]) DB.items[id].img = ICON(n); };
    set(I.soul, '寵物魂晶'); set(I.pack, '寵物材料包'); set(I.branch, '分支之證'); set(I.rebirth, '轉生符石');
  })();
  var hatch = function (it) {
    var d = DB.items[it.id], pool = d && (d.eggForm ? [d.eggForm] : EGG_POOL[d.eggKind]); if (!pool || !pool.length) return '這顆蛋孵不出東西';
    if (!on2()) return '這顆蛋還沒到孵化的時候';
    if (typeof petRoster === 'function' && typeof PET_STORAGE_MAX !== 'undefined' && petRoster().length >= PET_STORAGE_MAX) return '寵物保管已滿（上限 ' + PET_STORAGE_MAX + ' 隻），無法孵化';
    if (!A.take(it.id, 1)) return '身上沒有這顆蛋';
    var form = pool[Math.floor(Math.random() * pool.length)], added = null;
    try { added = petStoreAdd(form, null); } catch (e) {}
    if (!added) { try { gainItem(it.id, 1, true, true); } catch (e2) {} return '孵化沒有成功'; }
    say('<span class="text-green-300 font-bold">🐾 孵化成功！' + form + ' 已送往寵物保管。</span>');
    try { saveGame(); renderTabs(); } catch (e3) {}
    return '';
  };
  if (typeof W.useItem === 'function') {
    var oUse = W.useItem;
    W.useItem = function (uid) {
      var p = P(), it = p && (p.inv || []).find(function (x) { return x && x.uid === uid; }), d = it && DB.items[it.id];
      if (d && d.eff === 'afk_pet_egg') { var w = hatch(it); if (w) say('<span class="text-red-400">' + w + '。</span>'); try { if (typeof closeModal === 'function') closeModal(); } catch (e) {} return; }
      return oUse.apply(this, arguments);
    };
    Object.keys(oUse).forEach(function (k) { if (!(k in W.useItem)) W.useItem[k] = oUse[k]; });
    try { (0, eval)('useItem = window.useItem'); } catch (e) {}
  }

  /* ---------- 掉蛋 ---------- */
  var RATE = { wild: 0.0002, under: 0.0005, time: 0.0005, boss: 0.01 };
  var catching = function () { try { return !!(W.__afk && W.__afk.busy && W.__afk.busy()); } catch (e) { return false; } };
  var eggKindFor = function (mob) {
    if (!mob || mob._train || mob.afkWorldBoss || mob.afkWbRaid) return null;
    var cur = (typeof mapState !== 'undefined' && mapState.current) || '';
    if (/^town_/.test(cur) || cur === 'training' || cur === 'afk_dummy') return null;
    if (cur === 'twisted_spacetime') return 'time';   // 12-05：扭亂時空的王也算時空寵物蛋（扭亂時空不掉頭目寵物蛋）
    if (mob.boss) return 'boss';
    if (/^giran_floor_/.test(cur)) return 'under';
    if (/twisted|spacetime|timehouse|time_house|time_room/.test(cur)) return 'time';
    return 'wild';
  };
  var wildEggId = function () {
    var cur = String((typeof mapState !== 'undefined' && mapState.current) || ''), h = 0;
    for (var i = 0; i < cur.length; i++) h = (h * 31 + cur.charCodeAt(i)) >>> 0;
    return 'afk_egg_wild_' + (h % EGG_POOL.wild.length);
  };
  // 夢艷蝶：遊戲廳一局淨贏超過 1,000 萬龍之鑽石就送一顆蛋（afk-gamehall 的結算呼叫；每個角色每天最多一顆）
  W.__afkPet3DreamWin = function (game, net) {
    var p = P(); if (!p || !on2() || !DB.items.afk_egg_dream) return;
    var t = new Date(Date.now() + 8 * 3600e3), dk = t.getUTCFullYear() * 10000 + (t.getUTCMonth() + 1) * 100 + t.getUTCDate();
    if (p.afkPet3DreamDay === dk) return;
    p.afkPet3DreamDay = dk; gainItem('afk_egg_dream', 1, true, true);
    say('<span class="text-pink-300 font-bold">這一局贏了 ' + Number(net).toLocaleString() + ' 顆龍之鑽石——夢艷蝶循著光來了，留下一顆蛋！</span>');
  };
  // 黃道星獸：十二宮的印都拿到之後送一顆蛋（每個角色一次）
  var zodiacCheck = function () {
    var p = P(), Z = W.__afkZodiac; if (!p || p.afkPet3ZodEgg || !Z || !Z.H || !DB.items.afk_egg_zodiac) return;
    var seals = Z.H.map(function (h) { return h.seal; }).filter(Boolean); if (seals.length < 12) return;
    for (var i = 0; i < seals.length; i++) if (!(A.haveN(seals[i]) > 0)) return;
    p.afkPet3ZodEgg = 1; gainItem('afk_egg_zodiac', 1, true, true);
    say('<span class="text-amber-300 font-bold">十二宮之印集齊，得到一顆黃道星獸的蛋！</span>'); try { saveGame(); } catch (e) {}
  };
  if (typeof W.tick === 'function') {
    var oT = W.tick;
    W.tick = function () { var r = oT.apply(this, arguments); try { if (on2() && A.tk() % 300 === 0 && !catching()) zodiacCheck(); } catch (e) {} return r; };
    try { (0, eval)('tick = window.tick'); } catch (e) {}
  }
  /* ---------- 新寵物的強度：照魅力分級（魅力越高越強；一般與進化同一級） ---------- */
  // 四階（Ping 12-04 18:32、18:40）：出戰一律最多 4 隻，魅力不拿來卡隻數；主人的魅力到 80／120／160／200 時，對應階級的寵物才拿到額外加強。
  //   階級照寵物本身的魅力：6＝一階、12＝二階、15＝三階、20＝四階；[主人魅力門檻, 傷害, HP]
  var TIERK = { 6: [80, 1.00, 1.00], 12: [120, 1.10, 1.10], 15: [160, 1.18, 1.15], 20: [200, 1.30, 1.25] }, TIER_N = { 6: '一', 12: '二', 15: '三', 20: '四' };
  var NEWK = {}; NEW.forEach(function (r) { NEWK[r[0]] = NEWK[r[1]] = TIERK[r[5]] || TIERK[6]; });
  var ownerCha = function () { var p = P(); return num(p && p.d && p.d.cha); };
  var tierOn = function (k) { return !!(k && on2() && ownerCha() >= k[0]); };
  if (typeof W.petDerive === 'function') {
    var oD = W.petDerive;
    W.petDerive = function (pet) { var d = oD.apply(this, arguments); try { var k = d && pet && NEWK[pet.form]; if (k && k[1] !== 1 && tierOn(k)) d.damageMult = (d.damageMult || 1) * k[1]; } catch (e) {} return d; };
    try { (0, eval)('petDerive = window.petDerive'); } catch (e) {}
  }
  if (typeof W.petMhpEff === 'function') {
    var oM = W.petMhpEff;
    W.petMhpEff = function (pet) { var v = oM.apply(this, arguments); try { var k = pet && NEWK[pet.form]; if (k && k[2] !== 1 && tierOn(k)) v = Math.floor(v * k[2]); } catch (e) {} return v; };
    try { (0, eval)('petMhpEff = window.petMhpEff'); } catch (e) {}
  }
  if (typeof W.petCaptureOnKill === 'function') {
    var oCap = W.petCaptureOnKill;
    W.petCaptureOnKill = function (mob) {
      try { if (typeof W.__afkCjMap === 'function' && W.__afkCjMap()) return; } catch (e) {}   // 12-04 Ping：蘑菇秘境只掉 CJ的幸運符
      try {
        if (on2() && !catching()) {
          var k = eggKindFor(mob);
          if (k && Math.random() < RATE[k]) { var eid = k === 'wild' ? wildEggId() : EGG[k][0]; if (gainItem(eid, 1, true, true) !== null) say('<span class="text-amber-200 font-bold">' + (mob.n || '怪物') + ' 掉了一顆' + DB.items[eid].n + '！</span>'); }
        }
      } catch (e) {}
      return oCap.apply(this, arguments);
    };
    try { (0, eval)('petCaptureOnKill = window.petCaptureOnKill'); } catch (e) {}
  }

  /* ---------- 黃金龍：選屬性 ---------- */
  var goldEle = function (uid, ele) {
    if (!on2()) return '還沒開放';
    var pet = (typeof _petFindFresh === 'function') ? _petFindFresh(uid) : null; if (!pet) return '找不到這隻寵物';
    try { if (typeof _petRejectForeignMutation === 'function' && _petRejectForeignMutation(pet)) return '這隻寵物正由其他角色帶著'; } catch (e) {}
    if (pet.form !== '黃金龍') return '只有黃金龍可以選屬性';
    if (!GOLD[ele]) return '沒有這種屬性';
    if (!(pet.v3 && pet.v3.br)) return '要先選分支';
    pet.form = GOLD[ele]; A.touch(pet);
    try { if (typeof petRosterSave === 'function') petRosterSave(); saveGame(); } catch (e) {}
    say('<span class="text-amber-300 font-bold">黃金龍化為' + GOLD[ele] + '。</span>');
    return '';
  };
  var act = function (fn, a, b) {
    var w = ''; try { w = ({ goldEle: goldEle })[fn](a, b); } catch (e) { w = '沒有成功'; }
    if (w) say('<span class="text-red-400">' + w + '。</span>');
    try { var dv = document.getElementById('interaction-content'); if (dv && typeof renderPetStorageNPC === 'function') renderPetStorageNPC(dv); } catch (e) {}
  };
  var oRow = A.HOOK.rowExtra;
  A.HOOK.rowExtra = function (pet, otherOut) {
    var h = oRow ? (oRow.apply(this, arguments) || '') : '';
    try { var kk = pet && NEWK[pet.form], df = pet && PET_BOOK[pet.form]; if (kk && df && on2()) h += '<br><span class="text-xs" style="color:' + (tierOn(kk) ? '#fde68a' : '#94a3b8') + '">' + TIER_N[df.cha] + '階寵物：主人魅力 ' + kk[0] + ' 以上時' + (kk[1] === 1 ? '沒有額外加強' : '傷害 +' + Math.round((kk[1] - 1) * 100) + '%、HP +' + Math.round((kk[2] - 1) * 100) + '%') + (tierOn(kk) ? '（生效中）' : '（主人魅力 ' + ownerCha() + '，還沒到）') + '</span>'; } catch (e0) {}
    try {
      if (!otherOut && pet && pet.form === '黃金龍' && pet.v3 && pet.v3.br) Object.keys(GOLD).forEach(function (e) {
        h += ' <span role="button" tabindex="0" onclick="window.__afkPet3c.act(\'goldEle\',\'' + pet.uid + '\',\'' + e + '\')" class="afkp3-btn" style="border-color:#fbbf24;color:#fde68a" title="黃金龍化為' + GOLD[e] + '（屬性型，只能選一次）">化為' + GOLD[e] + '</span>';
      });
    } catch (e) {}
    return h;
  };

  /* ---------- 成長造型：有圖的改用 <名字>＠<造型> ---------- */
  var STAGE_ART = W.__afkPetStageArt || {};   // { '<名字>': 1 }；由 afk-pet3-stageart.js（接圖時產生）提供
  var BR_ART = { spec: '特殊', phys: '物理', mag: '魔法', sup: '補助', tank: '坦型' };
  // 這五隻跟既有怪物同名，怪物的圖在同名資料夾；寵物的新圖放在「寵物・<名字>」
  var BASE_ART = { '伊弗利特': '寵物・伊弗利特', '哈維': '寵物・哈維', '格利芬': '寵物・格利芬', '獨角獸': '寵物・獨角獸', '黑豹': '寵物・黑豹' };
  // 召喚物、傭兵的召喚物也走同一個畫圖入口，同名的（黑豹…）不能換成寵物圖：只認自己出戰的寵物
  var isPet = function (o) { try { return !!(o && !o.skId && typeof petsOutList === 'function' && petsOutList().indexOf(o) >= 0); } catch (e) { return false; } };
  var artForm = function (pet) {
    if (!on2() || !pet || !STAGE_ART[pet.form]) return null;
    var v = pet.v3; if (!v) return null;
    if (v.reb) return pet.form + '＠轉生';
    if (BR_ART[v.br]) return pet.form + '＠' + BR_ART[v.br];
    return null;
  };
  if (typeof W._petSpriteEl === 'function') {
    var oSpr = W._petSpriteEl;
    W._petSpriteEl = function (layer, pet) {
      try { var f = artForm(pet) || (pet && on2() && BASE_ART[pet.form] && isPet(pet) && BASE_ART[pet.form]) || null; if (f) pet.formGfx = f; else if (pet && pet.formGfx && /＠|^寵物・/.test(pet.formGfx)) delete pet.formGfx; } catch (e) {}
      return oSpr.apply(this, arguments);
    };
    try { (0, eval)('_petSpriteEl = window._petSpriteEl'); } catch (e) {}
  }

  W.__afkPet3c = { NEW: NEW, EGG: EGG, EGG_POOL: EGG_POOL, RATE: RATE, hatch: hatch, goldEle: goldEle, act: act, artForm: artForm, STAGE_ART: STAGE_ART };
})();
