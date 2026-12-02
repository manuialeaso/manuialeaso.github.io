var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());'use strict';
// 11-30 Ping：道具說明整理
//   1) 沒有說明的道具補上說明（裝備、魔法書、素材）
//   2) 特別長的說明在提示框裡分行顯示（資料本身不改）
//   3) 同名不同職業的裝備加上職業，收藏冊與缺件清單才分得出來
(function (W) {var __pi=__P.e(18178);try{
  var CLS = { knight: '騎士', royal: '王族', elf: '妖精', mage: '法師', dark: '黑暗妖精', warrior: '戰士', dragon: '龍騎士', illusion: '幻術士' };
  var SLOT = { helm: '頭盔', armor: '盔甲', shin: '脛甲', tshirt: '內衣', boots: '長靴', gloves: '手套', shield: '盾牌', cloak: '斗篷', belt: '腰帶', ring: '戒指', amulet: '項鍊', ear: '耳環', ear1: '耳環', ear2: '耳環', petarm: '寵物裝備', doll: '魔法娃娃', guard: '臂甲' };
  var RENAME = {
    ttmi_14314: '堅硬的雪球（妖精用）',
    ttmi_14315: '堅硬的雪球（騎士、王族、戰士、龍騎士用）',
    ttmi_14316: '堅硬的雪球（法師、黑暗妖精、幻術士用）',
    afk_qw40_knight: '見習的雙手劍（騎士）', afk_qw40_dragon: '見習的雙手劍（龍騎士）',
    afk_qw60_knight: '試煉的雙手劍（騎士）', afk_qw60_dragon: '試煉的雙手劍（龍騎士）',
    afk_qw40_mage: '見習的魔杖（法師）', afk_qw40_illusion: '見習的魔杖（幻術士）',
    afk_qw60_mage: '試煉的魔杖（法師）', afk_qw60_illusion: '試煉的魔杖（幻術士）'
  };
  function reqText(req) {var __pi=__P.e(18164);try{
    if (!req || req === 'all') return '所有職業';
    var a = String(req).split(',').map(function (k) { return CLS[k.trim()]; }).filter(Boolean);
    return a.length ? a.join('、') : '';
  }finally{__P.x(__pi)}}
  function wpnKind(d) {var __pi=__P.e(18165);try{
    var t = (d.ttmiTags && d.ttmiTags[0]) || '';
    if (t) return t;
    if (d.isBow) return '弓';
    if (d.isWand) return '魔杖';
    return '武器';
  }finally{__P.x(__pi)}}
  function usesOf(id) {var __pi=__P.e(18168);try{
    var out = [];
    try {
      if (typeof CRAFT_RECIPES === 'undefined') return out;
      Object.keys(CRAFT_RECIPES).forEach(function (k) {var __pi=__P.e(18167);try{
        (CRAFT_RECIPES[k] || []).forEach(function (r) {var __pi=__P.e(18166);try{
          var req = r.req || r.mats || [];
          if (req.some(function (q) { return (q.id || q[0]) === id; })) { var n = DB.items[r.result] && DB.items[r.result].n; if (n && out.indexOf(n) < 0) out.push(n); }
        }finally{__P.x(__pi)}});
      }finally{__P.x(__pi)}});
    } catch (e) {}
    return out;
  }finally{__P.x(__pi)}}
  function usedLine(id) {var __pi=__P.e(18169);try{
    var u = usesOf(id); if (!u.length) return '';
    return '可用來製作：' + u.slice(0, 4).join('、') + (u.length > 4 ? '等 ' + u.length + ' 種' : '') + '。';
  }finally{__P.x(__pi)}}
  function make(id, d) {var __pi=__P.e(18170);try{
    var who = reqText(d.req);
    if (d.type === 'skillbk') {
      var s = d.sk && DB.skills && DB.skills[d.sk];
      var nm = s && s.n || String(d.n || '').replace(/^魔法書\(|\)$/g, '');
      var t = '魔法書。使用後學會魔法「' + nm + '」';
      t += who && who !== '所有職業' ? '（' + who + '可學）。' : '。';
      if (s && s.desc) t += String(s.desc).replace(/<[^>]*>/g, '');
      return t;
    }
    if (d.type === 'wpn') {
      var hand = (typeof isTwoHandedWpn === 'function' && isTwoHandedWpn(d)) ? '雙手' : '單手';
      return (who ? who + '可用的' : '') + hand + wpnKind(d) + '。' + (d.safe && !d.noEnhance ? '安定值 +' + d.safe + '，超過後強化可能失敗。' : '') + usedLine(id);
    }
    if (d.type === 'arm' || d.type === 'acc') {
      var part = SLOT[d.slot] || (d.type === 'acc' ? '飾品' : '防具');
      return (who ? who + '可用的' : '') + part + '。' + (d.safe && !d.noEnhance ? '安定值 +' + d.safe + '，超過後強化可能失敗。' : '') + usedLine(id);
    }
    if (!d.type) {
      var u = usedLine(id);
      return u ? '製作材料。' + u : '可以賣給商店換金幣的素材。';
    }
    return '';
  }finally{__P.x(__pi)}}
  function apply() {var __pi=__P.e(18173);try{
    if (typeof DB === 'undefined' || !DB.items) return;
    Object.keys(RENAME).forEach(function (id) {var __pi=__P.e(18171);try{ if (DB.items[id]) DB.items[id].n = RENAME[id]; }finally{__P.x(__pi)}});
    Object.keys(DB.items).forEach(function (id) {var __pi=__P.e(18172);try{
      var d = DB.items[id];
      if (!d || (d.d && String(d.d).trim())) return;
      try { var t = make(id, d); if (t) d.d = t; } catch (e) {}
    }finally{__P.x(__pi)}});
  }finally{__P.x(__pi)}}
  // 長說明在提示框分行（只改顯示，不改資料）
  var TIERS = /。(偉特|托特|馬賽|淵源|起源|創世)：/g;
  function lines(s) {var __pi=__P.e(18174);try{
    s = String(s || '');
    if (!s || /^【遺物】/.test(s) && s.indexOf('<') < 0) return s;   // 遺物說明交給遺物模組自己分行
    s = s.replace(/\n/g, '<br>');
    s = s.replace(/\s*(【\+\d+】)/g, function (m, t, off) { return off > 0 ? '<br>' + t : t; });
    s = s.replace(TIERS, '。<br>$1：').replace(/。(沒裝著的點亮卡)/g, '。<br>$1');
    s = s.replace(/。(原本效果：|可組成的符文之語：|符文之語跟著|符文之語不跟|次元升星：|一般升星：|取得：)/g, '。<br>$1');
    return s;
  }finally{__P.x(__pi)}}
  function wrapTip() {var __pi=__P.e(18176);try{
    var f = W.tooltipItemDescription;
    if (typeof f !== 'function' || f.__lines) return;
    var g = function () {var __pi=__P.e(18175);try{ return lines(f.apply(this, arguments)); }finally{__P.x(__pi)}};
    Object.keys(f).forEach(function (k) { g[k] = f[k]; });   // 保留其他模組的「已包過」記號，不然它們會再包一次（說明重複）
    g.__lines = true; W.tooltipItemDescription = g;
    try { (0, eval)('tooltipItemDescription = window.tooltipItemDescription'); } catch (e) {}
  }finally{__P.x(__pi)}}
  apply(); wrapTip();
  W.addEventListener('load', function () {var __pi=__P.e(18177);try{ setTimeout(function () { apply(); wrapTip(); }, 0); setTimeout(apply, 4000); }finally{__P.x(__pi)}});
}finally{__P.x(__pi)}})(window);
