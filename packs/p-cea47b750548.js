/* 合併檔（發版時自動產生，原始檔在各自的 .js）：afk-intdmg.js, merged/doll-policy.js, merged/legacy-codec.js, merged/save-bridge.js, merged/recovery-core.js */
;try{/*@ afk-intdmg.js */
/* ============================================================================
 * afk-intdmg.js — 傷害與 HP 一律整數（玩家 2026-11-04：席琳恩賜頭目身上飄出「0.599999999996275」「3.200000000023523」；外掛開關 intdmg，預設開）
 *
 *   真正的原因修在源頭：
 *     ‧afk-procfx 的 dealt／taken 掛點：刻印（造成的傷害 +N%、血咒、蝕刻 ×1.5、尤之怒）、密奧之卡、聖紋都直接把傷害乘上百分比，
 *       結果沒取整數就扣到怪物（和你）身上 → 怪物 HP 帶小數，飄字用「上一幀 HP − 這一幀 HP」算傷害，就跑出 0.599999999996275。
 *     ‧afk-card-combat：封印減半的變身卡首擊倍率是 ×7.5、持續傷害補差額也可能帶小數。
 *   這支是最後一道保險（以後新加的倍率忘了取整數也不會再出現小數）：
 *     一、卡冊結算 AFK_CARD_COMBAT.damage 包最外層：回傳取整數；NaN／Infinity 當 0。
 *     二、每一刻結束：怪物、你、傭兵、寵物、召喚物、城堡護衛的 HP 有小數就進位（差不到 1 點；活著的不會因此變 0）；
 *         NaN／Infinity 換回上一次的整數值。怪物在畫面飄字前也再整理一次（飄字取樣在 tick 之後）。
 *     三、能力重算（你與傭兵）結束時 HP／MP 上限取整數（核心的 CON 成長每級帶小數，例如 14384.9375，畫面本來就只顯示整數）。
 *     四、傷害飄字：顯示前取整數；不是有限正數就不顯示。
 *   要排在所有會包 AFK_CARD_COMBAT.damage、tick、recomputeStats 的外掛之後（外掛層最後一支）。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'intdmg', name: '傷害與 HP 取整數', group: '系統與其他',
    desc: '傷害、HP 一律整數，不再出現帶小數的傷害數字' });
  var on = function () { return !T || T.enabled('intdmg'); };
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };

  // 傷害：有限正數取整數，其他（0、負的、NaN、Infinity）當 0
  var whole = function (v) { v = Number(v); if (!isFinite(v) || !(v > 0)) return 0; return Math.floor(v); };
  // HP：小數進位（浮點誤差 1e-6 內四捨五入）；NaN／Infinity 換回上一次的整數值
  var last = new WeakMap();
  var fixHp = function (o, key) {
    if (!o || typeof o !== 'object') return;
    var v = o[key]; if (typeof v !== 'number') return;
    var g = last.get(o);
    if (!isFinite(v)) {
      var b = g && g[key];
      o[key] = (typeof b === 'number' && isFinite(b)) ? b : 0;
      try { console.warn('[AFK-intdmg] ' + key + ' 不是有限數字（' + v + '），已還原為 ' + o[key]); } catch (e) {}
      return;
    }
    if (v !== Math.floor(v)) { var r = Math.round(v); v = Math.abs(v - r) < 1e-6 ? r : (v > 0 ? Math.ceil(v) : Math.floor(v)); o[key] = v; }
    if (!g) { g = {}; last.set(o, g); }
    g[key] = v;
  };
  W.__afkFixHp = fixHp;
  var fixMobs = function () { var ms = (typeof mapState !== 'undefined' && mapState && mapState.mobs) || []; for (var i = 0; i < ms.length; i++) { var m = ms[i]; if (m) { fixHp(m, 'curHp'); fixHp(m, 'hp'); } } };
  var each = function (list, key) { if (list && list.length) for (var i = 0; i < list.length; i++) fixHp(list[i], key); };
  var n = 0;
  var sweep = function () {
    fixMobs();
    var p = P(); if (!p) return;
    fixHp(p, 'hp');
    each(p.allies, 'curHp');
    each(p.summonsV2, 'hp');
    each(p.guardsV2, 'hp');
    if ((++n % 10) === 0 && typeof W.petsOutList === 'function') { try { each(W.petsOutList(), 'hp'); } catch (e) {} }
  };
  W.__afkIntSweep = sweep;

  // ── 一、卡冊結算最外層 ──
  //   2026-11-04 修（玩家「謀反者副本 會有王卡住」）：原本每一刻檢查「最外層不是我就再包一層」，afk-goddess3 也每一刻做同樣的事
  //   → 兩支輪流各包一層、每一刻多兩層，打一兩分鐘就「Maximum call stack size exceeded」，之後每一下卡冊結算都丟例外、王打不動。
  //   改成存取子：之後任何外掛把 C.damage 換成新函式，寫入當下就自動包上取整數這一層（新函式身上的旗標如 __g3 一併複製到外層，
  //   各外掛「最外層沒有我的旗標就再包」的檢查才會停手）；寫回本來就是我包過的函式（暫時換掉再還原）不再多包。
  var mkInt = function (o) {
    if (typeof o !== 'function' || o.__afkInt) return o;
    var f = function () { var v = o.apply(this, arguments); return on() ? whole(v) : v; };
    try { Object.keys(o).forEach(function (k) { f[k] = o[k]; }); } catch (e) {}
    f.__afkInt = true;
    return f;
  };
  var wrapDamage = function () {
    var C = W.AFK_CARD_COMBAT; if (!C || typeof C.damage !== 'function') return;
    var d = Object.getOwnPropertyDescriptor(C, 'damage');
    if (d && d.get && d.get.__afkInt) return;
    var cur = mkInt(C.damage);
    var get = function () { return cur; }; get.__afkInt = true;
    try { Object.defineProperty(C, 'damage', { configurable: true, enumerable: true, get: get, set: function (v) { cur = mkInt(v); } }); }
    catch (e) { try { if (!C.damage.__afkInt) C.damage = cur; } catch (e2) {} }
  };

  // ── 二、每一刻結束 ──
  var wrapTick = function () {
    if (typeof W.tick !== 'function' || W.tick.__afkInt) return;
    var o = W.tick;
    var f = function () { var r = o.apply(this, arguments); try { if (on()) { wrapDamage(); sweep(); } } catch (e) {} return r; };
    f.__afkInt = true; W.tick = f;
    try { (0, eval)('tick = window.tick'); } catch (e) {}
  };

  // ── 三、能力重算後 HP／MP 上限取整數（傭兵重算時全域 player 暫時是那個傭兵）──
  var FLAT = ['meleeDmg', 'meleeHit', 'rangedDmg', 'rangedHit', 'magicDmg', 'magicHit', 'extraDmg', 'extraHit', 'extraMp', 'dmgBonus', 'hit', 'dr', 'mr', 'hpR', 'mpR', 'str', 'dex', 'con', 'int', 'wis', 'cha'];
  var wrapRecompute = function () {
    if (typeof W.recomputeStats !== 'function' || W.recomputeStats.__afkInt) return;
    var o = W.recomputeStats;
    var f = function () {
      var r = o.apply(this, arguments);
      try {
        var p = (typeof player !== 'undefined') ? player : null;
        if (on() && p && typeof p === 'object') {
          if (typeof p.mhp === 'number' && isFinite(p.mhp)) p.mhp = Math.max(1, Math.floor(p.mhp));
          if (typeof p.mmp === 'number' && isFinite(p.mmp)) p.mmp = Math.max(0, Math.floor(p.mmp));
          if (typeof p.hp === 'number' && p.hp > p.mhp) p.hp = p.mhp;
          if (typeof p.mp === 'number' && p.mp > p.mmp) p.mp = p.mmp;
          if (typeof p.curHp === 'number' && p.curHp > p.mhp) p.curHp = p.mhp;
          // Ping 11-12 21:49：面板的固定數值（傷害、命中、減免…）被百分比倍率乘出小數 → 一律四捨五入成整數
          var dd = p.d; if (dd && typeof dd === 'object') FLAT.forEach(function (k) { var v = dd[k]; if (typeof v === 'number' && isFinite(v) && v !== Math.round(v)) dd[k] = Math.round(v); });
        }
      } catch (e) {}
      return r;
    };
    f.__afkInt = true; W.recomputeStats = f;
    try { (0, eval)('recomputeStats = window.recomputeStats'); } catch (e) {}
  };

  // ── 四、傷害飄字 ──
  var wrapVfx = function () {
    if (typeof W._vfxQueueDmg === 'function' && !W._vfxQueueDmg.__afkInt) {
      var oq = W._vfxQueueDmg;
      var fq = function (m) { try { if (on() && m) { fixHp(m, 'curHp'); fixHp(m, '_vfxHp'); } } catch (e) {} return oq.apply(this, arguments); };
      fq.__afkInt = true; W._vfxQueueDmg = fq;
      try { (0, eval)('_vfxQueueDmg = window._vfxQueueDmg'); } catch (e) {}
    }
    if (typeof W._vfxNumber === 'function' && !W._vfxNumber.__afkInt) {
      var on2 = W._vfxNumber;
      var fn = function (x, y, dmg) {
        if (on() && typeof dmg === 'number') { dmg = whole(dmg); if (!dmg) return; arguments[2] = dmg; }
        return on2.apply(this, arguments);
      };
      fn.__afkInt = true; W._vfxNumber = fn;
      try { (0, eval)('_vfxNumber = window._vfxNumber'); } catch (e) {}
    }
  };

  var install = function () { wrapDamage(); wrapTick(); wrapRecompute(); wrapVfx(); };
  install();
  // 其他外掛有些在 load 才包：load 之後再確認一次自己還在最外層（不在就再包一層，取整數兩次也一樣）
  W.addEventListener('load', function () { setTimeout(function () { install(); }, 0); });
})();

}catch(e){try{console.error("[pack] afk-intdmg.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ merged/doll-policy.js */
/* Retire seven catalogue entries and unify snowman definitions without rewriting saves. */
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory();
 else{
  const api=root.LineageDollPolicy=factory();
  api.install({items:DB.items,ttmi:root.AFK_TTMI_ITEMS,dropcut:root.__afkDropCut,
   drops:[typeof MOB_DROPS==='undefined'?null:MOB_DROPS,typeof DARK_WEAPON_DROPS==='undefined'?null:DARK_WEAPON_DROPS,typeof DARK_CRYSTAL_DROPS==='undefined'?null:DARK_CRYSTAL_DROPS,typeof DRAGON_DROPS==='undefined'?null:DRAGON_DROPS,typeof WARRIOR_DROPS==='undefined'?null:WARRIOR_DROPS,typeof MEM_DROPS==='undefined'?null:MEM_DROPS],
   recipes:typeof CRAFT_RECIPES==='undefined'?null:CRAFT_RECIPES,shops:typeof SHOP_LISTS==='undefined'?null:SHOP_LISTS,
   catalogs:[{groups:typeof MISC_CAT_ITEMS==='undefined'?null:MISC_CAT_ITEMS,index:typeof MISC_ITEM_CAT==='undefined'?null:MISC_ITEM_CAT},{groups:typeof EQUIP_CAT_ITEMS==='undefined'?null:EQUIP_CAT_ITEMS,index:typeof EQUIP_ITEM_CAT==='undefined'?null:EQUIP_ITEM_CAT}],
   obtainable:typeof OBTAINABLE_MISC==='undefined'?null:OBTAINABLE_MISC});
 }
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const retired=Object.freeze(['ttmi_12520','ttmi_12521','ttmi_14336','ttmi_14337','ttmi_14340','ttmi_14341','ttmi_14535']);
 const snow=Object.freeze(['ttmi_10574','ttmi_10575','ttmi_10576','ttmi_10578']);
 const canonical='doll_雪人';
 const idOf=x=>Array.isArray(x)?x[0]:x&&typeof x==='object'?x.id:x;
 function strip(table,set){
  if(!table)return;
  for(const rows of Object.values(table))if(Array.isArray(rows))for(let i=rows.length-1;i>=0;i--)if(set[idOf(rows[i])])rows.splice(i,1);
 }
 function install(env){
  const items=env.items,base=items&&items[canonical];
  if(!base)throw Error('缺少原版雪人娃娃定義，未執行娃娃合併。');
  const set=Object.fromEntries([...retired,...snow].map(id=>[id,true]));
  if(env.ttmi&&typeof env.ttmi.purge==='function')env.ttmi.purge(set);
  if(env.dropcut&&env.dropcut.DEL)Object.assign(env.dropcut.DEL,set);
  for(const table of env.drops||[])strip(table,set);
  strip(env.shops,set);
  if(env.recipes)for(const list of Object.values(env.recipes))if(Array.isArray(list))for(let i=list.length-1;i>=0;i--){const r=list[i];if(r&&(set[r.result]||(r.req||[]).some(q=>q&&set[q.id])))list.splice(i,1);}
  for(const cat of env.catalogs||[]){strip(cat.groups,set);if(cat.index)for(const id of Object.keys(set))delete cat.index[id];}
  if(env.obtainable)for(const id of Object.keys(set))delete env.obtainable[id];
  for(const id of retired){
   const d=items[id];if(!d)continue;
   Object.assign(d,{afkDeleted:true,ttmiEvent:true,ttmiRetired:true,ttmiCurated:false,gachaWeight:0});
   if(!d.mergedDollRetired){d.d=String(d.d||'')+'\n此娃娃已下架，不再取得；舊存檔持有品保留。';d.mergedDollRetired=true;}
   Object.defineProperty(items,id,{value:d,writable:true,configurable:true,enumerable:false});
  }
  for(const id of snow){
   // Old IDs stay readable by native loading and shared storage; UID/count/enchant are untouched.
   const d=Object.assign({},base,{n:'魔法娃娃：雪人',dollImg:'魔法娃娃：雪人',ttmiMergedInto:canonical,afkDeleted:true,ttmiEvent:true,ttmiRetired:true,ttmiCurated:false,gachaWeight:0});
   Object.defineProperty(items,id,{value:d,writable:true,configurable:true,enumerable:false});
   if(env.ttmi&&env.ttmi.sourceIds)env.ttmi.sourceIds[Number(id.slice(5))]=canonical;
  }
  return {retired:retired.slice(),aliases:snow.slice(),canonical};
 }
 return Object.freeze({install,retired,snow,canonical});
});

}catch(e){try{console.error("[pack] merged/doll-policy.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ merged/legacy-codec.js */
/* Generated from pinned game js/00-data.js; LZ-String copyright Pieroxy, MIT.
 * Run node scripts/merged/generate-codec.cjs after reviewing any upstream codec change. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.LineageLegacyCodec=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
var LZString = (function () {
  var f = String.fromCharCode;
  var LZString = {
    compressToUTF16: function (input) { if (input == null) return ""; return LZString._compress(input, 15, function (a) { return f(a + 32); }) + " "; },
    decompressFromUTF16: function (compressed) { if (compressed == null) return ""; if (compressed == "") return null; return LZString._decompress(compressed.length, 16384, function (index) { return compressed.charCodeAt(index) - 32; }); },
    _compress: function (uncompressed, bitsPerChar, getCharFromInt) {
      if (uncompressed == null) return "";
      var i, value, context_dictionary = {}, context_dictionaryToCreate = {}, context_c = "", context_wc = "", context_w = "", context_enlargeIn = 2, context_dictSize = 3, context_numBits = 2, context_data = [], context_data_val = 0, context_data_position = 0, ii;
      for (ii = 0; ii < uncompressed.length; ii += 1) {
        context_c = uncompressed.charAt(ii);
        if (!Object.prototype.hasOwnProperty.call(context_dictionary, context_c)) { context_dictionary[context_c] = context_dictSize++; context_dictionaryToCreate[context_c] = true; }
        context_wc = context_w + context_c;
        if (Object.prototype.hasOwnProperty.call(context_dictionary, context_wc)) { context_w = context_wc; } else {
          if (Object.prototype.hasOwnProperty.call(context_dictionaryToCreate, context_w)) {
            if (context_w.charCodeAt(0) < 256) {
              for (i = 0; i < context_numBits; i++) { context_data_val = (context_data_val << 1); if (context_data_position == bitsPerChar - 1) { context_data_position = 0; context_data.push(getCharFromInt(context_data_val)); context_data_val = 0; } else { context_data_position++; } }
              value = context_w.charCodeAt(0);
              for (i = 0; i < 8; i++) { context_data_val = (context_data_val << 1) | (value & 1); if (context_data_position == bitsPerChar - 1) { context_data_position = 0; context_data.push(getCharFromInt(context_data_val)); context_data_val = 0; } else { context_data_position++; } value = value >> 1; }
            } else {
              value = 1;
              for (i = 0; i < context_numBits; i++) { context_data_val = (context_data_val << 1) | value; if (context_data_position == bitsPerChar - 1) { context_data_position = 0; context_data.push(getCharFromInt(context_data_val)); context_data_val = 0; } else { context_data_position++; } value = 0; }
              value = context_w.charCodeAt(0);
              for (i = 0; i < 16; i++) { context_data_val = (context_data_val << 1) | (value & 1); if (context_data_position == bitsPerChar - 1) { context_data_position = 0; context_data.push(getCharFromInt(context_data_val)); context_data_val = 0; } else { context_data_position++; } value = value >> 1; }
            }
            context_enlargeIn--; if (context_enlargeIn == 0) { context_enlargeIn = Math.pow(2, context_numBits); context_numBits++; }
            delete context_dictionaryToCreate[context_w];
          } else {
            value = context_dictionary[context_w];
            for (i = 0; i < context_numBits; i++) { context_data_val = (context_data_val << 1) | (value & 1); if (context_data_position == bitsPerChar - 1) { context_data_position = 0; context_data.push(getCharFromInt(context_data_val)); context_data_val = 0; } else { context_data_position++; } value = value >> 1; }
          }
          context_enlargeIn--; if (context_enlargeIn == 0) { context_enlargeIn = Math.pow(2, context_numBits); context_numBits++; }
          context_dictionary[context_wc] = context_dictSize++; context_w = String(context_c);
        }
      }
      if (context_w !== "") {
        if (Object.prototype.hasOwnProperty.call(context_dictionaryToCreate, context_w)) {
          if (context_w.charCodeAt(0) < 256) {
            for (i = 0; i < context_numBits; i++) { context_data_val = (context_data_val << 1); if (context_data_position == bitsPerChar - 1) { context_data_position = 0; context_data.push(getCharFromInt(context_data_val)); context_data_val = 0; } else { context_data_position++; } }
            value = context_w.charCodeAt(0);
            for (i = 0; i < 8; i++) { context_data_val = (context_data_val << 1) | (value & 1); if (context_data_position == bitsPerChar - 1) { context_data_position = 0; context_data.push(getCharFromInt(context_data_val)); context_data_val = 0; } else { context_data_position++; } value = value >> 1; }
          } else {
            value = 1;
            for (i = 0; i < context_numBits; i++) { context_data_val = (context_data_val << 1) | value; if (context_data_position == bitsPerChar - 1) { context_data_position = 0; context_data.push(getCharFromInt(context_data_val)); context_data_val = 0; } else { context_data_position++; } value = 0; }
            value = context_w.charCodeAt(0);
            for (i = 0; i < 16; i++) { context_data_val = (context_data_val << 1) | (value & 1); if (context_data_position == bitsPerChar - 1) { context_data_position = 0; context_data.push(getCharFromInt(context_data_val)); context_data_val = 0; } else { context_data_position++; } value = value >> 1; }
          }
          context_enlargeIn--; if (context_enlargeIn == 0) { context_enlargeIn = Math.pow(2, context_numBits); context_numBits++; }
          delete context_dictionaryToCreate[context_w];
        } else {
          value = context_dictionary[context_w];
          for (i = 0; i < context_numBits; i++) { context_data_val = (context_data_val << 1) | (value & 1); if (context_data_position == bitsPerChar - 1) { context_data_position = 0; context_data.push(getCharFromInt(context_data_val)); context_data_val = 0; } else { context_data_position++; } value = value >> 1; }
        }
        context_enlargeIn--; if (context_enlargeIn == 0) { context_enlargeIn = Math.pow(2, context_numBits); context_numBits++; }
      }
      value = 2;
      for (i = 0; i < context_numBits; i++) { context_data_val = (context_data_val << 1) | (value & 1); if (context_data_position == bitsPerChar - 1) { context_data_position = 0; context_data.push(getCharFromInt(context_data_val)); context_data_val = 0; } else { context_data_position++; } value = value >> 1; }
      while (true) { context_data_val = (context_data_val << 1); if (context_data_position == bitsPerChar - 1) { context_data.push(getCharFromInt(context_data_val)); break; } else context_data_position++; }
      return context_data.join('');
    },
    _decompress: function (length, resetValue, getNextValue) {
      var decodedSize = 1; var dictionary = [], next, enlargeIn = 4, dictSize = 4, numBits = 3, entry = "", result = [], i, w, bits, resb, maxpower, power, c, data = { val: getNextValue(0), position: resetValue, index: 1 };
      for (i = 0; i < 3; i += 1) { dictionary[i] = i; }
      bits = 0; maxpower = Math.pow(2, 2); power = 1;
      while (power != maxpower) { resb = data.val & data.position; data.position >>= 1; if (data.position == 0) { data.position = resetValue; data.val = getNextValue(data.index++); } bits |= (resb > 0 ? 1 : 0) * power; power <<= 1; }
      switch (next = bits) {
        case 0: bits = 0; maxpower = Math.pow(2, 8); power = 1; while (power != maxpower) { resb = data.val & data.position; data.position >>= 1; if (data.position == 0) { data.position = resetValue; data.val = getNextValue(data.index++); } bits |= (resb > 0 ? 1 : 0) * power; power <<= 1; } c = f(bits); break;
        case 1: bits = 0; maxpower = Math.pow(2, 16); power = 1; while (power != maxpower) { resb = data.val & data.position; data.position >>= 1; if (data.position == 0) { data.position = resetValue; data.val = getNextValue(data.index++); } bits |= (resb > 0 ? 1 : 0) * power; power <<= 1; } c = f(bits); break;
        case 2: return "";
      }
      dictionary[3] = c; w = c; result.push(c);
      while (true) {
        if (data.index > length) { return ""; }
        bits = 0; maxpower = Math.pow(2, numBits); power = 1;
        while (power != maxpower) { resb = data.val & data.position; data.position >>= 1; if (data.position == 0) { data.position = resetValue; data.val = getNextValue(data.index++); } bits |= (resb > 0 ? 1 : 0) * power; power <<= 1; }
        switch (c = bits) {
          case 0: bits = 0; maxpower = Math.pow(2, 8); power = 1; while (power != maxpower) { resb = data.val & data.position; data.position >>= 1; if (data.position == 0) { data.position = resetValue; data.val = getNextValue(data.index++); } bits |= (resb > 0 ? 1 : 0) * power; power <<= 1; } dictionary[dictSize++] = f(bits); c = dictSize - 1; enlargeIn--; break;
          case 1: bits = 0; maxpower = Math.pow(2, 16); power = 1; while (power != maxpower) { resb = data.val & data.position; data.position >>= 1; if (data.position == 0) { data.position = resetValue; data.val = getNextValue(data.index++); } bits |= (resb > 0 ? 1 : 0) * power; power <<= 1; } dictionary[dictSize++] = f(bits); c = dictSize - 1; enlargeIn--; break;
          case 2: return result.join('');
        }
        if (enlargeIn == 0) { enlargeIn = Math.pow(2, numBits); numBits++; }
        if (dictionary[c]) { entry = dictionary[c]; } else { if (c === dictSize) { entry = w + w.charAt(0); } else { return null; } }
        decodedSize += entry.length; if (decodedSize > 32 * 1024 * 1024 || dictSize > 600000) throw new Error("Decoded save limit"); result.push(entry);
        dictionary[dictSize++] = w + entry.charAt(0); enlargeIn--; w = entry;
        if (enlargeIn == 0) { enlargeIn = Math.pow(2, numBits); numBits++; }
      }
    }
  };
  return LZString;
})();

function _seedHash(str) {
  str = String(str); let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
}

const _SAVE_SALT = 'fb5#9c3a7e1d-save-integrity-salt-do-not-edit#a1b2c3';
function _signSave(s) {
  let a = _seedHash(_SAVE_SALT + '::' + s);
  let b = _seedHash(s + '::' + _SAVE_SALT + '::' + a);
  return (a >>> 0).toString(36) + '.' + (b >>> 0).toString(36) + '.' + (s.length).toString(36);
}
function _saveWrapPortable(payloadStr) {
  payloadStr = String(payloadStr);
  return 'SIG1:' + _signSave(payloadStr) + ':' + payloadStr;
}

return Object.freeze({compress:LZString.compressToUTF16,decompress:LZString.decompressFromUTF16,sign:_signSave,wrap:_saveWrapPortable,seedHash:_seedHash});
});

}catch(e){try{console.error("[pack] merged/legacy-codec.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ merged/save-bridge.js */
/* Portable save boundary. Never execute imported text, guess lost progress, or bypass SIG2. */
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./legacy-codec.js'));
 else root.LineageSaveBridge=factory(root.LineageLegacyCodec);
})(typeof globalThis!=='undefined'?globalThis:this,function(codec){
 'use strict';
 const FORMAT='idle-lineage-full',SCHEMA=1,MAX_TEXT=32*1024*1024;
 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
 const record=o=>o!==null&&typeof o==='object'&&!Array.isArray(o);
 class SaveError extends Error{constructor(code,message){super(message);this.name='SaveError';this.code=code;}}
 function fail(code,message){throw new SaveError(code,message);}
 function safeTree(value){
  let count=0;const todo=[[value,0]];
  while(todo.length){const [v,depth]=todo.pop();if(++count>600000||depth>80)fail('LIMIT','檔案內容過於複雜，請保留原檔並交由開發者檢查。');
   if(v&&typeof v==='object')for(const key of Object.keys(v)){
    if(['__proto__','prototype','constructor'].includes(key))fail('UNSAFE_KEY','檔案含有不安全的欄位，未寫入任何資料。');
    todo.push([v[key],depth+1]);
   }
  }
 }
 function parse(text){let obj;try{obj=JSON.parse(text);}catch{fail('JSON','檔案不完整或格式錯誤，請改用先前備份。');}safeTree(obj);return obj;}
 function decode(input){
  if(typeof input!=='string'||!input.length)fail('EMPTY','檔案是空的，請重新匯出。');
  if(input.length>MAX_TEXT)fail('LIMIT','檔案超過可處理範圍，請保留原檔並交由開發者檢查。');
  let text=input.replace(/^\uFEFF/,'').trimStart(),compressed=false,signed=false;
  if(text.startsWith('LZ1:')){
   compressed=true;try{text=codec.decompress(text.slice(4));}catch{fail('COMPRESSION','壓縮資料毀損，請改用先前備份。');}
   if(typeof text!=='string'||!text.length||text.length>MAX_TEXT)fail('COMPRESSION','無法完整解開存檔，請改用先前備份。');
  }
  if(text.startsWith('SIG2:'))fail('DESKTOP','這是安裝版專用存檔，請回到原安裝版匯出或還原。');
  let payload=text;
  if(text.startsWith('SIG1:')){
   signed=true;const split=text.indexOf(':',5);if(split<0)fail('SIGNATURE','存檔完整性檢查失敗，請改用先前備份。');
   payload=text.slice(split+1);const sig=text.slice(5,split);
   if(codec.sign(payload)!==sig){
    // Text editors may append a newline to a payload whose signed JSON already ended in spaces.
    const candidates=[payload.replace(/[\r\n]+$/,''),payload.trimEnd()];
    const valid=candidates.find(x=>codec.sign(x)===sig);
    if(valid===undefined)fail('SIGNATURE','存檔完整性檢查失敗，請改用先前備份。');payload=valid;
   }
  }
  const value=parse(payload);
  if(record(value)&&value.format==='idle-lineage-desktop-save')fail('DESKTOP','安裝版資料需要原安裝版處理。');
  return {value,payload,signed,compressed,portable:signed?codec.wrap(payload):payload};
 }
 function validateRole(value){
  if(!record(value)||!record(value.p)||typeof value.p.cls!=='string'||!value.p.cls)fail('ROLE','找不到完整角色資料。');
  if(!Array.isArray(value.p.inv)||!record(value.p.eq)||!record(value.ms))fail('ROLE','角色背包、裝備或地圖資料不完整，未修改存檔。');
  if(!['knight','mage','elf','dark','illusion','dragon','warrior','royal','berserker','thunder','paladin','darkknight','runeblade'].includes(value.p.cls))fail('NEW_CLASS','這個職業尚未驗證，請先更新合併版。');
  return value;
 }
 function inspect(input){
  const d=decode(input),v=d.value;
  if(record(v)&&v.format===FORMAT){
   if(v.schema!==SCHEMA)fail('SCHEMA','此備份版本尚未支援，請先更新合併版。');
   if(!record(v.keys))fail('PACK','完整備份缺少資料。');
   const names=Object.keys(v.keys);
   if(!names.length||!Number.isInteger(v.keyCount)||v.keyCount!==names.length)fail('PACK','備份項目不完整，請重新匯出。');
   for(const k of names)if(typeof v.keys[k]!=='string')fail('PACK','備份項目格式不正確。');
   return {...d,kind:'full',keys:v.keys,roles:names.filter(k=>/^lineage_idle_save(?:_\d+)?$/.test(k))};
  }
  validateRole(v);return {...d,kind:'role',roles:[v.p.cls]};
 }
 function pack(keys){
  const out=Object.create(null);for(const k of Object.keys(keys)){if(typeof keys[k]!=='string')fail('PACK','備份讀取失敗。');out[k]=keys[k];}
  safeTree(out);return {format:FORMAT,schema:SCHEMA,exportedAt:new Date().toISOString(),keyCount:Object.keys(out).length,keys:out};
 }
 function itemDefinition(profile,id){
  if(own(profile.items,id))return profile.items[id];
  {const g=String(id).split('~');if(g.length===6&&g[0]==='wpn_gt_sword'&&own(profile.items,g[0])&&g.slice(1).every(x=>/^(relic_|wpn_)[a-z0-9_]+$/.test(x)&&own(profile.items,x)))return profile.items[g[0]];}   // 11-17：真吉爾塔斯之劍（帶 5 個遺物詞條的衍生編號）
  if(profile.derivedRelics!==1)return null;
  if(/^afk_soul_[a-z0-9_]+$/.test(id)&&own(profile.items,'mat_soulstone_shard'))return {name:'靈魂石',type:'etc',cap:null,relic:false};   // 11-27：靈魂石是進遊戲後才依頭目產生的（11-30 起所有頭目的靈魂石都適用），物品清單裡沒有，這裡照規則認得
  const p=/^((?:relic_|wpn_)[a-z0-9_]+)~r(\d{1,2})(?:~((?:relic_|wpn_)[a-z0-9_]+))?(?:~a([0-5]))?(?:~e([0-9]))?(?:~g((?:relic_|wpn_)[a-z0-9_]+))?(?:~u[0-5][0-5])?$/.exec(id);
  if(!p||!own(profile.items,p[1]))return null;
  const base=profile.items[p[1]],n=Number(p[2]),asc=p[4]==null?null:Number(p[4]);
  if(!base.relic||!Number.isInteger(base.relicMax)||n<1||n>base.relicMax)return null;
  if(asc!==null&&n!==base.relicMax&&!(base.type==='acc'&&n===5))return null;
  if(p[5]!=null&&asc!==5||p[6]&&p[5]==null)return null;
  if([p[3],p[6]].some(key=>key&&!own(profile.items,key)))return null;
  return {...base,relicAsc:asc,relicEvo:p[5]==null?null:Number(p[5])};
 }
 function analyzeCompatibility(value,profile){
  validateRole(value);const blockers=[],warnings=[];
  if(!profile||!record(profile.items))return {ok:false,blockers:[{code:'NO_PROFILE',message:'目標版本尚未完成驗證。'}],warnings};
  if(value.p.classPath&&profile.classSystem!==1)blockers.push({code:'CLASS_SYSTEM',message:'目標版本沒有新版職業傳承，不能安全保留已固定的流派與大絕。'});
  if(value.p.sherineMixed&&profile.sherineSystem!==1)blockers.push({code:'SHERINE_SYSTEM',message:'目標版本不支援席琳新舊界約，不能安全轉出。'});
  if(!Number.isInteger(value.p.lv)||value.p.lv<1||!Number.isFinite(value.p.exp)||value.p.exp<0||!Number.isFinite(value.p.gold)||value.p.gold<0||value.p.gold>Number.MAX_SAFE_INTEGER)blockers.push({code:'PROGRESS_INVALID',message:'角色等級、經驗或金幣資料異常，不能直接轉換。'});
  const maxLevel=Array.isArray(profile.rebirthCaps)?profile.rebirthCaps[Math.min(profile.rebirthCaps.length-1,Math.max(0,Math.floor(Number(value.p.rebirth)||0)))]:profile.maxLevel;
  if(Number(value.p.lv)>maxLevel)blockers.push({code:'LEVEL_CAP',message:'角色等級超過此版本可保留的上限。'});
  if(Array.isArray(profile.maps)&&typeof value.ms.current==='string'&&!profile.maps.includes(value.ms.current))blockers.push({code:'UNKNOWN_MAP',message:'此版本沒有角色目前所在的地圖，請先在來源版本回到共通城鎮再匯出。'});
  if(Array.isArray(profile.skills)&&Array.isArray(value.p.skills)&&value.p.skills.some(id=>!profile.skills.includes(id)))blockers.push({code:'UNKNOWN_SKILL',message:'此版本沒有角色已學會的技能，暫時不能安全轉換。'});
  const retired=new Set(profile.retiredItems||[]);
  const checkItem=(item,location)=>{
   if(item===null||item===undefined)return;
   if(!record(item)||typeof item.id==='undefined'){blockers.push({code:'ITEM_SHAPE',location,message:'物品資料不完整。'});return;}
   if(profile.sherineSystem!==1&&/^(潮誓|葬星|裂鎧|冥契|破曉|鏡潮|星祭|封夢|噬影|界織|祖誓|燼心)夢?$/.test(item.seteff||'')){blockers.push({code:'SHERINE_SYSTEM',location,message:'目標版本沒有這件席琳新系的套裝效果，不能安全轉出。'});return;}
   if(retired.has(item.id)){warnings.push({code:'RETIRED_ITEM',location,message:'此物品已停用，讀檔時將保留原始物品資料。'});return;}
   const def=itemDefinition(profile,String(item.id));
   if(!def){blockers.push({code:'UNKNOWN_ITEM',location,message:'無法辨識物品 '+String(item.id)+'，已停止以免遺失物品或效果；請更新程式與物品資料後再試。'});return;}
   if(def.cap!==null&&Number.isFinite(def.cap)&&Number(item.en)>def.cap)blockers.push({code:'ENCHANT_CAP',location,message:'此版本會降低這件裝備的強化值。'});
  };
  value.p.inv.forEach((x,i)=>checkItem(x,'背包 '+(i+1)));
  Object.keys(value.p.eq).forEach(k=>checkItem(value.p.eq[k],'裝備 '+k));
  if(value.wh){if(!record(value.wh)||!Array.isArray(value.wh.items))blockers.push({code:'WAREHOUSE',message:'倉庫資料不完整。'});else value.wh.items.forEach((x,i)=>checkItem(x,'倉庫 '+(i+1)));}
  if(Array.isArray(value.pets))for(const pet of value.pets)if(pet&&record(pet.eq))Object.keys(pet.eq).forEach(k=>checkItem(pet.eq[k],'寵物裝備 '+k));
  warnings.push({code:'RULES',message:'存檔欄位會保留；目標版本沒有的玩法與效果不會因此啟用。'});
  return {ok:!blockers.length,blockers,warnings};
 }
 function exportRole(input,profile){const d=inspect(input);if(d.kind!=='role')fail('SELECT_ROLE','完整備份請先還原至合併版，再匯出選定角色。');const a=analyzeCompatibility(d.value,profile);if(!a.ok)fail('INCOMPATIBLE',a.blockers[0].message);return codec.wrap(d.payload);}
 function roleKeys(keys){return Object.keys(keys).filter(k=>/^lineage_idle_save(?:_\d+)?$/.test(k));}
 function encodeRole(value){safeTree(value);validateRole(value);return codec.wrap(JSON.stringify(value));}
 return Object.freeze({decode,inspect,parse,pack,validateRole,itemDefinition,analyzeCompatibility,exportRole,roleKeys,SaveError,MAX_TEXT,own,record,encodeRole});
});

}catch(e){try{console.error("[pack] merged/save-bridge.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ merged/recovery-core.js */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./save-bridge.js'),()=>require('./class-core.js')(require('./class-catalog.js')));else root.LineageRecovery=factory(root.LineageSaveBridge,()=>root.LineageClassCore);})(typeof globalThis!=='undefined'?globalThis:this,function(bridge,getClassCore){
 'use strict';
 const ROLE=/^lineage_idle_save(?:_\d+)?$/;
 const ID='lineage-merged-recovery-v1';
 const QUARANTINE='lineage_repair_quarantine_v1';
 const DEVICE_CLOCK='afk_clock_v1';
 const brokenItem=it=>it!=null&&(!bridge.record(it)||!['string','number'].includes(typeof it.id)||String(it.id).trim()==='');
 function quarantineData(keys){
  if(!bridge.own(keys,QUARANTINE))return {format:'lineage-item-quarantine',schema:1,entries:[]};
  const q=bridge.parse(keys[QUARANTINE]);
  if(!q||q.format!=='lineage-item-quarantine'||q.schema!==1||!Array.isArray(q.entries))throw error('QUARANTINE','隔離區資料無法驗證，請先保留完整備份；不會覆蓋舊資料。');
  return q;
 }
 function quarantinePlan(keys,now=Date.now()){
  const changes=[],q=quarantineData(keys);let count=0;
  for(const key of bridge.roleKeys(keys)){
   let d;try{d=bridge.decode(keys[key]);bridge.validateRole(d.value);}catch{continue;}
   const bad=d.value.p.inv.map((item,index)=>({item,index})).filter(x=>brokenItem(x.item));if(!bad.length)continue;
   bad.forEach(x=>q.entries.push({roleKey:key,inventoryIndex:x.index,record:x.item,reason:'MISSING_ITEM_ID',isolatedAt:new Date(now).toISOString()}));
   count+=bad.length;d.value.p.inv=d.value.p.inv.filter(it=>!brokenItem(it));
   const after=bridge.encodeRole(d.value);bridge.decode(after);
   changes.push({key,before:keys[key],after,reason:'QUARANTINE_ITEMS'});
  }
  if(count)changes.push({key:QUARANTINE,before:bridge.own(keys,QUARANTINE)?keys[QUARANTINE]:null,after:JSON.stringify(q),reason:'PRESERVE_QUARANTINE'});
  return {changes,count};
 }
 function error(code,message){const e=new Error(message);e.code=code;return e;}
 function capture(store){
  const journal=typeof window!=='undefined'&&window.GiranJournal&&store===window.localStorage?window.GiranJournal:null;
  const pending=journal?.flush();
  const out=Object.create(null);
  // The browser keeps its own clock watermark. Each character carries its time in _clkSeen.
  for(let i=0;i<store.length;i++){const k=store.key(i),v=store.getItem(k);if(k!==null&&k!==DEVICE_CLOCK&&k!=='giran.sync.pending'&&v!==null)out[k]=v;}
  if(pending)out[journal.key]=pending;
  return out;
 }
 function scan(keys,now=Date.now()){
  const issues=[],changes=[],identities=new Map();let roles=0,bytes=0;
  const issue=(code,severity,message,extra={})=>issues.push({code,severity,message,...extra});
  for(const [key,raw] of Object.entries(keys)){
   bytes+=(key.length+raw.length)*2;
   if(ROLE.test(key)){
    roles++;let d;
    try{d=bridge.decode(raw);bridge.validateRole(d.value);}catch(e){issue('SAVE_'+(e.code||'READ'),'critical',e.message,{key,automatic:false});continue;}
    const p=d.value.p;const classes=getClassCore&&getClassCore();if(classes&&!classes.valid(p))issue('CLASS_INVALID','critical','職業流派或永久大絕紀錄不符，請保留備份，不會重選或清除。',{key,automatic:false});
    const broken=p.inv.filter(brokenItem).length;
    if(broken)issue('MISSING_ITEM_ID','repairable','背包有 '+broken+' 筆缺少物品 ID 的異常紀錄；可先備份並完整封存到隔離區，不猜造數量或強化值。',{key,automatic:true,count:broken});
    if(Object.values(p.eq).some(brokenItem))issue('BROKEN_EQUIPPED_ITEM','critical','穿著的裝備缺少物品 ID，無法安全推定原裝備，請保留備份。',{key,automatic:false});
    if(!Number.isFinite(p.lv)||p.lv<1||!Number.isFinite(p.gold)||p.gold<0||!Number.isFinite(p.exp)||p.exp<0)issue('PROGRESS_INVALID','critical','角色數值不完整，請使用備份還原或匯出診斷報告。',{key,automatic:false});
    const ident=p.enSeed;
    if(ident&&identities.has(ident))issue('DUPLICATE_ROLE','warning','有兩個存檔位使用相同角色身分，請保留備份後確認要使用的角色。',{key,automatic:false});
    if(ident)identities.set(ident,key);
    const ids=new Set();let duplicate=false;
    for(const it of [...p.inv,...Object.values(p.eq)])if(it&&it.uid!==undefined){if(ids.has(String(it.uid)))duplicate=true;ids.add(String(it.uid));}
    if(duplicate)issue('DUPLICATE_ITEM_UID','warning','物品識別資料重複，需要確認物品關聯後處理。',{key,automatic:false});
    // Repair only the representation of a verified save, never its game payload.
    if(!broken&&!d.compressed&&raw!==d.portable){changes.push({key,before:raw,after:d.portable,reason:'SAVE_WHITESPACE'});issue('SAVE_WHITESPACE','repairable','可清除存檔外層的多餘字元，角色內容保持原樣。',{key,automatic:true});}
    if(!d.signed)issue('UNSIGNED','notice','這份角色來自舊版無簽章存檔，已保留原內容。',{key,automatic:false});
   }
  }
  try{if(issues.some(x=>x.code==='MISSING_ITEM_ID'))changes.push(...quarantinePlan(keys,now).changes);else if(bridge.own(keys,QUARANTINE))quarantineData(keys);}catch(e){issue('QUARANTINE_INVALID','critical',e.message,{automatic:false});}
  const soulKey='lineage_character_souls_v1';if(bridge.own(keys,soulKey)){try{const classes=getClassCore&&getClassCore();if(!classes||!classes.validVault(bridge.parse(keys[soulKey])))throw Error('invalid soul ledger');}catch{issue('SOUL_VAULT_INVALID','critical','魂魄簿無法驗證，請保留完整備份；不會自動刪除、重建或解除已消耗紀錄。',{key:soulKey,automatic:false});}}
  const scale=keys.afk_ui_scale;
  if(scale!==undefined&&(!/^\d+(?:\.\d+)?$/.test(scale)||Number(scale)<0.9||Number(scale)>1.4)){
   changes.push({key:'afk_ui_scale',before:scale,after:'1',reason:'UI_SCALE'});issue('UI_SCALE','repairable','介面縮放設定異常，可恢復正常大小。',{automatic:true});
  }
  const lite=keys.afk_ui_lite;
  if(lite!==undefined&&!['0','1'].includes(lite)){
   changes.push({key:'afk_ui_lite',before:lite,after:null,reason:'UI_LITE'});issue('UI_LITE','repairable','輕量顯示設定異常，可恢復自動判斷。',{automatic:true});
  }
  if(keys.afk_uiscale_v1!==undefined){
   try{
    const value=bridge.parse(keys.afk_uiscale_v1);
    const ranges={scale:[0.6,1],left:[240,640],right:[240,640],log:[0,900],split:[20,80]};
    if(!bridge.record(value)||Object.entries(ranges).some(([k,[min,max]])=>value[k]!==undefined&&(!Number.isFinite(value[k])||value[k]<min||value[k]>max)))throw Error('scale');
   }catch{
    changes.push({key:'afk_uiscale_v1',before:keys.afk_uiscale_v1,after:null,reason:'DESKTOP_SCALE'});
    issue('DESKTOP_SCALE','repairable','電腦縮放設定異常，可在備份後恢復預設框架大小。',{automatic:true});
   }
  }
  let active=[];
  if(keys.fb5_active_role_sessions_v1){
   try{const r=bridge.parse(keys.fb5_active_role_sessions_v1);if(!bridge.record(r)||Object.values(r).some(x=>!bridge.record(x)||!Number.isFinite(x.ts)))throw Error('invalid session');active=Object.values(r).filter(x=>x.ts>now-90000);}catch{issue('SESSION_DATA','warning','分頁狀態無法判定，請關閉其他遊戲分頁後重新檢查。',{automatic:false});}
  }
  if(active.length)issue('OTHER_SESSION','blocking','另有遊戲分頁正在使用存檔；請先離開該分頁的遊戲，再重新檢查。',{automatic:false});
  return {schema:1,roles,estimatedBytes:bytes,issues,changes,activeSessions:active.length,canRepair:!active.length&&!issues.some(x=>x.code==='SESSION_DATA')};
 }
 const OPTIONAL=/^(afk_hist_|afk_diag_|afk_return_probe|lineage_repair_quarantine|lineage_growth_transaction_backup)|_bak$/;
 async function transact(store,changes,backup,options={}){
  if(!Array.isArray(changes)||changes.some(c=>typeof c.key!=='string'||!(c.after===null||typeof c.after==='string')))throw error('PLAN','修復計畫不完整。');
  changes=changes.filter(c=>c.key!==DEVICE_CLOCK);
  if(new Set(changes.map(c=>c.key)).size!==changes.length)throw error('PLAN','修復計畫包含重複項目。');
  if(!changes.length)return {ok:true,changed:0,backupId:null};
  if(options.canWrite&&!(await options.canWrite()))throw error('BUSY','目前無法安全寫入，請關閉其他遊戲分頁。');
  for(const c of changes)if(store.getItem(c.key)!==c.before)throw error('CONFLICT','資料已變更，請重新檢查後再試。');
  const snapshot=capture(store);
  const receipt=await backup({format:ID,schema:1,createdAt:new Date().toISOString(),keys:snapshot,changes});
  if(!receipt||!receipt.verified||!receipt.id)throw error('BACKUP','修復前備份未能完成，沒有修改任何資料。');
  if(options.canWrite&&!(await options.canWrite()))throw error('BUSY','備份期間有其他遊戲分頁啟動，沒有修改資料。');
  for(const c of changes)if(store.getItem(c.key)!==c.before)throw error('CONFLICT','備份期間資料已變更（'+c.key+'），沒有修改資料。');
  const applied=[];
  try{
   for(const c of changes){
    if(store.getItem(c.key)!==(c.freed?null:c.before))throw error('CONFLICT','寫入期間資料已變更。');
    if(c.after===null)store.removeItem(c.key);else{
     try{store.setItem(c.key,c.after);}
     catch(q){
      const quota=/quota|22/i.test(String(q&&(q.name||q.code||q.message)));
      // 11-11：手機空間不夠時，可再生的紀錄（歷史、診斷、_bak 副本、隔離區紀錄）先略過，角色與倉庫照寫
      // 但這次計畫是「把異常物品移進隔離區」時，隔離區紀錄寫不進去就不能略過（略過＝物品從角色身上消失、也沒進隔離區）
      if(OPTIONAL.test(c.key)&&quota&&!(c.key===QUARANTINE&&changes.some(x=>x.reason==='QUARANTINE_ITEMS'))){try{store.removeItem(c.key);}catch{}c.skipped=true;c.after=null;}
      else{
       // 11-11 13:58：重要資料寫不進去 → 把已寫入／原本就在的可再生紀錄全部讓出空間，再試一次
       let freed=false;
       if(quota){for(const x of applied)if(OPTIONAL.test(x.key)&&x.after!==null){try{store.removeItem(x.key);x.after=null;x.skipped=true;freed=true;}catch{}}
        for(let i=store.length-1;i>=0;i--){const k=store.key(i);if(!k||!OPTIONAL.test(k)||applied.some(x=>x.key===k))continue;const pend=changes.find(x=>x.key===k);try{store.removeItem(k);freed=true;if(pend)pend.freed=true;}catch{}}}
       let ok=false;if(freed)try{store.setItem(c.key,c.after);ok=true;}catch{}
       if(!ok){q.failKey=c.key;q.failSize=c.after.length;throw q;}
      }
     }
    }
    applied.push(c);
    if(store.getItem(c.key)!==c.after)throw error('VERIFY','寫入後驗證失敗。');
   }
   return {ok:true,changed:changes.length,backupId:receipt.id};
  }catch(cause){
   const failed=[];
   for(const c of applied.reverse()){
    try{
     // Do not overwrite a concurrent writer while trying to undo our own change.
     const current=store.getItem(c.key);
     if(current!==c.after&&current!==c.before){failed.push(c.key);continue;}
     if(current!==c.before){if(c.before===null)store.removeItem(c.key);else store.setItem(c.key,c.before);}
     if(store.getItem(c.key)!==c.before)failed.push(c.key);
    }catch{failed.push(c.key);}
   }
   let used=0;try{for(let i=0;i<store.length;i++){const k=store.key(i);used+=k.length+(store.getItem(k)||'').length;}}catch{}
   const e=error(failed.length?'ROLLBACK_INCOMPLETE':'WRITE_FAILED',failed.length?'寫入與回復未完全成功，請使用修復前備份還原。':'寫入失敗，已回復本次修改。');
   e.backupId=receipt.id;e.rollbackFailed=failed;e.causeCode=cause.code||cause.name;e.failKey=cause.failKey;e.failSize=cause.failSize;e.used=used;throw e;
  }
 }
 function undoPlan(snapshot,current){
  if(!snapshot||snapshot.format!==ID||snapshot.schema!==1||!Array.isArray(snapshot.changes))throw error('BACKUP','這份備份不能用來撤銷修復。');
  return snapshot.changes.filter(c=>c.key!==DEVICE_CLOCK).map(c=>{
   const v=bridge.own(current,c.key)?current[c.key]:null;
   if(v!==c.after)throw error('CONFLICT','修復後已有新的變更，不能直接撤銷；請保留現況並使用備份檢查。');
   return {key:c.key,before:v,after:c.before,reason:'UNDO'};
  });
 }
 function fullRestorePlan(incoming,current){
  if(!bridge.record(incoming)||Object.values(incoming).some(v=>typeof v!=='string'))throw error('PACK','備份資料不完整。');
  const changes=[];
  for(const key of new Set([...Object.keys(current),...Object.keys(incoming)])){
   if(key===DEVICE_CLOCK)continue;
   if(key==='fb5_active_role_sessions_v1'||/^afk_diag_/.test(key)||key==='lineage_admin_receipts_v1')continue;   // afk_diag_*：診斷紀錄（心跳、操作、開機耗時），隨時會寫，不跟著還原
   // 玩家 11-11：舊版的整份交易備份（約 5MB）不還原、而且清掉，否則手機容量不夠、轉移碼還原寫入失敗
   const before=bridge.own(current,key)?current[key]:null,after=key==='lineage_growth_transaction_backup_v1'?null:(bridge.own(incoming,key)?incoming[key]:null);
   if(before!==after)changes.push({key,before,after,reason:'FULL_RESTORE'});
  }
  // Release keys absent from the snapshot before growing others; backup already exists before transact writes.
  // 11-11 13:58：先刪、再寫角色與倉庫等重要資料，可再生的紀錄最後寫（空間不夠就略過）
  const rank=c=>c.after===null?0:OPTIONAL.test(c.key)?2:1;
  return changes.sort((a,b)=>rank(a)-rank(b));
 }
 function report(scanResult,events=[],build='merge-0.1'){
  return {format:'lineage-diagnostic',schema:1,build,createdAt:new Date().toISOString(),roles:scanResult.roles,
   issues:scanResult.issues.map(({code,severity,automatic,key})=>({code,severity,automatic,slot:key&&ROLE.test(key)?key.replace('lineage_idle_save_',''):undefined})),
   events:events.slice(-40).map(e=>({type:e.type,source:String(e.source||'').split(/[\\/]/).pop().split('?')[0],line:Number(e.line)||0})),
   includesSaveData:false};
 }
 return Object.freeze({capture,scan,transact,undoPlan,fullRestorePlan,report,ID,quarantinePlan,quarantineData,QUARANTINE});
});

}catch(e){try{console.error("[pack] merged/recovery-core.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
