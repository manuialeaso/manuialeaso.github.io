/* 合併檔（發版時自動產生，原始檔在各自的 .js）：afk-card-ascension.js, afk-dollaffix.js, afk-card-combat.js, afk-saint-cloth.js, afk-magefix.js, afk-rebirth-rules.js, afk-debuff-rules.js, afk-finalboss.js, afk-rebirth2.js */
;try{/*@ afk-card-ascension.js */
/*
 * Diamond collections and three independent card-ascension tracks.
 * First diamond cards already live permanently in cardDex (afk-cardplus);
 * only unlocked inventory copies can be spent. No collection entry is removed.
 * Combat definitions are supplied by AFK_CARD_FORMS; this module owns access,
 * inventory transactions, persistent ownership, pity, and native scroll UI.
 */
(function () {
  'use strict';
  if (window.AFK_CARD_ASCENSION) return;
  var TOGGLE = 'card-ascension';
  if (window.AFK_TOGGLES) AFK_TOGGLES.register({id:TOGGLE,name:'鑽石變身與高階卡合成',desc:'鑽石卡解鎖怪物變身，重複卡可合成神話、天上與時空卡。',group:'遊戲玩法',parent:'cardplus'});
  var enabled = function () { return !window.AFK_TOGGLES || AFK_TOGGLES.enabled(TOGGLE); };
  if (typeof CARD_MOB_INFO === 'undefined' || !window.useItem || !window.findPolyForm) {
    console.warn('[AFK-card-ascension] Card or polymorph system missing.'); return;
  }
  var TIERS = ['mythic','celestial','spacetime','samsara'];
  var RULES = {
    mythic:{n:'神話',rate:.5,color:'#fb923c',mat:'變身鐵卡',fail:'材料：5 張變身鐵卡。失敗什麼都沒有。'},
    celestial:{n:'天上',rate:.3,color:'#fde68a',mat:'怪物白金卡',fail:'材料：5 張怪物白金卡。失敗得到 1 枚鑽石卡碎片（5 枚換 1 張尚未收藏的鑽石卡）。'},
    spacetime:{n:'時空',rate:.1,color:'#c4b5fd',mat:'怪物鑽石卡',fail:'材料：5 張怪物鑽石卡。失敗：下次時空合成成功率 +5%（可累加，最高 50%），再得到 1 枚時空變身碎片。'},
    samsara:{n:'聖衣',rate:.05,color:'#fcd34d',mat:'怪物鑽石卡',fail:'材料：5 張怪物鑽石卡。失敗得到 1 枚時空變身碎片。第一次取得是封印聖衣，再取得同一件解除封印。沒回安全區連續戰鬥 30 分鐘會解除變身，冷卻 30 分鐘。'}
  };
  // 玩家 2026-10-23：天上失敗給鑽石卡碎片；時空失敗累加成功率、給時空變身碎片與鑽石卡；碎片 30 枚指定時空變身（封印型態），10 枚解除封印
  var DSHARD = 'afk_card_diamond_shard', STSHARD = 'afk_card_spacetime_shard', ST_BONUS = .05, ST_CAP = .5, DSHARD_COST = 5, ST_PICK = 30, ST_UNSEAL = 10;
  var CHOICE = 'afk_card_celestial_choice', ANYCHOICE = 'afk_card_mst_choice', FRAGMENT = 'afk_card_celestial_fragment', DIAMOND_CHOICE = 'afk_card_diamond_missing_choice';
  var catalog = {mythic:[],celestial:[],spacetime:[],samsara:[]}, byId = Object.create(null), byName = Object.create(null);
  // 唯一卡（例如副本掉落的「支配者吉爾塔斯」，row.unique）：不進合成隨機池、碎片指定，也不算進「時空收集滿」
  var poolOf = function (t) { return (catalog[t] || []).filter(function (r) { return !r.unique; }); };
  var busy = false, modalLayer = null;
  var clone = function (x) { return x == null ? x : JSON.parse(JSON.stringify(x)); };
  var integer = function (x) { return Math.max(0,Math.floor(Number(x)||0)); };
  var count = function (it) { return it && it.cnt == null ? 1 : integer(it && it.cnt); };
  var escape = function (x) { return String(x == null ? '' : x).replace(/[&<>"']/g,function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
  var say = function (s) { if (typeof logSys === 'function') logSys(escape(s)); };
  var forms = function () { return window.AFK_CARD_FORMS; };
  var monsterNames = function () { var f=forms(); return f && f.monsterNames ? f.monsterNames() : Object.keys(CARD_MOB_INFO); };
  var isMonster = function (name) { var f=forms(); return f && f.isMonsterName ? f.isMonsterName(name) : !!CARD_MOB_INFO[name]; };
  var monsterForm = function (name) { var f=forms(); return f && f.monsterForm ? f.monsterForm(name) : null; };
  function data(actor, create) {
    actor = actor || player;
    var s = actor && actor.cardAscension;
    if (!s || typeof s !== 'object' || Array.isArray(s)) {
      s = {v:1,owned:{},failures:{},attempts:{},unlocked:{},rewardSeq:0};
      if (create && actor) actor.cardAscension = s;
    }
    if (create) {
      ['owned','failures','attempts','unlocked','sealed','bonus'].forEach(function (k) { if (!s[k] || typeof s[k] !== 'object' || Array.isArray(s[k])) s[k] = {}; });
      s.v = 1;
    }
    return s;
  }
  var sharedDexCache = Object.create(null);
  function diamondOwned(name, actor) {
    actor = actor || player;
    if (!actor || !isMonster(name)) return false;
    // Native mercenary recomputation temporarily borrows the same-mode dex and
    // removes it afterward. Read its own mode's shared collection when absent.
    var dex = actor.cardDex;
    if (!dex) {
      // 2026-11-01（謀叛者的低語實測：60 秒裡光這裡就花 2 秒）：傭兵沒有 cardDex，原本每問一次就從儲存空間解壓、解析整份卡冊；
      //   傭兵每一拍都會問（變身維持），8 人隊每秒上百次。改成同一個模式的卡冊記 3 秒（卡冊只會變多，3 秒內晚一點看到新卡不影響）。
      var key = null; try { key = _dexKey(CARDDEX_KEY, actor); } catch (e) {}
      var hit = key && sharedDexCache[key], now = Date.now();
      if (hit && now - hit.t < 3000) dex = hit.dex;
      else {
        try { var raw = _lzGet(key); dex = raw ? JSON.parse(raw) : {}; } catch (e) { dex = {}; }
        if (key) sharedDexCache[key] = { t: now, dex: dex };
      }
      if (dex._v !== 2) return false;
    }
    return Number(dex[name]) >= 10000;
  }
  // 怪物型態（玩家 2026-10-24）：等級夠就能變身（原版卷軸表有這個型態就用它的等級，否則用怪物本身的等級）；鑽石卡仍是合成材料
  var nativeLvCache = null;
  function nativeLv(name) {
    if (!nativeLvCache) { nativeLvCache = {}; try { POLY_TIERS.forEach(function (t) { t.forms.forEach(function (f) { if (f && f.n && nativeLvCache[f.n] == null) nativeLvCache[f.n] = Number(f.lv) || 1; }); }); } catch (e) {} }
    if (nativeLvCache[name] != null) return nativeLvCache[name];
    try { var info = CARD_MOB_INFO[name], mob = info && (DB.mobs[info.id] || info.mob); return Math.max(1, Number(mob && mob.lv) || 1); } catch (e) { return 1; }
  }
  function formOk(name, actor) { actor = actor || player; return diamondOwned(name, actor) || (Number(actor && actor.lv) || 1) >= nativeLv(name); }
  function owned(id, actor) { return !!(byId[id] && (data(actor).owned || {})[id]); }
  // 輪迴缺點（玩家 2026-10-23）：沒回安全區連續戰鬥 30 分鐘解除變身，冷卻 30 分鐘（存檔用真實時間）
  var SAMSARA_FIGHT = 18000, SAMSARA_CD = 30 * 60 * 1000;
  function samsaraCd(actor) { var s = data(actor); return Math.max(0, (Number(s && s.samsaraCdUntil) || 0) - Date.now()); }
  // 11-16（Ping）：已經修復過的聖衣（星鑄師回收升階、神聖衣、血魔／鐵聖衣）沒有連續戰鬥 30 分鐘的限制，也不吃冷卻
  function repairedCloth(id, actor) { var c = id && actor && actor.cardAscension && actor.cardAscension.cloth && actor.cardAscension.cloth[id]; return !!(c && (c.recoveredAt || c.grade || c.ex || c.special)); }
  function samsaraTick(actor, step, safe) {
    actor = actor || player; if (!actor || !actor.cardAscension) return false;
    var s = actor.cardAscension, f = actor.poly, on = !!(f && f.cardAscensionTier === 'samsara' && actor.buffs && actor.buffs.poly > 0);
    if (f && f.cardAscensionTier === 'samsara' && typeof f.n === 'string' && f.n.indexOf('輪迴・') === 0) f.n = f.n.slice(3);   // 舊名「輪迴・X聖衣」→「X聖衣」（玩家 2026-10-24 改名）
    if (safe || !on) { if (s.samsaraFight) s.samsaraFight = 0; return false; }
    try { var rf = rowFor(f); if (rf && repairedCloth(rf.id, actor)) { if (s.samsaraFight) s.samsaraFight = 0; return false; } } catch (e) {}
    s.samsaraFight = (Number(s.samsaraFight) || 0) + step;
    if (s.samsaraFight < SAMSARA_FIGHT) return false;
    s.samsaraFight = 0; s.samsaraCdUntil = Date.now() + SAMSARA_CD;
    actor.poly = null; actor.buffs.poly = 0;
    say('三十分鐘的鏖戰燃盡了聖衣的星光，聖衣自你身上剝離。（冷卻 30 分鐘，期間只能借用其他形貌）');
    try { if (typeof calcStats === 'function') calcStats(); } catch (e) {}
    return true;
  }
  // 11-16（Ping）：卡冊裡的聖衣寫出現在是哪一級（神聖衣／匣之聖衣／血魔聖衣／鐵聖衣／黃金…／碎裂），不再一律寫「已解除封印」
  function clothTierName(id) { try { var CP = window.LineageClothProgression, t = CP && CP.label ? CP.label(player, id) : '已解除封印'; if (/^(神聖衣|血魔聖衣|鐵聖衣)$/.test(t) && window.__afkT3Opened && window.__afkT3Opened(player)) t = '匣之聖衣（' + t + '）'; return t; } catch (e) { return '已解除封印'; } }
  // 11-16（Ping）：神聖衣判斷、聖衣星數（0～3，afk-saint-cloth 的升星）與縮圖（神聖衣用自己的圖）
  function holyCloth(id, actor) { var c = actor && actor.cardAscension && actor.cardAscension.cloth && actor.cardAscension.cloth[id]; return !!(c && c.ex) && owned(id, actor) && !sealed(id, actor); }
  function clothStarsOf(id, actor) { var s = actor && actor.cardAscension && actor.cardAscension.clothStars; return Math.max(0, Math.min(3, Number(s && s[id]) || 0)); }
  function starTxt(n) { var t = ''; for (var i = 0; i < 3; i++) t += i < n ? '★' : '☆'; return t; }
  window.__afkClothStarTxt = function (id, actor) { return starTxt(clothStarsOf(id, actor || player)); };
  window.__afkClothThumb = function (name, on, actor) {
    actor = actor || player;
    try { var fa = Object.create(actor); fa._faceD = 5;   // 11-16：用角色本身判斷（匣之開啟後縮圖換匣之聖衣的圖）
      var hf = on && window.__afkHolyClothForm && window.__afkHolyClothForm(fa, name);
      if (hf && hf.base) return '<span class="afk-v3-thumb" style="display:flex;width:100%;height:112px;overflow:hidden;align-items:flex-end;justify-content:center"><img loading="lazy" alt="" src="' + escape(hf.base + 'idle_0.png') + '" style="max-height:112px;max-width:100%;image-rendering:pixelated" onerror="this.style.visibility=\'hidden\'"></span>'; } catch (e) {}
    return window.__afkFormThumb ? window.__afkFormThumb(name, on) : '';
  };
  function sealed(id, actor) { return owned(id, actor) && !!(data(actor).sealed || {})[id]; }
  function rateOf(tier, actor) { var b = tier === 'spacetime' ? Math.max(0, Number((data(actor).bonus || {}).spacetime) || 0) : 0; return Math.min(tier === 'spacetime' ? ST_CAP : 1, RULES[tier].rate + b); }
  function listOwned(actor) { return TIERS.reduce(function (out,t) { return out.concat(catalog[t].filter(function (r) { return owned(r.id,actor); })); },[]); }
  function diamondFull(actor) { var ns=monsterNames(); return !!ns.length && ns.every(function (n) { return diamondOwned(n,actor); }); }
  function completedRegions(actor) {
    return CARD_REGIONS.filter(function(r){var ns=CARD_REGION_MOBS[r.key]||[];return ns.length>0&&ns.every(function(n){return diamondOwned(n,actor);});}).map(function(r){return {key:r.key,n:r.name};});
  }
  function unlocked(tier, actor) {
    var s=data(actor), o=s.owned||{};
    if ((s.unlocked||{})[tier]) return true;
    // 玩家 2026-10-23：任一地區怪物圖鑑全白金 → 開放神話；神話收集一半 → 同時開放天上、時空
    if (tier==='mythic') return platinumRegion(actor);
    if (tier==='samsara') return poolOf('spacetime').length>0 && poolOf('spacetime').every(function (r) { return !!o[r.id]; });   // 時空變身收集滿（封印的也算）
    var half=Math.ceil(catalog.mythic.length/2);
    return catalog.mythic.length>0 && catalog.mythic.filter(function (r) { return !!o[r.id]; }).length>=half;
  }
  function syncUnlocks(actor) {
    actor=actor||player;
    if (!actor || !actor.cls) return false;
    var changes=TIERS.filter(function (t) { return unlocked(t,actor) && !(data(actor).unlocked||{})[t]; });
    if (!changes.length) return false;
    var s=data(actor,true);changes.forEach(function(t){s.unlocked[t]=true;});return true;
  }
  function excessCards(actor) {
    actor=actor||player;
    return (actor && actor.inv || []).filter(function (it) {
      var d=it&&DB.items[it.id];
      return !!(d && d.eff==='card' && d.cardTier===5 && !it.lock && count(it)>0 && diamondOwned(d.cardMob,actor));
    });
  }
  function platinumRegion(actor) {
    try { return CARD_REGIONS.some(function (r) { return (CARD_REGION_MOBS[r.key]||[]).length>0 && typeof cardRegionTier==='function' && cardRegionTier(r.key)>=4; }); } catch (e) { return false; }
  }
  // 各階材料：神話＝變身鐵卡（afk-poly-codex）；天上＝已登錄白金的怪物白金卡；時空＝已登錄鑽石的怪物鑽石卡
  function matCards(tier, actor) {
    actor=actor||player;
    if (tier==='spacetime'||tier==='samsara') return excessCards(actor);
    return (actor && actor.inv || []).filter(function (it) {
      var d=it&&DB.items[it.id]; if (!d || it.lock || count(it)<=0) return false;
      if (tier==='mythic') return d.eff==='afk_pcard' && d.pcardTier===3;
      return d.eff==='card' && d.cardTier===4 && typeof cardDexTier==='function' && cardDexTier(d.cardMob)>=4;
    });
  }
  function matCount(tier, actor) { return matCards(tier,actor).reduce(function (n,it) { return n+count(it); },0); }
  function excessCount(actor) { return excessCards(actor).reduce(function (n,it) { return n+count(it); },0); }
  function itemCount(id, actor) { return (actor && actor.inv || player.inv || []).reduce(function (n,it) { return n+(it.id===id&&!it.lock?count(it):0); },0); }
  function take(pool,n) {
    if (pool.reduce(function (v,it) { return v+count(it); },0)<n) return false;
    pool.forEach(function (it) { var q=Math.min(n,count(it));if(q){it.cnt=count(it)-q;n-=q;} });
    player.inv=player.inv.filter(function (it) { return count(it)>0; });
    if (typeof resetCatchupGainItemIndex==='function') resetCatchupGainItemIndex();
    return true;
  }
  function rng(actor,tier,seq,purpose) {
    var key=String(actor.enSeed||'card')+'|cardAscension|'+tier+'|'+seq+'|'+purpose;
    if (typeof _seededFloat==='function') return _seededFloat(key);
    var h=2166136261;for(var i=0;i<key.length;i++){h^=key.charCodeAt(i);h=Math.imul(h,16777619);}h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);h^=h>>>16;return (h>>>0)/4294967296;
  }
  function ready() {
    if (!enabled()) return '請先開啟鑽石變身與高階卡合成。';
    if (!player || !player.cls) return '請先載入角色。';
    if (player.dead) return '請先復活。';
    if (typeof inAbsBarrier==='function' && inAbsBarrier()) return '絕對屏障期間無法使用道具。';
    if (typeof _roleSaveAllowed==='function' && !_roleSaveAllowed()) return '角色存檔已變更，請重新載入角色。';
    return '';
  }
  function refresh() {
    try { if (typeof calcStats==='function') calcStats(); } catch(e){}
    try { renderTabs(true);updateUI(); } catch(e){}
    var p=document.getElementById('afk-card-ascension-synth');if(p)renderSynth(p.parentElement);
    if(document.getElementById('afk-card-ascension-collection'))drawCollection();
    try{var cx=document.getElementById('afk-codex');if(cx&&window.AFK_CARD_CODEX)AFK_CARD_CODEX.renderBook(cx.parentElement);}catch(e){}   // 變身卡冊（afk-card-codex）跟著更新
  }
  function transaction(action) {
    var error=ready();if(error)return {ok:false,msg:error};
    if(typeof catchupActive==='function'&&catchupActive())return {ok:false,msg:'正在結算戰鬥進度，請稍後再合成或兌換。'};
    if(busy)return {ok:false,msg:'上一筆合成尚未完成。'};
    busy=true;
    var inv=clone(player.inv),old=clone(player.cardAscension),dex=clone(player.cardDex),misc=clone(player.miscDex),dexV=player.cardDexV,result,committed=false;
    // Acquisition also updates the account's shared collections. Defer those
    // writes until the character transaction commits so a rejected save cannot
    // keep a free refund card while returning its synthesis materials.
    var cardSave=window.saveCardDex,miscSave=window.saveMiscDex,cardDirty=false,miscDirty=false;
    if(typeof cardSave==='function')window.saveCardDex=function(){cardDirty=true;};
    if(typeof miscSave==='function')window.saveMiscDex=function(){miscDirty=true;};
    function rollback(){
      player.inv=inv;
      [['cardAscension',old],['cardDex',dex],['miscDex',misc],['cardDexV',dexV]].forEach(function(pair){if(pair[1]===undefined)delete player[pair[0]];else player[pair[0]]=pair[1];});
      if(typeof resetCatchupGainItemIndex==='function')resetCatchupGainItemIndex();
    }
    try {
      result=action();
      if(!result || !result.ok)return result||{ok:false,msg:'目前無法完成，請稍後再試。'};
      syncUnlocks(player);
      if(typeof saveGame==='function' && saveGame()===false) {
        // saveGame may write the character successfully and subsequently fail
        // a separate pet save. Roll back only when the role did not commit.
        var saved=null;try { saved=JSON.parse(_saveUnwrap(_lzGet('lineage_idle_save_'+currentSlot)).payload).p; } catch(e){}
        if(!saved || JSON.stringify(saved.cardAscension)!==JSON.stringify(player.cardAscension) || JSON.stringify(saved.inv)!==JSON.stringify(player.inv)) {
          rollback();
          return {ok:false,msg:'進度未能儲存，材料已保留；請備份進度後再試。'};
        }
      }
      committed=true;
      return result;
    } catch(e) {
      rollback();
      console.warn('[AFK-card-ascension] Transaction failed.',e);
      return {ok:false,msg:'本次操作未完成，材料已保留。'};
    } finally {
      if(typeof cardSave==='function')window.saveCardDex=cardSave;
      if(typeof miscSave==='function')window.saveMiscDex=miscSave;
      if(committed){if(cardDirty)cardSave();if(miscDirty)miscSave();}
      busy=false;refresh();
    }
  }
  function randomDiamond(tier,purpose) {
    var s=data(player,true),seq=integer(s.rewardSeq)+1;s.rewardSeq=seq;
    var ns=monsterNames().filter(function(n){return !!DB.items[cardId(n,5)];});
    if(!ns.length)throw Error('No ordinary diamond refund pool');
    var n=ns[Math.floor(rng(player,tier,seq,purpose)*ns.length)];
    acquireCard(n,5,1);
    return {kind:'diamond',id:cardId(n,5),n:n+' 的鑽石卡'};
  }
  // 變身卡冊（玩家 2026-10-23）：第一次取得＝點亮；之後每取得一次升 1 星，最多 7 星（共 8 次）；滿星後再取得才返還鑽石卡
  var MAX_COPIES=8;
  function copiesOf(id,actor){var s=data(actor);if(!(s.owned||{})[id])return 0;return Math.max(1,Math.min(MAX_COPIES,integer((s.copies||{})[id])||1));}
  function starsOf(id,actor){return Math.max(0,copiesOf(id,actor)-1);}
  function randomMissingDiamond(tier,purpose) {
    var s=data(player,true),seq=integer(s.rewardSeq)+1;s.rewardSeq=seq;
    var ns=monsterNames().filter(function(n){return !!DB.items[cardId(n,5)]&&!diamondOwned(n,player);});
    if(!ns.length)return randomDiamond(tier,purpose);
    var n=ns[Math.floor(rng(player,tier,seq,purpose)*ns.length)];
    acquireCard(n,5,1);
    return {kind:'diamond',id:cardId(n,5),n:n+' 的鑽石卡'};
  }
  function grant(row, starDuplicate) {
    var s=data(player,true);if(!s.copies||typeof s.copies!=='object')s.copies={};
    if(!starDuplicate&&(s.owned||{})[row.id]&&s.sealed[row.id]){delete s.sealed[row.id];if(row.tier==='samsara')s.copies[row.id]=2;return {kind:'unseal',id:row.id,n:row.n};}
    if(!(s.owned||{})[row.id]&&row.tier==='samsara'){s.owned[row.id]=true;s.copies[row.id]=1;s.sealed[row.id]=true;return {kind:'sealed',id:row.id,n:row.n};}
    if((s.owned||{})[row.id]&&row.tier==='samsara'){var dup=randomDiamond(row.tier,'duplicate');dup.kind='duplicate';dup.cardId=row.id;return dup;}
    if((s.owned||{})[row.id]) {
      var c=copiesOf(row.id,player);
      if(c<MAX_COPIES){s.copies[row.id]=c+1;return {kind:'star',id:row.id,n:row.n,stars:c};}
      var duplicate=randomDiamond(row.tier,'duplicate');duplicate.kind='duplicate';duplicate.cardId=row.id;return duplicate;
    }
    s.owned[row.id]=true;s.copies[row.id]=1;
    return {kind:'unlock',id:row.id,n:row.n};
  }
  function rewardText(r,tierName){
    if(!r)return '';
    if(r.kind==='star')return '「'+r.n+'」的魂影又凝實了一分（卡冊 '+r.stars+' 星'+(r.stars>=7?'·滿星':'')+'）。';
    if(r.kind==='duplicate')return '「'+(byId[r.cardId]?byId[r.cardId].n:'這張卡')+'」已'+(byId[r.cardId]&&byId[r.cardId].tier==='samsara'?'解除封印':'滿 7 星')+'，返還「'+r.n+'」。';
    if(r.kind==='unlock')return '卡冊中「'+r.n+'」的一頁亮了起來——這副形貌從此屬於你。';
    if(r.kind==='sealed')return '「'+r.n+'」降臨了，卻仍沉睡在封印之中（效果減半／封印聖衣）；再得一次，方能喚醒。';
    if(r.kind==='unseal')return '封印碎裂，「'+r.n+'」睜開雙眼，完整的力量回到了它身上。';
    if(r.kind==='multi')return r.list.map(function(x){return '「'+x.n+'」';}).join('、');
    return '你得到了「'+r.n+'」。';
  }
  function status(actor) {
    actor=actor||player;var s=data(actor),ns=monsterNames();
    return {diamonds:ns.filter(function(n){return diamondOwned(n,actor);}).length,total:ns.length,completedRegions:completedRegions(actor),excess:excessCount(actor),fragments:itemCount(FRAGMENT,actor),diamondShards:itemCount(DSHARD,actor),spacetimeShards:itemCount(STSHARD,actor),tiers:TIERS.map(function(t){var fail=Math.min(10,integer((s.failures||{})[t]));return {tier:t,n:RULES[t].n,rate:rateOf(t,actor),unlocked:unlocked(t,actor),failures:fail,guaranteed:fail>=10,attempts:integer((s.attempts||{})[t]),mat:matCount(t,actor),owned:poolOf(t).filter(function(r){return owned(r.id,actor);}).length,total:poolOf(t).length};})};
  }
  function synthStep(tier) {
      if(TIERS.indexOf(tier)<0 || !catalog[tier].length)return {ok:false,msg:'此階卡片尚未開放。'};
      if(!unlocked(tier,player))return {ok:false,msg:tier==='mythic'?'請先讓任一地區的怪物圖鑑全部達到白金卡。':tier==='samsara'?'請先收集全部 '+poolOf('spacetime').length+' 種時空變身。':'請先收集一半的神話變身（'+Math.ceil(catalog.mythic.length/2)+' 種）。'};
      if(matCount(tier,player)<5)return {ok:false,msg:'需要 5 張未鎖定的'+RULES[tier].mat+'。'};
      var s=data(player,true),seq=integer(s.attempts[tier])+1,pity=integer(s.failures[tier])>=10;
      var success=pity || rng(player,tier,seq,'success')<rateOf(tier,player);
      if(!take(matCards(tier,player),5))return {ok:false,msg:'材料數量已改變，請重試。'};
      s.attempts[tier]=seq;s.failures[tier]=success?0:Math.min(10,integer(s.failures[tier])+1);
      var reward=null;
      if(success){
        var rows=poolOf(tier);
        reward=grant(rows[Math.floor(rng(player,tier,seq,'card')*rows.length)]);
        if(tier==='spacetime')s.bonus.spacetime=0;
      }
      else if(tier==='mythic'){reward=null;}
      else if(tier==='celestial'){gainItem(DSHARD,1,true,true);reward={kind:'item',id:DSHARD,n:'鑽石卡碎片'};}
      else if(tier==='spacetime'){
        s.bonus.spacetime=Math.min(ST_CAP-RULES.spacetime.rate,(Number(s.bonus.spacetime)||0)+ST_BONUS);
        gainItem(STSHARD,1,true,true);reward={kind:'item',id:STSHARD,n:'時空變身碎片'};
      }
      else if(tier==='samsara'){gainItem(STSHARD,1,true,true);reward={kind:'item',id:STSHARD,n:'時空變身碎片'};}
      return {ok:true,tier:tier,success:success,guaranteed:pity,spent:5,failures:s.failures[tier],reward:reward};
  }
  function synthesize(tier) {
    var result=transaction(function(){return synthStep(tier);});
    if(result.ok){say(result.success?rewardText(result.reward):'光芒潰散，五張'+RULES[tier].mat+'在掌中化為塵埃'+(result.reward?'；餘燼裡留下了「'+result.reward.n+'」。':'。')+(tier==='spacetime'?'時空的縫隙又鬆動了些（下次成功率 '+Math.round(rateOf('spacetime',player)*100)+'%）。':''));}
    else if(result.msg)say(result.msg);
    return result;
  }
  // 一口氣合成（玩家 2026-10-31 06:37）：把這一階的材料卡全部用完（每次 5 張，跟一張一張按一樣的機率、連敗保底、失敗補償），整批只存一次檔
  var ALL_CAP=2000;
  function synthesizeAll(tier) {
    var result=transaction(function(){
      var first=synthStep(tier);if(!first.ok)return first;
      var runs=[first];
      while(runs.length<ALL_CAP&&unlocked(tier,player)&&matCount(tier,player)>=5){var r=synthStep(tier);if(!r.ok)break;runs.push(r);}
      return {ok:true,tier:tier,runs:runs,spent:runs.length*5};
    });
    if(result.ok){
      var runs=result.runs,ok=runs.filter(function(r){return r.success;}),items={};
      runs.forEach(function(r){if(r.reward&&r.reward.kind==='item')items[r.reward.n]=(items[r.reward.n]||0)+1;});
      var lines=ok.map(function(r){return rewardText(r.reward);}).filter(Boolean);
      var head='一口氣合成'+RULES[tier].n+'卡 '+runs.length+' 次（用掉 '+result.spent+' 張'+RULES[tier].mat+'）：成功 '+ok.length+' 次、失敗 '+(runs.length-ok.length)+' 次。';
      var tail=Object.keys(items).map(function(n){return '「'+n+'」×'+items[n];}).join('、');
      say(head+(lines.length?'<br>'+lines.join('<br>'):'')+(tail?'<br>失敗的餘燼留下：'+tail+'。':''));
    }else if(result.msg)say(result.msg);
    return result;
  }
  function acquire(id) {
    return transaction(function(){var row=byId[id];if(!row)return {ok:false,msg:'找不到這張卡片。'};return {ok:true,reward:grant(row)};});
  }
  // The mail transaction commits the card, currencies and receipt together.
  // 12-03（Ping）：世界王／多人副本的兌換——聖衣自選（拿一件還沒有的，封印型態）與聖衣點亮（替已經有的那件解除封印）
  function grantClothVoucher(id,mode) {
    var row=byId[id];
    if(!window.AFK_CARD_CODEX||!window.AFK_CARD_CODEX.isOpen(player))return {ok:false,msg:'變身卡冊還沒開放'};
    if(!row||row.tier!=='samsara'||row.unique)return {ok:false,msg:'請選擇一件聖衣'};
    var s=data(player,true);
    if(mode==='pick'){if(owned(id,player))return {ok:false,msg:'你已經有這件聖衣了'};}
    else {if(!owned(id,player))return {ok:false,msg:'你還沒有這件聖衣'};if(!s.sealed||!s.sealed[id])return {ok:false,msg:'這件聖衣已經解除封印了'};}
    var result=grant(row,false);syncUnlocks(player);
    return {ok:true,reward:result,text:rewardText(result)};
  }
  function grantSignInCard(tier,id) {
    var row=byId[id];
    if(!window.AFK_CARD_CODEX.isOpen(player)||!['mythic','celestial','spacetime'].includes(tier)||!row||row.tier!==tier||row.unique||row.id==='spacetime_giltas')throw Error('無法領取這張簽到卡');
    var result=grant(row,true);syncUnlocks(player);
    return rewardText(result);
  }
  function exchangeFragments() {
    var result=transaction(function(){
      var pool=player.inv.filter(function(it){return it.id===FRAGMENT&&!it.lock;});
      if(!take(pool,10))return {ok:false,msg:'需要 10 枚未鎖定的天上自選碎片。'};
      gainItem(CHOICE,1,true,true);return {ok:true,spent:10,reward:{id:CHOICE,n:'天上卡自選'}};
    });
    say(result.ok?'十枚碎片拼回了一道天光，換得一張天上卡自選。':result.msg);return result;
  }
  function exchangeDiamondShards() {
    var result=transaction(function(){
      var pool=player.inv.filter(function(it){return it.id===DSHARD&&!it.lock;});
      if(!take(pool,DSHARD_COST))return {ok:false,msg:'需要 '+DSHARD_COST+' 枚未鎖定的鑽石卡碎片。'};
      return {ok:true,spent:DSHARD_COST,reward:randomMissingDiamond('celestial','shard')};
    });
    say(result.ok?'碎片相互吸引、熔為一體——「'+result.reward.n+'」。':result.msg);return result;
  }
  function chooseSpacetime(id) {
    var result=transaction(function(){
      var row=byId[id];if(!row||row.tier!=='spacetime'||row.unique)return {ok:false,msg:'請選擇一種時空變身。'};
      if(sealed(id,player))return {ok:false,msg:'這個變身還在封印中，請改用 '+ST_UNSEAL+' 枚碎片解除封印。'};
      var pool=player.inv.filter(function(it){return it.id===STSHARD&&!it.lock;});
      if(!take(pool,ST_PICK))return {ok:false,msg:'需要 '+ST_PICK+' 枚未鎖定的時空變身碎片。'};
      var s=data(player,true);
      if(!owned(id,player)){s.owned[id]=true;if(!s.copies)s.copies={};s.copies[id]=1;s.sealed[id]=true;return {ok:true,reward:{kind:'sealed',id:id,n:row.n}};}
      return {ok:true,reward:grant(row)};
    });
    say(result.ok?rewardText(result.reward):result.msg);if(result.ok&&document.getElementById('afk-card-ascension-modal'))openSpacetimePick();return result;
  }
  function unsealSpacetime(id) {
    var result=transaction(function(){
      var row=byId[id];if(!row||row.tier!=='spacetime'||!sealed(id,player))return {ok:false,msg:'這個時空變身沒有封印。'};
      var pool=player.inv.filter(function(it){return it.id===STSHARD&&!it.lock;});
      if(!take(pool,ST_UNSEAL))return {ok:false,msg:'需要 '+ST_UNSEAL+' 枚未鎖定的時空變身碎片。'};
      delete data(player,true).sealed[id];return {ok:true,reward:{kind:'unseal',id:id,n:row.n}};
    });
    say(result.ok?rewardText(result.reward):result.msg);if(result.ok&&document.getElementById('afk-card-ascension-modal'))openSpacetimePick();return result;
  }
  function chooseReward(uid,id) {
    var result=transaction(function(){
      var it=player.inv.find(function(x){return x.uid===uid;}),row=byId[id];
      if(!it || (it.id!==CHOICE && it.id!==ANYCHOICE) || it.lock || count(it)<1)return {ok:false,msg:'請先準備未鎖定的自選卡。'};
      if(it.id===ANYCHOICE){if(!row || row.unique || ['mythic','spacetime','celestial'].indexOf(row.tier)<0)return {ok:false,msg:'請選擇一張神話、時空或天上卡。'};}
      else if(!row || row.tier!=='celestial')return {ok:false,msg:'請選擇一張天上卡。'};
      take([it],1);return {ok:true,reward:grant(row)};
    });
    say(result.ok?rewardText(result.reward):result.msg);
    if(result.ok)closeCollection();return result;
  }
  function chooseDiamondReward(uid,name) {
    var result=transaction(function(){
      var it=player.inv.find(function(x){return x.uid===uid;});
      if(!it||it.id!==DIAMOND_CHOICE||it.lock||count(it)<1)return {ok:false,msg:'請先準備未鎖定的鑽石卡自選。'};
      if(!isMonster(name)||diamondOwned(name,player)||!DB.items[cardId(name,5)])return {ok:false,msg:'請選擇尚未登錄鑽石卡的怪物。'};
      take([it],1);acquireCard(name,5,1);return {ok:true,reward:{id:cardId(name,5),n:name+' 的鑽石卡'}};
    });
    say(result.ok?'「'+result.reward.n+'」被收進了卡冊。':result.msg);if(result.ok)closeCollection();return result;
  }
  function registerCatalog(input) {
    TIERS.forEach(function(t){(input&&input[t]||[]).forEach(function(spec){
      if(!spec || !spec.id || !spec.n || !spec.form)throw Error('Invalid '+t+' card definition');
      var row=Object.assign({},clone(spec),{id:String(spec.id),n:String(spec.n),tier:t,form:clone(spec.form),desc:String(spec.desc||'')});
      row.form.n=row.form.n||row.n;row.form.cardAscensionId=row.id;row.form.cardAscensionTier=t;
      var existing=byId[row.id];if(existing){catalog[existing.tier]=catalog[existing.tier].filter(function(x){return x.id!==row.id;});delete byName[existing.form.n];}
      if(byName[row.form.n] && byName[row.form.n].id!==row.id)throw Error('Duplicate card form name '+row.form.n);
      byId[row.id]=row;byName[row.form.n]=row;catalog[t].push(row);
      var itemId='afk_asc_card_'+row.id;row.itemId=itemId;
      DB.items[itemId]={n:row.n+'的'+RULES[t].n+'卡',type:'misc',eff:'afk_asc_card',cardAscensionId:row.id,p:0,gachaWeight:0,c:'text-yellow-300',img:'assets/icons/items/'+({mythic:'金卡',celestial:'白金卡',spacetime:'鑽白金幻化',samsara:'鑽石卡'}[t]||'鑽石卡')+'.png',
        d:'封存著「'+row.n+'」形貌的'+RULES[t].n+'卡。'+(t==='samsara'?'使用後取得封印聖衣；再取得一次即可解除封印，解封後重複取得返還 1 張隨機鑽石卡。':'使用後永久解鎖這個變身；再次取得在卡冊升 1 星，滿 7 星後返還 1 張隨機鑽石卡。')};
      if(typeof MISC_BOOK_EXCLUDED!=='undefined')MISC_BOOK_EXCLUDED[itemId]=true;
    });});
    return TIERS.reduce(function(n,t){return n+catalog[t].length;},0);
  }
  function rowFor(form) { return form && (byId[form.cardAscensionId]||byName[form.n]); }
  function relevant(form) { return !!(form && (rowFor(form)||form.cardMonster||isMonster(form.n))); }
  function canUseForm(form,actor) {
    actor=actor||player;if(typeof form==='string')form={n:form};if(!form)return false;
    var WCloth;var row=rowFor(form);if(row){
      if(form.n&&form.n!==row.form.n)return false;
      // 神話擴到 32 種後不再限 Lv70 以上（玩家 2026-10-23）；等級資料被改過的變身仍不承認
      if(form.cardNativeLevel!=null&&Number(form.cardNativeLevel)!==Number(row.form.cardNativeLevel))return false;
      if(row.tier==='samsara'&&((WCloth=window.LineageClothProgression)&&!WCloth.canWear(row.id,actor)||samsaraCd(actor)>0&&!repairedCloth(row.id,actor)))return false;   // 輪迴冷卻中只能用其他變身
      return owned(row.id,actor);
    }
    var nm=form.cardMonster||form.n;if(isMonster(nm))return formOk(nm,actor);
    return true;
  }
  function resolve(form,actor) {
    if(!form)return null;var row=rowFor(form);
    if(row)return canUseForm(form,actor)?clone(row.form):null;
    var nm=form.cardMonster||form.n;
    if(isMonster(nm))return formOk(nm,actor)?clone(monsterForm(nm)):null;
    return clone(form);
  }
  function active(actor) {
    actor=actor||player;
    if(!enabled() || !actor || actor._setPoly || !actor.buffs || !(actor.buffs.poly>0) || !actor.poly)return null;
    var row=rowFor(actor.poly);return row && canUseForm(actor.poly,actor)?row:null;
  }
  function normalize(actor) {
    if(!actor || !actor.poly || !actor.buffs || !(actor.buffs.poly>0) || !relevant(actor.poly))return;
    var f=resolve(actor.poly,actor);
    if(f)actor.poly=f;else{actor.poly=null;actor.buffs.poly=0;}
  }
  function clearDisabledForm(actor) {
    if(actor&&actor.poly&&(actor.poly.cardAscensionId||actor.poly.cardMonster)){actor.poly=null;if(actor.buffs)actor.buffs.poly=0;return true;}return false;
  }

  DB.items[ANYCHOICE]={n:'變身卡自選（神話／時空／天上）',type:'misc',eff:'afk_asc_choice',p:0,gachaWeight:0,c:'text-yellow-300',img:'assets/icons/items/白金卡.png',d:'映著三種光的空白卡面。可自選一張神話、時空或天上卡：沒有的永久解鎖，已有的升 1 星。'};
  DB.items[CHOICE]={n:'天上卡自選',type:'misc',eff:'afk_asc_choice',p:0,gachaWeight:0,c:'text-yellow-300',img:'assets/icons/items/白金卡.png',d:'以天界羽毛凝成的空白卡面，等待被寫上一個名字。可自選一張天上卡：沒有的永久解鎖，已有的升 1 星。'};
  DB.items[FRAGMENT]={n:'天上自選碎片',type:'misc',eff:'afk_asc_fragment',p:0,gachaWeight:0,c:'text-violet-300',img:'assets/icons/items/格利芬羽毛.png',d:'碎裂的天界卡面，邊緣仍透著微光。集滿 10 枚使用，換取 1 張天上卡自選。'};
  DB.items[DIAMOND_CHOICE]={n:'鑽石卡自選（未收藏）',type:'misc',eff:'afk_asc_diamond_choice',p:0,gachaWeight:0,c:'c-card-diamond',img:'assets/icons/items/鑽石卡.png',d:'映著萬千魔物倒影的鑽石券。自選一隻尚未登錄鑽石卡的怪物（已登錄普卡至白金卡仍可選）；若已全數登錄，此券會留到有新卡可選。'};
  DB.items[DSHARD]={n:'鑽石卡碎片',type:'misc',eff:'afk_asc_dshard',p:0,gachaWeight:0,c:'c-card-diamond',img:'assets/icons/items/品質鑽石.png',d:'天上卡合成失敗時迸落的鑽石碎屑，仍殘留著魔物的魂影。集滿 5 枚使用，合成 1 張隨機的尚未收藏鑽石卡。'};
  DB.items[STSHARD]={n:'時空變身碎片',type:'misc',eff:'afk_asc_stshard',p:0,gachaWeight:0,c:'text-violet-300',img:'assets/icons/items/時空裂痕碎片.png',d:'自時空裂隙剝落的碎片，握在掌中能感覺光陰倒流。時空／聖衣卡合成失敗時取得：30 枚可指定 1 種時空變身（封印型態，效果減半），10 枚可解除 1 種時空變身的封印。'};
  [CHOICE,ANYCHOICE,FRAGMENT,DIAMOND_CHOICE,DSHARD,STSHARD].forEach(function(id){
    if(typeof miscCatKey!=='function'||typeof MISC_CAT_ITEMS==='undefined')return;
    var k=miscCatKey(id,DB.items[id]);if(k&&MISC_CAT_ITEMS[k]&&!MISC_ITEM_CAT[id]){MISC_CAT_ITEMS[k].push(id);MISC_ITEM_CAT[id]=k;if(typeof OBTAINABLE_MISC!=='undefined')OBTAINABLE_MISC[id]=true;}
  });

  // Native lookup remains a data lookup for forced equipment/set forms. The
  // access gate is applied at scroll selection, random rolls and recomputation.
  var oldFind=window.findPolyForm;
  window.findPolyForm=function(name){
    if(!enabled())return oldFind.apply(this,arguments);
    var row=byName[name];if(row)return {form:clone(row.form),color:'text-yellow-300'};
    var old=oldFind.apply(this,arguments);if(old)return old;
    var f=monsterForm(name);return f?{form:f,color:'c-card-diamond'}:null;
  };
  // 11-23 Ping：重算時卡片變身／聖衣不能用了（冷卻、碎裂、沒收集、武器不合）→ 解除變身，不要亂抽一個隨機變身（傭兵常變成骷髏弓箭手）
  window.__afkPolyMismatch=function(p){try{if(enabled()&&p&&p.poly&&relevant(p.poly)){p._afkPolyLost=p.poly.n;if(p.buffs)p.buffs.poly=0;return null;}}catch(e){}return getPolyState();};
  var oldMatches=window.polyFormMatchesEquippedWeapon;
  window.polyFormMatchesEquippedWeapon=function(form){if(enabled()&&relevant(form))return canUseForm(form,player);return oldMatches.apply(this,arguments);};
  var oldCandidates=window.polyRandomCandidates;
  window.polyRandomCandidates=function(){
    var original=oldCandidates.apply(this,arguments);if(!enabled())return original;
    var pool=original.map(function(f){return resolve(f,player);}).filter(Boolean);
    if(!pool.length)pool=monsterNames().filter(function(n){return formOk(n,player);}).map(monsterForm).filter(Boolean);
    if(!pool.length)pool=listOwned(player).map(function(r){return clone(r.form);});
    return pool;
  };
  var oldState=window.getPolyState;
  window.getPolyState=function(dk,kurt){
    if(!enabled()||dk||kurt)return oldState.apply(this,arguments);
    var pool=polyRandomCandidates();if(!pool.length)return null;var f=pool[Math.floor(Math.random()*pool.length)];
    return makePolyState(f,f.c||'c-card-diamond');
  };
  var oldNamed=window.getPolyStateByName;
  window.getPolyStateByName=function(name){
    if(!enabled())return oldNamed.apply(this,arguments);
    var found=findPolyForm(name);if(found&&relevant(found.form)){var f=resolve(found.form,player);return f?makePolyState(f,f.c||'c-card-diamond'):null;}
    return oldNamed.apply(this,arguments);
  };
  var oldRecompute=window.recomputeStats;
  window.recomputeStats=function(){if(enabled())normalize(player);else clearDisabledForm(player);return oldRecompute.apply(this,arguments);};
  if(window.AFK_TOGGLES&&typeof AFK_TOGGLES.set==='function'){
    var oldToggle=AFK_TOGGLES.set;
    AFK_TOGGLES.set=function(id,on){
      var r=oldToggle.apply(this,arguments);
      if((id===TOGGLE||id==='cardplus')&&!enabled()&&typeof player!=='undefined'&&player&&player.cls){
        var changed=clearDisabledForm(player);
        (player.allies||[]).forEach(function(a){if(clearDisabledForm(a)){changed=true;if(typeof _allyLevelRecompute==='function')_allyLevelRecompute(a);}});
        if(changed&&typeof calcStats==='function')calcStats();
      }
      return r;
    };
  }
  if(typeof window.allyMaintainPoly==='function'){
    var oldMaintain=window.allyMaintainPoly;
    window.allyMaintainPoly=function(actor){if(enabled()&&actor&&relevant(actor.poly)){if(!canUseForm(actor.poly,actor))return false;actor.poly=resolve(actor.poly,actor);}return oldMaintain.apply(this,arguments);};
  }
  var oldAcquire=window.acquireCard;
  window.acquireCard=function(){var r=oldAcquire.apply(this,arguments);if(enabled()&&syncUnlocks(player)&&!busy&&player&&player.cls)saveGame();return r;};
  if(typeof window.saveGame==='function'){
    var oldSave=window.saveGame;
    window.saveGame=function(){
      // Manual card registration and previously completed imported collections
      // also latch unlocks at the next native save; no startup write is needed.
      if(enabled()&&typeof player!=='undefined'&&player&&player.cls&&!player.dead&&(typeof _roleSaveAllowed!=='function'||_roleSaveAllowed()))syncUnlocks(player);
      return oldSave.apply(this,arguments);
    };
  }

  // 玩家 2026-10-26：選單分區——一般變身（怪物型態、控制戒指專用）、等級變身（變形卷軸等級表），兩者屬變身卡冊；神話、天上、時空、聖衣各一區
  var PICK_GROUPS=[['normal','一般變身'],['level','等級變身'],['mythic','神話'],['celestial','天上'],['spacetime','時空'],['samsara','聖衣'],['holy','神聖衣']];   // 11-16（Ping）：神聖衣（含血魔、鐵、匣之）自己一個分頁
  // 玩家 2026-10-26（二）：沒點亮的變身也列出來但顯示灰色、不能選；點亮＝
  //   等級變身／控制戒指變身：變身收集冊登錄過（青銅卡以上）
  //   怪物型態：卡片收集冊登錄過該怪物（任一階）；鑽石卡登錄過的不看等級
  //   神話／天上／時空／聖衣：變身卡冊點亮（取得過該卡）
  function polyLit(name,actor){
    actor=actor||player;var pc=window.AFK_POLY_CODEX;
    if(pc&&pc.enabled&&pc.enabled()&&pc.tierOf&&pc.forms&&pc.forms.some(function(f){return f.n===name;})&&pc.tierOf(name,actor)>=1)return true;
    if(!pc||!pc.enabled||!pc.enabled()){if(!isMonster(name))return true;}
    if(isMonster(name)){var dex=actor&&actor.cardDex;if(!dex)try{var raw=_lzGet(_dexKey(CARDDEX_KEY,actor));dex=raw?JSON.parse(raw):{};}catch(e){dex={};}if(Number(dex&&dex[name])>=1)return true;}
    return false;
  }
  function selectionList() {
    var out=[],seen=Object.create(null),ring=hasPolyRing(),lv=Number(player.lv)||1;
    function add(f,c,g,sub,why){if(!f||seen[f.n])return;seen[f.n]=true;out.push({form:f,color:c||f.c||'c-card-diamond',group:g,sub:sub||'',off:why||''});}
    function gate(f,needRing){if(!polyLit(f.n))return '未點亮';if(needRing&&!ring)return '需攜帶變形控制戒指';if(lv<f.lv)return '需 Lv'+f.lv;if(!polyFormMatchesEquippedWeapon(f))return '目前武器不能使用';return '';}
    POLY_TIERS.forEach(function(t){t.forms.forEach(function(f){if(!isMonster(f.n))add(f,t.color,'level','Lv'+t.min+(t.max>=999?'+':'～'+t.max),gate(f,true));});});
    CONTROL_ONLY_POLY_FORMS.forEach(function(f){if(!isMonster(f.n))add(f,f.c,'normal','控制戒指專用',gate(f,true));});
    var mons=monsterNames();
    mons.filter(function(n){return diamondOwned(n,player);}).forEach(function(n){add(monsterForm(n),'c-card-diamond','normal','已登錄鑽石卡');});
    mons.map(function(n){return [n,nativeLv(n)];}).sort(function(a,b){return a[1]-b[1];}).forEach(function(x){
      var b=x[1]<10?[1,9]:x[1]<80?[Math.floor(x[1]/10)*10,Math.floor(x[1]/10)*10+9]:[80,999];
      add(monsterForm(x[0]),'c-card-diamond','normal','怪物型態 Lv'+b[0]+(b[1]>=999?'+':'～'+b[1]),!polyLit(x[0])?'未點亮':lv<x[1]?'需 Lv'+x[1]:'');});
    TIERS.forEach(function(t){catalog[t].forEach(function(r){add(clone(r.form),'text-yellow-300',t==='samsara'&&holyCloth(r.id,player)?'holy':t,'',owned(r.id,player)?'':'未點亮');});});
    return out;
  }
  // 玩家 2026-10-26：變身說明一律列滿攻擊、施法、硬直、移動四項；逐武器攻速取目前武器（沒有這種武器的欄位就取它能用的武器）
  if(typeof window.polyFormDesc==='function'&&!window.polyFormDesc.__afkFull){
    var oldDesc=window.polyFormDesc;
    window.polyFormDesc=function(f){
      var base=oldDesc.apply(this,arguments);if(!f||f.shanna||f.trueShanna)return base;
      var sec=function(v){return Math.max(0,Number(v)||0).toFixed(2);},atk=null,cast=null,stun=null;
      if(f.atkApm!=null)atk=60/Math.max(1,f.atkApm);
      else if(f.apm){var fam=null;try{fam=player&&player.eq&&player.eq.wpn&&typeof atkSpdFamily==='function'?atkSpdFamily(player.eq.wpn.id):null;}catch(e){}
        var v=(fam&&f.apm[fam])||f.apm['單手劍'];if(!v){for(var k in f.apm){if(f.apm[k]>0){v=f.apm[k];break;}}}atk=Math.round(6000/Math.max(1,v||60))/100;}
      else if(f.atk!=null)atk=Math.round(f.atk*6000/1440)/100;
      if(f.castApm!=null)cast=60/Math.max(1,f.castApm);else if(f.cast!=null)cast=f.cast/10;
      if(f.stun!=null)stun=f.stun/10;
      var mv=f.wlk>0?Math.round(1600/f.wlk):100;
      var head=['攻擊間隔 '+(atk!=null?sec(atk)+'秒':'同原職業'),'施法速度 '+(cast==null?'同原職業':cast>0?sec(cast)+'秒':'無間隔（只看技能冷卻）'),'受擊硬直 '+(stun==null?'同原職業':stun>0?sec(stun)+'秒':'無'),'移動速度 '+mv+'%'];
      var rest=String(base||'').split('・').filter(function(x){return x&&!/^(攻擊間隔|施法速度|受擊硬直|移動速度)/.test(x);});
      return head.concat(rest).join('・');
    };
    window.polyFormDesc.__afkFull=true;
  }
  var pickTab=null;
  var iconView=function(){try{return localStorage.getItem('afk_poly_view')!=='list';}catch(e){return true;}};   // 預設圖示模式；記在這台裝置
  var oldOpen=window.openPolySelect;
  window.openPolySelect=function(uid){
    if(!enabled())return oldOpen.apply(this,arguments);
    oldOpen.apply(this,arguments);
    var list=document.getElementById('poly-modal-list'),modal=document.getElementById('poly-modal');if(!list||!modal)return;
    var header=modal.querySelector('.panel-header');if(header)header.textContent='選擇變身';
    var search=document.getElementById('afk-card-poly-search');if(!search){search=document.createElement('input');search.id='afk-card-poly-search';search.className='afk-ca-search';search.placeholder='搜尋變身名稱（搜尋時列出全部分區）';list.before(search);}search.value='';
    var tabs=document.getElementById('afk-card-poly-tabs');if(!tabs){tabs=document.createElement('div');tabs.id='afk-card-poly-tabs';tabs.className='afk-ca-tabs';list.before(tabs);}
    var avail=selectionList(),cnt={},use={};avail.forEach(function(x){cnt[x.group]=(cnt[x.group]||0)+1;if(!x.off)use[x.group]=(use[x.group]||0)+1;});
    var cur=player.poly&&player.buffs&&player.buffs.poly>0&&avail.find(function(x){return x.form.n===player.poly.n;});
    if(!pickTab||!cnt[pickTab])pickTab=cur?cur.group:(PICK_GROUPS.find(function(g){return use[g[0]];})||PICK_GROUPS.find(function(g){return cnt[g[0]];})||PICK_GROUPS[0])[0];
    function btn(x){var b=document.createElement('button');b.type='button';b.className='btn afk-ca-form';b.dataset.cardForm=x.form.n;
      var lvTxt=(x.form.lv>1&&x.group!=='mythic'&&x.group!=='celestial'&&x.group!=='spacetime'&&x.group!=='samsara'&&x.group!=='holy'?' <small class="afk-ca-lv">Lv'+escape(x.form.lv)+'</small>':'');
      // 11-16（Ping）：聖衣標出目前是哪一級（神聖衣／血魔聖衣／鐵聖衣／黃金…／封印／碎裂），縮圖用那一級自己的圖
      var clTag='',clThumb='';
      if((x.group==='samsara'||x.group==='holy')&&!x.off){try{var cr=rowFor(x.form),CP=window.LineageClothProgression,tag=cr&&sealed(cr.id,player)?'封印':(cr&&CP&&CP.label?CP.label(player,cr.id):'');
        if(/^(神聖衣|血魔聖衣|鐵聖衣)$/.test(tag)&&window.__afkT3Opened&&window.__afkT3Opened(player))tag='匣之聖衣';
        var stN=cr&&!sealed(cr.id,player)?clothStarsOf(cr.id,player):-1;if(stN>=0)tag+=' '+starTxt(stN);
        try{var SC=window.__afkSaintCloth;if(cr&&SC&&SC.usesOf&&!sealed(cr.id,player)&&!holyCloth(cr.id,player))tag+=(SC.dim&&SC.dim(cr.id,player)?'・失去光輝':'・光輝 '+Math.max(0,SC.USES-SC.usesOf(cr.id,player))+'／'+SC.USES);}catch(e2){}   // 12-03：光輝剩幾次
        if(tag)clTag='<small class="afk-ca-lv" style="color:'+(/神聖衣|血魔|鐵聖衣|匣之/.test(tag)?'#fde68a':/碎裂|待/.test(tag)?'#fca5a5':'#cbd5e1')+'">'+escape(tag)+'</small>';
        if(cr&&holyCloth(cr.id,player))clThumb=window.__afkClothThumb(x.form.n,true,player);
      }catch(e){}}
      if(iconView()){   // 圖示模式（玩家 2026-10-30「有圖案、有名稱，點選變身」）：圖＋名稱，說明放在長按／滑鼠提示
        b.className='btn afk-ca-form afk-ca-tile'+(cur&&cur.form.n===x.form.n?' afk-ca-cur':'');b.title=x.form.n+(x.off?'（'+x.off+'）':'')+'\n'+polyFormDesc(x.form);
        b.innerHTML=(clThumb||(window.__afkFormThumb?window.__afkFormThumb(x.form.n,true).replace('<img ','<img loading="lazy" '):''))+'<strong class="'+escape(x.color)+'">'+escape(x.form.n)+'</strong>'+(lvTxt?'<small class="afk-ca-lv">'+lvTxt.replace(/<[^>]+>/g,'').trim()+'</small>':'')+clTag+(x.off?'<b class="afk-ca-off">'+escape(x.off)+'</b>':'');
      } else
      b.innerHTML='<strong class="'+escape(x.color)+'">'+escape(x.form.n)+lvTxt+clTag+'</strong><span>'+(x.off?'<b class="afk-ca-off">'+escape(x.off)+'</b>・':'')+escape(polyFormDesc(x.form))+'</span>';
      if(x.off){b.disabled=true;b.classList.add('afk-ca-dim');b.dataset.off=x.off;}else b.onclick=function(){confirmPolySelect(uid,x.form.n);};return b;}
    function head(t){var h=document.createElement('div');h.className='afk-ca-sub';h.textContent=t;return h;}
    function draw(){var q=search.value.trim();list.innerHTML='';tabs.innerHTML='';
      PICK_GROUPS.forEach(function(g){var b=document.createElement('button');b.type='button';b.className='btn afk-ca-tab'+(g[0]===pickTab&&!q?' on':'');b.disabled=!cnt[g[0]];b.textContent=(g[0]==='holy'&&window.__afkT3Opened&&window.__afkT3Opened(player)?'匣之聖衣':g[1])+' '+(use[g[0]]||0)+'/'+(cnt[g[0]]||0);b.onclick=function(){pickTab=g[0];search.value='';draw();};tabs.appendChild(b);});
      var shownN=function(n){try{var kn=window.__afkKnightNames;return kn&&kn.poly&&kn.poly.text?kn.poly.text(n):n;}catch(e){return n;}};   // 譯名（afk-knightnames）：同時比形態 key 與畫面上的名字（伊詩蒂→伊席蘿蒂），key 不變
      var rows=avail.filter(function(x){return q?(x.form.n.indexOf(q)>=0||shownN(x.form.n).indexOf(q)>=0):x.group===pickTab;});
      // 玩家 2026-10-30 11:30：同一分區裡「有可用變身」的小節排前面、全灰的小節排後面並收起，免得一打開看到的全是灰色
      var okSub={},gRank={};PICK_GROUPS.forEach(function(g,i){gRank[g[0]]=i;});rows.forEach(function(x){if(!x.off)okSub[x.group+'|'+x.sub]=(okSub[x.group+'|'+x.sub]||0)+1;});
      rows=rows.map(function(x,i){return [x,i];}).sort(function(a,b){var A=a[0],B=b[0];return ((gRank[A.group]||0)-(gRank[B.group]||0))||((okSub[A.group+'|'+A.sub]?0:1)-(okSub[B.group+'|'+B.sub]?0:1))||(a[1]-b[1]);}).map(function(x){return x[0];});
      // 12-03 玩家回報「聖衣不能變、看不到冷卻」：聖衣分頁最上面寫出冷卻倒數與連續戰鬥時間（每秒更新）
      if(!q&&(pickTab==='samsara'||pickTab==='holy')){var info=document.createElement('div');info.className='afk-ca-tip';info.id='afk-ca-clothinfo';list.appendChild(info);
        var paintInfo=function(){if(!info.isConnected)return false;var cd=samsaraCd(player),ft=Math.floor((Number(data(player).samsaraFight)||0)/600),t;
          if(cd>0){var s2=Math.ceil(cd/1000),mm=Math.floor(s2/60),ss=s2%60;t='聖衣冷卻中：還要 '+mm+' 分 '+(ss<10?'0':'')+ss+' 秒。冷卻中只能穿修復過的聖衣（星鑄師升階過的、神聖衣），其他聖衣要等冷卻結束。';}
          else t='聖衣可以穿。沒回村莊連續戰鬥滿 30 分鐘會自動解除，並冷卻 30 分鐘（目前 '+ft+'／30 分鐘；回村莊就歸零）。修復過的聖衣沒有這個限制。';
          if(info.textContent!==t)info.textContent=t;info.style.color=cd>0?'#fca5a5':'';return true;};
        paintInfo();var infoTimer=setInterval(function(){if(!paintInfo())clearInterval(infoTimer);},1000);}
      if(rows.some(function(x){return x.off==='未點亮';})){var tip=document.createElement('div');tip.className='afk-ca-tip';tip.textContent='灰色「未點亮」＝還沒在變身收集冊登錄：打倒同等級的怪物會掉這種變身的變身卡，登錄後就能變（收藏 → 🦋 變身）。';list.appendChild(tip);}
      var lastG=null,secs=[],sec=null;
      rows.forEach(function(x){
        if(q&&x.group!==lastG){lastG=x.group;sec=null;list.appendChild(head((PICK_GROUPS.find(function(g){return g[0]===x.group;})||[0,''])[1]));}
        if(!sec||sec.key!==x.group+'|'+x.sub){
          if(x.sub){var d=document.createElement('details');d.className='afk-ca-sec';var sm=document.createElement('summary');sm.className='afk-ca-sub minor';d.appendChild(sm);list.appendChild(d);sec={key:x.group+'|'+x.sub,host:d,sum:sm,name:x.sub,n:0,ok:okSub[x.group+'|'+x.sub]||0};secs.push(sec);}
          else sec={key:x.group+'|',host:list,n:0};
        }
        sec.n++;if(iconView()){if(!sec.grid){sec.grid=document.createElement('div');sec.grid.className='afk-ca-grid';sec.host.appendChild(sec.grid);}sec.grid.appendChild(btn(x));}else sec.host.appendChild(btn(x));});
      secs.forEach(function(c){c.sum.textContent=c.name+'（可用 '+c.ok+'／'+c.n+'）';var curIn=cur&&c.host.querySelector('[data-card-form="'+String(cur.form.n).replace(/"/g,'')+'"]');c.host.open=!!q||!!curIn||(c.ok>0&&(secs.length===1||rows.length<=80||c.n<=12));});
      if(!rows.length)list.textContent=avail.length?'找不到符合的變身。':'等級越高能變的怪物越多；也可以攜帶變形控制戒指。';
    }
    var vt=document.getElementById('afk-card-poly-view');if(!vt){vt=document.createElement('button');vt.id='afk-card-poly-view';vt.type='button';vt.className='btn afk-ca-viewbtn';search.after(vt);}
    vt.textContent=iconView()?'☰ 改成列表（看說明）':'🖼 改成圖示';vt.onclick=function(){try{localStorage.setItem('afk_poly_view',iconView()?'list':'icon');}catch(e){}vt.textContent=iconView()?'☰ 改成列表（看說明）':'🖼 改成圖示';draw();};
    search.oninput=draw;draw();
    var back=document.getElementById('afk-card-poly-back');if(back)back.remove();
    if(player._afkPolyPick){back=document.createElement('button');back.id='afk-card-poly-back';back.type='button';back.className='btn';back.textContent='改回裝備的專屬變身（目前指定：'+player._afkPolyPick+'）';back.onclick=function(){clearPick();try{closePolyModal();}catch(e){}};tabs.before(back);}
  };
  // 玩家 2026-10-26：在選單點選的變身優先於裝備／套裝的專屬變身（核心補丁 50 讀這個判定）；改回裝備變身＝清掉指定
  window.__afkPolyOverride=function(p){
    try{return !!(enabled()&&p&&typeof player!=='undefined'&&p===player&&p._afkPolyPick&&p.poly&&p.buffs&&p.buffs.poly>0&&p.poly.n===p._afkPolyPick);}catch(e){return false;}
  };
  function clearPick(){if(!player)return;delete player._afkPolyPick;try{calcStats();renderTabs(true);updateUI();saveGame();}catch(e){}say('已改回裝備的專屬變身。');}
  var oldConfirm=window.confirmPolySelect;
  window.confirmPolySelect=function(uid,name){
    if(!enabled())return oldConfirm.apply(this,arguments);
    var found=findPolyForm(name);
    if(!(byName[name]?owned(byName[name].id,player):polyLit(name)||(isMonster(name)&&diamondOwned(name,player)))){say('「'+name+'」還沒點亮，點亮後才能變身。');return false;}
    if(!found||!relevant(found.form))return oldConfirm.apply(this,arguments);
    var error=ready(),it=player&&player.inv&&player.inv.find(function(x){return x.uid===uid;}),d=it&&DB.items[it.id];
    if(error){say(error);return false;}
    if(!it || count(it)<1 || !d || !(d.eff==='poly'||d.ttmiAction==='poly'||d.ttmiControlledPoly)){say('你身上沒有變形卷軸。');return false;}
    var f=resolve(found.form,player);if(!f){say(isMonster(name)?'等級還不夠變成「'+name+'」（需 Lv'+nativeLv(name)+'）。':'請先取得這張變身卡。');return false;}
    // Keep the native consume/update path and the rift wrapper's ownership
    // bookkeeping. Card ownership replaces only this form's level/ring gate.
    var lookup=window.findPolyForm,before=count(it);f.lv=0;f.controlOnly=false;
    window.findPolyForm=function(n){return n===name?{form:clone(f),color:f.c||'c-card-diamond'}:lookup.apply(this,arguments);};
    try{oldConfirm.apply(this,arguments);}finally{window.findPolyForm=lookup;}
    var left=player.inv.find(function(x){return x.uid===uid;}),used=count(left)<before;
    if(used){if(player.poly)player._afkPolyPick=player.poly.n;normalize(player);try{calcStats();}catch(e){}try{saveGame();}catch(e){}}return used;
  };
  var oldUse=window.useItem;
  window.useItem=function(uid,silent){
    var it=player&&player.inv&&player.inv.find(function(x){return x.uid===uid;}),d=it&&DB.items[it.id];if(!d)return oldUse.apply(this,arguments);
    if(!enabled()){
      if(/^afk_asc_/.test(d.eff)){if(!silent)say('鑽石變身與高階卡合成功能目前停用，道具已保留。');return false;}
      return oldUse.apply(this,arguments);
    }
    if(/^afk_asc_/.test(d.eff)){
      if(silent)return;var error=ready();if(error){say(error);return;}
      if(it.lock){say('這件道具已上鎖，請先解鎖。');return;}
      if(d.eff==='afk_asc_dshard'){exchangeDiamondShards();return;}
      if(d.eff==='afk_asc_stshard'){openSpacetimePick();return;}
      if(d.eff==='afk_asc_diamond_choice'){openDiamondChoice(uid);return;}
      if(d.eff==='afk_asc_choice'){openChoice(uid);return;}
      if(d.eff==='afk_asc_fragment'){exchangeFragments();return;}
      var r=transaction(function(){var row=byId[d.cardAscensionId];if(!row)return {ok:false,msg:'這張卡片尚未開放。'};if(!take([it],1))return {ok:false,msg:'卡片數量不足。'};return {ok:true,reward:grant(row)};});
      if(r.ok)say(r.reward.kind==='duplicate'?'此卡已解鎖，返還「'+r.reward.n+'」。':'已永久解鎖「'+r.reward.n+'」。');else if(r.msg)say(r.msg);return r;
    }
    if(d.eff==='poly'||d.ttmiAction==='poly'||d.ttmiControlledPoly){
      var err=ready();if(err){if(!silent)say(err);return;}
      if(d.ttmiRiftOnly&&!(window.AFK_TTMI_ITEMS&&AFK_TTMI_ITEMS.inRift())){if(!silent)say('這件補給只在時空裂痕中才會回應你。');return;}
      if(d.ttmiPolyForm&&isMonster(d.ttmiPolyForm)&&!formOk(d.ttmiPolyForm,player)){if(!silent)say('等級還不夠變成「'+d.ttmiPolyForm+'」（需 Lv'+nativeLv(d.ttmiPolyForm)+'）。');return;}
      if(!d.ttmiPolyForm && !silent && (hasPolyRing()||selectionList().length)){
        if(!d.ttmiSourceId){openPolySelect(uid);return;}
        var selectionRing=window.hasPolyRing;window.hasPolyRing=function(){return true;};
        try{return oldUse.apply(this,arguments);}finally{window.hasPolyRing=selectionRing;}
      }
      if(!d.ttmiPolyForm && !(silent&&player.poly&&canUseForm(player.poly,player)) && !polyRandomCandidates().length){if(!silent)say('眼下沒有可借用的形貌，卷軸已收回行囊。');return;}
      if(silent&&player.poly&&relevant(player.poly)&&canUseForm(player.poly,player)){
        // Native automatic reuse requires a ring. Card ownership supplies the
        // same persistence without changing hasPolyRing's equipment contract.
        var oldRing=window.hasPolyRing;window.hasPolyRing=function(){return true;};
        try{var rr=oldUse.apply(this,arguments);normalize(player);return rr;}finally{window.hasPolyRing=oldRing;}
      }
      var result=oldUse.apply(this,arguments);normalize(player);return result;
    }
    return oldUse.apply(this,arguments);
  };

  function renderSynth(div) {
    if(!div||!enabled())return;
    var old=div.querySelector('#afk-card-ascension-synth');if(old)old.remove();
    var s=status(player),box=document.createElement('section');box.id='afk-card-ascension-synth';box.className='afk-ca-panel';
    box.innerHTML='<h3>高階變身卡合成</h3><p class="afk-lore">「把五張卡的魂影放進爐裡吧。成與不成，皆是命數。」——至幻者</p><p>每次消耗 5 張背包內的材料卡，圖鑑已登錄的收藏保留。各階分別累計連敗；連敗 10 次後，第 11 次必定成功。</p><div>可用材料：'+s.tiers.map(function(t){return RULES[t.tier].mat+' <b>'+t.mat+'</b>';}).join('　')+'</div>';
    s.tiers.forEach(function(t){var line=document.createElement('div');line.className='afk-ca-tier';
      line.innerHTML='<strong style="color:'+RULES[t.tier].color+'">'+t.n+'卡</strong><span>成功率 '+Math.round(t.rate*100)+'%'+(t.tier==='spacetime'&&t.rate>RULES.spacetime.rate?'（失敗累加，最高 50%）':'')+' · '+(t.guaranteed?'本次必定成功':'連敗 '+t.failures+'/10')+'</span><small>'+escape(RULES[t.tier].fail)+'</small>';
      var b=document.createElement('button');b.type='button';b.className='btn';b.dataset.ascendTier=t.tier;b.disabled=!t.unlocked||t.mat<5||!t.total;
      b.textContent=!t.unlocked?(t.tier==='mythic'?'任一地區圖鑑全白金後開放':t.tier==='samsara'?'時空變身收集滿 '+poolOf('spacetime').length+' 種後開放':'神話收集 '+Math.ceil(catalog.mythic.length/2)+' 種後開放'):'合成'+t.n+'卡'+(t.mat<5?'（材料 '+t.mat+'/5）':'')+' · 已收集 '+t.owned+'/'+t.total+' 種';
      b.onclick=function(){synthesize(t.tier);};line.appendChild(b);
      var times=Math.floor(t.mat/5);
      if(t.unlocked&&t.total&&times>=2){var ball=document.createElement('button');ball.type='button';ball.className='btn';ball.dataset.ascendAll=t.tier;ball.textContent='全部合成（'+times+' 次，用掉 '+times*5+' 張）';
        ball.onclick=function(){var go=function(){synthesizeAll(t.tier);};
          if(window.AFK_UI&&AFK_UI.confirm)AFK_UI.confirm({title:'一口氣合成'+t.n+'卡',message:'把背包裡未鎖定的'+RULES[t.tier].mat+'全部拿去合成：最多 '+times+' 次、用掉 '+times*5+' 張。\n機率、連敗保底與失敗補償都跟一次一次按一樣。',okText:'全部合成',cancelText:'取消',onOk:go});
          else if(confirm('把未鎖定的'+RULES[t.tier].mat+'全部拿去合成（'+times+' 次）？'))go();};
        line.appendChild(ball);}
      box.appendChild(line);
    });
    var bottom=document.createElement('div');bottom.className='afk-ca-actions';
    var open=document.createElement('button');open.type='button';open.className='btn';open.textContent='查看變身收藏';open.onclick=openCollection;bottom.appendChild(open);
    var ex=document.createElement('button');ex.type='button';ex.className='btn';ex.textContent='碎片 '+s.fragments+'/10 · 兌換天上自選';ex.disabled=s.fragments<10;ex.onclick=exchangeFragments;if(s.fragments>0)bottom.appendChild(ex);
    var ds=document.createElement('button');ds.type='button';ds.className='btn';ds.textContent='鑽石卡碎片 '+s.diamondShards+'/'+DSHARD_COST+' · 合成未收藏鑽石卡';ds.disabled=s.diamondShards<DSHARD_COST;ds.onclick=exchangeDiamondShards;bottom.appendChild(ds);
    var st=document.createElement('button');st.type='button';st.className='btn';st.textContent='時空變身碎片 '+s.spacetimeShards+' · 指定（'+ST_PICK+'）／解除封印（'+ST_UNSEAL+'）';st.onclick=openSpacetimePick;bottom.appendChild(st);
    box.appendChild(bottom);div.appendChild(box);
  }
  if(typeof window.renderCardSynth==='function'){
    /* 高階變身卡合成改由燃柳村 NPC「至幻者」負責（afk-card-codex，玩家 2026-10-23）；這裡不再掛到卡片合成分頁 */
  }
  function hideCollection(){var m=document.getElementById('afk-card-ascension-modal');if(m)m.remove();modalLayer=null;}
  function closeCollection(){var layer=modalLayer;modalLayer=null;if(layer&&window.AFK_UI)AFK_UI.closeLayer(layer);hideCollection();}
  function createModal(title){
    closeCollection();var m=document.createElement('div');m.id='afk-card-ascension-modal';m.className='afk-ca-overlay';
    m.innerHTML='<section class="afk-ca-dialog" role="dialog" aria-modal="true" aria-labelledby="afk-card-ascension-title"><header><strong id="afk-card-ascension-title">'+escape(title)+'</strong><button type="button" data-close>關閉</button></header><div id="afk-card-ascension-body"></div></section>';
    m.onclick=function(e){if(e.target===m)closeCollection();};m.querySelector('[data-close]').onclick=closeCollection;document.body.appendChild(m);
    if(window.AFK_TOGGLES&&AFK_TOGGLES.applyBannerPad)AFK_TOGGLES.applyBannerPad(m);
    else if(window.AFK_BANNER){AFK_BANNER.remeasure();m.style.paddingTop='calc(var(--orig-bar-h, 0px) + 14px)';}
    if(window.AFK_UI&&AFK_UI.openLayer)modalLayer=AFK_UI.openLayer(hideCollection);
    m.querySelector('[data-close]').focus();return m.querySelector('#afk-card-ascension-body');
  }
  function drawCollection(){
    var host=document.getElementById('afk-card-ascension-collection');if(!host)return;host.innerHTML='';
    TIERS.forEach(function(t){var h=document.createElement('h3');h.textContent=RULES[t].n+'卡';h.style.color=RULES[t].color;host.appendChild(h);
      catalog[t].forEach(function(row){var el=document.createElement('div');el.className='afk-ca-tier';el.innerHTML='<strong>'+escape(row.n)+' · '+(!owned(row.id,player)?'未點亮':sealed(row.id,player)?'封印中':t==='samsara'?clothTierName(row.id):'★'+starsOf(row.id,player)+'/7')+'</strong><small>'+escape(row.desc)+'</small>';host.appendChild(el);});
    });
  }
  function openCollection(){
    if(!enabled()||!player||!player.cls)return;
    if(syncUnlocks(player))saveGame();
    var host=createModal('變身卡收藏');host.innerHTML='<p>取得鑽石卡可選擇該怪物變身；高階卡首次取得後永久解鎖。</p><div class="afk-ca-actions"><button type="button" class="btn" data-poly>使用卷軸變身</button></div><div id="afk-card-ascension-collection"></div>';
    host.querySelector('[data-poly]').onclick=function(){var it=player.inv.find(function(x){return x.id==='scroll_poly'&&count(x)>0;});if(!it){say('你身上沒有變形卷軸。');return;}closeCollection();useItem(it.uid);};drawCollection();
  }
  function openChoice(uid){
    // 12-03（Ping）：世界王／多人討伐換的自選卡，神話、時空、天上都可以選
    var src=player&&player.inv&&player.inv.find(function(x){return x.uid===uid;}),any=!!(src&&src.id===ANYCHOICE);
    var host=createModal(any?'變身卡自選（神話／時空／天上）':'天上卡自選');host.innerHTML=any?'<p>選一張神話、時空或天上卡：沒有的會點亮卡冊，已有的升 1 星（最多 7 星）。</p>':'<p>選一張天上卡：沒有的會點亮卡冊，已有的升 1 星（最多 7 星）。</p>';
    var TN={mythic:'神話',spacetime:'時空',celestial:'天上'};
    (any?poolOf('mythic').concat(poolOf('spacetime'),poolOf('celestial')):catalog.celestial).forEach(function(row){var b=document.createElement('button');b.type='button';b.className='btn afk-ca-form';b.dataset.choiceCard=row.id;b.innerHTML='<strong>'+(any?'〔'+TN[row.tier]+'〕':'')+escape(row.n)+(owned(row.id,player)?' · '+(starsOf(row.id,player)>=7?'已滿 7 星':starsOf(row.id,player)+' 星'):' · 未點亮')+'</strong><span>'+escape(row.desc)+'</span>';b.onclick=function(){chooseReward(uid,row.id);};host.appendChild(b);});
  }
  function openSpacetimePick(){
    if(!enabled()||!player||!player.cls)return;
    var n=itemCount(STSHARD,player),host=createModal('時空變身碎片（持有 '+n+' 枚）');
    host.innerHTML='<p class="afk-lore">碎片裡的光陰仍在倒流，湊齊了，就能把某一段時空喚回現世。</p><p>'+ST_PICK+' 枚碎片：指定 1 種時空變身。還沒有的會以「封印型態」取得（六項能力、抗性、爆擊、首擊倍率與專屬效果都減半）；已解除封印的升 1 星。'+ST_UNSEAL+' 枚碎片：解除 1 種時空變身的封印。</p>';
    poolOf('spacetime').forEach(function(row){
      var el=document.createElement('div');el.className='afk-ca-tier';var o=owned(row.id,player),se=sealed(row.id,player);
      el.innerHTML='<strong style="color:#c4b5fd">'+escape(row.n)+'</strong><span>'+(!o?'未取得':se?'封印中':'★'+starsOf(row.id,player)+'/7')+'</span><small>'+escape(row.desc)+'</small>';
      var b=document.createElement('button');b.type='button';b.className='btn';
      if(se){b.textContent='解除封印（'+ST_UNSEAL+'）';b.dataset.unseal=row.id;b.disabled=n<ST_UNSEAL;b.onclick=function(){unsealSpacetime(row.id);};}
      else{b.textContent=(o?'升星':'指定')+'（'+ST_PICK+'）';b.dataset.stPick=row.id;b.disabled=n<ST_PICK||(o&&starsOf(row.id,player)>=7);b.onclick=function(){chooseSpacetime(row.id);};}
      el.appendChild(b);host.appendChild(el);
    });
  }
  function openDiamondChoice(uid){
    var ns=monsterNames().filter(function(n){return !diamondOwned(n,player);});
    if(!ns.length){say('鑽石卡已全數登錄，此券已保留，等待新增可選卡片。');return;}
    var host=createModal('鑽石卡自選（未收藏）');host.innerHTML='<input class="afk-ca-search" placeholder="搜尋怪物名稱"><div data-diamond-options></div>';
    var search=host.querySelector('input'),list=host.querySelector('[data-diamond-options]');
    function draw(){var q=search.value.trim();list.innerHTML='';ns.filter(function(n){return !q||n.indexOf(q)>=0;}).forEach(function(n){var b=document.createElement('button');b.type='button';b.className='btn afk-ca-form';b.dataset.diamondChoice=n;b.textContent=n;b.onclick=function(){chooseDiamondReward(uid,n);};list.appendChild(b);});if(!list.children.length)list.textContent='找不到符合的怪物。';}
    search.oninput=draw;draw();
  }
  /* 卡片收集冊的「變身卡收藏」按鈕已移除（玩家 2026-10-26：改用變身卡冊／變形卷軸選單） */

  var style=document.createElement('style');style.textContent='.afk-ca-tip{font-size:12.5px;color:#94a3b8;background:#0f172a;border:1px solid #334155;border-radius:6px;padding:6px 8px;margin:0 0 8px;line-height:1.5}.afk-ca-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:6px;margin:4px 0 8px}.afk-ca-form.afk-ca-tile{align-items:center;text-align:center;padding:6px 4px!important;margin:0}.afk-ca-tile .afk-th{width:64px;height:68px}.afk-ca-tile strong{font-size:12.5px;line-height:1.25;margin-top:2px;word-break:keep-all}.afk-ca-tile small.afk-ca-lv{font-size:10.5px;color:#94a3b8}.afk-ca-tile .afk-ca-off{font-size:10.5px}.afk-ca-tile.afk-ca-cur{border-color:#facc15!important;box-shadow:inset 0 0 8px rgba(250,204,21,.25)}.afk-ca-viewbtn{display:block;margin:-4px 0 8px auto;padding:4px 10px!important;font-size:12.5px}.afk-ca-form.afk-ca-dim{opacity:.45;filter:grayscale(1);cursor:not-allowed}.afk-ca-off{color:#94a3b8;font-weight:700}.afk-ca-panel{padding:14px;border-top:1px solid #334155;color:#e2e8f0}.afk-ca-panel h3,.afk-ca-dialog h3{font-weight:700;margin:8px 0}.afk-ca-panel p,.afk-ca-dialog p{font-size:12px;color:#94a3b8;margin:8px 0}.afk-ca-tier{display:flex;flex-wrap:wrap;gap:8px;align-items:center;border:1px solid #334155;background:#0f172a;padding:10px;border-radius:8px;margin:8px 0}.afk-ca-tier small{flex-basis:100%;color:#94a3b8;font-size:12px}.afk-ca-tier .btn{margin-left:auto}.afk-ca-actions{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.afk-ca-overlay{position:fixed;inset:0;z-index:10001;background:#020617cf;display:flex;align-items:center;justify-content:center;padding:14px 12px 12px;box-sizing:border-box}.afk-ca-dialog{width:min(620px,100%);max-height:100%;min-height:0;display:flex;flex-direction:column;overflow:hidden;border:1px solid #64748b;background:#0f172a;color:#e2e8f0;border-radius:12px;padding:16px}#afk-card-ascension-body{min-height:0;overflow:auto;overscroll-behavior:contain}.afk-ca-dialog header{flex-shrink:0;padding-bottom:8px}.afk-ca-dialog header{display:flex;justify-content:space-between;align-items:center;gap:12px}.afk-ca-dialog header button{padding:6px 10px;color:#cbd5e1}.afk-ca-form{display:flex;flex-direction:column;text-align:left;padding:10px!important;white-space:normal;margin:3px 0;width:100%}.afk-ca-form span{font-size:11px;color:#94a3b8;margin-top:4px}.afk-ca-search{background:#020617;color:#e2e8f0;border:1px solid #475569;padding:8px;margin:0 0 10px;border-radius:6px}.afk-ca-panel button:disabled{opacity:.45;cursor:not-allowed}.afk-ca-tabs{display:flex;flex-wrap:wrap;gap:4px;margin:0 0 8px}.afk-ca-tab{padding:4px 10px!important;font-size:12px;border:1px solid #475569;border-radius:6px;color:#cbd5e1}#afk-card-poly-tabs .afk-ca-tab.on{background:#854d0e!important;border-color:#f59e0b!important;color:#fef3c7!important}.afk-ca-tab:disabled{opacity:.35}.afk-ca-sub{font-weight:700;color:#fcd34d;margin:10px 0 4px;font-size:13px;border-bottom:1px solid #334155}.afk-ca-sub.minor{color:#94a3b8;font-size:12px;font-weight:600}.afk-ca-lv{color:#94a3b8;font-weight:400}.afk-ca-sec>summary{cursor:pointer;list-style:revert}';document.head.appendChild(style);
  var publicRules={};TIERS.forEach(function(t){publicRules[t]=Object.freeze(Object.assign({},RULES[t]));});Object.freeze(publicRules);
  window.AFK_CARD_ASCENSION={grantClothVoucher:grantClothVoucher,grantSignInCard:grantSignInCard,synthesizeAll:synthesizeAll,formOk:formOk,nativeLv:nativeLv,matCount:matCount,platinumRegion:platinumRegion,copiesOf:copiesOf,starsOf:starsOf,maxCopies:MAX_COPIES,renderSynth:renderSynth,rules:publicRules,cost:5,pityFailures:10,catalog:catalog,registerCatalog:registerCatalog,status:status,owned:owned,listOwned:listOwned,diamondOwned:diamondOwned,diamondFull:diamondFull,completedRegions:completedRegions,canUseForm:canUseForm,active:active,resolve:resolve,synthesize:synthesize,acquire:acquire,chooseReward:chooseReward,chooseDiamondReward:chooseDiamondReward,exchangeFragments:exchangeFragments,exchangeDiamondShards:exchangeDiamondShards,chooseSpacetime:chooseSpacetime,unsealSpacetime:unsealSpacetime,openSpacetimePick:openSpacetimePick,sealed:sealed,rateOf:rateOf,samsaraCd:samsaraCd,samsaraTick:samsaraTick,samsaraFightMax:SAMSARA_FIGHT,openCollection:openCollection,openChoice:openChoice,close:closeCollection,renderSynth:renderSynth,items:{choice:CHOICE,fragment:FRAGMENT,diamondChoice:DIAMOND_CHOICE,diamondShard:DSHARD,spacetimeShard:STSHARD}};
  if(forms()&&forms().catalog)registerCatalog(forms().catalog);
})();

}catch(e){try{console.error("[pack] afk-card-ascension.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-dollaffix.js */
/* ============================================================================
 * afk-dollaffix.js — 詞條娃娃合成（玩家 2026-10-29 20:11；外掛開關 dollaffix，預設開）
 *
 *   問題：打到的魔法娃娃會帶詞條（祝福的／昇華的祝福／至高的祝福、遠古／永恆／不朽／太初（含覺醒的、創世的）、屬性），
 *         開盒子、袋子得到的沒有詞條。原本的「魔法娃娃合成」不分有沒有詞條一起吃掉，做出來的是沒有詞條的娃娃。
 *   改成：
 *     ‧一般合成、6 階重組只用「沒有詞條」的娃娃（有詞條的不計入、不會被消耗）。
 *     ‧魔法娃娃商人另開「詞條娃娃合成」專區：
 *         放入 2 個同階、有詞條的娃娃 → 成功率 0.5%（2026-10-29 21:07 從 5% 下修）、沒有保底，成功得到 1 個高一階的娃娃（隨機一隻）；
 *         失敗退還其中 1 個（隨機，詞條原封不動）。
 *         成品的詞條：每一類（祝福系、遠古系、屬性）從兩個材料裡隨機挑一個來源繼承（挑到的那個沒有就沒有），
 *         但一律回到一階：昇華的祝福／至高的祝福 → 祝福的；覺醒的／創世的 → 原名；屬性 2～5 階 → 同屬性 1 階；屬性魔法星數 → 1 星。
 *         6 階不能再升（四隻六階互換請用一般的 6 階重組，只收沒有詞條的）。
 *   2026-10-29 20:38：六階娃娃（安塔瑞斯、法利昂、林德拜爾、巴拉卡斯）不再從怪物身上掉落（四龍巢穴發瘋／時空階段原本 100%），
 *     只能用五階合成（一般合成 2 個五階 1%…或詞條專區 2 個五階 0.5%）。已經拿到的不受影響。
 *   不改核心：包 dollTierCount／dollSynth／dollSynthAll／dollRerollT6／dollRerollT6All（執行時暫時把有詞條的娃娃當成鎖定）、
 *   包 renderCardSynth 加專區。亂數用核心的 _dollRng（跟一般合成一樣，存讀檔不會重抽）。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'dollaffix', name: '詞條娃娃合成', group: '遊戲玩法',
    desc: '有詞條（祝福／遠古系／屬性）的魔法娃娃不會被一般合成吃掉；魔法娃娃商人另開專區：2 個同階有詞條的娃娃 → 5% 升一階（沒有保底），詞條隨機繼承但全部回到一階；六階娃娃不再掉落，只能用五階合成' });
  if (T && !T.enabled('dollaffix')) return;
  if (typeof DB === 'undefined' || typeof W.renderCardSynth !== 'function' || typeof DOLL_BY_TIER === 'undefined') return;
  var RATE = 0.5, PAIR = 2;   // 玩家 2026-10-29 21:07：5% → 0.5%
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var isDoll = function (it) { var d = it && DB.items[it.id]; return !!(d && d.doll && d.dollTier); };
  var attrOk = function (a) { try { return !!(a && typeof getAttrAffix === 'function' && getAttrAffix(a)); } catch (e) { return false; } };
  var hasAff = function (it) { return !!(it && (it.bless || it.anc || attrOk(it.attr))); };
  var rng = function (tag, seq) { try { return _dollRng(tag, seq); } catch (e) { return Math.random(); } };
  var nm = function (it) { try { return getItemFullName(it); } catch (e) { return (DB.items[it.id] || {}).n || it.id; } };

  // ── 一般合成：暫時把有詞條的娃娃當成鎖定（存檔延到結束後，鎖定旗標不會被寫進存檔）──
  var busy = 0, savePending = false;
  if (typeof W.saveGame === 'function') {
    var oSave = W.saveGame;
    W.saveGame = function () { if (busy) { savePending = true; return; } return oSave.apply(this, arguments); };
  }
  var shield = function (fn, save) {
    return function () {
      var p = P(); if (!p) return fn.apply(this, arguments);
      var marked = [];
      (p.inv || []).forEach(function (it) { if (isDoll(it) && hasAff(it) && !it.lock) { it.lock = true; marked.push(it); } });
      busy++;
      try { return fn.apply(this, arguments); }
      finally {
        marked.forEach(function (it) { it.lock = false; });
        busy--;
        if (!busy && savePending) { savePending = false; if (save !== false) { try { W.saveGame(); } catch (e) {} } }
        if (marked.length && save !== false) { try { var c = document.getElementById('interaction-content'); if (c && c.querySelector('#afk-dollaffix')) W.renderCardSynth(c); } catch (e) {} }
      }
    };
  };
  ['dollSynth', 'dollSynthAll', 'dollRerollT6', 'dollRerollT6All'].forEach(function (f) { if (typeof W[f] === 'function') W[f] = shield(W[f]); });
  if (typeof W.dollTierCount === 'function') W.dollTierCount = shield(W.dollTierCount, false);

  // ── 六階娃娃不掉落：載入完（其他外掛加完掉落表）再清一次 ──
  var purgeT6 = function () {
    var t6 = (DOLL_BY_TIER[6] || []).slice(), n = 0; if (!t6.length || typeof MOB_DROPS === 'undefined') return 0;
    Object.keys(MOB_DROPS).forEach(function (k) { var a = MOB_DROPS[k]; if (!Array.isArray(a)) return; for (var i = a.length - 1; i >= 0; i--) if (a[i] && t6.indexOf(a[i][0]) >= 0) { a.splice(i, 1); n++; } });   // 就地刪：別的外掛握著同一個陣列
    return n;
  };
  purgeT6(); W.addEventListener('load', purgeT6); setTimeout(purgeT6, 0);

  // ── 詞條娃娃 ──
  var units = function (tier) {
    var p = P(), out = []; if (!p) return out;
    (p.inv || []).forEach(function (it) {
      if (!isDoll(it) || it.lock || !hasAff(it) || DB.items[it.id].dollTier !== tier) return;
      var c = Math.max(0, Math.floor(Number(it.cnt == null ? 1 : it.cnt)));
      for (var k = 0; k < c; k++) out.push(it);
    });
    return out;
  };
  var count = function (tier) { return units(tier).length; };
  var snap = function (it) { var o = { id: it.id, bless: it.bless || false, anc: it.anc || false, attr: it.attr || false }; ['blessLv', 'ancLv', 'attrMagic', 'attrMagicStar'].forEach(function (k) { if (it[k] != null) o[k] = it[k]; }); return o; };
  var take = function (it) { it.cnt = (it.cnt == null ? 1 : it.cnt) - 1; };
  var clean = function () { var p = P(); p.inv = p.inv.filter(function (it) { return it.cnt == null || it.cnt > 0; }); };
  var tier1Attr = function (a) { var c = null; try { c = attrCanon(a); } catch (e) {} if (!c) return false; var base = c.replace(/\d+$/, '') + '1'; return (typeof ATTR_AFFIX !== 'undefined' && ATTR_AFFIX[base]) ? base : c; };
  var give = function (o) {   // o：{ id, bless, anc, attr, blessLv?, ancLv?, attrMagic?, attrMagicStar? }
    var p = P(), it = { id: o.id, en: 0, bless: o.bless || false, anc: o.anc || false, attr: o.attr || false, seteff: false };
    ['blessLv', 'ancLv', 'attrMagic', 'attrMagicStar'].forEach(function (k) { if (o[k] != null) it[k] = o[k]; });
    var ex = null; try { ex = p.inv.find(function (i) { return !i.gw && sameItemSig(i, it); }); } catch (e) {}
    if (ex) ex.cnt = (ex.cnt || 1) + 1;
    else p.inv.push(Object.assign({ uid: uid(), cnt: 1, lock: false, junk: false }, it));
    try { if (typeof registerEquipObtained === 'function') registerEquipObtained(o.id); } catch (e) {}
    return it;
  };
  // 成品詞條：每一類從隨機一個材料繼承，回到一階
  var inherit = function (mats, seq) {
    var a = mats[Math.floor(rng('afxB', seq) * mats.length)] || mats[0];
    var b = mats[Math.floor(rng('afxA', seq) * mats.length)] || mats[0];
    var c = mats[Math.floor(rng('afxE', seq) * mats.length)] || mats[0];
    var o = { bless: a.bless ? (a.bless === 'cursed' ? 'cursed' : true) : false, anc: b.anc || false, attr: c.attr && attrOk(c.attr) ? tier1Attr(c.attr) : false };
    if (o.attr && c.attrMagic) { o.attrMagic = c.attrMagic; o.attrMagicStar = 1; }
    return o;
  };
  var once = function (tier, seq, mats) {
    var p = P();
    if (rng('afxS', seq) * 100 < RATE) {
      var pool = DOLL_BY_TIER[tier + 1] || [];
      var pick = pool[Math.floor(rng('afxR', seq) * pool.length)] || pool[0];
      var o = inherit(mats, seq); o.id = pick;
      return { ok: true, item: give(o) };
    }
    var back = mats[Math.floor(rng('afxF', seq) * mats.length)] || mats[0];
    return { ok: false, item: give(back) };
  };
  var synth = function (tier, all) {
    var p = P(); tier = +tier; if (!p || !(tier >= 1 && tier <= 5)) return null;
    var list = units(tier), n = all ? Math.floor(list.length / PAIR) : (list.length >= PAIR ? 1 : 0);
    if (!n) { try { logSys('<span class="text-red-400 font-bold">第 ' + tier + ' 階有詞條的魔法娃娃不足 ' + PAIR + ' 個（未鎖定）。</span>'); } catch (e) {} return null; }
    if (p.dollSeq == null) p.dollSeq = 0;
    var groups = [];
    for (var g = 0; g < n; g++) { var mats = list.slice(g * PAIR, g * PAIR + PAIR); groups.push(mats.map(snap)); mats.forEach(take); }
    clean();
    var res = { tries: 0, ok: 0, made: [], back: 0 };
    groups.forEach(function (mats) { var r = once(tier, p.dollSeq++, mats); res.tries++; if (r.ok) { res.ok++; res.made.push(r.item); } else res.back++; });
    try {
      if (!all) {
        var r0 = res.made[0];
        logSys(r0 ? '<span class="text-amber-200 font-bold">🪆 詞條娃娃合成成功！</span>獲得 ' + nm(r0) + '（詞條回到一階）。'
          : '<span class="text-slate-400">🪆 詞條娃娃合成失敗…</span>退還其中 1 個。');
      } else {
        logSys('<span class="text-amber-200 font-bold">🪆 詞條娃娃全部合成完成！</span><span class="text-slate-300">第 ' + tier + ' 階每次 ' + PAIR + ' 個，共 ' + res.tries + ' 次，成功 ' + res.ok + ' 次'
          + (res.made.length ? '：' + res.made.slice(0, 6).map(nm).join('、') + (res.made.length > 6 ? ' 等' : '') : '') + '；失敗 ' + res.back + ' 次各退還 1 個。</span>');
      }
    } catch (e) {}
    try { if (typeof calcStats === 'function') calcStats(); renderTabs(true); updateUI(); W.saveGame(); } catch (e) {}
    try { var c = document.getElementById('interaction-content'); if (c) W.renderCardSynth(c); } catch (e) {}
    return res;
  };

  // ── 魔法娃娃商人：專區 ──
  var ui = { tier: 1 };
  var section = function () {
    return '';   // 11-27 Ping：詞條娃娃合成專區關閉（不顯示）；有詞條的娃娃照舊不會被一般合成吃掉
    var p = P(); if (!p) return '';
    var counts = [1, 2, 3, 4, 5].map(count), cur = counts[ui.tier - 1], can = cur >= PAIR;
    var btn = function (on, cls) { return 'btn ' + (on ? cls : 'bg-slate-700 border-slate-600 opacity-60 cursor-not-allowed'); };
    return '<div id="afk-dollaffix" class="px-4 pb-3 pt-2 border-t border-slate-700/60">'
      + '<div class="text-sm text-slate-300 mb-2">✨ <b>詞條娃娃合成</b> <span class="text-xs text-slate-400">（打到的娃娃帶詞條，跟開盒子得到的不一樣，請在這裡合成）</span></div>'
      + '<div class="text-xs text-amber-200/90 mb-2 space-y-1">'
      + '<div>‧有詞條（祝福的／昇華的祝福／至高的祝福、遠古／永恆／不朽／太初、屬性）的娃娃<b>不會被上面的一般合成、6 階重組吃掉</b>。</div>'
      + '<div>‧放入 <b>2 個同階、有詞條</b>的娃娃 → 成功率 <b>' + RATE + '%</b>、<b>沒有保底</b>；成功得到 1 個高一階的娃娃（隨機一隻），失敗退還其中 1 個（詞條不變）。</div>'
      + '<div>‧成品的詞條從兩個材料裡<b>隨機繼承</b>，但<b>全部回到一階</b>：昇華的祝福、至高的祝福 → 祝福的；覺醒的、創世的 → 原名；屬性 2～5 階 → 同屬性 1 階。例：4 階＋4 階成功 → 5 階娃娃，詞條都是一階。</div>'
      + '<div>‧6 階不能再升；<b>6 階娃娃不會從怪物身上掉落，只能用 5 階合成</b>（2 個 5 階）。想保留的娃娃先在背包「鎖定」。</div></div>'
      + '<div class="bg-slate-900/60 border border-slate-700 rounded p-3 text-sm space-y-2">'
      + '<div>來源階級：<span class="inline-flex gap-1 ml-1 flex-wrap">' + [1, 2, 3, 4, 5].map(function (t) { return '<button type="button" data-afx-tier="' + t + '" class="btn px-2 py-0.5 text-xs ' + (ui.tier === t ? 'bg-sky-700 border-sky-400' : 'bg-slate-800 border-slate-600') + '">' + t + '階（' + counts[t - 1] + '）</button>'; }).join('') + '</span></div>'
      + '<div class="flex justify-between text-xs text-slate-400"><span>第 ' + ui.tier + ' 階有詞條可合成：<span class="' + (can ? 'text-green-400' : 'text-red-400') + ' font-bold">' + cur + '</span> 個<span class="text-slate-500">（未鎖定）</span></span><span>成功率：<b class="text-amber-300">' + RATE + '%</b>　保底：<b class="text-slate-500">無</b></span></div>'
      + '<div class="grid grid-cols-2 gap-2">'
      + '<button type="button" data-afx-go="1" class="' + btn(can, 'bg-fuchsia-800 hover:bg-fuchsia-700 border-fuchsia-500') + ' w-full py-2 text-sm font-bold"' + (can ? '' : ' disabled') + '>合成</button>'
      + '<button type="button" data-afx-go="all" class="' + btn(can, 'bg-fuchsia-900 hover:bg-fuchsia-800 border-fuchsia-500') + ' w-full py-2 text-sm font-bold"' + (can ? '' : ' disabled') + '>全部合成</button>'
      + '</div></div></div>';
  };
  var oRender = W.renderCardSynth;
  W.renderCardSynth = function (div) {
    var r = oRender.apply(this, arguments);
    try {
      if (!div) return r;
      var old = div.querySelector('#afk-dollaffix'); if (old) old.remove();
      var box = document.createElement('div'); box.innerHTML = section(); var el = box.firstChild; if (!el) return r;
      var anchor = null;
      Array.prototype.forEach.call(div.querySelectorAll('div'), function (d) { if (!anchor && d.parentNode && /魔法娃娃合成/.test(d.textContent || '') && /6 階重組/.test(d.textContent || '') === false && d.querySelector('[onclick^="dollSynthAll"]')) anchor = d; });
      while (anchor && anchor.parentNode && anchor.parentNode !== div && div.contains(anchor.parentNode)) anchor = anchor.parentNode;
      if (anchor && anchor.parentNode === div) {
        var after = anchor.nextElementSibling;   // 6 階重組那塊
        if (after && /6 階重組/.test(after.textContent || '')) anchor = after;
        anchor.insertAdjacentElement('afterend', el);
      } else div.appendChild(el);
      if (!div.__afkAfxBound) {
        div.__afkAfxBound = true;
        div.addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-afx-tier],[data-afx-go]'); if (!b || b.disabled || !div.querySelector('#afk-dollaffix')) return;
          if (b.hasAttribute('data-afx-tier')) { ui.tier = +b.getAttribute('data-afx-tier'); W.renderCardSynth(div); return; }
          synth(ui.tier, b.getAttribute('data-afx-go') === 'all');
        });
      }
    } catch (e) { console.warn('[AFK-dollaffix] ui', e); }
    return r;
  };
  W.__afkDollAffix = { purgeT6: purgeT6, RATE: RATE, PAIR: PAIR, hasAff: hasAff, count: count, synth: synth, inherit: inherit, tier1Attr: tier1Attr };
})();

}catch(e){try{console.error("[pack] afk-dollaffix.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-card-combat.js */
/* Card ascension combat. First damage belongs to one character/enemy pair,
 * including that character's companions. The native HP settlements call damage
 * exactly where their final positive amount is about to be subtracted.
 * All clocks use game ticks; this module creates no timer or save transaction.
 */
(function(W){
  'use strict';
  if(W.AFK_CARD_COMBAT)return;
  var ledger=new WeakMap(),targetTokens=new WeakMap(),scopes=[],lastTick=-1,sequence=0;
  var ATTR=['str','dex','con','int','wis','cha'];
  var RES=['resFire','resWater','resWind','resEarth','resNone'];
  var CRIT=['meleeCrit','rangedCrit','magicCrit'];
  var CRIT_DAMAGE=['meleeCritDmg','rangedCritDmg','magicCritDmg'];
  var RULES={mythic:{stat:20,resist:100,mult:5,crit:0,critDamage:0},celestial:{stat:30,resist:150,mult:10,crit:10,critDamage:0},spacetime:{stat:50,resist:200,mult:15,crit:15,critDamage:50},
    // 聖衣（玩家 2026-10-23）：封印＝時空效果＋最終減傷 100；解除封印＝能力 +75、五抗 +250、爆擊傷害 +100%、最終減傷 +500＋星座特殊能力（2026-10-29 改）。副本內無效果
    samsara:{stat:50,resist:200,mult:15,crit:15,critDamage:50,finalDR:100},samsaraOpen:{stat:75,resist:250,mult:15,crit:15,critDamage:100,finalDR:500}};   // 2026-10-29 玩家：解除封印＝六項能力 +75、五屬性抗性 +250、爆擊傷害 +100%（原本 +100／+500／+50%）
  // 封印的時空變身（碎片換得）效果減半
  function ruleFor(row,actor){
    var A=W.AFK_CARD_ASCENSION,se=!!(A&&A.sealed&&A.sealed(row.id,actor));
    if(row.tier==='samsara'){var base=se||inDungeon()?RULES.samsara:RULES.samsaraOpen;return W.LineageClothProgression?W.LineageClothProgression.scale(row.id,actor,base):base;}   // 副本內一律回到封印型態
    var r=RULES[row.tier];if(!se)return r;
    var h={};Object.keys(r).forEach(function(k){h[k]=r[k]/2;});h.half=true;return h;
  }
  function special(row,actor){var A=W.AFK_CARD_ASCENSION;return row&&row.tier==='samsara'&&!(A.sealed&&A.sealed(row.id,actor))&&!inDungeon()?row.zodiac:null;}
  var playerNow=function(){return typeof player!=='undefined'?player:null;};
  var ticks=function(){return typeof state!=='undefined'?Number(state.ticks)||0:0;};
  var runtime=function(){return W.AFK_RELIC_RUNTIME;};
  var enabled=function(){return !!W.AFK_CARD_ASCENSION&&(!W.AFK_TOGGLES||W.AFK_TOGGLES.enabled('card-ascension'));};
  var hp=function(a){return a?Math.max(0,Number(a.curHp!=null?a.curHp:a.hp)||0):0;};
  var live=function(a){return !!(a&&!a.dead&&!a._dead&&!a._downed&&hp(a)>0);};
  function members(){var p=playerNow();return p?[p].concat(GiranPartyView.combatAllies(p)).filter(live):[];}
  function active(actor){
    if(!enabled())return null;
    var row=W.AFK_CARD_ASCENSION.active(actor);
    if(!row||!RULES[row.tier])return null;
    // Read the registered definition, never a caller-supplied tier or level.
    // 神話擴到 32 種後不再限 Lv70 以上（玩家 2026-10-23）
    return row;
  }
  function memory(actor){var s=ledger.get(actor);if(!s){s={seen:new WeakSet(),nextAt:-Infinity};ledger.set(actor,s);}return s;}
  // Native transformation replaces the monster object and UID. A separate
  // identity survives that replacement without retaining old phase objects or
  // writing combat history into saves. Unrelated spawns get a fresh token.
  function targetIdentity(target){
    if(!target||typeof target!=='object')return null;
    var token=targetTokens.get(target);if(!token){token={};targetTokens.set(target,token);}return token;
  }
  function inheritTarget(previous,next){
    var token=targetIdentity(previous);if(token&&next&&typeof next==='object')targetTokens.set(next,token);
    return next;
  }
  function enemy(target){return !!(target&&target!==playerNow()&&!target.eq&&live(target)&&typeof mapState!=='undefined'&&mapState.mobs&&mapState.mobs.indexOf(target)>=0);}
  function immune(target,opt){
    if(!target||!opt||!opt.nativeRefund)return false;
    var wall=target._reflectWall,kind=opt.kind;
    // Full direct-hit hooks always enter reflectWallOnDamage; the narrower
    // terror hook enters it only when a block wall exists. Older true damage,
    // DOT and pursuit paths have no refund at all. Keep their native behavior.
    if(target._dsHolyUntil&&ticks()<=target._dsHolyUntil&&(opt.nativeRefund==='full'||wall&&wall.block))return true;
    if(W.LineageClassCombat&&W.LineageClassCombat.broken(target,opt.kind==='magic'?'magic':'phys'))return false;
    return !!(wall&&wall.block&&ticks()<=wall.until&&kind&&(wall.kind===kind||wall.kind==='phys'&&(kind==='melee'||kind==='ranged')));
  }
  function physicalKind(actor){var e=actor&&actor.eq&&actor.eq.wpn,d=e&&DB.items[e.id];return d&&(d.isBow||d.ranged)?'ranged':'melee';}
  function ownerOfEquipment(eq){var p=playerNow();return p&&p.eq===eq?p:p&&(p.allies||[]).find(function(a){return a&&a.eq===eq;})||p;}
  function scope(){return scopes[scopes.length-1]||null;}
  function currentActor(){var s=scope(),r=runtime(),a=r&&r.action&&r.action();return s&&s.actor||a&&a.actor||playerNow();}
  function sourceActor(src){
    if(src&&typeof src==='object'){
      if(src.cls)return src;
      if(src.owner&&src.owner.cls)return src.owner;
      if(src.slot!=null){var p=playerNow(),key=String(src.slot);return p&&(p.allies||[]).find(function(a){return a&&String(a._slot==null?a._allyName:a._slot)===key;})||null;}
    }
    return playerNow();
  }
  function reflected(opt){
    if(opt&&(opt.reflection||opt.redirected||opt.origin==='reflection'||opt.origin==='self'||opt.origin==='redirect'))return true;
    var r=runtime(),a=r&&r.action&&r.action(),c=r&&r.context&&r.context();
    return !!(a&&a.reflection||c&&(c.origin==='reflection'||c.origin==='self'||c.origin==='redirect'||c.redirected));
  }
  function noteSettlement(actor,target,before,after,opt){
    if(opt.packet){opt.packet.cardFirstMultiplier=after/before;opt.packet.cardFirstApplied=after!==before;}
    if(after===before)return;
    var r=runtime();if(!r)return;
    // Native spell queues keep the pre-reaction snapshot, but their damage and
    // actual-loss accounting must include this final card multiplier.
    var a=r.action&&r.action(),hs=a&&a.hits,hit=hs&&hs[hs.length-1];
    if(hit&&hit.actor===actor&&hit.target===target&&hit.damage===before){hit.damage=after;if(a)a.damage=(Number(a.damage)||0)+after-before;}
    var pending=r.state&&r.state(actor,'_attack').pending;
    if(pending&&pending.target===target&&pending.damage===before)pending.cardSettledDamage=after;
    var companions=r.state&&r.state(actor,'_companions').hits,last=companions&&companions[companions.length-1];
    if(last&&last.target===target&&last.damage===before)last.damage=after;
  }
  function damage(actor,target,amount,opt){
    if(!GiranPartyView.canFight(actor))return 0;
    opt=opt||{};
    if(!enabled()||!actor||!actor.cls||!enemy(target)||!(amount>0)||!Number.isFinite(Number(amount))||actor===target||reflected(opt)||immune(target,opt))return amount;
    var s=memory(actor),identity=targetIdentity(target),first=!s.seen.has(identity);
    var row0=active(actor),zs=special(row0,actor);
    if(zs&&!(opt.dotCapped)){var base=Number(amount);amount=Math.floor(zodiacHit(actor,target,base,zs,opt));if(amount!==base){if(typeof W.__afkZodiacProc==='function')amount=Math.floor(W.__afkZodiacProc(actor,target,base,amount,zs)||amount);noteSettlement(actor,target,base,amount,opt);}}
    // 雙子座（玩家 2026-10-23）：自己的 50 秒冷卻，冷卻好後的下一擊 ×30；優先於首擊加倍（不疊乘），也不影響首擊加倍的冷卻
    if(zs==='gemini'&&!opt.dotCapped&&!opt.inherited&&ticks()>=(s.gemAt||0)){
      s.gemAt=ticks()+500;var v2=Math.floor(Number(amount)*30);if(typeof W.__afkZodiacProc==='function')v2=Math.floor(W.__afkZodiacProc(actor,target,Number(amount),v2,zs)||v2);noteSettlement(actor,target,Number(amount),v2,opt);return v2;
    }
    if(!first)return amount;
    // Mark only a real, positive settlement. An ordinary-form first hit also
    // spends this enemy's opportunity, so changing form cannot renew it.
    s.seen.add(identity);
    var row=row0,ctx=scope();if(!row)return amount;
    if(opt.inherited||ctx&&ctx.actor===actor&&ctx.inherited)return amount;
    if(row.tier==='spacetime'||row.tier==='samsara'){
      if(ticks()<s.nextAt)return amount;
      s.nextAt=ticks()+300;
    }
    var value=Math.floor(Number(amount)*ruleFor(row,actor).mult);   // 封印減半的倍率是 7.5：取整數，不讓小數傷害打到怪物身上
    if(opt.dotCapped){
      // The ordinary poison/bleed budget has already paid for amount. Only
      // request the extra part, preserving the same shared one-percent cap.
      var extra=value-amount,r=runtime();
      if(r&&r.enabled&&r.enabled()&&r.dotCap)extra=r.dotCap(target,extra,{ascended:!!opt.ascended});
      else if(typeof W.__afkDotCap==='function')extra=W.__afkDotCap(target,extra,{ascended:!!opt.ascended});
      value=Math.floor(Number(amount)+Math.max(0,Number(extra)||0));
    }
    if(ctx&&ctx.actor===actor)ctx.boosted.add(target);
    noteSettlement(actor,target,Number(amount),value,opt);
    return value;
  }
  // 解除封印的星座特殊能力（每次傷害結算）
  var stings=new WeakMap();
  function zodiacHit(actor,target,amount,z,opt){
    var v=amount;
    if(z==='leo'&&Math.random()<.1)v*=3;
    if(z==='scorpio'){var tok=targetIdentity(target),n=(stings.get(tok)||0)+1;if(n>=15){n=0;v*=15;}stings.set(tok,n);}
    if(z==='aquarius'&&!target.boss&&target.hp>0&&(target.curHp-v)<target.hp*.2)v=Math.max(v,target.curHp);
    if(z==='cancer'){var heal=Math.floor(Math.min(v,target.curHp)*.03);if(heal>0){if(actor===playerNow()){var mx=Number(actor.mhp)||0;actor.hp=Math.min(mx||actor.hp+heal,actor.hp+heal);}else if(actor.curHp!=null&&actor.mhp)actor.curHp=Math.min(actor.mhp,actor.curHp+heal);}}
    return v;
  }
  // 最終減傷（真實減傷）：所有減傷算完、被打的數值最後再扣（afk-arts 受傷補算時呼叫）
  function finalDR(actor){var row=active(actor);if(!row)return 0;var r=ruleFor(row,actor);return Number(r.finalDR)||0;}
  function finalBlock(actor){
    var row=active(actor);if(special(row,actor)!=='aries'||!(Math.random()<.15))return false;
    // 白羊座：抵銷後 10 秒魔法防禦 +50、AC -50、迴避 +10
    var was=Number(actor._ariesUntil)>ticks();actor._ariesUntil=ticks()+100;
    if(!was&&actor===playerNow())try{if(typeof W.calcStats==='function')W.calcStats();}catch(e){}
    return true;
  }
  function withScope(actor,fn,self,args){
    var previous=scope();if(previous&&previous.actor===actor)return fn.apply(self,args);
    scopes.push({id:++sequence,actor:actor,boosted:new WeakSet(),inherited:false});
    try{return fn.apply(self,args);}finally{scopes.pop();}
  }
  function withInherited(actor,targets,fn,self,args){
    var ctx=scope(),was=ctx&&ctx.inherited,inherit=ctx&&ctx.actor===actor&&(targets||[]).some(function(t){return t&&ctx.boosted.has(t);});
    if(inherit)ctx.inherited=true;
    try{return fn.apply(self,args);}finally{if(ctx)ctx.inherited=was;}
  }
  function inherited(actor,targets){var ctx=scope();return !!(ctx&&ctx.actor===actor&&(ctx.inherited||(targets||[]).some(function(t){return t&&ctx.boosted.has(t);})));}
  function forcedEquipment(actor){
    var G=W.AFK_RELIC_GM,eq=G&&G.realEquipment?G.realEquipment(actor):actor.eq||{};
    if(G&&G.armorActive&&G.armorActive(actor))return true;
    var counts={},seen={};Object.keys(eq).forEach(function(k){var it=eq[k],d=it&&DB.items[it.id];if(!d||k==='wpn'||k==='offwpn'||seen[it.id])return;seen[it.id]=true;if(d.set)counts[d.set]=(counts[d.set]||0)+1;});
    if(typeof W.__afkSetBoost==='function')W.__afkSetBoost(actor,counts);
    if(counts.dk>=4||counts.kurt>=4||counts.demon>=4||counts.darkelf>=3||counts.kenrauhel>=4||counts.cerenis>=4)return true;
    var w=eq.wpn&&DB.items[eq.wpn.id],id=w&&w.relicBase||eq.wpn&&eq.wpn.id;
    return !!(w&&(w.flameDkMorph||id==='wpn_cursed_emperor_blade'||id==='wpn_uncursed_emperor_blade'));
  }
  function prepareStats(actor){
    if(!enabled()||!actor||!actor.poly||!actor.buffs||!(actor.buffs.poly>0))return;
    // The native engine rebuilds _setPoly in Phase 3, after CON/WIS have
    // already produced HP/MP. Predict only its currently equipped sources so
    // the early attribute hook sees this equipment change immediately.
    actor._setPoly=(forcedEquipment(actor)&&!(typeof W.__afkPolyOverride==='function'&&W.__afkPolyOverride(actor)))?actor._setPoly||{cardForcedPending:true}:null;
  }
  function earlyStats(actor,d){var row=active(actor);if(row){var st=ruleFor(row,actor).stat;ATTR.forEach(function(k){d[k]=(Number(d[k])||0)+st;});}}
  function lateStats(actor,d){
    if(d)d.finalDR=0;   // 最終減傷只有這裡給，每次重算歸零
    var row=active(actor);if(!row||!d)return;
    var rule=ruleFor(row,actor),half=rule.half?.5:1;RES.forEach(function(k){d[k]=(Number(d[k])||0)+rule.resist;});
    CRIT.forEach(function(k){d[k]=(Number(d[k])||0)+rule.crit;});CRIT_DAMAGE.forEach(function(k){d[k]=(Number(d[k])||0)+rule.critDamage;});
    if(row.bonus)Object.keys(row.bonus).forEach(function(k){d[k]=(Number(d[k])||0)+Math.floor(row.bonus[k]*half);});   // 每個變身的專屬效果（afk-card-forms）；封印減半
    if(rule.finalDR)d.finalDR=rule.finalDR;
    if(special(row,actor)==='aries'&&Number(actor._ariesUntil)>ticks()){d.mr=(Number(d.mr)||0)+50;d.ac=(Number(d.ac)||0)-50;d.er=(Number(d.er)||0)+10;}
    if(special(row,actor)&&row.specialBonus)Object.keys(row.specialBonus).forEach(function(k){d[k]=(Number(d[k])||0)+row.specialBonus[k];});
  }
  function monsterActive(actor){
    var A=W.AFK_CARD_ASCENSION,f=actor&&actor.poly;
    return !!(enabled()&&actor&&!actor._setPoly&&actor.buffs&&actor.buffs.poly>0&&f&&f.cardMonster&&A.canUseForm(f,actor));
  }
  function castInterval(actor,value){return Number(value)===0&&monsterActive(actor)?1:Math.max(1,Number(value)||12);}
  function inDungeon(){
    if(typeof mapState==='undefined')return false;var key=mapState.current||'';
    if(/^town_/.test(key))return false;
    if(typeof KING_ROOMS!=='undefined'&&KING_ROOMS[key])return true;
    if(typeof PURE_BOSS_MAPS!=='undefined'&&PURE_BOSS_MAPS.indexOf(key)>=0)return true;
    if(typeof ANTHARAS_AREA_BOSS!=='undefined'&&ANTHARAS_AREA_BOSS[key])return true;
    return !!(typeof state!=='undefined'&&(state.riftRun&&key==='rift_battle'||state.dreamStar||state.prideClimb));
  }
  function aura(actor,target){
    if(!enemy(target)||immune(target,{nativeRefund:'full'}))return 0;
    var row=active(actor),amount=damage(actor,target,row?500*(ruleFor(row,actor).half?.5:1):500,{kind:'true',origin:'cardAura'}),before=target.curHp;
    if(!(amount>0))return 0;
    target.curHp-=amount;target.justHit='magic';
    if(typeof W.mobWake==='function')W.mobWake(target);
    Object.defineProperty(target,'_relicLastSource',{value:{actor:actor,source:'card:spacetime',origin:'cardAura',ascended:false},configurable:true,writable:true,enumerable:false});
    if(typeof W._dpsCreditDot==='function')W._dpsCreditDot(actor===playerNow()?'player':typeof W._dpsAllySrc==='function'?W._dpsAllySrc(actor):'player',Math.min(before,amount));
    if(target.curHp<=0&&!target._dead&&typeof W.killMob==='function'){var i=mapState.mobs.indexOf(target);if(i>=0)W.killMob(i);}
    return Math.min(before,amount);
  }
  var wasDungeon=null;
  function partyHeal(pct){
    var p=playerNow();if(!p)return;
    GiranPartyView.combatAllies(p).forEach(function(a){if(a&&!a._downed&&a.mhp>0&&a.curHp>0)a.curHp=Math.min(a.mhp,a.curHp+Math.ceil(a.mhp*pct));});
    try{(typeof W.petsOutList==='function'?W.petsOutList():[]).forEach(function(x){if(x&&!x._downed&&x.mhp>0&&x.hp>0)x.hp=Math.min(x.mhp,x.hp+Math.ceil(x.mhp*pct));});}catch(e){}
    (p.summonsV2||[]).forEach(function(x){if(x&&!x._downed&&x.mhp>0&&x.hp>0)x.hp=Math.min(x.mhp,x.hp+Math.ceil(x.mhp*pct));});
  }
  function tick(){
    var now=ticks();if(lastTick===now)return;lastTick=now;
    if(!enabled()||!state.running||now%10)return;
    var dg=inDungeon(),pl=playerNow(),A=W.AFK_CARD_ASCENSION;
    // 輪迴：沒回安全區（村莊）連續戰鬥 30 分鐘解除變身
    try{if(pl&&A&&A.samsaraTick)A.samsaraTick(pl,10,/^town_/.test(mapState.current||''));}catch(e){}
    if(pl&&pl._ariesUntil&&now>=pl._ariesUntil){pl._ariesUntil=0;try{W.calcStats();}catch(e){}}
    if(wasDungeon!==null&&dg!==wasDungeon&&members().some(function(a){var f=a.poly;return f&&f.cardAscensionTier==='samsara';})){try{if(typeof W.calcStats==='function')W.calcStats();}catch(e){}}
    wasDungeon=dg;
    if(!dg){
      // 雙魚座：副本外每秒恢復 2% 最大 HP
      members().forEach(function(a){if(special(active(a),a)!=='pisces')return;
        if(now%100===0)partyHeal(.02);   // 雙魚座：每 10 秒全體隊友恢復 2%
        if(a===playerNow()){var mx=Number(a.mhp)||0;if(mx)a.hp=Math.min(mx,a.hp+Math.ceil(mx*.02));}else if(a.mhp)a.curHp=Math.min(a.mhp,a.curHp+Math.ceil(a.mhp*.02));});
      return;
    }
    var originalMap=mapState.current;
    members().forEach(function(actor){var row=active(actor);if(!row||(row.tier!=='spacetime'&&row.tier!=='samsara'))return;mapState.mobs.slice().forEach(function(m){if(mapState.current===originalMap&&live(actor))aura(actor,m);});});
  }
  function wrap(name,actorOf){var old=W[name];if(typeof old!=='function')return;W[name]=function(){return withScope(actorOf.apply(this,arguments),old,this,arguments);};}
  ['playerAttack','dualWieldOffhandAttack','castSkill','procFreeMagicSkill','procWeaponSpell','stormBuffTick','cubeTick','petAttackOnce','petCastSkill'].forEach(function(name){wrap(name,playerNow);});
  wrap('illuSummonTick',function(owner){return owner||playerNow();});
  wrap('summonTick',function(s,clear,owner){return owner||playerNow();});
  wrap('summonAttack',function(s,owner){return owner||playerNow();});
  ['allyAttackOnce','allyCastMagic','allyProcFreeMagicSkill','allyProcWeaponSpell','allyCubeTick','allyStormTick','allyCastPhysicalSkill'].forEach(function(name){wrap(name,function(a){return a;});});
  wrap('summonV2AttackOnce',function(s,d,t,owner){return owner||s&&s._relicOwner||playerNow();});
  wrap('spiritAttackOnce',function(s,t,owner){return owner||s&&s._relicOwner||playerNow();});
  var oldAttr=W.__afkAttrBoost;W.__afkAttrBoost=function(actor,d){earlyStats(actor,d);if(oldAttr)return oldAttr.apply(this,arguments);};
  var oldStats=W.recomputeStats;if(typeof oldStats==='function')W.recomputeStats=function(){var actor=playerNow();prepareStats(actor);var out=oldStats.apply(this,arguments);lateStats(actor,actor&&actor.d);return out;};
  var r=runtime();if(r&&r.afterHit){var oldHit=r.afterHit;r.afterHit=function(actor,target,amount,weapon){var pending=r.state(actor,'_attack').pending;if(pending&&pending.target===target&&pending.cardSettledDamage!=null)amount=pending.cardSettledDamage;return oldHit.call(this,actor,target,amount,weapon);};}
  var B=W.AFK_RELIC_WEAPON_BRIDGE;if(B&&B.magicBurst){var oldBurst=B.magicBurst;B.magicBurst=function(d,n,sk,targets,actor){return withInherited(actor||playerNow(),targets,oldBurst,this,arguments);};}
  W.AFK_CARD_COMBAT={finalDR:finalDR,finalBlock:finalBlock,ruleFor:ruleFor,special:special,enabled:enabled,active:active,damage:damage,inheritTarget:inheritTarget,tick:tick,aura:aura,inDungeon:inDungeon,sourceActor:sourceActor,currentActor:currentActor,castInterval:castInterval,monsterActive:monsterActive,earlyStats:earlyStats,lateStats:lateStats,prepareStats:prepareStats,forcedEquipment:forcedEquipment,withInherited:withInherited,inherited:inherited,physicalKind:physicalKind,ownerOfEquipment:ownerOfEquipment,
    firstState:function(actor,target){var s=ledger.get(actor);return {seen:!!(s&&target&&s.seen.has(targetIdentity(target))),nextAt:s?s.nextAt:-Infinity};},rules:RULES};
})(window);

}catch(e){try{console.error("[pack] afk-card-combat.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-saint-cloth.js */
/* ============================================================================
 * afk-saint-cloth.js — 聖衣的光輝、雅典娜祝福、聖衣升星（玩家 2026-10-29）
 *
 *   外觀：解除封印＝有翅膀；封印型態（或失去光輝、或在副本裡）＝沒有翅膀（assets/morphanim/<聖衣>・封{,2,F}）；
 *         神聖衣（原 EX）＝自己的一套（assets/morphanim/<聖衣>・神{,2,F}，11-12 GPT 新圖）。
 *   封印型態也能變身；30 分鐘冷卻期間不能穿任何聖衣（afk-card-ascension 原本就擋）。
 *   解除封印的效果（afk-card-combat RULES.samsaraOpen）：六項能力 +75、五屬性抗性 +250、爆擊傷害 +100%、開啟星座能力。
 *   光輝：已解除封印的聖衣，只有在四龍副本、最終女神戰、靈魂石訓練所裡以解除封印的樣子變身才算一次（2026-11-04 改；其他地方不消耗），五次之後失去光輝，回到封印型態；
 *     用「雅典娜祝福」恢復光輝（再五次）。
 *   聖衣光輝碎片：十二件聖衣都收集到（封印型態也算）後，10 張多餘的怪物鑽石卡合成 1 片。
 *   升星：5 片光輝碎片，隨機替一件聖衣升 1 星（最多 3 星）；穿著那件聖衣時，每星對最終頭目（死亡女神 席琳與冥界的使徒）
 *     造成的傷害 +10%、受到的傷害 −10%。
 *   雅典娜祝福：15 張多餘的怪物鑽石卡換 1 張。
 * 紀錄：actor.cardAscension.cloth = { <聖衣 id>: { uses: 0～5, dim: true|false } }、clothStars = { <id>: 0～3 }、clothOn（正在穿的那件）
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'saintcloth', name: '聖衣光輝與升星', group: '遊戲玩法', parent: 'card-ascension',
    desc: '解除封印的聖衣在四龍副本、最終女神戰、靈魂石訓練所裡變身 5 次會失去光輝（要雅典娜祝福恢復）；收集滿聖衣後用鑽石卡合成光輝碎片替聖衣升星（對最終頭目更強）；封印型態沒有翅膀' });
  if (T && !T.enabled('saintcloth')) return;
  var A = W.AFK_CARD_ASCENSION;
  if (!A || !A.catalog || !A.catalog.samsara) { console.warn('[AFK-saint-cloth] 找不到聖衣，略過'); return; }
  var USES = 5, SHARD_COST = 10, SHARD_NEED = 5, STAR_MAX = 3, BLESS_COST = 15, STAR_PCT = 0.10;
  var SHARD = 'afk_cloth_shard', BLESS = 'afk_athena_bless';
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var sys = function (h) { try { logSys(h); } catch (e) {} };
  var rows = function () { return A.catalog.samsara.filter(function (r) { return !r.unique; }); };
  var rowById = function (id) { return rows().filter(function (r) { return r.id === id; })[0] || null; };
  var nameSet = {}; rows().forEach(function (r) { nameSet[r.form.n] = r; });
  var data = function (actor) {
    var s = actor && actor.cardAscension; if (!s || typeof s !== 'object') return null;
    if (!s.cloth || typeof s.cloth !== 'object') s.cloth = {};
    if (!s.clothStars || typeof s.clothStars !== 'object') s.clothStars = {};
    return s;
  };
  var origSealed = A.sealed;
  var dim = function (id, actor) { var s = data(actor || P()); return !!(s && s.cloth[id] && s.cloth[id].dim); };
  var usesOf = function (id, actor) { var s = data(actor || P()); return s && s.cloth[id] ? Math.max(0, Number(s.cloth[id].uses) || 0) : 0; };
  var starsOf = function (id, actor) { var s = data(actor || P()); return s ? Math.max(0, Math.min(STAR_MAX, Number(s.clothStars[id]) || 0)) : 0; };
  // 失去光輝的聖衣＝封印型態（數值、星座能力、外觀全部跟著走）
  A.sealed = function (id, actor) { return origSealed.apply(this, arguments) || (rowById(id) ? (A.owned(id, actor || P()) && dim(id, actor)) : false); };
  var inDungeon = function () { var C = W.AFK_CARD_COMBAT; return !!(C && C.inDungeon && C.inDungeon()); };
  var wornRow = function (actor) { try { var r = A.active(actor); return r && r.tier === 'samsara' ? r : null; } catch (e) { return null; } };

  // ── 光輝的消耗（玩家 2026-11-04 19:06）：只在四龍副本、最終女神戰、靈魂石訓練所裡，以解除封印的樣子變身才算一次 ──
  //   每「進一次這些地方（或在裡面換上另一件）」算一次；其他地方穿上不消耗光輝。
  var glowZone = function () {
    try {
      if (typeof state !== 'undefined' && state && state._afkFinal) return 'final';
      var cur = (typeof mapState !== 'undefined' && mapState) ? mapState.current : '';
      if (!cur) return '';
      if (cur === 'afk_soul_room') return 'soul';
      if (typeof ANTHARAS_AREA_BOSS !== 'undefined' && ANTHARAS_AREA_BOSS[cur]) return 'dragon:' + cur.replace(/_(nest_\d|lair)$/, '').replace(/^antharas_.*/, 'antharas');
    } catch (e) {}
    return '';
  };
  var checkWear = function () {
    var p = P(), s = data(p); if (!s) return;
    var r = wornRow(p);
    if (!r) { if (s.clothOn) s.clothOn = null; s.clothZone = ''; return; }
    var z = glowZone();
    if (s.clothOn !== r.id) { s.clothOn = r.id; s.clothZone = ''; }
    if (!z) { s.clothZone = ''; return; }
    if (s.clothZone === z) return;
    s.clothZone = z;
    if (origSealed(r.id, p)) return;
    var c = s.cloth[r.id] = s.cloth[r.id] || { uses: 0, dim: false };
    if (c.dim) { sys('<span class="text-slate-300">' + esc(r.n) + ' 已經失去光輝，只能以封印的樣子穿上。用「雅典娜祝福」可以恢復。</span>'); return; }
    c.uses = (Number(c.uses) || 0) + 1;
    if (c.uses > USES) { c.dim = true; c.uses = USES; sys('<span class="text-slate-300">' + esc(r.n) + ' 的光輝耗盡了，回到封印的樣子。用「雅典娜祝福」可以恢復。</span>'); try { calcStats(); } catch (e) {} return; }
    sys('<span class="text-amber-200">' + esc(r.n) + ' 綻放光輝（解除封印 ' + c.uses + '／' + USES + ' 次' + (c.uses === USES ? '，這是最後一次' : '') + '）。</span>');
  };
  if (typeof W.tick === 'function') {
    var oTick = W.tick;
    W.tick = function () { var r = oTick.apply(this, arguments); try { var t = (typeof state !== 'undefined' && state.ticks) || 0; if (t % 10 === 0) checkWear(); } catch (e) {} return r; };
  }

  // ── 外觀：神聖衣（原 EX，11-12 GPT 新圖）有自己的一套 assets/morphanim/<聖衣>・神{,2,F}；封印、副本裡照封印型態 ──
  var holyForm = function (actor, m, sfx, wpn) {
    var row = nameSet[m]; if (!row || !actor) return null;
    var cl = actor.cardAscension && actor.cardAscension.cloth && actor.cardAscension.cloth[row.id];
    if (!(cl && cl.ex) || A.sealed(row.id, actor) || inDungeon()) return null;
    var hm = cl.special === 'blood' ? '血魔聖衣' : cl.special === 'iron' ? '鐵聖衣' : m + '・神';   // 11-13 血魔聖衣、鐵聖衣（GPT 圖）
    // 11-16（Ping）：匣之聖衣（第三套天賦「匣之」開啟後）用自己的一套 assets/morphanim/<聖衣>・匣{,2,F}；GPT 圖還沒到之前照用上面那套（外加金色光環，見 afk-card-fx）
    try { if (W.__afkT3Opened && W.__afkT3Opened(actor) && typeof ANIM_MANIFEST !== 'undefined' && ANIM_MANIFEST['assets/morphanim/' + m + '・匣']) hm = m + '・匣'; } catch (e) {}
    return { key: 'morph:' + hm + sfx, domKey: 'morph:' + hm, base: 'assets/morphanim/' + encodeURIComponent(hm + sfx) + '/', wpn: wpn || null };
  };
  // GPT 新美術（afk-art-v3）蓋在最外層：它先問這裡，神聖衣就用新圖
  W.__afkHolyClothForm = function (actor, name) {
    try { var s = typeof _animDirSfx === 'function' ? _animDirSfx(actor && actor._faceD != null ? actor._faceD : 2, false) : ''; return holyForm(actor, String(name || '').replace(/^輪迴・/, ''), s, null); } catch (e) { return null; }
  };
  // ── 外觀：封印型態沒有翅膀 ──
  if (typeof W._actorBattleForm === 'function') {
    var oForm = W._actorBattleForm;
    W._actorBattleForm = function (actor) {
      var f = oForm.apply(this, arguments);
      try {
        if (!f || typeof f.key !== 'string' || f.key.indexOf('morph:') !== 0) return f;
        var m = String(f.domKey || '').slice(6), row = nameSet[m]; if (!row) return f;
        var sfx = f.key.slice(6 + m.length);
        if (!(A.sealed(row.id, actor) || inDungeon())) return holyForm(actor, m, sfx, f.wpn) || f;
        var sm = m + '・封';
        return { key: 'morph:' + sm + sfx, domKey: 'morph:' + sm, base: 'assets/morphanim/' + encodeURIComponent(sm + sfx) + '/', wpn: f.wpn || null };
      } catch (e) { return f; }
    };
  }

  // ── 升星：對最終頭目 ──
  var finalMob = function (m) { return !!(m && (m._afkFinal || m._afkApostle)); };
  var starMult = function (actor) { var r = actor && wornRow(actor); return r ? starsOf(r.id, actor) : 0; };
  var hooked = false;   // 只包一次（之後別的外掛再包 C.damage，外層就沒有旗標了）
  var hook = function () {
    var C = W.AFK_CARD_COMBAT; if (hooked || !C || typeof C.damage !== 'function' || C.damage.__afkCloth) return; hooked = true;
    var o = C.damage;
    C.damage = function (actor, target, amount, opt) { var v = o.apply(this, arguments); try { var k = finalMob(target) ? starMult(actor) : 0; if (k && v > 0) v = Math.floor(v * (1 + STAR_PCT * k)); } catch (e) {} return v; };
    C.damage.__afkCloth = true;
  };
  hook(); W.addEventListener('load', hook);
  (W.__afkTakenMods = W.__afkTakenMods || []).push(function (ent, mob) { var k = finalMob(mob) ? starMult(ent) : 0; return k ? Math.max(0, 1 - STAR_PCT * k) : 1; });
  // 最終決戰的百分比招式（潮汐之嘆、擁抱…）不走受傷掛點，另外在真實傷害減免那一層扣
  //   2026-11-03 fixD：本檔排在 afk-runefx 之前，runefx 之後整支定義 __afkTrueCut 會把這層蓋掉 → 聖衣光輝在最終決戰的真實傷害減免失效。
  //   改成跟 C.damage 一樣：載入時包一次、window load 時再檢查一次（被蓋掉就重新包在最外層；有記號就不重包，不會扣兩次）。
  var hookCut = function () {
    var oCut = W.__afkTrueCut; if (oCut && oCut.__afkCloth) return;
    var f = function (t, dmg) {
      var v = typeof oCut === 'function' ? oCut.apply(this, arguments) : dmg;
      try { if (typeof mapState !== 'undefined' && mapState && mapState.current === 'afk_final_sea') { var k = starMult(t); if (k) v = Math.max(1, Math.floor(v * (1 - STAR_PCT * k))); } } catch (e) {}
      return v;
    };
    f.__afkCloth = true; W.__afkTrueCut = f;
  };
  hookCut(); W.addEventListener('load', hookCut);

  // ── 道具 ──
  DB.items[SHARD] = { n: '聖衣光輝碎片', type: 'misc', p: 0, gachaWeight: 0, c: 'text-yellow-300', img: 'assets/icons/items/品質鑽石.png', noUse: true,
    d: '從十二件聖衣的光芒裡剝落的碎片。十二件聖衣都收集到後，用 ' + SHARD_COST + ' 張多餘的怪物鑽石卡合成；' + SHARD_NEED + ' 片可以隨機替一件聖衣升 1 星（最多 ' + STAR_MAX + ' 星）。在變身卡合成的「聖衣光輝」那一欄操作。' };
  DB.items[BLESS] = { n: '雅典娜祝福', type: 'misc', p: 0, gachaWeight: 0, c: 'text-amber-200', img: 'assets/icons/items/伊娃的祝福.png', eff: 'afk_athena_bless',
    d: '女神的祝福能讓黯淡的聖衣重新發光。使用後，恢復一件失去光輝的聖衣（優先恢復正在穿的那件），可以再解除封印 ' + USES + ' 次。用 ' + BLESS_COST + ' 張多餘的怪物鑽石卡換取。' };
  [SHARD, BLESS].forEach(function (id) { try { var k = miscCatKey(id, DB.items[id]); if (k && MISC_CAT_ITEMS[k] && !MISC_ITEM_CAT[id]) { MISC_CAT_ITEMS[k].push(id); MISC_ITEM_CAT[id] = k; if (typeof OBTAINABLE_MISC !== 'undefined') OBTAINABLE_MISC[id] = true; } } catch (e) {} });
  var invCount = function (id) { var p = P(); return p ? (p.inv || []).reduce(function (n, it) { return n + (it && it.id === id && !it.lock ? (it.cnt == null ? 1 : Number(it.cnt) || 0) : 0); }, 0) : 0; };
  var take = function (id, n) { var p = P(); for (var i = 0; i < p.inv.length && n > 0; i++) { var it = p.inv[i]; if (!it || it.id !== id || it.lock) continue; var c = it.cnt == null ? 1 : it.cnt, q = Math.min(n, c); it.cnt = c - q; n -= q; } p.inv = p.inv.filter(function (it) { return !it || it.cnt == null || it.cnt > 0; }); };
  var diamondCards = function () {
    var p = P(); if (!p) return [];
    return (p.inv || []).filter(function (it) { var d = it && DB.items[it.id]; return !!(d && d.eff === 'card' && d.cardTier === 5 && !it.lock && (it.cnt == null ? 1 : it.cnt) > 0 && A.diamondOwned(d.cardMob, p)); });
  };
  var diamondCount = function () { return diamondCards().reduce(function (n, it) { return n + (it.cnt == null ? 1 : it.cnt); }, 0); };
  var takeDiamonds = function (n) {
    if (diamondCount() < n) return false;
    diamondCards().forEach(function (it) { var c = it.cnt == null ? 1 : it.cnt, q = Math.min(n, c); it.cnt = c - q; n -= q; });
    var p = P(); p.inv = p.inv.filter(function (it) { return !it || it.cnt == null || it.cnt > 0; });
    return true;
  };
  var allCloth = function () { var p = P(); return !!p && rows().length > 0 && rows().every(function (r) { return A.owned(r.id, p); }); };
  var done = function (msg) { try { if (typeof calcStats === 'function') calcStats(); } catch (e) {} try { renderTabs(true); updateUI(); } catch (e) {} try { saveGame(); } catch (e) {} if (msg) sys(msg); redraw(); return { ok: true, msg: msg }; };
  var fail = function (msg) { sys('<span class="text-amber-300">' + msg + '</span>'); return { ok: false, msg: msg }; };
  var API = {
    craftShard: function () {
      if (!allCloth()) return fail('要先收集到十二件聖衣（封印型態也算）。');
      if (!takeDiamonds(SHARD_COST)) return fail('需要 ' + SHARD_COST + ' 張多餘的怪物鑽石卡（圖鑑已登錄、背包裡、未上鎖）。');
      gainItem(SHARD, 1, true, true);
      return done('<span class="text-yellow-300">十張鑽石卡的光芒凝成了一片聖衣光輝碎片。</span>');
    },
    lightStar: function () {
      var p = P(); if (invCount(SHARD) < SHARD_NEED) return fail('需要 ' + SHARD_NEED + ' 片聖衣光輝碎片。');
      var pool = rows().filter(function (r) { return A.owned(r.id, p) && starsOf(r.id, p) < STAR_MAX; });
      if (!pool.length) return fail('所有聖衣都已經是 ' + STAR_MAX + ' 星了。');
      take(SHARD, SHARD_NEED);
      var r = pool[Math.floor(Math.random() * pool.length)], s = data(p); s.clothStars[r.id] = starsOf(r.id, p) + 1;
      return done('<span class="text-yellow-300 font-bold">' + esc(r.n) + ' 被點亮了：' + s.clothStars[r.id] + ' 星</span><span class="text-amber-200">（穿著時對最終頭目造成的傷害 +' + s.clothStars[r.id] * 10 + '%、受到的傷害 −' + s.clothStars[r.id] * 10 + '%）。</span>');
    },
    craftBless: function () {
      if (!takeDiamonds(BLESS_COST)) return fail('需要 ' + BLESS_COST + ' 張多餘的怪物鑽石卡（圖鑑已登錄、背包裡、未上鎖）。');
      gainItem(BLESS, 1, true, true);
      return done('<span class="text-amber-200">十五張鑽石卡化為女神的祝福：得到雅典娜祝福。</span>');
    },
    bless: function (id) {
      var p = P(), s = data(p); if (!s) return fail('請先進入遊戲。');
      var cp=W.LineageClothProgression;
      if(id&&cp&&!cp.canWear(id,p))return fail('碎裂或待確認的聖衣，請先找星鑄師處理。');
      var dims = rows().filter(function (r) { return dim(r.id, p)&&(!cp||cp.canWear(r.id,p)); }); if (!dims.length) return fail('目前沒有可恢復光輝的聖衣；碎裂聖衣請找星鑄師回收。');
      var w = wornRow(p), r = (id && rowById(id) && dim(id, p)) ? rowById(id) : (w && dim(w.id, p) ? w : dims[0]);
      if (invCount(BLESS) < 1) return fail('需要雅典娜祝福。');
      take(BLESS, 1); Object.assign(s.cloth[r.id],{ uses: 0, dim: false });
      if (w && w.id === r.id) s.clothOn = null;   // 正在穿的那件：下一次檢查會重新算成解除封印的第 1 次
      return done('<span class="text-amber-200 font-bold">雅典娜的祝福降臨，' + esc(r.n) + ' 恢復了光輝（可以再解除封印 ' + USES + ' 次）。</span>');
    }
  };
  if (typeof W.useItem === 'function') {
    var oUse = W.useItem;
    W.useItem = function (uid) {
      var p = P(), it = p && (p.inv || []).find(function (x) { return x && x.uid === uid; }), d = it && DB.items[it.id];
      if (d && d.eff === 'afk_athena_bless') { if (!it.lock) API.bless(); try { if (typeof closeModal === 'function') closeModal(); } catch (e) {} return; }
      return oUse.apply(this, arguments);
    };
  }

  // ── 介面：變身卡合成下方的「聖衣光輝」 ──
  var host = null;
  var panelHtml = function () {
    var p = P(); if (!p) return '';
    var list = rows().map(function (r) {
      var own = A.owned(r.id, p), se = own && origSealed(r.id, p), dm = own && dim(r.id, p), st = starsOf(r.id, p);
      var tag = !own ? '<span style="color:#7a7168">未取得</span>' : se ? '<span style="color:#fca5a5">封印</span>' : dm ? '<span style="color:#94a3b8">失去光輝</span>' : '<span style="color:#fde047">光輝 ' + (USES - usesOf(r.id, p)) + '／' + USES + '</span>';
      return '<div style="display:flex;justify-content:space-between;gap:8px;padding:2px 0;border-bottom:1px solid #33415555"><span>' + esc(r.n) + ' ' + (st ? '<span style="color:#fde047">' + '★'.repeat(st) + '</span>' : '') + '</span>' + tag + '</div>';
    }).join('');
    var dc = diamondCount(), sh = invCount(SHARD), bl = invCount(BLESS), full = allCloth();
    var btn = function (act, label, ok) { return '<button type="button" class="btn" data-cloth-act="' + act + '"' + (ok ? '' : ' disabled') + ' style="margin:2px">' + label + '</button>'; };
    return '<section id="afk-cloth-panel" class="afk-ca-panel"><h3>聖衣光輝</h3>'
      + '<p class="afk-lore">「聖衣的光不會永遠亮著。每一次解開封印，都在消耗它的光輝。」</p>'
      + '<p>解除封印的聖衣只有在四龍副本、最終女神戰、靈魂石訓練所裡變身（以解除封印的樣子）才算一次，其他地方穿上不會消耗；' + USES + ' 次後失去光輝、回到封印型態，用雅典娜祝福恢復。封印型態沒有翅膀，也能變身；冷卻中不能穿聖衣。</p>'
      + '<p>多餘的鑽石卡 ' + dc + ' 張｜聖衣光輝碎片 ' + sh + '｜雅典娜祝福 ' + bl + '</p>'
      + '<div>' + btn('shard', '合成光輝碎片（鑽石卡 ' + SHARD_COST + '）', full && dc >= SHARD_COST) + btn('star', '點亮聖衣（碎片 ' + SHARD_NEED + '）', sh >= SHARD_NEED) + btn('bless', '換雅典娜祝福（鑽石卡 ' + BLESS_COST + '）', dc >= BLESS_COST) + btn('use', '使用雅典娜祝福', bl > 0 && rows().some(function (r) { return dim(r.id, p); })) + '</div>'
      + (full ? '' : '<p style="color:#94a3b8">光輝碎片要先收集到十二件聖衣（封印型態也算）。</p>')
      + '<p style="color:#94a3b8">升星：每星對最終頭目（死亡女神 席琳與冥界的使徒）造成的傷害 +10%、受到的傷害 −10%（穿著那件聖衣時），最多 ' + STAR_MAX + ' 星。</p>'
      + '<div style="font-size:12px;margin-top:4px">' + list + '</div></section>';
  };
  var redraw = function () {
    if (!host || !host.isConnected) return;
    var old = host.querySelector('#afk-cloth-panel'); if (old) old.remove();
    host.insertAdjacentHTML('beforeend', panelHtml());
    host.querySelectorAll('[data-cloth-act]').forEach(function (b) {
      b.onclick = function () { var a = b.dataset.clothAct; if (a === 'shard') API.craftShard(); else if (a === 'star') API.lightStar(); else if (a === 'bless') API.craftBless(); else if (a === 'use') API.bless(); };
    });
  };
  var oRender = A.renderSynth;
  A.renderSynth = function (div) {
    var r = oRender.apply(this, arguments);
    try { var unlocked = P() && rows().some(function (x) { return A.owned(x.id, P()); }); if (div && unlocked) { host = div; redraw(); } } catch (e) {}
    return r;
  };
  W.__afkSaintCloth = Object.assign(API, { dim: dim, usesOf: usesOf, starsOf: starsOf, allCloth: allCloth, diamondCount: diamondCount, checkWear: checkWear, rows: rows, USES: USES, ITEMS: { shard: SHARD, bless: BLESS } });
})();

}catch(e){try{console.error("[pack] afk-saint-cloth.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-magefix.js */
/* ============================================================================
 * afk-magefix.js — 法師修補：體力回復術（玩家 2026-10-31 00:47；外掛開關 magefix，預設開）
 *
 *   體力回復術（sk_regen，全隊瞬間治癒）：
 *     ‧智力加成不封頂：原本 INT 80 以上的治癒骰數加成停在 +21（INT 每 5 點 +1 到 80 為止），現在照同一個斜率一路往上算。
 *     ‧另外每個受治療的成員再回復「目前 HP 的 5%」。
 *   溢出的部分照原本規則變成護盾（afk-rebirth-rules，上限最大 HP 40%）。經典模式不變。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'magefix', name: '法師修補（體力回復術）', group: '遊戲玩法', seal: true,
    desc: '體力回復術：智力的治癒加成不封頂，另外每個受治療的成員再回復目前 HP 的 5%' });
  var on = function () { try { return (!T || T.enabled('magefix')) && !!(player && player.cls && !player.classicMode); } catch (e) { return false; } };
  var capBonus = function (int) { return 10 + Math.floor((int - 25) / 5); };   // 核心：INT 26 以上＝10＋(INT−25)/5，最多 21
  if (typeof W.rollHealingSpell === 'function') {
    var oRoll = W.rollHealingSpell;
    W.rollHealingSpell = function (sk, dStats, caster, target) {
      var r = oRoll.apply(this, arguments);
      try {
        if (!on() || !sk || sk !== (DB.skills && DB.skills.sk_regen) || !(r > 0)) return r;
        var c = sk.classicHeal, int = Math.max(0, Math.floor(Number(dStats && dStats.int) || 0));
        if (c && int > 80) {
          var base = Math.floor(Number(c.baseDice) || 0), capped = base + 21, full = base + capBonus(int);
          if (full > capped) r = Math.floor(r * full / capped);   // 骰數照比例放大（期望值相同）
        }
        var cur = 0;
        try { cur = typeof healingSpellTargetHp === 'function' ? healingSpellTargetHp(target) : (target === player ? player.hp : (target && (target.curHp != null ? target.curHp : target.hp)) || 0); } catch (e) {}
        var fw = 1; try { if (typeof foulWaterHealMult === 'function') fw = foulWaterHealMult(target); } catch (e) {}   // 汙濁之水照樣減半
        r += Math.floor(Math.max(0, cur) * 0.05 * fw);
      } catch (e) {}
      return r;
    };
    try { rollHealingSpell = W.rollHealingSpell; } catch (e) {}
  }
  W.__afkMageFix = { capBonus: capBonus };
})();

}catch(e){try{console.error("[pack] afk-magefix.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-rebirth-rules.js */
/* ==========================================================================
 * afk-rebirth-rules.js — 轉生後的規則補充與聖衣、魔法武器（玩家 2026-10-24 指定）
 *
 * 轉生後（各角色自己）
 *   ‧傷害型法術的消耗：(技能基礎 MP ＋ SP 超過 50 時再 +50) × 3（玩家 2026-10-24 從 ×5 改 ×3）。例：80 MP → (80+50)×3＝390；
 *     補助、增益、給敵人上狀態的魔法照原價
 *   ‧INT 提供的 SP 不再封頂 33：至少 (INT＋35)÷3（INT 200 → 78）
 *   ‧HP 自然恢復改為每 3 秒一次
 *   ‧治療溢出 → 護盾（上限＝最大 HP 40%；2026-10-31 前 20%），先擋傷害，能防暴斃
 * 敗者榮光（隊長轉生後，全隊光環）
 *   ‧所有武器都有擦傷：本來沒命中的一般攻擊改成擦傷，傷害 50%
 *   ‧屬性抗性滿（免疫）時，原本轉成物理的那份傷害減半，而且這一半改成回復 HP（＝不受傷，反而回血）
 * 聖衣變身：造成的傷害 50% 轉成全隊回復（每 3 秒一次）
 * 魔法武器：發動時 20% 機率傷害加倍
 * 騎士・百般武藝
 *   ‧對每個敵人的第一擊，武器骰改用最大值 ×10 計算（跟神話變身的首擊加成各算各的）
 *   ‧穿雙子座聖衣：改成對每個敵人的前五擊傷害 ×30
 *   ‧穿金牛座聖衣：AC −100、魔防 +100、五屬性抗性 +100、傷害減免 +10
 * 須排在 afk-arts、afk-card-combat、afk-resist、afk-rebirth 之後。
 * ========================================================================== */
(function () {
  'use strict';
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var tk = function () { return (typeof state !== 'undefined' && state) ? (state.ticks || 0) : 0; };
  var reborn = function (p) { return !!(p && p.rebirth > 0); };
  var isLeader = function (e) { return e === P() && !(typeof _recomputingAlly !== 'undefined' && _recomputingAlly); };
  var hpOf = function (e) { return isLeader(e) ? e.hp : (e.curHp != null ? e.curHp : e.hp); };
  var setHp = function (e, v) { if (isLeader(e)) e.hp = v; else if (e.curHp != null) e.curHp = v; else e.hp = v; };
  var alive = function (e) { return !!e && !e._downed && !(isLeader(e) && e.dead) && (hpOf(e) || 0) > 0; };
  var party = function () { var p = P(); if (!p) return []; return [p].concat(GiranPartyView.combatAllies(p).filter(function (a) { return a && !a._downed && (a.curHp || 0) > 0; })); };
  var zodiacOf = function (e) { var f = e && e.poly; if (!f || f.cardAscensionTier !== 'samsara' || !(e.buffs && e.buffs.poly > 0)) return null; var m = /^(..座)/.exec(f.n || ''); return m ? m[1] : null; };
  var gloryOn = function () { return reborn(P()); };
  var RES5 = ['resFire', 'resWater', 'resWind', 'resEarth', 'resNone'];
  var ELE_KEY = { fire: 'resFire', water: 'resWater', wind: 'resWind', earth: 'resEarth' };

  // ── 護盾 ──
  var shieldCap = function (e) { return Math.floor((Number(e.mhp) || 0) * 0.4); };   // 溢補護盾上限：最大 HP 40%（玩家 2026-10-31 00:47；原本 20%）
  var addShield = function (e, over) {
    if (!e || !(over > 0)) return;   // 11-18（Ping）：所有角色的治療都可以溢補（原本限轉生）
    try { if (typeof window.__afkShieldMult === 'function') over = over * (Number(window.__afkShieldMult(e)) || 1); } catch (x) {}   // 標籤卡「溢補護盾量 +%」
    e._afkShield = Math.min(shieldCap(e), (Number(e._afkShield) || 0) + Math.floor(over));
  };
  var healWithShield = function (e, v) {   // 回血；溢出的部分變護盾
    if (!e || !(v > 0) || !alive(e)) return;
    var h = hpOf(e) || 0, mx = Number(e.mhp) || h, nv = h + Math.floor(v);
    if (nv > mx) { addShield(e, nv - mx); nv = mx; }
    setHp(e, nv);
  };
  var anyShield = function () { return party().some(function (e) { return (e._afkShield || 0) > 0; }); };
  // 治療魔法：先記下目標溢出量
  if (typeof window.rollHealingSpell === 'function') {
    var oRHS = window.rollHealingSpell;
    window.rollHealingSpell = function (sk, dStats, caster, target) {
      var v = oRHS.apply(this, arguments);
      try { if (target && v > 0) { var h = hpOf(target) || 0, mx = Number(target.mhp) || h; if (h + v > mx) addShield(target, h + v - mx); } } catch (e) {}
      return v;
    };
  }
  // 藥水
  if (typeof window.potionHealBase === 'function') {
    var oPHB = window.potionHealBase;
    window.potionHealBase = function (d, owner) {
      var v = oPHB.apply(this, arguments);
      try { if (owner && v > 0) { var h = hpOf(owner) || 0, mx = Number(owner.mhp) || h; if (h + v > mx) addShield(owner, h + v - mx); } } catch (e) {}
      return v;
    };
  }

  // 11-18（Ping）：其他治療（全體治癒的持續回復、隊伍補血等走 _supHeal 的）也溢補
  if (typeof window._supHeal === 'function' && !window._supHeal.__afkOH) {
    var oSup = window._supHeal;
    var fSup = function (m, amt) {
      try { if (m && amt > 0) { var h = hpOf(m) || 0, mx = Number(m.mhp) || h; if (h + amt > mx) addShield(m, h + amt - mx); } } catch (e) {}
      return oSup.apply(this, arguments);
    };
    fSup.__afkOH = true; window._supHeal = fSup; try { (0, eval)('_supHeal = window._supHeal'); } catch (e) {}
  }
  // 11-18（Ping）：溢補護盾顯示在血條上（跟怪物護盾一樣：藍條＋剩餘量）
  var shCss = function () {
    if (document.getElementById('afk-psh-css')) return;
    var st = document.createElement('style'); st.id = 'afk-psh-css';
    st.textContent = '.afk-psh{position:absolute;left:0;bottom:0;height:3px;background:#60a5fa;box-shadow:0 0 4px #60a5fa;pointer-events:none;z-index:3}';
    document.head.appendChild(st);
  };
  var fmtK = function (n) { n = Math.ceil(n); return n >= 1e8 ? (Math.round(n / 1e7) / 10) + '億' : n >= 1e4 ? (Math.round(n / 1e3) / 10) + '萬' : n.toLocaleString(); };
  // 藍線畫在 HP 條底部；數字接在 HP 文字後面（「13529/13529 🛡5,411」），不蓋住原本的字
  var paintOne = function (barId, e) {
    var fill = document.getElementById(barId); if (!fill || !fill.parentNode) return;
    var box = fill.parentNode, sh = Math.max(0, Number(e && e._afkShield) || 0);
    var bar = box._afkPsh && box._afkPsh.parentNode === box ? box._afkPsh : null;   // 11-19 效能：不再每次 querySelector／getComputedStyle（原本佔戰鬥 tick 約 10%）
    if (!(sh > 0)) { if (bar) { bar.remove(); box._afkPsh = null; box._afkPshW = null; } return; }
    if (!box._afkPshPos) { box._afkPshPos = 1; if (getComputedStyle(box).position === 'static') box.style.position = 'relative'; }
    if (!bar) { bar = document.createElement('div'); bar.className = 'afk-psh'; box.appendChild(bar); box._afkPsh = bar; box._afkPshW = null; }
    var w = Math.round(Math.min(100, sh / Math.max(1, Number(e.mhp) || 1) * 100) * 10) / 10;
    if (box._afkPshW !== w) { box._afkPshW = w; bar.style.width = w + '%'; }
    var tt = Math.ceil(sh); if (box._afkPshT !== tt) { box._afkPshT = tt; box.title = '溢補護盾 ' + tt.toLocaleString() + '（受傷時先扣護盾，最多最大 HP 的 40%）'; }
  };
  var tagTxt = function (id, e) {
    var t = document.getElementById(id); if (!t) return;
    var sh = Math.max(0, Number(e && e._afkShield) || 0), base = String(t.textContent || '').replace(/\s*🛡.*$/, '');
    var want = sh > 0 ? base + ' 🛡' + fmtK(sh) : base;
    if (t.textContent !== want) t.textContent = want;
  };
  var lastPaint = 0;
  var paintAll = function () {
    var p = P(); if (!p) return; shCss();
    var nowMs = Date.now(); if (nowMs - lastPaint < 250) return; lastPaint = nowMs;   // 11-19 效能：護盾條最多每 0.25 秒畫一次（隊伍面板每刻重建時原本每次都重算樣式）
    paintOne('bar-hp', p); paintOne('mv-hp-fill', p); tagTxt('txt-hp', p); tagTxt('mv-hp-txt', p);
    if (window.GiranPanels?.nativeSquadHidden()) return;
    (p.allies || []).forEach(function (a) { if (a && a._slot != null) { paintOne('squad-hp-' + a._slot, a); tagTxt('squad-hp-txt-' + a._slot, a); } });
  };
  ['_updateUIImpl', 'renderSquadPanel'].forEach(function (nm) {
    var o = window[nm]; if (typeof o !== 'function' || o.__afkOH) return;
    var f = function () { var r = o.apply(this, arguments); try { paintAll(); } catch (e) {} return r; };
    f.__afkOH = true; window[nm] = f; try { (0, eval)(nm + ' = window.' + nm); } catch (e) {}
  });
  setInterval(function () { try { paintAll(); } catch (e) {} }, 500);

  // 11-18（Ping 11:07）：直接扣 HP 的效果要先扣護盾時用這個（一般怪死亡的爆炸、死亡的代價）；王的死亡效果是真實傷害，不經過這裡、護盾無效
  window.__afkShieldEat = function (e, dmg) {
    try { var sh = e ? Number(e._afkShield) || 0 : 0; if (sh > 0 && dmg > 0) { var a = Math.min(Math.floor(sh), Math.floor(dmg)); e._afkShield = sh - a; return dmg - a; } } catch (x) {}
    return dmg;
  };
  // 11-18（Ping）：有護盾要先扣護盾——包在所有受傷外掛的最外層（頁面載入完才包），你和傭兵都一樣
  var absorbLast = function () {
    var o = window.__afkTaken; if (typeof o !== 'function' || o.__afkShieldLast) return;
    var f = function (ent, dmg, mob, kind) {
      var v = o.apply(this, arguments);
      try {
        var sh = ent ? Number(ent._afkShield) || 0 : 0;
        if (sh > 0 && v > 0) { var a = Math.min(Math.floor(sh), Math.floor(v)); ent._afkShield = sh - a; v = v - a; }
      } catch (e) {}
      return v;
    };
    f.__afkShieldLast = true; window.__afkTaken = f;
  };
  try { window.addEventListener('load', function () { setTimeout(absorbLast, 0); setTimeout(absorbLast, 3000); }); } catch (e) {}
  setInterval(function () { var o = window.__afkTaken; if (typeof o === 'function' && !o.__afkShieldLast) absorbLast(); }, 5000);   // 之後有外掛再包一層時，重新包到最外面

  // ── 受到傷害：護盾吸收、敗者榮光的免疫轉回血 ──
  var depth = 0, pend = false;
  var snapParty = function () { return party().map(function (e) { return [e, hpOf(e) || 0]; }); };
  // 敗者榮光×滿抗：原本「物理 P 減半再改回血」＝補回損失的 1.5 倍（淨 +0.5P）。
  //   2026-11-04 滿抗改成「受 50%、回 10%」（afk-resist CONV）：損失＝P×(0.5−0.1)，受到的 0.5P 改回血＋原本的 0.1P → 補回損失的 1＋0.6/0.4＝2.5 倍（淨 +0.6P）
  var gloryX = function () { var F = window.__afkResFull, c = F && F.CONV; if (!c || !(F.on && F.on()) || !(c.take > c.heal)) return 1.5; return 1 + (c.take + c.heal) / (c.take - c.heal); };
  var resOf = function (e, ele) { var k = ELE_KEY[ele]; return k && e.d ? Number(e.d[k]) || 0 : 0; };
  var settle = function (snap, mob) {
    var glory = gloryOn(), ele = mob && mob.e && mob.e !== 'none' ? mob.e : null;
    snap.forEach(function (row) {
      var e = row[0], lost = row[1] - (hpOf(e) || 0); if (!(lost > 0)) return;
      var back = 0;
      if (glory && ele && resOf(e, ele) >= 1000) back = Math.floor(lost * gloryX());     // 轉成物理後受到的那份改成回血
      else { var sh = Number(e._afkShield) || 0; if (sh > 0) { var use = Math.min(sh, lost); e._afkShield = sh - use; back = use; } }
      if (!(back > 0)) return;
      var nv = Math.min(Number(e.mhp) || Infinity, (hpOf(e) || 0) + back);
      setHp(e, nv);
      if (!isLeader(e) && nv > 0 && e._downed) { e._downed = false; e._reviveCd = 0; }
    });
    var p = P();
    if (pend) { pend = false; if (p && p.hp <= 0 && !p.dead) window.killPlayer(); }
  };
  var needed = function () { return gloryOn() || anyShield(); };
  var wrapTaken = function (name) {
    var o = window[name]; if (typeof o !== 'function') return;
    window[name] = function (mob) {
      if (depth > 0 || !P() || !needed()) return o.apply(this, arguments);
      var snap = snapParty(), r; depth++; pend = false;
      try { r = o.apply(this, arguments); }
      finally { depth--; try { settle(snap, mob); } catch (e) { if (pend) { pend = false; window.killPlayer(); } } }
      return r;
    };
  };
  ['enemyPhysicalAttack', 'enemyAttackAlly', 'applyMobMagic', 'applyMobMagicToAlly', 'reflectWallOnDamage'].forEach(wrapTaken);
  if (typeof window.killPlayer === 'function') {
    var oKill = window.killPlayer;
    window.killPlayer = function () {
      try { var p = P(); if (p && !p.dead && depth > 0 && needed()) { pend = true; return; } } catch (e) {}
      return oKill.apply(this, arguments);
    };
  }

  // ── 血壁空間反彈：傷害減半，一次最多最大 HP 30% ──
  var REFLECT_CAP = 0.3;
  if (typeof window.reflectWallOnDamage === 'function') {
    var oRW = window.reflectWallOnDamage;
    window.reflectWallOnDamage = function (mob, dmg) {
      var a = Array.prototype.slice.call(arguments);
      try { var w = mob && mob._reflectWall; if (w && !w.block && tk() <= (w.until || 0) && dmg > 0) a[1] = Math.max(1, Math.floor(dmg * 0.5)); } catch (e) {}
      // 11-02 02:56（玩家：死亡騎士的血壁空間會讓裝備好的角色暴斃）：一次反彈最多受害者最大 HP 的 30%（經典模式不變）
      try {
        var who = a[3] || (typeof player !== 'undefined' ? player : null), mh = who && Number(who.mhp);
        var w2 = mob && mob._reflectWall;
        if (w2 && !w2.block && mh > 0 && a[1] > 0 && !(typeof player !== 'undefined' && player && player.classicMode)) a[1] = Math.max(1, Math.min(a[1], Math.floor(mh * REFLECT_CAP)));
      } catch (e) {}
      return oRW.apply(this, a);
    };
  }

  // ── 敗者榮光：沒命中改擦傷 ──
  if (typeof window.getPhysicalDmg === 'function') {
    var oPD = window.getPhysicalDmg;
    window.getPhysicalDmg = function () {
      var res = oPD.apply(this, arguments);
      try {
        if (res && !res.hit && gloryOn() && !arguments[10]) {
          var a = Array.prototype.slice.call(arguments); a[9] = true; res = oPD.apply(this, a);
        }
      } catch (e) {}
      return res;
    };
  }
  if (typeof window.allyStrikeRoll === 'function') {
    var oASR = window.allyStrikeRoll;
    window.allyStrikeRoll = function (ally, t, opts) {
      var res = oASR.apply(this, arguments);
      try {
        if (res && !res.hit && gloryOn()) {
          var r2 = oASR.call(this, ally, t, Object.assign({}, opts || {}, { forceHit: true, noHeavy: true }));
          if (r2 && r2.hit) { r2.dmg = Math.max(1, Math.floor(r2.dmg * 0.5)); r2.crit = false; r2.graze = true; res = r2; }
        }
      } catch (e) {}
      return res;
    };
  }

  // 傷害型法術：把技能表的 MP 換成帶標記的數字（算術照常），讓 getMpCost 認得出來；補助、減益魔法不帶標記
  var isDmgSpell = function (sk) { return !!(sk && sk.type === 'atk' && sk.dmgType === 'magic' && (sk.dmgDice || sk.multiDmg || sk.dmg || sk.valDice || sk.fixedDmg || sk.dmgPct)); };
  try { Object.keys(DB.skills).forEach(function (k) { var sk = DB.skills[k]; if (isDmgSpell(sk) && Number(sk.mp) > 0 && !(sk.mp && sk.mp._afkDmg)) { var o = Object(Number(sk.mp)); o._afkDmg = true; sk.mp = o; } }); } catch (e) {}
  // ── 轉生面板：魔法消耗、SP、回血間隔；金牛座聖衣的騎士 ──
  if (typeof window.recomputeStats === 'function') {
    var oRe = window.recomputeStats;
    window.recomputeStats = function () {
      var r = oRe.apply(this, arguments);
      try {
        var p = P(); if (!p || !p.d || !reborn(p)) return r;
        var d = p.d;
        var floorSp = Math.floor(((Number(d.int) || 0) + 35) / 3);
        if ((Number(d.intSp) || 0) < floorSp) d.intSp = floorSp;
        var og = d.getMpCost;
        if (typeof og === 'function' && !og._afkReborn) {
          var w = function (mp, tier) {
            var b = Number(mp) || 0; if (!(b > 0) || !(mp && mp._afkDmg)) return og.apply(this, arguments);   // 只有傷害型法術才算
            var sp = (Number(d.intSp) || 0) + (Number(d.itemSp) || 0);
            return Math.round(og.call(this, b + (sp > 50 ? 50 : 0), tier) * 3);
          };
          w._afkReborn = true; d.getMpCost = w;
        }
        d.hpRegenFaster = Math.max(Number(d.hpRegenFaster) || 0, 13);   // 16 秒 − 13 秒＝每 3 秒
        if (p.cls === 'knight' && p.rebirthArt === 'w_arms' && zodiacOf(p) === '金牛座') {
          d.ac = (Number(d.ac) || 0) - 100; d.mr = (Number(d.mr) || 0) + 100; d.dr = (Number(d.dr) || 0) + 10;
          RES5.forEach(function (k) { d[k] = (Number(d[k]) || 0) + 100; });
        }
      } catch (e) {}
      return r;
    };
  }

  // ── 造成傷害（變身卡結算口）：百般武藝首擊、魔法武器加倍、聖衣補血、敵對血盟的爆發量 ──
  var wpnDouble = false;
  if (typeof window.weaponSpellProc === 'function') {
    var oWSP = window.weaponSpellProc;
    window.weaponSpellProc = function () {
      var prev = wpnDouble; wpnDouble = Math.random() < 0.2;
      try { return oWSP.apply(this, arguments); } finally { wpnDouble = prev; }
    };
  }
  var firsts = typeof WeakMap === 'function' ? new WeakMap() : null;
  var hitCount = function (actor, target) {
    if (!firsts || !actor || !target || typeof target !== 'object') return 99;
    var m = firsts.get(actor); if (!m) { m = new WeakMap(); firsts.set(actor, m); }
    var c = m.get(target) || 0; m.set(target, c + 1); return c;
  };
  var diceMax = function (e) { var it = e && e.eq && e.eq.wpn, d = it && DB.items[it.id]; return d ? Math.max(Number(d.dmgS) || 0, Number(d.dmgL) || 0) : 0; };
  var cardExtra = 0;   // 這一擊裡「變身卡系統」多加的傷害（敵對血盟換算強度時扣掉）
  var C = window.AFK_CARD_COMBAT;
  if (C && typeof C.damage === 'function') {
    var oD = C.damage;
    C.damage = function (actor, target, amount, opt) {
      opt = opt || {};
      try {
        if (amount > 0 && actor && target && !opt.dotCapped && !opt.inherited) {
          if (actor.cls === 'knight' && reborn(actor) && actor.rebirthArt === 'w_arms') {
            var c = hitCount(actor, target);
            if (zodiacOf(actor) === '雙子座') { if (c < 5) amount = amount * 30; }
            else if (c === 0) { var mx = diceMax(actor); if (mx > 0) amount = amount + mx * 10 - Math.ceil(mx / 2); }
          }
          if (wpnDouble && actor === P()) amount = amount * 2;
        }
      } catch (e) {}
      var r = oD.call(this, actor, target, amount, opt);
      try {
        if (actor === P() && r > amount) cardExtra += r - amount;
        if (r > 0 && actor && zodiacOf(actor) && tk() >= (actor._afkClothHealAt || 0)) {
          actor._afkClothHealAt = tk() + 30;
          var v = Math.floor(r * 0.5);
          party().forEach(function (e) { healWithShield(e, v); });
        }
      } catch (e) {}
      return r;
    };
  }
  window.__afkCardExtra = { take: function () { var v = cardExtra; cardExtra = 0; return v; }, reset: function () { cardExtra = 0; } };

  // ── 妖精・污濁之水（玩家 2026-10-24）：中了污濁之水的頭目，同時染上全部魔法系負面狀態 ──
  //   緩速術、木乃伊的詛咒（石化）、壞物術、疾病術、弱化術、闇盲咒術、魔法消除、魔法封印；持續時間照各自的法術
  var FOUL = [['slow', 'sk_slow'], ['stone', 'sk_mummy_curse'], ['broken', 'sk_break'], ['disease', 'sk_disease'], ['weaken', 'sk_weaken'], ['blind', 'sk_dark_blind'], ['mrhalf', 'sk_elf_magicerase'], ['vacuum', 'sk_seal']];
  var foulSnap = function () { var ms = (typeof mapState !== 'undefined' && mapState.mobs) || []; return ms.map(function (m) { return m && m.st ? (m.st.muddywater || 0) : 0; }); };
  var foulApply = function (before) {
    var ms = (typeof mapState !== 'undefined' && mapState.mobs) || [], base = (DB.skills.sk_elf_muddywater && DB.skills.sk_elf_muddywater.status && DB.skills.sk_elf_muddywater.status.dur) || 32;
    ms.forEach(function (m, i) {
      if (!m || !m.st || m._dead || !((m.st.muddywater || 0) > (before[i] || 0))) return;
      // 玩家 2026-10-26：附帶的八種負面狀態與污濁之水同樣持續（15 秒）
      FOUL.forEach(function (x) {
        var sk = DB.skills[x[1]], st = sk && sk.status; if (!st) return;
        var v = m.st.muddywater; if ((m.st[x[0]] || 0) < v) m.st[x[0]] = v;
        if (x[0] === 'blind' && st.hit) m.st.blindVal = Math.max(m.st.blindVal || 0, st.hit);
      });
      try { if (typeof logCombat === 'function' && !(typeof state !== 'undefined' && state.ff)) logCombat('<span class="font-bold" style="color:#7dd3fc;">【污濁之水】</span>濁流滲進 ' + m.n + ' 的每一道傷口——緩速、石化、損壞、疾病、弱化、目盲、魔抗減半、魔法封印一併纏上。', 'magic'); } catch (e) {}
    });
  };
  ['castSkill', 'allyCastMagic'].forEach(function (fn) {
    var o = window[fn]; if (typeof o !== 'function') return;
    window[fn] = function () {
      var skId = fn === 'castSkill' ? arguments[0] : (arguments[1] && (arguments[1].id || arguments[1]));
      var isFoul = skId === 'sk_elf_muddywater' || (arguments[1] && arguments[1] === DB.skills.sk_elf_muddywater);
      if (!isFoul) return o.apply(this, arguments);
      var b = foulSnap(), r = o.apply(this, arguments);
      try { foulApply(b); } catch (e) {}
      return r;
    };
  });

  window.__afkRebirthRules = { addShield: addShield, healWithShield: healWithShield, gloryOn: gloryOn, zodiacOf: zodiacOf, shieldCap: shieldCap, foulApply: foulApply, FOUL: FOUL };
  console.log('[AFK-rebirth-rules] 已啟用：轉生魔法消耗與 SP、溢補護盾、敗者榮光、聖衣補血、魔法武器加倍、萬兵之道首擊');
})();

}catch(e){try{console.error("[pack] afk-rebirth-rules.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-debuff-rules.js */
/* ============================================================================
 * afk-debuff-rules.js — 負面效果規則統一＋妖精「污濁之水」改版（玩家 2026-10-26 指定）
 *
 * 1. 所有負面效果都計算抗性：原本標了 force（跳過魔抗命中判定）的異常，也要先過「魔法命中 vs 魔防」判定，
 *    沒過就是「抵抗了」。固定機率型（pct）的照樣先擲機率，擲中後再判定抵抗。
 * 2. 頭目也會中：取消頭目對冰凍、暈眩、石化、沉睡、麻痺、束縛的免疫（BOSS_IMMUNE 清空），任何難度都一樣。
 *    鈍擊暈眩（afk-stun）也計算抗性，但頭目仍保留 50% 完全免疫（玩家 2026-10-26 二）。
 *    其他直接寫入怪物狀態的來源（武器毒、黑妖附加劇毒、月光碎裂、固定機率狀態技、寒流冰凍、寵物冰凍、召喚中毒、
 *    遺物系統的狀態與中毒）由核心補丁 48 與 afk-relic-runtime／afk-relicfx 一起改成計算抵抗。
 * 3. 污濁之水：
 *    ‧對畫面中全體敵人施放（不再限頭目），持續 15 秒；附帶的八種魔法系負面狀態（afk-rebirth-rules）也是 15 秒
 *    ‧每個目標各自判定抵抗
 *    ‧冷卻 30 秒（從施放成功起算），冷卻中不能再放；屬於攻擊技能——設成自動攻擊技能時，
 *      冷卻中會改放「三重矢」（沒學三重矢或沒拿弓就這一輪不放）
 * 4. 頭目的汙濁之水（玩家 2026-10-28）：頭目級怪物也會對玩家與傭兵施放汙濁之水（受到的治癒減半）。
 *    ‧頭目一般攻擊命中後 25% 機率施放，同一隻頭目 30 秒最多一次；必中
 *    ‧不會自己消失：要靠隊友（或自己）的魔法相消術解除；畫面上沒有存活的頭目時（打倒、離開）自動散去
 *    ‧經典模式不施放
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  // 玩家 2026-10-28：兩項改成外掛開關（預設開）
  if (T && T.register) {
    T.register({ id: 'debuffresist', name: '負面效果一律計算抵抗、頭目不免疫', desc: '所有對怪物的負面效果都先過「魔法命中 vs 魔防」判定；頭目也會被冰凍、暈眩、石化、沉睡、麻痺、束縛。關掉照原版（部分效果必中、頭目免疫）', group: '遊戲玩法' });
    T.register({ id: 'bossfoul', name: '頭目施放汙濁之水', desc: '頭目一般攻擊命中後 25% 對被打的人施放汙濁之水（治癒減半），要用魔法相消術解除，沒有存活頭目時散去', group: '遊戲玩法' });
  }
  var resistOn = !T || T.enabled('debuffresist'), foulOn = !T || T.enabled('bossfoul');
  W.__afkDebuffAllOff = !resistOn;   // 核心補丁 48／63：直接寫入狀態的來源看這個旗標
  var FOUL = 'sk_elf_muddywater', TRIPLE = 'sk_elf_triple', DUR = 15, CD = 300;   // CD 單位 tick（0.1 秒）
  var S = function () { return (typeof state !== 'undefined' && state) ? state : {}; };
  var now = function () { return Number(S().ticks) || 0; };

  // ── 三重矢：在席琳夢域鏡（原席琳夢域鏡）中一次射出 10 箭，其他地方維持 3 箭；每箭各自判定命中與爆擊，仍只消耗 1 支箭（玩家 2026-10-27）──
  try {
    if (DB.skills[TRIPLE]) Object.defineProperty(DB.skills[TRIPLE], 'hits', { configurable: true, enumerable: true,
      get: function () { try { return (W.__afkDreamHell && W.__afkDreamHell.on()) ? 10 : 3; } catch (e) { return 3; } }, set: function () {} });
  } catch (e) {}

  // ── 傭兵會魔法相消術就自動施放（玩家 2026-10-28）：不必等來源角色勾「自動施放」；隊伍面板對這名傭兵明確關掉才不放 ──
  if (typeof W._mercAutoOn === 'function') {
    var oMAO = W._mercAutoOn;
    W._mercAutoOn = function (ally, sid) {
      if (sid === 'sk_cancel' && ally && !(ally._autoBuff && Object.prototype.hasOwnProperty.call(ally._autoBuff, sid) && !ally._autoBuff[sid])) return true;
      return oMAO.apply(this, arguments);
    };
  }

  // ── 2. 頭目不再免疫 ──
  try { if (resistOn && typeof BOSS_IMMUNE !== 'undefined' && Array.isArray(BOSS_IMMUNE)) BOSS_IMMUNE.length = 0; } catch (e) {}

  // ── 1. force 也要過抵抗判定 ──
  if (resistOn && typeof W.applyMobStatus === 'function') {
    var oApply = W.applyMobStatus;
    W.applyMobStatus = function (m, st, skillName) {
      if (m && st && st.force && typeof abnormalMagicHit === 'function') {
        if (st.pct != null && Math.random() * 100 >= st.pct) return;
        if (!abnormalMagicHit(m, undefined, st.hitOff)) {
          try { if (!S().ff) logCombat('<span class="' + getMobColor(m.lv) + '">' + m.n + '</span> 抵抗了' + (skillName || '異常狀態') + '。', 'miss'); } catch (e) {}
          return;
        }
        var st2 = {}; for (var k in st) st2[k] = st[k]; delete st2.pct;
        arguments[1] = st2;
      }
      return oApply.apply(this, arguments);
    };
  }
  // 抵抗判定（給外掛用）：actor 是傭兵時用傭兵自己的魔法命中
  W.__afkDebuffResist = function (m, actor) {
    if (!resistOn) return true;
    try {
      if (actor && typeof player !== 'undefined' && actor !== player && typeof allyAbnormalMagicHit === 'function' && actor._allyName) return allyAbnormalMagicHit(actor, m);
      return typeof abnormalMagicHit !== 'function' || abnormalMagicHit(m);
    } catch (e) { return true; }
  };

  // ── 3. 污濁之水 ──
  var sk = DB && DB.skills && DB.skills[FOUL];
  if (sk) {
    delete sk.bossOnly; sk.target = 'all';
    sk.status = { kind: 'muddywater', dur: DUR };
    sk.desc = '對畫面中全體敵人施放（各自判定抵抗），持續 15 秒：頭目 HP 自然恢復減半，並同時染上緩速、石化、損壞、疾病、弱化、目盲、魔抗減半、魔法封印；冷卻 30 秒，冷卻中自動攻擊改放三重矢';
  }
  var cdLeft = function (a) {
    var u = Number(a && a._afkFoulCdUntil) || 0, t = now();
    if (u - t > CD) { a._afkFoulCdUntil = 0; return 0; }   // 讀檔後 tick 重算，避免卡住
    return Math.max(0, u - t);
  };
  // 汙濁之水打破物理免疫（玩家 2026-10-30 03:05）：施放成功時，畫面上帶「物理免疫」的敵人（夢域地獄小怪出生 10 秒、巨大骷髏「恐怖的面貌」選到近／遠距離）全部解除
  var PHYS = { phys: 1, melee: 1, ranged: 1 };
  var breakPhys = function (who) {
    var n = 0, t = (typeof state !== 'undefined' && state) ? state.ticks : 0;
    try {
      (mapState.mobs || []).forEach(function (m) {
        var w = m && !m._dead && m.curHp > 0 && m._reflectWall;
        if (w && w.block && PHYS[w.kind] && t <= (w.until || 0)) { m._reflectWall = null; n++; }
      });
      if (n && typeof logCombat === 'function') logCombat('<span class="text-sky-300 font-bold">【污濁之水】</span>' + (who || '你') + '的污濁之水沖散了 ' + n + ' 隻敵人的物理免疫。', 'magic');
      if (n && typeof renderMobs === 'function') renderMobs();
    } catch (e) {}
    return n;
  };
  W.__afkFoulBreak = breakPhys;
  // 汙濁之水「放下去就破除物理免疫」，負面狀態照公式（抵抗）判定：全場敵人都已經帶著汙濁之水時，核心會略過不放（不扣魔）；
  //   這時畫面上若還有物理免疫的敵人，照樣施放：扣魔、進冷卻、沖散免疫（負面狀態已經在身上，不重複上）
  var physWalls = function () { var t = (typeof state !== 'undefined' && state) ? state.ticks : 0, n = 0; try { (mapState.mobs || []).forEach(function (m) { var w = m && !m._dead && m.curHp > 0 && m._reflectWall; if (w && w.block && PHYS[w.kind] && t <= (w.until || 0)) n++; }); } catch (e) {} return n; };
  var allFoul = function () { var live = (mapState.mobs || []).filter(function (m) { return m && !m._dead && m.curHp > 0; }); return live.length > 0 && live.every(function (m) { return m.st && (m.st.muddywater || 0) > 0; }); };
  var forceBreak = function (who, isPlayer) {
    try {
      if (!physWalls() || !allFoul()) return false;
      if (who.dead || who._downed || (who.curHp != null && !isPlayer && !(who.curHp > 0))) return false;
      var stt = who.statuses || {}; if ((stt.silence || 0) > 0 || (stt.magicseal || 0) > 0 || (stt.stun || 0) > 0 || (stt.freeze || 0) > 0 || (stt.stone || 0) > 0 || (stt.sleep || 0) > 0 || (stt.paralyze || 0) > 0) return false;
      if (isPlayer && (who.skills || []).indexOf(FOUL) < 0) return false;
      var sk = DB.skills[FOUL], cost = Number(sk && sk.mp) || 0;
      if (isPlayer && who.d && typeof who.d.getMpCost === 'function') cost = who.d.getMpCost(sk.mp, sk.tier);
      if ((who.mp || 0) < cost) return false;
      who.mp -= cost;
      return true;
    } catch (e) { return false; }
  };
  try { if (sk && sk.desc && sk.desc.indexOf('物理免疫') < 0) sk.desc += '施放時沖散畫面上敵人的物理免疫。'; } catch (e) {}
  W.__afkFoulCd = function (a) { return cdLeft(a || (typeof player !== 'undefined' ? player : null)); };
  if (typeof W.castSkill === 'function') {
    var oCast = W.castSkill;
    W.castSkill = function (skId) {
      if (skId !== FOUL || typeof player === 'undefined' || !player) return oCast.apply(this, arguments);
      if (cdLeft(player) > 0) {
        var tri = DB.skills[TRIPLE];
        if (tri && (player.skills || []).indexOf(TRIPLE) >= 0) return oCast.call(this, TRIPLE);
        return false;
      }
      var r = oCast.apply(this, arguments);
      if (!r && forceBreak(player, true)) r = true;   // 全場都已經有汙濁之水（核心會略過不放）但還有物理免疫 → 照樣施放沖散免疫
      if (r) { player._afkFoulCdUntil = now() + CD; breakPhys('你'); }
      return r;
    };
  }
  if (typeof W.allyCastMagic === 'function') {
    var oAlly = W.allyCastMagic;
    W.allyCastMagic = function (ally, s) {
      var isFoul = s === FOUL || (s && DB.skills[FOUL] === s);
      if (!isFoul || !ally) return oAlly.apply(this, arguments);
      if (cdLeft(ally) > 0) return false;
      var r = oAlly.apply(this, arguments);
      if (r !== false) { ally._afkFoulCdUntil = now() + CD; breakPhys('協力·' + (ally._allyName || '傭兵')); }
      return r;
    };
  }
  // 傭兵的汙濁之水走 allyCastNonDamage（純狀態技），原本只有女神的免疫會被沖散；夢域小怪、巨大骷髏的物理免疫也要（玩家 2026-11-05「放下去就是破除物免」）
  if (typeof W.allyCastNonDamage === 'function') {
    var oND = W.allyCastNonDamage;
    W.allyCastNonDamage = function (ally, s) {
      var isFoul = s === FOUL || (s && DB.skills[FOUL] === s);
      if (!isFoul || !ally) return oND.apply(this, arguments);
      if (cdLeft(ally) > 0) return false;
      var r = oND.apply(this, arguments);
      if (r !== true && forceBreak(ally, false)) r = true;
      if (r === true) { ally._afkFoulCdUntil = now() + CD; breakPhys('協力·' + (ally._allyName || '傭兵')); }
      return r;
    };
  }
  // ── 4. 頭目的汙濁之水 ──
  var BF = { cd: 300, chance: 0.25, ticks: 36000 };   // 冷卻 30 秒（tick）；狀態 3600 秒＝等同不會自己消失
  var PL = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var bossAlive = function () { try { return (mapState.mobs || []).some(function (m) { return m && m.boss && !m._dead && m.curHp > 0; }); } catch (e) { return false; } };
  var stOf = function (t) { var p = PL(); return t === p ? p.statuses : (t.statuses || (t.statuses = {})); };
  var nameOf = function (t) { return t === PL() ? '你' : '協力·' + (t._allyName || '傭兵'); };
  var bossFoul = function (mob, t) {
    var p = PL(); if (!p || !mob || !mob.boss || mob._dead || !(mob.curHp > 0) || !t) return false;
    if (p.classicMode) return false;
    if (t === p ? p.dead : (t._downed || !(t.curHp > 0))) return false;
    var st = stOf(t); if (!st || (st.foulWater || 0) > 0) return false;
    var at = Number(mob._afkFoulAt); if (isFinite(at) && now() - at < BF.cd) return false;
    if (Math.random() >= BF.chance) return false;
    mob._afkFoulAt = now();
    if (W.AFK_RELIC_DEFENSE_BRIDGE && W.AFK_RELIC_DEFENSE_BRIDGE.setStatus) W.AFK_RELIC_DEFENSE_BRIDGE.setStatus(t, 'foulWater', BF.ticks, mob); else st.foulWater = BF.ticks;
    if (!((st.foulWater || 0) > 0)) return false;
    t._afkBossFoul = true;
    try { if (!S().ff && typeof logCombat === 'function') logCombat('<span class="' + (typeof getMobColor === 'function' ? getMobColor(mob.lv) : '') + '">' + mob.n + '</span> 施放汙濁之水，' + nameOf(t) + '陷入了<span class="font-bold" style="color:#67e8f9;">汙濁之水</span>！（受到的治癒效果減半，需要魔法相消術解除）', 'enemy'); } catch (e) {}
    return true;
  };
  var clearBossFoul = function () {
    var p = PL(); if (!p) return;
    [p].concat(p.allies || []).forEach(function (t) { if (!t || !t._afkBossFoul) return; var st = stOf(t); if (st) st.foulWater = 0; t._afkBossFoul = false; });
  };
  var sweep = function () {
    var p = PL(); if (!p) return;
    [p].concat(p.allies || []).forEach(function (t) { if (t && t._afkBossFoul && !((stOf(t) || {}).foulWater > 0)) t._afkBossFoul = false; });   // 被相消掉了
    if (!bossAlive()) clearBossFoul();
  };
  if (foulOn && typeof W.enemyPhysicalAttack === 'function') {
    var oEPA = W.enemyPhysicalAttack;
    W.enemyPhysicalAttack = function (mob) { var r = oEPA.apply(this, arguments); try { if (mob && mob.boss) bossFoul(mob, PL()); } catch (e) {} return r; };
  }
  if (foulOn && typeof W.enemyAttackAlly === 'function') {
    var oEAA = W.enemyAttackAlly;
    W.enemyAttackAlly = function (mob, ally) { var r = oEAA.apply(this, arguments); try { if (mob && mob.boss) bossFoul(mob, ally); } catch (e) {} return r; };
  }
  if (foulOn && typeof W.killMob === 'function') {
    var oKM = W.killMob;
    W.killMob = function () { var r = oKM.apply(this, arguments); try { var p = PL(); if (p && (p._afkBossFoul || (p.allies || []).some(function (a) { return a && a._afkBossFoul; }))) sweep(); } catch (e) {} return r; };
  }
  try { if (foulOn) setInterval(function () { try { sweep(); } catch (e) {} }, 2000); } catch (e) {}

  W.AFK_DEBUFF_RULES = { foulDur: DUR, foulCdTicks: CD, bossFoul: bossFoul, bossFoulSweep: sweep, bossFoulCfg: BF };
  console.log('[AFK-debuff-rules] 已啟用：負面效果一律計算抵抗、頭目不再免疫；污濁之水改全體 15 秒、冷卻 30 秒（冷卻中改三重矢）；頭目會對隊伍施放汙濁之水');
})();

}catch(e){try{console.error("[pack] afk-debuff-rules.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-finalboss.js */
/* ============================================================================
 * afk-finalboss.js — 世界最終頭目：死亡女神 席琳（玩家 2026-10-25 指定）
 *
 * 世界觀
 *   席琳是光之女神殷海薩與破壞之神格蘭肯的長女，原本掌管「水」。她被逐出天界後與格蘭肯生下六龍，
 *   率子女反抗失敗，被封印在虛空；之後獻出力量平息炎魔叛亂而沉睡。她造出「死亡的世界」，讓萬物死後都歸於她。
 *   沉沒神殿＝天堂 W「席琳聖所」裡的「寂靜的水面」（席琳的內心世界）之下。
 *   本作的「瘋狂席琳」「席琳夢域鏡」「暗夢星迴」「冥王域」都是她的夢與她的國度；
 *   最終決戰就在夢的最底層——死亡之海下的沉沒神殿。
 *
 * 挑戰條件
 *   ‧世界必須是席琳夢域鏡；在席琳神殿向席琳祈禱的視窗下方出現入口
 *   ‧Lv100 以上（已轉生的角色不看等級）；每個角色只能挑戰一次（進場就算用掉；中途重新整理、回村、倒下都算輸）
 *   ‧區內不能傳送；20 分鐘內沒打倒，席琳發動「萬物歸於死」，挑戰失敗
 *
 * 結果
 *   ‧打倒：通關，得到「勝者的榮耀」光環
 *       全能力 +50（2026-11-03 加）、五屬性抗性 +100、AC −50、魔防 +50、受到一般攻擊時 10% 閃避、傷害減免 +10（轉生的面板 +50 另外照算）
 *       轉生時六大主屬性傳承：打倒當下的六大主屬性（含裝備），轉生後變成 Lv1 的基礎屬性（上限 200）
 *   ‧失敗：得到「絕望轉生者」光環——升級的 HP 成長改以體質 200 計算（只有這一項）
 *   ‧兩種結果都會開放冥王域的輪迴轉生
 *   ‧2026-10-25 修正：打倒＝當場點亮卡冊裡全部神話＋天上變身；失敗（絕望轉生者）＝轉生時送一件隨機「解除封印」聖衣
 *     （已經轉生過的角色也能挑戰一次：光環照給，聖衣當場送）
 *   ‧時空裂痕-冥王域：沒有挑戰過最終頭目不能輪迴轉生
 *
 * 初次輪迴（2026-10-29）：還沒轉生的人挑戰第一階層時，HP、防禦／抗性、傷害照 FB.novice 打折（見下方 FB.novice）
 * 戰鬥（以「16 人、轉生、全身昇華支配＋5、時空變身」為基準，約 10～15 分鐘）
 *   ‧動態血量（玩家 2026-10-28：不強制練滿 16 隻）：席琳與使徒的 HP ×（進場時隊伍人數 ÷ 16），最少 1 人份；次元突破者的單人試煉除外
 *   ‧頭目：HP 4.5 億（2026-10-29 前 3.5 億）、AC −100、減傷 40、魔防 500、四屬性抗性 400；一般攻擊 10D50＋200、每 2 秒；另有冥海之潮（冰凍）、亡者之槍
 *   ‧第一段（HP 100～75%）水之女神的殘影：每 20 秒「潮汐之嘆」全隊最大 HP 5%；每 30 秒「沉沒之鎖」隨機一人暈眩
 *   ‧第二段（75～50%）死亡的權柄：每 60 秒召喚「冥界的使徒」（HP 800 萬，場上最多 2 名），每名存活的使徒讓席琳受到的傷害 −15%；
 *       每 25 秒「死亡的權柄」隨機一人失去當前 HP 25%
 *   ‧第三段（50～25%）被放逐者之怒：傷害 ×1.5；每 15 秒「死亡宣告」隨機一人最大 HP 30%；每 40 秒「冥河氾濫」全隊最大 HP 10%
 *   ‧第四段（25%～）終焉：每 10 秒「席琳的擁抱」全隊最大 HP 7%，每名存活的使徒讓席琳回復最大 HP 0.3%；每 45 秒召喚使徒
 *   ‧20 分鐘：萬物歸於死（全滅＝失敗）
 *   2026-10-29 加難度（玩家：任何組合都要打 10 分鐘以上）：
 *   ‧HP 3.5 億 → 4.5 億
 *   ‧沉眠之海（時間封印）：75%／50%／25%／倒下 各有最早時間 2:30／5:00／7:30／10:00；（2026-10-31 14:11：最後一道「倒下 10:00」拿掉——打到 0 就算贏、當場離開，不用等封印結束）提早打到門檻時席琳沉入海底，
 *     HP 停在門檻、不受傷害，期間每 5 秒「沉沒的歌聲」全隊最大 HP 3%，時間到才浮上來
 *   ‧席琳的凝視（全程）：每 35 秒，全隊造成的傷害 −30%，持續 8 秒；開戰滿 5 分鐘起改成 −40%、持續 8 秒（玩家 2026-10-29 晚）
 *   ‧死亡之潮（第 3 段起）：每 25 秒，全隊每秒失去最大 HP 2%，持續 5 秒
 * ========================================================================== */
(function () {
  'use strict';
  var T = window.AFK_TOGGLES;
  if (T && !T.enabled('dreamhell')) return;
  if (typeof DB === 'undefined' || !DB.mobs || typeof window.enterOblivionMap !== 'function' || typeof window.spawnMob !== 'function') { console.warn('[AFK-finalboss] 缺少核心函式，略過'); return; }

  var MAP = 'afk_final_sea', MAP_NAME = '死亡之海・席琳的沉沒神殿';
  var BOSS_ID = 'afk_final_shilen', ADD_ID = 'afk_final_apostle';
  var BOSS_NAME = '死亡女神 席琳', ADD_NAME = '冥界的使徒';
  var FB = { hp: 450000000, addHp: 8000000, addMax: 2, ac: -100, dr: 40, mr: 500, res: 400, atk: [10, 50], db: 200, hit: 250, spd: 2, limit: 1200,
    tide: 0.05, mark: 0.30, scepter: 0.25, flood: 0.10, embrace: 0.07, addDr: 0.15, addHeal: 0.003, rage: 1.5,
    // 2026-10-29 加難度：沉眠之海（時間封印）＋席琳的凝視＋死亡之潮
    gates: [[0.75, 150], [0.50, 300], [0.25, 450], [0, 600]], sealTide: 0.03, gaze: 0.30, gazeSec: 8, gazeEvery: 35, gazeLateAt: 300, gazeLate: 0.40, gazeLateSec: 8, waveEvery: 25, wavePct: 0.02, waveSec: 5 };
  FB.base = 16;
  // 2026-10-29（玩家：Lv100 第一次轉生打女神太強）：還沒轉生的人挑戰第一階層＝「初次輪迴」版本
  //   HP ×hp、AC／減傷／魔防／四屬性抗性 ×def、席琳方所有傷害 ×dmg（時間封印、凝視、死亡之潮照舊）
  // 2026-11-01 19:16（玩家：用 10/30 存檔測，要打超過 10 分鐘；隊伍遺物武器、防具 +5 約五成通關、+10 約八成，其餘一半暴斃一半打不完）：
  //   0.06／0.6／0.5 時 8 人 +0 遺物 8 分鐘就打完、沒人倒 → HP ×0.52、防禦照原版、傷害 ×0.87；侵蝕改成固定每秒 1%（afk-dreamboss）
  // 2026-11-01 22:22（玩家：+5 改成八成能過，不然只是在噁心人）：HP ×0.51、傷害 ×0.86——10 場 +5 贏 8（17.8～19.7 分）、現有 +0 贏 6
  FB.novice = { hp: 0.51, def: 1, dmg: 0.86 };
  FB.chainTicks = 30;   // 沉沒之鎖：必定暈眩 3 秒
  FB.blessHp = 1000000;   // 一轉女神：玩家巴黎的祝福（11-11 22:15）
  // 冥界的使徒倒下時自爆：全隊失去最大 HP 的這個比例（Ping 11-13 16:37：一轉 5%、二轉一階段 10%、二階段 15%、三階段 20%；單人試煉不爆）
  FB.blast = { r1: 0.05, r2a: 0.10, r2b: 0.15, r2c: 0.20 };
  window.__afkFinalCfg = FB;
  // 動態血量：隊伍人數（你＋還站著的傭兵）÷ 16，最多 1 倍
  var partyN = function () { try { return 1 + (player.allies || []).filter(function (a) { return a && !a._downed; }).length; } catch (e) { return 1; } };
  var hpScale = function (n) { n = Math.max(1, Math.floor(Number(n) || 1)); return Math.min(1, n / FB.base); };
  var S = function () { return (typeof state !== 'undefined' && state) ? state : {}; };
  var SEC = 10;
  var dreamOn = function () { try { return !!(player && player.sherineDream && player.sherineMad); } catch (e) { return false; } };
  var log = function (h) { try { if (!S().ff && typeof logCombat === 'function') logCombat(h, 'enemy'); } catch (e) {} };
  var sys = function (h) { try { if (typeof logSys === 'function') logSys(h); } catch (e) {} };
  var tag = function (t, c) { return '<span class="font-bold" style="color:' + (c || '#7dd3fc') + ';">【' + t + '】</span>'; };
  var clone = function (o) { return JSON.parse(JSON.stringify(o)); };

  // ── 怪物與地圖 ──
  if (DB.mobs.ice_queen && !DB.mobs[BOSS_ID]) {
    var b = clone(DB.mobs.ice_queen);
    b.n = BOSS_NAME; b.lv = 120; b.boss = true; b.e = 'water'; b.race = '神族';
    b.exp = 0; b.goldMin = 0; b.goldMax = 0; b.noGold = true;
    b.mag = { skn: '冥海之潮', cd: 60, chance: 0.4, dmg: [12, 150], db: 300, ele: 'water', alwaysHit: true, sec: { type: 'freeze', pbase: 200 } };
    b.mag3 = { skn: '亡者之槍', cd: 40, dmg: [4, 600], db: 300, ele: 'water', alwaysHit: true };
    DB.mobs[BOSS_ID] = b;
  }
  if (DB.mobs.nm_033 && !DB.mobs[ADD_ID]) {
    var a = clone(DB.mobs.nm_033);
    a.n = ADD_NAME; a.lv = 110; a.boss = false; a.exp = 0; a.goldMin = 0; a.goldMax = 0; a.noGold = true; a.hp = 3000000;
    DB.mobs[ADD_ID] = a;
  }
  try { DB.maps[MAP] = [ADD_ID]; } catch (e) {}
  try { if (typeof ANTHARAS_AREA_NAMES !== 'undefined') ANTHARAS_AREA_NAMES[MAP] = MAP_NAME; } catch (e) {}
  try { if (typeof HUNT_BGM !== 'undefined') HUNT_BGM[MAP] = 'music133'; } catch (e) {}
  window.__afkNoOfflineMaps = (window.__afkNoOfflineMaps || []).concat([MAP]);
  // 動畫：席琳、使徒用專屬動畫（11-11 23:56 起；之前借冰之女王、死神）
  try {
    var get = function (n) { try { return (0, eval)(n); } catch (e) { return null; } };
    var names = get('MOB_ANIM_NAMES');
    var SETS = ['MOB_ANIM_NAMES', 'MOB_ANIM_BAKED_SHADOW', 'MOB_SHADOW_TINT', 'MOB_ANIM_BIG', 'MOB_ANIM_SMALL', 'MOB_ANIM_SPRITE_SHADOW', 'MOB_ANIM_WEAPON_FX', 'MOB_ANIM_WEAPON_FX2', 'MOB_ANIM_8DIR'].map(get);
    var OBJS = ['MOB_ANIM_SKILL_FX', 'MOB_YLIFT', 'MOB_ANIM_DEATH_FX', 'BOSS_ENTRANCE_FX', 'MOB_HURT_SFX', 'MOB_KILL_SFX', 'MOB_ATTACK_SFX'].map(get);
    // 11-11 23:56（Ping）：席琳、使徒換成 GPT 重繪的專屬動畫（assets/anim/死亡女神 席琳、assets/anim/冥界的使徒）；
    //   大小、音效、登場與死亡特效照舊借冰之女王／死神（方向、陰影、武器層這些跟圖有關的不借）
    var SAFE = { MOB_ANIM_BIG: 1, MOB_ANIM_SMALL: 1 };
    [[BOSS_NAME, '冰之女王'], [ADD_NAME, '死神']].forEach(function (pr) {
      if (!names || !names.add) return;
      names.add(pr[0]); if (typeof MOB_ANIM_ALIAS !== 'undefined') delete MOB_ANIM_ALIAS[pr[0]];
      ['MOB_ANIM_NAMES', 'MOB_ANIM_BAKED_SHADOW', 'MOB_SHADOW_TINT', 'MOB_ANIM_BIG', 'MOB_ANIM_SMALL', 'MOB_ANIM_SPRITE_SHADOW', 'MOB_ANIM_WEAPON_FX', 'MOB_ANIM_WEAPON_FX2', 'MOB_ANIM_8DIR'].forEach(function (k, i) { var st = SETS[i]; if (st && st.has && SAFE[k] && st.has(pr[1])) st.add(pr[0]); });
      OBJS.forEach(function (o, i) { if (i === 1) return; if (o && o[pr[1]] != null && o[pr[0]] == null) o[pr[0]] = o[pr[1]]; });   // 不借 MOB_YLIFT（是冰之女王的圖用的高度修正）
    });
    // 各階層的名字（席琳夢境／席琳幻影／席琳伴身＋名字）也用同一套圖
    try { ['席琳夢境', '席琳幻影', '席琳伴身'].forEach(function (tn) { var nm = tn + ' ' + BOSS_NAME; if (names && names.add) names.add(nm); if (typeof MOB_ANIM_ALIAS !== 'undefined') { if (tn === '席琳夢境') MOB_ANIM_ALIAS[nm] = BOSS_NAME; else delete MOB_ANIM_ALIAS[nm]; }   /* 11-12：幻影、伴身有自己的換色版（assets/anim/席琳幻影 死亡女神 席琳、席琳伴身 死亡女神 席琳；施法沿用本體） */ SETS.forEach(function (st) { if (st && st.has && st.has(BOSS_NAME)) st.add(nm); }); OBJS.forEach(function (o, i) { if (i === 1) return; if (o && o[BOSS_NAME] != null && o[nm] == null) o[nm] = o[BOSS_NAME]; }); }); } catch (e) {}
  } catch (e) {}

  // ── 狀態 ──
  var rec = function (p) { p = p || player; return p && p.afkFinal && typeof p.afkFinal === 'object' ? p.afkFinal : null; };
  var won = function (p) { var r = rec(p); return !!(r && r.result === 'win' && !r.pending); };
  var lost = function (p) { var r = rec(p); return !!(r && r.result === 'lose' && !r.pending); };
  var on = function () { return !!(S()._afkFinal && mapState && mapState.current === MAP); };
  // 2026-10-26 二轉：'first'＝第一次決戰；'second'＝二轉決戰（席琳方傷害 +5%）；'solo'＝次元突破者單人重打（席琳方傷害 −100%；HP 與防禦用 TDEF.solo 固定值）
  var mode = function () { return S()._afkFinalMode || 'first'; };
  // 2026-10-29 晚：終焉三階層——'first'＝第一階層「席琳夢境」、'tier2'＝第二階層「席琳幻影」（HP、傷害 ×1.25）、'tier3'＝第三階層「席琳伴身」（×1.5625，只能挑戰一次）
  // 2026-11-04 03:14（玩家）：第二階層的席琳 HP 再 ×0.70（hpK；傷害照 ×1.25，使徒 HP 照 ×1.25）→ 席琳 HP 合計 ×0.875
  var TIER = { first: { n: '席琳夢境', k: 1 }, tier2: { n: '席琳幻影', k: 1.25, hpK: 0.70 }, tier3: { n: '席琳伴身', k: 1.30, dk: 1.45 } };   // dk：席琳與使徒造成的傷害倍率（Ping 11-15：第三階層傷害 ×1.30 → ×1.45，HP 不變）
  // 防禦（Ping 11-15）：第二階層、第三階層、單人試煉各自的 AC／減傷／魔防／四屬性抗性；單人試煉 HP 4 億
  var TDEF = { tier2: { ac: -200, dr: 50, mr: 700, res: 500 }, tier3: { ac: -300, dr: 80, mr: 800, res: 500 }, solo: { ac: -100, dr: 30, mr: 500, res: 400, hp: 400000000 },
    practice: { ac: -100, dr: 30, mr: 500, res: 400, hp: 400000000 } };   // Ping 11-18 16:29：單人練習＝照單人試煉（A 案）
  var tierK = function () { var t = TIER[mode()]; return t ? t.k : 1; };
  var tierHpK = function () { var t = TIER[mode()]; return t ? t.k * (t.hpK || 1) : 1; };   // 只用在席琳本人的 HP
  var novice = function () { return mode() === 'first' && !!S()._afkFinalNovice; };
  var modeMult = function () { var m = mode(); return (m === 'solo' || m === 'practice') ? 0 : m === 'second' ? 1.05 : ((TIER[m] && TIER[m].dk) || tierK()) * (novice() ? noviceDmg() : 1); };
  // 初次輪迴的傷害也看人數（玩家 2026-10-29：8 人也要打得過）：×(0.5＋0.5×人數÷16)；16 人＝FB.novice.dmg、8 人 ×0.75、4 人 ×0.625
  var noviceDmg = function () { var sc = Math.min(1, Math.max(0, Number(S()._afkFinalScale) || 1)); return FB.novice.dmg * (0.5 + 0.5 * sc); };
  (window.__afkTakenMods = window.__afkTakenMods || []).push(function (ent, mob) { return (on() && mob && (mob._afkFinal || mob._afkApostle)) ? modeMult() : 1; });
  var bossOf = function () { return (mapState.mobs || []).filter(function (m) { return m && m._afkFinal && !m._dead && m.curHp > 0; })[0] || null; };
  var addsAlive = function () { return (mapState.mobs || []).filter(function (m) { return m && m._afkApostle && !m._dead && m.curHp > 0; }).length; };
  var members = function () { var out = []; if (!player.dead) out.push(player); GiranPartyView.combatAllies().forEach(function (x) { if (x && !x._downed && (x.curHp || 0) > 0) out.push(x); }); return out; };
  var nameOf = function (t) { return t === player ? '你' : '協力·' + (t._allyName || '傭兵'); };
  var hurt = function (t, dmg, why) {
    var mm = modeMult(); if (!(mm > 0)) return false;
    dmg = Math.max(1, Math.floor(dmg * mm));
    if (window.__afkPetTank) { dmg = window.__afkPetTank.split(t, dmg); if (!(dmg > 0)) return false; }   // 寵物頑強抵抗：出戰寵物分擔（afk-pettank.js）
    if (typeof window.__afkTrueCut === 'function') dmg = window.__afkTrueCut(t, dmg);   // 符文「骸」：真實傷害減免
    if (typeof window.__afkIncomingMod === 'function') { try { dmg = Math.max(1, Math.floor(window.__afkIncomingMod(t, dmg))); } catch (e) {} }   // 隱藏規則「命運」等：受到的傷害（afk-fate.js）
    if (typeof window.__afkFbHurtMod === 'function') { try { dmg = window.__afkFbHurtMod(t, dmg, why); } catch (e) {} if (!(dmg > 0)) return false; }   // 魔物獵人：S 級冒險者的減傷與護盾（afk-hunter.js）
    if (t === player) { player.hp -= dmg; if (player.hp <= 0 && typeof killPlayer === 'function') { killPlayer(); return true; } }
    else { t.curHp -= dmg; if (t.curHp <= 0) { t.curHp = 0; t._downed = true; t._reviveCd = 150; log('<span class="text-amber-400 font-bold">協力傭兵 ' + (t._allyName || '') + ' 被' + why + '擊倒。</span>'); } }
    return false;
  };
  var blastKey = function () { var md = mode(); if (md === 'first') return novice() ? 'r1' : 'r2a'; return { second: 'r2a', tier2: 'r2b', tier3: 'r2c' }[md] || null; };
  var blast = function (m) {
    var k = blastKey(), pct = k && FB.blast[k]; if (!pct || !player || player.dead) return;
    log(tag('亡者自爆', '#f43f5e') + ADD_NAME + '倒下時炸開了冥界的魂火，全隊失去最大 HP ' + Math.round(pct * 100) + '%。');
    var mm = modeMult(); pctAll(mm > 0 ? pct / mm : pct, '亡者自爆');   // hurt 會再乘模式倍率，這裡先除掉，實際就是上面寫的比例
  };
  var pctAll = function (pct, why) { var dead = false; members().forEach(function (x) { if (!dead) dead = hurt(x, (x.mhp || 1) * pct, why); }); return dead; };
  var pick = function () { var t = members(); return t.length ? t[Math.floor(Math.random() * t.length)] : null; };

  // ── 出怪：中央格只出席琳一次；其他格不自然出怪（使徒由席琳召喚）──
  var oSpawn = window.spawnMob;
  window.spawnMob = function (idx) {
    if (!on()) return oSpawn.apply(this, arguments);
    if (idx !== 1 || S()._afkFinalSpawned) return;
    var base = DB.mobs[BOSS_ID]; if (!base) return;
    var m = Object.assign(clone(base), { curHp: base.hp, uid: uid(), _born: ++_mobBornSeq, _bornMs: Date.now(), _magCd: {}, justHit: false, st: newMobStatus() });
    mapState.mobs[idx] = m;
    try { applySherineBuff(idx); } catch (e) {}
    m = mapState.mobs[idx];
    m._afkFinal = true; m._fbBorn = S().ticks || 0; m._fbPhase = 1;
    var n = partyN(); S()._afkFinalParty = n; S()._afkFinalScale = (mode() === 'solo' || mode() === 'practice') ? 1 : hpScale(n);   // 單人試煉本來就是一個人打（席琳不出手），維持原本血量
    S()._afkFinalNovice = mode() === 'first' && !(player.rebirth > 0);
    var nv = novice() ? FB.novice : { hp: 1, def: 1 };
    m.hp = m.curHp = Math.round(FB.hp * S()._afkFinalScale * tierHpK() * nv.hp); m.ac = Math.round(FB.ac * nv.def); m.dr = FB.dr * nv.def; m.mr = Math.round(FB.mr * nv.def); m.hard = false; m.hardSkin = 0;
    ['resFire', 'resWater', 'resWind', 'resEarth'].forEach(function (k) { m[k] = Math.round(FB.res * nv.def); });
    // 11-11 22:15（Ping）：一轉女神 AC 再 −50（−100 → −150）；玩家巴黎獻上祝福，HP 再 +1,000,000
    if (novice()) { m.ac -= 50; m.hp += FB.blessHp; m.curHp = m.hp; }
    m.dmg = FB.atk.slice(); m.db = FB.db; m.hit = FB.hit; m.atkSpd = FB.spd;
    m._noBossRegen = true; m.regenHp = 0; m._dreamRegen = 0; m.exp = 0; m.goldMin = 0; m.goldMax = 0; m.noGold = true;
    m._fbRage = m.rageDmgMult || 1;
    if (TIER[mode()]) m.n = TIER[mode()].n + ' ' + BOSS_NAME;
    var td = TDEF[mode()];
    if (td) { m.ac = td.ac; m.dr = td.dr; m.mr = td.mr; ['resFire', 'resWater', 'resWind', 'resEarth'].forEach(function (k) { m[k] = td.res; }); if (td.hp) m.hp = m.curHp = td.hp; }
    S()._afkFinalSpawned = true;
    if (novice()) sys('<span class="font-bold" style="color:#fde68a">✨ 由於 玩家巴黎 獻上祝福，女神血量微微增加。</span>');
    if (novice()) sys('<span class="text-cyan-200">初次輪迴：席琳還沒認真看待你——她的 HP 只有平常的一半左右，造成的傷害也比較低（隊伍人數越少，她的傷害越低）。</span>');
    if (S()._afkFinalScale < 1) sys('<span class="text-cyan-200">隊伍 ' + S()._afkFinalParty + ' 人：席琳的 HP 調整為 ' + m.hp.toLocaleString() + '（' + S()._afkFinalParty + '／' + FB.base + '），冥界的使徒同比例。</span>');
    // Ping 11-13 16:27：穿著異常檢查封印的 S 級道具時，女神多喊一句（只是台詞，戰鬥照常）
    try { if (window.__afkAcSealedOn && window.__afkAcSealedOn(player) > 0) setTimeout(function () { sys('<span class="font-bold" style="color:#e879f9;">' + BOSS_NAME + '：</span><span class="afk-lore">「非正規之人啊……」</span>'); }, 0); } catch (e) {}
    sys('<span class="font-bold" style="color:#7dd3fc;">死亡之海的水面倒映著無數亡者的臉。沉沒神殿的最深處，' + BOSS_NAME + '緩緩睜開了眼睛。</span><span class="afk-lore">「孩子……你終於走到夢的盡頭了。……你也是被送來的嗎？」</span>');
    if (typeof vfxBossEntrance === 'function') { try { vfxBossEntrance(m); } catch (e) {} }
    if (!S().ff) { try { renderMobs(); } catch (e) {} }
  };
  var summon = function (n) {
    var base = DB.mobs[ADD_ID]; if (!base) return 0;
    n = Math.max(0, Math.min(n, FB.addMax - addsAlive()));   // 場上最多 2 名使徒
    var k = 0;
    for (var i = 0; i < mapState.mobs.length && k < n; i++) {
      var x = mapState.mobs[i]; if (x && !x._dead && x.curHp > 0) continue;
      var m = Object.assign(clone(base), { curHp: base.hp, uid: uid(), _born: ++_mobBornSeq, _bornMs: Date.now(), _magCd: {}, justHit: false, st: newMobStatus() });
      mapState.mobs[i] = m;
      try { applySherineBuff(i); } catch (e) {}
      m = mapState.mobs[i]; m._afkApostle = true; m.hp = m.curHp = Math.round(FB.addHp * (S()._afkFinalScale || 1) * tierK() * (novice() ? FB.novice.hp : 1)); m.exp = 0; m.noGold = true;
      k++;
    }
    if (k && !S().ff) { try { renderMobs(); } catch (e) {} }
    return k;
  };

  // ── 沉眠之海：每道門檻有最早時間；還沒到時間，HP 停在門檻（window.__afkFbNoGate 可關，給平衡測試用）──
  var ageOf = function (m) { var t = S().ticks || 0; return Math.max(0, t - (m && Number.isFinite(m._fbBorn) ? m._fbBorn : t)); };
  // 倒數與逾時判定使用同一組戰鬥 ticks，不額外啟動計時器、不寫入存檔。
  var clockState = function () {
    if (!on() || !player || player.dead) return null;
    var m = bossOf(), limit = Math.max(0, Number(mode() === 'practice' ? (S()._afkPracSec || 300) : FB.limit) || 0);
    var left = Math.max(0, Math.ceil(limit - (m ? ageOf(m) / SEC : 0)));
    var labels = { first: '女神夢境', tier2: '女神幻影', tier3: '女神伴身', second: '二轉決戰', solo: '單人試煉', practice: '單人練習' };
    return { seconds: left, text: String(Math.floor(left / 60)).padStart(2, '0') + ':' + String(left % 60).padStart(2, '0'),
      label: labels[mode()] || '女神決戰', waiting: !m, tone: left <= 60 ? 'danger' : left <= 180 ? 'warning' : 'normal' };
  };
  var renderClock = function () {
    var clock = document.getElementById('afk-final-clock'), data = clockState();
    if (!data) { if (clock && !clock.hidden) clock.hidden = true; return; }
    if (S().ff || document.hidden) return;
    // 11-30 Ping：手機版倒數放進按鈕那一列（同一行），不要自己佔一行、把按鈕擠到下面
    var phone = document.body.classList.contains('m-unified') && document.getElementById('lm-map-controls');
    var host = phone || document.getElementById('map-adventure-heading'); if (!host) return;
    if (!clock) {
      clock = document.createElement('span'); clock.id = 'afk-final-clock'; clock.className = 'afk-final-clock';
      clock.setAttribute('role', 'timer'); clock.setAttribute('aria-live', 'off');
      clock.innerHTML = '<span class="afk-final-clock-label"></span><strong></strong><small></small>';
      host.appendChild(clock);
    }
    if (clock.parentElement !== host) host.appendChild(clock);
    if (phone) {
      var used = 0; ['btn-pandora-shortcut', 'btn-teleport', 'btn-return-town'].forEach(function (id) { var b = document.getElementById(id); if (b && b.offsetParent) used++; });
      var col = (used + 1) + ' / -1';
      if (clock.style.gridColumn !== col) { clock.style.gridRow = '1'; clock.style.gridColumn = col; clock.style.margin = '0'; clock.style.minWidth = '0'; clock.style.justifySelf = 'stretch'; clock.style.justifyContent = 'center'; clock.style.overflow = 'hidden'; }
    } else if (clock.style.gridColumn) { clock.style.gridRow = clock.style.gridColumn = clock.style.margin = clock.style.minWidth = clock.style.justifySelf = clock.style.justifyContent = clock.style.overflow = ''; }
    if (clock.hidden) clock.hidden = false;
    var key = data.label + ':' + data.text + ':' + data.waiting;
    if (clock.dataset.value === key) return;
    clock.dataset.value = key; clock.dataset.tone = data.tone;
    clock.querySelector('.afk-final-clock-label').textContent = data.label;
    clock.querySelector('strong').textContent = data.text;
    clock.querySelector('small').textContent = data.waiting ? '待開戰' : '剩餘';
    clock.setAttribute('aria-label', data.label + '，剩餘 ' + data.text + (data.waiting ? '，等待女神登場' : ''));
  };
  document.addEventListener('visibilitychange', function () { if (!document.hidden) renderClock(); });
  var gateOf = function (m) {
    if (window.__afkFbNoGate || mode() === 'solo' || mode() === 'practice') return null;
    var age = ageOf(m);
    for (var i = 0; i < FB.gates.length; i++) { var g = FB.gates[i]; if (!(g[0] > 0)) continue; if (age < g[1] * SEC) return g; }   // 最後一道（倒下）不再等：打到 0 就算贏、當場離開（玩家 2026-10-31 14:11）
    return null;
  };
  // ── 玩家CJ的祝福（Ping 11-24 15:50）：只在二轉決戰。席琳 HP 降到 75%／50%／25% 各觸發一次：
  //    1 秒內不受任何傷害；這 1 秒內打她的攻擊反彈回去，每下 1,000 真實傷害、最多 5 下（合計最多 5,000）。不回血。
  //    反彈打誰：玩家、傭兵各自吃；寵物、召喚物、守衛打的算到主人（玩家）身上。
  var CJ = { at: [0.75, 0.50, 0.25], sec: 1, dmg: 1000, max: 5 };
  var cjStep = function (m, t) {
    var i = m._cjI || 0;
    if (m._cjUntil && t >= m._cjUntil) {
      if (m._cjHits) log(tag('CJ 的祝福', '#fde68a') + '反彈了 ' + m._cjHits + ' 下攻擊，共 ' + (m._cjHits * CJ.dmg).toLocaleString() + ' 點真實傷害。');
      m._cjUntil = 0;
    }
    if (i < CJ.at.length && !m._cjUntil && m.curHp <= Math.ceil(m.hp * CJ.at[i])) {
      m._cjI = i + 1; m._cjUntil = t + CJ.sec * SEC; m._cjHits = 0;
      sys('<span class="font-bold" style="color:#fde68a">✨ 由於 玩家CJ 獻上祝福，' + BOSS_NAME + ' 1 秒內不受任何傷害，打向她的攻擊會被反彈回去。</span>');
    }
  };
  var cjReflect = function (actor) {
    var who = actor === player ? player : (player && (player.allies || []).indexOf(actor) >= 0 ? actor : player);
    if (!who) return;
    if (who === player) { if (player.dead) return; player.hp -= CJ.dmg; if (player.hp <= 0 && typeof killPlayer === 'function') killPlayer(); }
    else { if (who._downed) return; who.curHp = Math.max(0, (Number(who.curHp) || 0) - CJ.dmg); if (who.curHp <= 0) { who._downed = true; who._reviveCd = 150; log('<span class="text-amber-400 font-bold">協力傭兵 ' + (who._allyName || '') + ' 被 CJ 的祝福反彈擊倒。</span>'); } }
  };
  (window.LineageAbsoluteDamageGates = window.LineageAbsoluteDamageGates || []).unshift(function (actor, target, amount) {
    if (!target || !target._afkFinal || !target._cjUntil || !on() || mode() !== 'second') return amount;
    if ((S().ticks || 0) >= target._cjUntil) return amount;
    if ((target._cjHits || 0) < CJ.max && amount > 0) { target._cjHits = (target._cjHits || 0) + 1; try { cjReflect(actor); } catch (e) {} }
    try { if (window.__afkZeroMark) window.__afkZeroMark('CJ 的祝福，暫時打不到'); } catch (e) {}
    return 0;
  });
  var seal = function (m, g) {
    if (m._fbSealGate === g[1]) return;
    m._fbSealGate = g[1];
    var left = Math.max(0, Math.ceil((g[1] * SEC - ageOf(m)) / SEC));
    log(tag('沉眠之海', '#0ea5e9') + BOSS_NAME + '沉入海底，傷害無法觸及她（' + left + ' 秒後浮上來）。海底傳來沉沒的歌聲……');
  };
  (window.LineageAbsoluteDamageGates = window.LineageAbsoluteDamageGates || []).push(function(actor,target,amount){
    if(target&&target._afkFinal){var g=gateOf(target);if(g){var floorHp=Math.max(1,Math.ceil(target.hp*g[0]));amount=Math.min(amount,Math.max(0,target.curHp-floorHp));if(!amount){seal(target,g);try{if(window.__afkZeroMark)window.__afkZeroMark('沉眠之海，暫時打不到');}catch(e){}}}}return amount;
  });
  // ── 傷害：存活的使徒讓席琳受到的傷害 −20%／名 ──
  var hooked = false;
  var hookDamage = function () {
    var C = window.AFK_CARD_COMBAT; if (hooked || !C || typeof C.damage !== 'function') return;
    hooked = true;
    var oD = C.damage;
    C.damage = function (actor, target, amount) {
      var r = oD.apply(this, arguments);
      try { if (r > 0 && target && (target._afkFinal || target._afkApostle) && typeof window.__afkFbOutMod === 'function') r = Math.max(1, Math.floor(window.__afkFbOutMod(actor, target, r))); } catch (e) {}   // 魔物獵人：S 級冒險者攻擊 +10%（在封印門檻判斷之前）
      try { if (target && target._afkFinal && r > 0) { var n = addsAlive(); if (n) r = Math.max(1, Math.floor(r * Math.pow(1 - FB.addDr, n))); } } catch (e) {}
      try {
        if (target && (target._afkFinal || target._afkApostle) && r > 0 && on() && (S()._afkGazeUntil || 0) > (S().ticks || 0)) { var gzp = S()._afkGazePct || FB.gaze; if (typeof window.__afkFbGazeMod === 'function') { try { gzp = window.__afkFbGazeMod(actor, gzp); } catch (e) {} } r = Math.max(1, Math.floor(r * (1 - gzp))); }
        if (target && target._afkFinal && r > 0) { var g = gateOf(target); if (g) { var floorHp = Math.max(1, Math.ceil(target.hp * g[0])); if (target.curHp - r < floorHp) { r = Math.max(0, target.curHp - floorHp); seal(target, g); } } }
      } catch (e) {}
      return r;
    };
  };

  // ── 煙霧：全隊命中 −50%（玩家重算時套；傭兵直接改面板、時間到換回）──
  var SMOKE = { every: 60, sec: 10, k: 0.5 }, HITS = ['meleeHit', 'rangedHit', 'magicHit'];
  var smokeOn = function (x) { return !!(x && x._afkSmokeUntil && (S().ticks || 0) <= x._afkSmokeUntil); };
  var smoke = function () {
    var until = (S().ticks || 0) + SMOKE.sec * SEC;
    members().forEach(function (x) {
      x._afkSmokeUntil = until;
      if (x === player) return;
      if (x.d && !(x._afkSmokeSave && x._afkSmokeSave.d === x.d)) { var sv = { d: x.d }; HITS.forEach(function (k) { sv[k] = Number(x.d[k]) || 0; x.d[k] = sv[k] > 0 ? Math.floor(sv[k] * (1 - SMOKE.k)) : sv[k]; }); x._afkSmokeSave = sv; }
    });
    try { recomputeStats(); } catch (e) {}
    log(tag('煙霧', '#94a3b8') + BOSS_NAME + '吐出灰色的煙霧籠罩神殿——全隊所有命中 −' + Math.round(SMOKE.k * 100) + '%（' + SMOKE.sec + ' 秒）。');
  };
  var smokeTick = function () {
    var t = S().ticks || 0;
    if (player && player._afkSmokeUntil && t > player._afkSmokeUntil) { player._afkSmokeUntil = 0; try { recomputeStats(); } catch (e) {} }
    GiranPartyView.combatAllies().forEach(function (x) {
      if (!x || !x._afkSmokeSave || smokeOn(x)) return;
      var sv = x._afkSmokeSave; x._afkSmokeSave = null; x._afkSmokeUntil = 0;
      if (x.d === sv.d) HITS.forEach(function (k) { x.d[k] = sv[k]; });   // 面板重建過＝已經是原本的了
    });
  };
  if (typeof window.recomputeStats === 'function') {
    var oReSm = window.recomputeStats;
    window.recomputeStats = function () {
      var r = oReSm.apply(this, arguments);
      try { if (player && player.d && smokeOn(player)) HITS.forEach(function (k) { var v = Number(player.d[k]) || 0; if (v > 0) player.d[k] = Math.floor(v * (1 - SMOKE.k)); }); } catch (e) {}
      return r;
    };
  }

  // ── 時間軸 ──
  var every = function (age, sec) { return age > 0 && age % (sec * SEC) === 0; };
  var phaseName = ['', '水之女神的殘影', '死亡的權柄', '被放逐者之怒', '終焉'];
  var timeline = function () {
    try { smokeTick(); } catch (e) {}
    if (!on() || player.dead) return;
    hookDamage();
    if (mode() === 'practice' && S()._afkFinalSpawned && !bossOf()) { finish('win', '打倒席琳'); return; }   // 練習：席琳倒下就結算
    var m = bossOf(); if (!m) return;
    var t = S().ticks || 0, age = ageOf(m);
    if (mode() === 'second') cjStep(m, t);
    if (mode() === 'practice') {   // 單人練習（11-24 Ping：照單人試煉實戰——凝視、使徒召喚與減傷、擁抱回血都有，席琳一樣不出手；只差時間可選、沒獎勵）
      if (!m._afkBrk) { m._afkBrk = true; S()._afkPracT0 = t; }
      if (age >= (S()._afkPracSec || 1200) * SEC) { finish('time', '時間到'); return; }
    }
    var gt = gateOf(m);
    if (gt) { var fh = Math.max(1, Math.ceil(m.hp * gt[0])); if (m.curHp < fh) { m.curHp = fh; seal(m, gt); } }
    var sealed = gt && m._fbSealGate === gt[1] && m.curHp <= Math.max(1, Math.ceil(m.hp * gt[0]));
    if (sealed && every(age, 5)) { if (pctAll(FB.sealTide, '沉沒的歌聲')) return; }
    if (every(age, FB.gazeEvery)) {
      var late = age >= FB.gazeLateAt * SEC, gp = late ? FB.gazeLate : FB.gaze, gs = late ? FB.gazeLateSec : FB.gazeSec;
      S()._afkGazeUntil = t + gs * SEC; S()._afkGazePct = gp;
      log(tag('席琳的凝視', '#e879f9') + (late ? '死亡女神的目光變得更冷、更沉，' : '死亡女神的目光掃過神殿，') + '所有人的手都沉重起來（造成的傷害 −' + Math.round(gp * 100) + '%，' + gs + ' 秒）。');
    }
    // 煙霧（玩家 2026-10-30 20:43，一轉女神＝初次輪迴）：每 1 分鐘，100% 命中，全隊所有命中 −50%，10 秒
    if (novice() && every(age, SMOKE.every)) smoke();   // 一轉女神＝還沒轉生、Lv100 第一次打席琳（初次輪迴）；第一階層（通往二轉）不放（玩家 2026-10-30 21:46）
    var pct = m.curHp / (m.hp || 1);
    var ph = pct > 0.75 ? 1 : pct > 0.5 ? 2 : pct > 0.25 ? 3 : 4;
    if (ph > (m._fbPhase || 1)) {
      m._fbPhase = ph; m._fbPhaseAt = age;
      var line = ['', '', '「死亡是我僅剩的東西了。」', '「被放逐的，是我；被遺忘的，也是我。現在輪到你們了。」', '「回去吧……別再往下沉了。」'][ph];
      sys('<span class="font-bold" style="color:#7dd3fc;">' + tag('第' + ph + '段・' + phaseName[ph], '#7dd3fc') + line + '</span>');
      if (ph === 2) summon(2);
      if (ph === 3) m.rageDmgMult = (m._fbRage || 1) * FB.rage;
    }
    var pa = age - (m._fbPhaseAt || 0);
    if (ph === 1) {
      if (every(age, 20)) { log(tag('潮汐之嘆', '#38bdf8') + '冰冷的潮水漫過腳踝，全隊失去最大 HP ' + Math.round(FB.tide * 100) + '%。'); if (pctAll(FB.tide, '潮汐之嘆')) return; }
      if (every(age, 30)) { var s1 = pick(); if (s1) { log(tag('沉沒之鎖', '#38bdf8') + '水底伸出的鎖鏈纏住了' + nameOf(s1) + '。'); try { var B1 = window.AFK_RELIC_DEFENSE_BRIDGE; if (B1 && B1.setStatus) B1.setStatus(s1, 'stun', FB.chainTicks, m); else if (s1.statuses) s1.statuses.stun = FB.chainTicks; } catch (e) {} /* 11-11 22:15：必中（原本走魔防判定，魔防 250 以上永遠不會中） */ } }
    } else if (ph === 2) {
      if (every(pa, 60)) { var k2 = summon(2); if (k2) log(tag('亡者之潮', '#a78bfa') + BOSS_NAME + '自海底喚起 ' + k2 + ' 名' + ADD_NAME + '。（每名存活的使徒讓席琳受到的傷害 −15%）'); }
      if (every(pa, 25)) { var s2 = pick(); if (s2) { log(tag('死亡的權柄', '#a78bfa') + BOSS_NAME + '指向' + nameOf(s2) + '，奪走其現有生命的 ' + Math.round(FB.scepter * 100) + '%。'); if (hurt(s2, (s2 === player ? player.hp : s2.curHp) * FB.scepter, '死亡的權柄')) return; } }
    } else if (ph === 3) {
      if (every(pa, FB.waveEvery)) { m._fbWaveUntil = age + FB.waveSec * SEC; log(tag('死亡之潮', '#f43f5e') + '黑色的潮水湧進神殿，全隊每秒失去最大 HP ' + Math.round(FB.wavePct * 100) + '%（' + FB.waveSec + ' 秒）。'); }
      if (every(pa, 15)) { var s3 = pick(); if (s3) { log(tag('死亡宣告', '#f43f5e') + nameOf(s3) + ' 的名字被刻上冥河的石碑，受到最大 HP ' + Math.round(FB.mark * 100) + '% 的傷害。'); if (hurt(s3, (s3.mhp || 1) * FB.mark, '死亡宣告')) return; } }
      if (every(pa, 40)) { log(tag('冥河氾濫', '#f43f5e') + '冥河的水灌進神殿，全隊失去最大 HP ' + Math.round(FB.flood * 100) + '%。'); if (pctAll(FB.flood, '冥河氾濫')) return; }
      if (every(pa, 60)) summon(2);
    } else {
      if (every(pa, FB.waveEvery)) { m._fbWaveUntil = age + FB.waveSec * SEC; log(tag('死亡之潮', '#f43f5e') + '黑色的潮水湧進神殿，全隊每秒失去最大 HP ' + Math.round(FB.wavePct * 100) + '%（' + FB.waveSec + ' 秒）。'); }
      if (every(pa, 10)) {
        var n4 = addsAlive();
        log(tag('席琳的擁抱', '#e879f9') + '死亡女神張開雙臂，全隊失去最大 HP ' + Math.round(FB.embrace * 100) + '%' + (n4 ? '；' + n4 + ' 名使徒的魂火流回她的身體' : '') + '。');
        if (n4) m.curHp = Math.min(m.hp, m.curHp + Math.floor(m.hp * FB.addHeal * n4));
        if (pctAll(FB.embrace, '席琳的擁抱')) return;
      }
      if (every(pa, 45)) summon(2);
    }
    if ((m._fbWaveUntil || 0) > age && age % SEC === 0) { if (pctAll(FB.wavePct, '死亡之潮')) return; }
    if (age >= FB.limit * SEC) {
      sys('<span class="text-red-500 font-bold">' + tag('萬物歸於死', '#ef4444') + '席琳闔上雙眼，死亡之海吞沒了神殿裡的一切生命。</span>');
      GiranPartyView.combatAllies().forEach(function (x) { if (x && !x._downed) { x.curHp = 0; x._downed = true; x._reviveCd = 150; } });
      finish('lose', '時間耗盡');
    }
  };

  // ── 結算 ──
  var PANEL = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
  var samsaraGift = function (p) {
    try {
      var A = window.AFK_CARD_ASCENSION; if (!A || !A.catalog || !A.catalog.samsara || !A.catalog.samsara.length) return null;
      var ca = p.cardAscension || (p.cardAscension = { v: 1 }); ['owned', 'sealed', 'unlocked'].forEach(function (k) { ca[k] = ca[k] || {}; });
      var pool = A.catalog.samsara.filter(function (r) { return !(ca.owned[r.id] && !ca.sealed[r.id]); });
      if (!pool.length) pool = A.catalog.samsara;
      var r = pool[Math.floor(Math.random() * pool.length)];
      ca.owned[r.id] = true; delete ca.sealed[r.id]; ca.copies = ca.copies || {}; ca.copies[r.id] = Math.max(2, ca.copies[r.id] || 0);
      return r.form && r.form.n || r.id;
    } catch (e) { return null; }
  };
  // 勝者的榮耀：點亮卡冊裡全部神話與天上變身（沒點亮的設為 0 星；已點亮的星數不動）
  var lightCodex = function (p) {
    try {
      var A = window.AFK_CARD_ASCENSION; if (!A || !A.catalog) return 0;
      var ca = p.cardAscension || (p.cardAscension = { v: 1 }); ['owned', 'sealed', 'unlocked', 'copies'].forEach(function (k) { ca[k] = ca[k] || {}; });
      var n = 0;
      ['mythic', 'celestial'].forEach(function (t) { (A.catalog[t] || []).forEach(function (r) { if (ca.owned[r.id]) return; ca.owned[r.id] = true; ca.copies[r.id] = 1; n++; }); });
      ca.unlocked.mythic = true; ca.unlocked.celestial = true;
      return n;
    } catch (e) { return 0; }
  };
  var finish = function (result, why) {
    var s = S(); if (!s._afkFinal) return;
    var md = mode();
    if (md === 'practice') { pracEnd(result, why); return; }
    if (md === 'tier2' || md === 'tier3') {
      s._afkFinal = false; s._afkFinalSpawned = false; s._afkFinalNovice = false; s.antharas = 0; s._antAdvance = false; s._afkFinalMode = null;
      renderClock();
      try { if (window.__afkFinalTiers) window.__afkFinalTiers.finish(md, result, why); } catch (e) { console.warn('[AFK-finalboss] 終焉階層結算', e); }
      try { if (!player.dead) { setMapSelectors(typeof getLastTown === 'function' ? getLastTown() : 'town_aden'); changeMap(true); } } catch (e) {}
      try { calcStats(); updateUI(); saveGame(); } catch (e) {}
      return;
    }
    if (md !== 'first') {
      s._afkFinal = false; s._afkFinalSpawned = false; s._afkFinalNovice = false; s.antharas = 0; s._antAdvance = false; s._afkFinalMode = null;
      renderClock();
      try { if (window.__afkRebirth2) window.__afkRebirth2.finish(md, result, why); } catch (e) { console.warn('[AFK-finalboss] 二轉結算', e); }
      try { if (!player.dead) { setMapSelectors(typeof getLastTown === 'function' ? getLastTown() : 'town_aden'); changeMap(true); } } catch (e) {}
      try { calcStats(); updateUI(); saveGame(); } catch (e) {}
      return;
    }
    var r = rec() || {};
    r.result = result; r.pending = false; r.at = Date.now(); r.why = why || '';
    if (result === 'win') { r.panel = {}; PANEL.forEach(function (k) { r.panel[k] = Math.floor((player.d && player.d[k]) || 0); }); }
    player.afkFinal = r;
    s._afkFinal = false; s._afkFinalSpawned = false; s._afkFinalNovice = false; s.antharas = 0; s._antAdvance = false;
    renderClock();
    var gift = null;
    // 2026-10-25 玩家指定：勝者的榮耀＝當場點亮神話＋天上全部卡冊；聖衣只給絕望轉生者（轉生時送，已轉生者當場送）
    var lit = -1;
    if (result === 'win' && !r.codexLit) { lit = lightCodex(player); r.codexLit = true; r.gifted = true; }
    if (player.rebirth > 0) { r.rebirthApplied = true; if (result !== 'win' && !r.gifted) { gift = samsaraGift(player); r.gifted = true; } }   // 已轉生：光環照給，不再套轉生傳承
    if (result === 'win') {
      sys('<span class="font-bold" style="color:#fde047;">🏆 ' + BOSS_NAME + '的身影化作千萬滴海水落下。</span><span class="afk-lore">「……原來，還有人願意走到這裡。去吧，回到生者的世界……別回頭看天上的光。」</span>'
        + '<span class="text-amber-200">通關！得到光環「勝者的榮耀」：全能力 +50、五屬性抗性 +100、AC −50、魔防 +50、受到一般攻擊 10% 閃避、傷害減免 +10。' + (player.rebirth > 0 ? '' : '時空裂痕-冥王域的輪迴已向你敞開（轉生時六大主屬性會傳承）。') + '</span>');
    } else {
      sys('<span class="font-bold text-slate-200">你倒在沉沒神殿冰冷的石階上（' + (why || '挑戰失敗') + '）。</span><span class="afk-lore">「別害怕。絕望，也是一種重生的方式。」</span>'
        + '<span class="text-fuchsia-200">得到光環「絕望轉生者」：升級時的 HP 成長以體質 200 計算。' + (player.rebirth > 0 ? '' : '時空裂痕-冥王域的輪迴已向你敞開。') + '</span>');
    }
    if (lit >= 0) sys('<span class="text-amber-300 font-bold">勝者的榮耀照亮了卡冊：神話與天上變身全部點亮（新點亮 ' + lit + ' 張）。</span>');
    if (gift) sys('<span class="text-amber-300 font-bold">席琳留下了一件解除封印的聖衣：' + gift + '。</span>');
    try { if (!player.dead) { setMapSelectors(typeof getLastTown === 'function' ? getLastTown() : 'town_aden'); changeMap(true); } } catch (e) {}
    try { calcStats(); updateUI(); saveGame(); } catch (e) {}
  };
  // 沉眠之海：時間還沒到，任何路徑打到 0 都不算倒下（停在門檻）
  if (typeof window.killMob === 'function') {
    var oKM = window.killMob;
    window.killMob = function (idx) {
      try {
        var m = mapState.mobs && mapState.mobs[idx];
        if (m && m._afkFinal && on()) { var g = gateOf(m); if (g) { m.curHp = Math.max(1, Math.ceil(m.hp * g[0])); m._dead = false; seal(m, g); return; } }
      } catch (e) {}
      var ap = mapState.mobs && mapState.mobs[idx], apWas = !!(ap && ap._afkApostle && !ap._dead);
      var res = oKM.apply(this, arguments);
      try { if (apWas && ap._dead && on()) blast(ap); } catch (e) { console.warn('[AFK-finalboss] blast', e); }
      return res;
    };
  }
  var oBossKill = window.antharasOnBossKill;
  if (typeof oBossKill === 'function') window.antharasOnBossKill = function (bossName) {
    if (S()._afkFinal && (bossName === BOSS_NAME || / 死亡女神 席琳$/.test(String(bossName || '')))) { finish('win'); return; }
    if (S()._afkFinal) return;   // 使徒不是頭目，不會走到這裡
    return oBossKill.apply(this, arguments);
  };
  var oTick = window.tick;
  window.tick = function () {
    var t0 = S().ticks;
    try { return oTick.apply(this, arguments); }
    finally {
      try {
        var s = S();
        if (s._afkFinal && (player.dead || mapState.current !== MAP)) finish('lose', player.dead ? '倒下' : '離開神殿');
        if (player && player.afkPracStash && !(s._afkFinal && mode() === 'practice')) pracRestore();
        else if (S().ticks !== t0) timeline();
        var r2 = player && player.afkFinal2; if (r2 && r2.pending && !s._afkFinal && window.__afkRebirth2) { window.__afkRebirth2.finish('second', 'lose', '中途離開'); try { calcStats(); saveGame(); } catch (e) {} }
        var r = rec(); if (r && r.pending && !s._afkFinal) { player.afkFinal.pending = false; player.afkFinal.result = 'lose'; player.afkFinal.why = '中途離開'; sys('<span class="text-slate-300">與席琳的決戰中途中斷，視為挑戰失敗：得到光環「絕望轉生者」。</span>'); try { calcStats(); saveGame(); } catch (e) {} }
      } catch (e) { console.warn('[AFK-finalboss] tick', e); }
      try { renderClock(); } catch (e) { console.warn('[AFK-finalboss] countdown', e); }
    }
  };

  // ── 入口 ──
  window.afkFinalEnter = function () {
    if (!player) return;
    if (!dreamOn()) { sys('<span class="text-red-400">只有在席琳夢域鏡的世界裡，才能走進死亡之海。</span>'); return; }
    if (rec()) { sys('<span class="text-slate-300">你已經面對過死亡女神了。每個靈魂只有一次機會。</span>'); return; }
    if (!(player.rebirth > 0) && (player.lv || 1) < 100) { sys('<span class="text-red-400">需要 Lv100 才能踏進死亡之海（已轉生的角色不受限）。</span>'); return; }
    if (S().antharas || S().riftRun || S().prideClimb) { sys('<span class="text-amber-300">你正身在其他副本之中。</span>'); return; }
    var go = function () {
      player.afkFinal = { result: 'lose', pending: true, at: Date.now() };   // 進場就算用掉這次機會（中途重新整理＝失敗）
      var s = S(); s._afkFinal = true; s._afkFinalSpawned = false; s.antharas = 1; s._antAdvance = false; s._afkFinalMode = 'first';
      try { saveGame(); } catch (e) {}
      sys('<span class="font-bold" style="color:#7dd3fc;">你沉入死亡之海。水壓碾過胸口，四周是無數睜著眼睛的亡者——' + MAP_NAME + '到了。</span><span class="text-amber-200">區內無法傳送；20 分鐘內打倒死亡女神，否則萬物歸於死。</span>');
      enterOblivionMap(MAP);
      renderClock();
      try { if (!document.getElementById('item-modal').classList.contains('hidden')) closeModal(); } catch (e) {}
      try { updateUI(); } catch (e) {}
    };
    var msg = '⚠ 最終決戰：死亡女神 席琳\n\n每個角色只能挑戰一次——進場就算用掉，倒下、回村或中途重新整理都算失敗。\n打倒：光環「勝者的榮耀」（轉生時六大主屬性傳承），當場點亮神話＋天上全部卡冊。\n失敗：光環「絕望轉生者」，轉生時送一件解除封印的聖衣。\n兩種結果都會開放冥王域的輪迴轉生。\n\n確定要進入嗎？';
    if (window.AFK_UI && AFK_UI.confirm) AFK_UI.confirm({ title: '最終決戰', message: msg, okText: '沉入死亡之海', cancelText: '再準備一下', danger: true, onOk: go });
    else if (confirm(msg)) go();
  };

  // 二轉／單人重打的進場（條件與紀錄由 afk-rebirth2 處理）
  var startMode = function (md, line) {
    var s = S(); s._afkFinal = true; s._afkFinalSpawned = false; s.antharas = 1; s._antAdvance = false; s._afkFinalMode = md;
    try { saveGame(); } catch (e) {}
    sys(line);
    enterOblivionMap(MAP);
    renderClock();
    try { if (!document.getElementById('item-modal').classList.contains('hidden')) closeModal(); } catch (e) {}
    try { updateUI(); } catch (e) {}
  };

  // ── 單人練習（Ping 11-18 16:16／16:29）：照單人試煉——HP 4 億、AC −100、減傷 30、魔防 500、四屬性抗性 400；
  //    席琳不出手、不召喚使徒、沒有時間封印；傭兵不跟（寄放、結束歸隊），寵物、召喚物、守衛照帶（11-18 16:42 改）；任何角色都能進、次數不限。
  //    11-24 起照單人試煉實戰（凝視、使徒、擁抱回血都有）。3／5／10／20 分鐘；沒有獎勵、不算挑戰紀錄；藥水與箭不消耗。結束列出傷害細項（借木人場的細項）。
  var PRAC_SECS = [180, 300, 600, 1200];
  var pracOn = function () { return on() && mode() === 'practice'; };
  var pracArrow = null;
  (function () {   // 不消耗：藥水（consume）與箭（consumeArrow）
    var oc = window.consume;
    if (typeof oc === 'function' && !oc.__afkPrac) {
      var fc = function (item) { try { var d = item && DB.items[item.id]; if (pracOn() && d && (d.type === 'pot' || d.type === 'heal' || d.type === 'buff')) { try { renderTabs(); } catch (e) {} return; } } catch (e) {} return oc.apply(this, arguments); };
      fc.__afkPrac = true; window.consume = fc; try { (0, eval)('consume = window.consume'); } catch (e) {}
    }
    var oa = window.consumeArrow;
    if (typeof oa === 'function' && !oa.__afkPrac) {
      var fa = function () {
        if (!pracOn()) return oa.apply(this, arguments);
        var a = player && player.eq && player.eq.arrow, keep = a ? a.cnt : null;
        var r = oa.apply(this, arguments);
        try { if (a && keep != null) { a.cnt = keep; if (!player.eq.arrow) player.eq.arrow = a; } } catch (e) {}
        return r;
      };
      fa.__afkPrac = true; window.consumeArrow = fa; try { (0, eval)('consumeArrow = window.consumeArrow'); } catch (e) {}
    }
  })();
  window.afkFinalPractice = function () {
    if (!player) return;
    if (S()._afkFinal || S().antharas || S().riftRun || S().prideClimb) { sys('<span class="text-amber-300">你正身在其他副本之中。</span>'); return; }
    var sel = document.getElementById('afk-prac-sec'), gz = document.getElementById('afk-prac-gaze');
    var sec = Number(sel && sel.value) || 1200; if (PRAC_SECS.indexOf(sec) < 0) sec = 1200;
    var s = S(); s._afkPracSec = sec; s._afkPracGaze = true; s._afkPracT0 = null;
    // 11-18 16:42（Ping）：模擬次元突破者的單人試煉——傭兵不跟（先寄放，結束後回來）；寵物、召喚物、守衛照帶
    if ((player.allies || []).length) { player.afkPracStash = player.allies; player.allies = []; try { if (typeof renderSquadPanel === 'function') renderSquadPanel(); } catch (e) {} }
    try { if (window.__afkBrkExt) window.__afkBrkExt.start(); } catch (e) {}
    startMode('practice', '<span class="font-bold" style="color:#a5f3fc;">你沉入死亡之海練習。席琳只是看著你，沒有出手。</span><span class="text-cyan-200">單人練習 ' + (sec / 60) + ' 分鐘（照單人試煉實戰）：沒有獎勵、不算挑戰紀錄，藥水與箭不消耗；打倒席琳、時間到或離開就結算。</span>');
  };
  // 寄放的傭兵回到隊伍（結算時；中途重新整理的話，讀檔後下一刻補回）
  var pracRestore = function () {
    var st = player && player.afkPracStash; if (!st) return;
    delete player.afkPracStash;
    player.allies = (player.allies || []).concat(st.filter(function (a) { return a && (player.allies || []).indexOf(a) < 0; }));
    try { if (typeof renderSquadPanel === 'function') renderSquadPanel(); } catch (e) {}
  };
  var pracEnd = function (result, why) {
    var s = S(), t = s.ticks || 0, m = (mapState.mobs || []).filter(function (x) { return x && x._afkFinal; })[0];
    var sec = s._afkPracT0 != null ? Math.max(1, (t - s._afkPracT0) / SEC) : 1;
    var X = window.__afkBrkExt, tot = X ? X.total() : (m ? m.hp - Math.max(0, m.curHp) : 0), html = X ? X.html(sec) : '';
    try { if (X) X.stop(); } catch (e) {}
    s._afkFinal = false; s._afkFinalSpawned = false; s._afkFinalNovice = false; s.antharas = 0; s._antAdvance = false; s._afkFinalMode = null; s._afkGazeUntil = 0;
    pracRestore();
    renderClock();
    var dps = tot / sec, fmt = function (v) { return Math.round(v).toLocaleString(); };
    var PH = TDEF.practice.hp, bossDmg = m ? Math.max(0, m.hp - Math.max(0, m.curHp)) : (result === 'win' ? PH : tot), bdps = bossDmg / sec, need = PH / FB.limit;
    var mmss = function (x) { x = Math.round(x); return x >= 3600 ? '超過 1 小時' : Math.floor(x / 60) + ' 分 ' + (x % 60) + ' 秒'; };
    var head = '<div class="text-sm leading-relaxed"><div class="font-bold text-sky-300 mb-1">🌊 單人練習結算（' + (why || (result === 'win' ? '打倒席琳' : '結束')) + '）</div>'
      + '<div>時間 ' + mmss(sec) + '・總傷害 <b>' + fmt(tot) + '</b>・平均每秒 <b class="text-amber-300">' + fmt(dps) + '</b></div>'
      + '<div class="mt-1">席琳實際掉血 <b>' + fmt(bossDmg) + '</b>（' + (Math.round(bossDmg / PH * 1000) / 10) + '%）・每秒 <b class="text-amber-300">' + fmt(bdps) + '</b></div>'
      + '<div class="text-xs mt-1 ' + (bdps >= need ? 'text-emerald-300' : 'text-rose-300') + '">單人試煉要在 20 分鐘內打掉 ' + fmt(PH) + '，平均每秒至少 ' + fmt(need) + '。'
      + (result === 'win' ? '你打倒了席琳。' : bdps >= need ? '照這個速度約 ' + mmss(PH / bdps) + ' 打得完。' : '照這個速度 20 分鐘只能打掉約 ' + Math.min(99, Math.round(bdps * FB.limit / PH * 100)) + '%，還打不完。') + '</div>'
      + '<div class="text-slate-400 text-xs mt-1">總傷害含打使徒的部分；能不能打完看「席琳實際掉血」。</div></div>';
    sys('<span class="text-sky-300 font-bold">單人練習結束：' + mmss(sec) + '，總傷害 ' + fmt(tot) + '，平均每秒 ' + fmt(dps) + '。</span>');
    try { if (!player.dead) { setMapSelectors(typeof getLastTown === 'function' ? getLastTown() : 'town_aden'); changeMap(true); } } catch (e) {}
    try { calcStats(); updateUI(); saveGame(); } catch (e) {}
    try {
      var body = head + '<div class="m-train-list brk" style="max-height:none;overflow:visible;margin-top:8px">' + html + '</div>';
      var old = document.getElementById('afk-prac-result'); if (old) old.remove();
      var ov = document.createElement('div'); ov.id = 'afk-prac-result';
      ov.style.cssText = 'position:fixed;inset:0;z-index:10000;background:rgba(2,6,23,.72);display:flex;align-items:center;justify-content:center;padding:16px;';
      ov.innerHTML = '<div style="width:min(440px,94vw);max-height:90vh;display:flex;flex-direction:column;background:#0f172a;border:1px solid #155e75;border-radius:12px;padding:14px;">'
        + '<div style="overflow-y:auto;flex:1 1 auto;min-height:0">' + body + '</div>'
        + '<button type="button" data-close="1" class="btn mt-3 py-2 bg-slate-800 border-slate-600" style="flex:none">關閉</button></div>';
      var lay = null, close = function () { if (ov.parentNode) ov.remove(); };
      ov.addEventListener('click', function (e) { if (e.target === ov || (e.target.closest && e.target.closest('[data-close]'))) { if (lay && window.AFK_UI) AFK_UI.closeLayer(lay); else close(); } });
      document.body.appendChild(ov);
      lay = (window.AFK_UI && AFK_UI.openLayer) ? AFK_UI.openLayer(close) : null;
    } catch (e) { console.warn('[AFK-finalboss] 練習結算', e); }
  };
  (window.__afkGoddessCards = window.__afkGoddessCards || []).push(function (box) {
    var busy = !!(S()._afkFinal || S().antharas || S().riftRun || S().prideClimb);
    box.insertAdjacentHTML('beforeend',
      '<div id="afk-prac-card" class="bg-slate-950/80 border border-cyan-800 rounded p-3 text-sm leading-relaxed">'
      + '<div class="font-bold mb-1 text-cyan-300">🎯 單人練習：測自己的傷害</div>'
      + '<div class="text-slate-200 text-xs">跟單人試煉一模一樣的席琳：HP 4 億、AC −100、減傷 30、魔防 500、四屬性抗性 400；席琳不出手，但會用凝視壓低你的傷害、召喚使徒（使徒在場時席琳受到的傷害降低，最後階段還會替她回血）。'
      + '跟次元突破者的單人試煉一樣只有你自己：<b>傭兵不跟</b>（先寄放，結束後回到隊伍），寵物、召喚物、守衛照帶。任何角色都能進、次數不限；沒有獎勵、不算挑戰紀錄，藥水與箭不消耗。結束時列出每個人、每種傷害的細項。</div>'
      + '<div class="flex flex-wrap gap-3 items-center mt-2 text-xs"><label>時間 <select id="afk-prac-sec" class="bg-slate-900 border border-slate-600 rounded px-1 py-0.5">'
      + PRAC_SECS.map(function (v) { return '<option value="' + v + '"' + (v === 1200 ? ' selected' : '') + '>' + (v / 60) + ' 分鐘</option>'; }).join('') + '</select></label>'
      + '</div></div>'
      + '<button type="button" class="btn py-2 text-sm font-bold ' + (busy ? 'bg-slate-700 border-slate-600 opacity-60 cursor-not-allowed' : 'bg-cyan-950 hover:bg-cyan-900 border-cyan-600') + '" ' + (busy ? 'disabled' : '') + ' onclick="afkFinalPractice()">🎯 開始單人練習</button>');
  });

  // ── Ping 11-12 03:45：女神挑戰（最終決戰／一轉女神、二轉決戰、單人試煉、終焉階層）從席琳祈禱視窗搬到席琳神殿的新 NPC「死亡女神 席琳」──
  //   其他外掛（afk-finaltiers）把自己的卡片推進 window.__afkGoddessCards；面板打開或重畫時依序畫出來。
  var GODDESS_NPC = 'npc_afk_goddess', GODDESS_T = '女神挑戰';
  window.__afkGoddessCards = window.__afkGoddessCards || [];
  var renderGoddess = function (div) {
    if (!div) return;
    div.innerHTML = '<div class="p-4 flex flex-col gap-3"><div class="flex gap-3 items-center"><img src="assets/ui/afk_final_shilen_portrait.webp" alt="" style="width:96px;height:96px;object-fit:cover;border-radius:8px;border:1px solid #155e75;flex:none">'
      + '<div class="afk-lore">「孩子……你終於走到夢的盡頭了。回去吧……別再往下沉了。」</div></div></div>';
    var box = div.firstChild;
    window.__afkGoddessCards.forEach(function (fn) { try { fn(box); } catch (e) { console.warn('[AFK-finalboss] goddess card', e); } });
  };
  window.renderGoddessPanel = renderGoddess;
  window.__afkRepaintGoddess = function () { try { var el = document.getElementById('interaction-content'); if (el && el.querySelector('#afk-final-card')) renderGoddess(el); } catch (e) {} };
  try {
    var KG = window.__afkNpcKit;
    if (KG) {
      KG.addNpc('town_sherine', { id: GODDESS_NPC, n: BOSS_NAME, title: GODDESS_T, type: 'quest', classicHide: true, d: '沉在死亡之海底下的水之女神。一轉女神、二轉決戰、單人試煉、終焉階層都從她這裡進入。' });
      if (typeof NPC_SPR !== 'undefined' && !NPC_SPR.shilen_goddess) NPC_SPR.shilen_goddess = { g: 'shilen_goddess', f: 12, shadow: false };
      if (typeof NPC_SPR_FIXED !== 'undefined') NPC_SPR_FIXED[GODDESS_NPC] = 'shilen_goddess';
      try { if (typeof TOWN_NPC_POS_OVERRIDE !== 'undefined') (TOWN_NPC_POS_OVERRIDE.town_sherine = TOWN_NPC_POS_OVERRIDE.town_sherine || {})[GODDESS_NPC] = [60, 40]; } catch (e) {}
      KG.hookNpc(GODDESS_NPC, BOSS_NAME, GODDESS_T, renderGoddess);
    }
  } catch (e) { console.warn('[AFK-finalboss] goddess npc', e); }
  // 最終決戰卡
  {
    window.__afkGoddessCards.unshift(function (box) {
      var r;
      {
        var rr = rec(), ok = dreamOn() && !rr && ((player.rebirth > 0) || (player.lv || 1) >= 100);
        var st = rr ? (rr.result === 'win' && !rr.pending ? '<span class="text-amber-300">已通關（勝者的榮耀）</span>' : '<span class="text-fuchsia-300">已挑戰（絕望轉生者）</span>') : (dreamOn() ? '<span class="text-sky-300">可挑戰一次</span>' : '<span class="text-slate-400">需在席琳夢域鏡中</span>');
        box.insertAdjacentHTML('beforeend',
          '<div id="afk-final-card" class="bg-slate-950/80 border border-sky-700 rounded p-3 text-sm leading-relaxed">'
          + '<div class="font-bold mb-1 text-sky-300">🌊 最終決戰：' + BOSS_NAME + '（' + st + '）</div>'
          + '<div class="afk-lore">「你在夢裡殺過的每一個，都會回到我身邊。那麼你呢？」</div>'
          + '<div class="text-slate-200 text-xs"><span class="afk-lore">殷海薩的神諭：「那一半的她要掀起第二次諸神之戰。沉下去，斬斷源頭。」</span><br>夢的最底層是死亡之海。席琳——殷海薩被放逐的長女、六龍之母、魔族追隨的女神、死亡世界的主人——在沉沒神殿等著你。'
          + '每個角色只能挑戰一次；打倒得到「勝者的榮耀」，失敗得到「絕望轉生者」。<b>沒有挑戰過，冥王域不會為你開啟輪迴。</b></div></div>'
          + '<button type="button" class="btn py-3 text-base font-bold ' + (ok ? 'bg-sky-950 hover:bg-sky-900 border-sky-500' : 'bg-slate-700 border-slate-600 opacity-60 cursor-not-allowed') + '" ' + (ok ? '' : 'disabled') + ' onclick="afkFinalEnter()">'
          + (rr ? '已面對過死亡女神' : (!dreamOn() ? '需在席琳夢域鏡中' : (ok ? '🌊 沉入死亡之海（最終決戰）' : '需要 Lv100'))) + '</button>');
        if (window.__afkRebirth2 && window.__afkRebirth2.card) box.insertAdjacentHTML('beforeend', window.__afkRebirth2.card());
      }
      return r;
    });
  }

  // ── 冥王域：沒挑戰過不能輪迴；轉生時套用光環 ──
  var oHades = window.enterHades;
  if (typeof oHades === 'function') {
    window.enterHades = function () {
      var r = rec();
      if (!(player.rebirth > 0) && (!r || r.pending)) { sys('<span class="text-red-400">冥王域的門扉後傳來低語：「先去見我。」——沒有挑戰過最終頭目「' + BOSS_NAME + '」，無法輪迴轉生。（席琳神殿・席琳夢域鏡）</span>'); return; }
      return oHades.apply(this, arguments);
    };
    window.unlockHades = window.enterHades;
  }
  var oReb = window.doRebirth;
  if (typeof oReb === 'function') {
    window.doRebirth = function () {
      var before = player && player.rebirth || 0, r = oReb.apply(this, arguments);
      try { if (!(before > 0) && player.rebirth > 0) applyRebirthGift(); } catch (e) { console.warn('[AFK-finalboss] 轉生', e); }
      return r;
    };
    // 確認視窗的 go() 在稍後執行：用 rebirth 值變化偵測
    var lastReb = null, lastP = null;
    var watch = function () { try { if (!player || !player.cls) return; var v = player.rebirth || 0; if (lastP === player && lastReb === 0 && v > 0) applyRebirthGift(); lastReb = v; lastP = player; } catch (e) {} };
    setInterval(watch, 500);
  }
  function applyRebirthGift() {
    var r = rec(); if (!r || r.rebirthApplied) return;
    r.rebirthApplied = true;
    if (r.result === 'win' && r.panel && player.base && player.alloc) {
      var pn = player.panacea || {};
      // Ping 11-28 15:34：覺醒職業 0 轉時能力上限保留 200（平常練功用），但勝者傳承比照一般 0 轉，最多 100
      var cap = (window.__afkAwaken && typeof window.__afkAwaken.isAw === 'function' && window.__afkAwaken.isAw(player)) ? 100 : 200;
      PANEL.forEach(function (k) {
        var rfd = (player._afkRebirthRefund && Number(player._afkRebirthRefund[k])) || 0;   // 轉生收回的升級點數不算進來（不然傳承會把收回的補回去）
        var want = Math.min(cap, Math.floor(r.panel[k] || 0)), cur = (player.base[k] || 0) + (player.alloc[k] || 0) + (pn[k] || 0) + rfd;
        if (want > cur) player.base[k] = (player.base[k] || 0) + (want - cur);
      });
      sys('<span class="text-amber-200 font-bold">勝者的榮耀：打倒席琳時的六大主屬性傳承到了新生的身軀。</span>');
    }
    if (r.result !== 'win' && !r.gifted) { var g = samsaraGift(player); r.gifted = true; if (g) sys('<span class="text-amber-300 font-bold">冥王域的盡頭，席琳留下的聖衣在等你：' + g + '（解除封印）。</span>'); }
    try { calcStats(); player.hp = player.mhp; player.mp = player.mmp; updateUI(); saveGame(); } catch (e) {}
  }

  // ── 光環 ──
  if (typeof window.recomputeStats === 'function') {
    var oRe = window.recomputeStats;
    window.recomputeStats = function () {
      var desp = lost() && player && player.rebirth > 0;
      despairOn = !!desp;
      var r;
      try { r = oRe.apply(this, arguments); } finally { despairOn = false; }
      try {
        if (won() && player && player.d) {
          var d = player.d;
          ['resFire', 'resWater', 'resWind', 'resEarth', 'resNone'].forEach(function (k) { d[k] = (Number(d[k]) || 0) + 100; });
          d.ac = (Number(d.ac) || 0) - 50; d.mr = (Number(d.mr) || 0) + 50; d.dr = (Number(d.dr) || 0) + 10;
        }
      } catch (e) {}
      return r;
    };
  }
  // 勝者的榮耀：全能力 +50（力量、敏捷、體質、智力、精神、魅力；玩家 2026-11-03 確認）——掛在核心「屬性換算戰鬥數值」之前，HP、傷害、命中都吃得到；跟轉生的面板 +50 分開算
  var WIN_ATTR = 50;
  var oBoostW = window.__afkAttrBoost;
  window.__afkAttrBoost = function (p, d) {
    try { if (p && d && p === player && !p.classicMode && won(p)) ['str', 'dex', 'con', 'int', 'wis', 'cha'].forEach(function (k) { d[k] = (Number(d[k]) || 0) + WIN_ATTR; }); } catch (e) {}
    if (typeof oBoostW === 'function') return oBoostW.apply(this, arguments);
  };
  // 絕望轉生者：HP 成長以體質 200 計（體質 100 以上依 80→100 的成長延伸）
  var despairOn = false;
  if (typeof window.getConGrowth === 'function') {
    var oCG = window.getConGrowth;
    window.getConGrowth = function (con, cls) {
      if (!despairOn) return oCG.apply(this, arguments);
      var a = oCG.call(this, 100, cls), b2 = oCG.call(this, 80, cls);
      return Math.max(oCG.apply(this, arguments), a + (a - b2) / 20 * 100);
    };
  }
  // 勝者的榮耀：受到一般攻擊 10% 閃避
  if (typeof window.enemyPhysicalAttack === 'function') {
    var oEPA = window.enemyPhysicalAttack;
    window.enemyPhysicalAttack = function (mob) {
      if (won() && !player.dead && Math.random() < 0.10) {
        log('<span class="font-bold" style="color:#fde047;">【勝者的榮耀】</span>你輕身避開了 ' + ((mob && mob.n) || '敵人') + ' 的攻擊。');
        return;
      }
      return oEPA.apply(this, arguments);
    };
  }

  window.__afkFinalBoss = { TIER: TIER, tierK: tierK, tierHpK: tierHpK, mode: mode, startMode: startMode, dreamOn: dreamOn, MAP: MAP, BOSS_NAME: BOSS_NAME, ADD_NAME: ADD_NAME, cfg: FB, hpScale: hpScale, partyN: partyN, rec: rec, won: won, lost: lost, on: on, finish: finish, timeline: timeline, summon: summon, applyRebirthGift: applyRebirthGift, clockState: clockState, renderClock: renderClock };
  console.log('[AFK-finalboss] 已啟用：最終頭目 死亡女神 席琳（死亡之海・席琳的沉沒神殿）');
})();

}catch(e){try{console.error("[pack] afk-finalboss.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-rebirth2.js */
/* ============================================================================
 * afk-rebirth2.js — 二轉（第二次轉生）與二轉決戰（玩家 2026-10-26 指定）
 *
 * 條件：已轉生一次、集齊八職業「不屈的命運」，並挑戰過「二轉決戰：死亡女神 席琳」（每個角色一次）。
 *   二轉決戰：規則同第一次最終決戰（席琳夢域鏡中、席琳神殿祈禱視窗進入、20 分鐘、中途離開＝失敗），但席琳方所有傷害 +5%。
 * 結果：
 *   ‧打贏 → 光環「次元突破者」（11-07 起不再給 GM 道具）、取得天堂XXX 的資格（建設中）。
 *       代價：不能當別人的傭兵，也不能招募傭兵——只能自己一個人。
 *       單人試煉（2026-10-26 改成只有一次）：席琳方傷害 −100%；席琳 HP 4 億、AC −100、減傷 30、魔防 500、四屬性抗性 400（afk-finalboss TDEF.solo）。
 *         打贏：可以再當別人的傭兵，也可以招募傭兵；打輸：永遠不能當傭兵，但可以開始招募別人（次元突破者以外的角色）。
 *   ‧打輸 → 光環「封印輪迴」：失去進入席琳夢域鏡的資格（仍然可以當傭兵）；不屈者意志也無法再賦予。
 *   ‧只有決戰勝利才會開放冥王域的第二次轉生。
 * 二轉：消耗八顆不屈的命運（每職業一顆）、需 Lv150（滿等）；等級回 1、經驗歸零，保留目前的等級 HP／MP；
 *   面板能力再 +50（近／遠／魔傷害與命中、額外魔法點數、四屬性抗性、魔防、迴避 +50，AC −50）、等級上限 150 → 200。
 * ========================================================================== */
(function () {
  'use strict';
  var FB = window.__afkFinalBoss, DS = window.__afkDreamStar;
  if (!FB || !DS) { console.warn('[AFK-rebirth2] 找不到最終頭目或暗夢星迴，略過'); return; }
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var sys = function (h) { try { logSys(h); } catch (e) {} };
  var rec2 = function (p) { p = p || P(); return p && p.afkFinal2 && typeof p.afkFinal2 === 'object' ? p.afkFinal2 : null; };
  var breaker = function (p) { var r = rec2(p); return !!(r && r.result === 'win' && !r.pending); };
  var soloDone = function (p) { var r = rec2(p); return !!(r && r.solo && !r.solo.pending); };
  var locked = function (p) { var r = rec2(p); return breaker(p) && !(r.solo && r.solo.result === 'win' && !r.solo.pending); };   // 不能當傭兵
  var noHire = function (p) { return breaker(p) && !soloDone(p); };   // 不能招募（單人試煉前）
  var sealedR = function (p) { var r = rec2(p); return !!(r && r.result === 'lose' && !r.pending); };
  var fates = function () { try { return DS.fateHave(); } catch (e) { return 0; } };
  var firstDone = function (p) { var r = p && p.afkFinal; return !!(r && !r.pending); };
  // （GM 道具 99999／99998 在 11-07 起不再發放）

  // ── 挑戰前公告：最低需求（2026-10-26 實測：二轉決戰模擬）──
  var NEED = '席琳的血量依進場時的隊伍人數調整（人數 ÷ 16），不需要湊滿 16 人。建議配備：全員時空變身（或聖衣）、全身昇華支配 +1 以上；16 人大約要打：+1 約 19 分鐘、+3 約 16 分鐘、+5 約 13 分鐘。'
    + '只有神話變身的隊伍，就算全身昇華 +5、神話卡冊全滿也打不完。';
  var TIER_N = { mythic: '神話', celestial: '天上', spacetime: '時空', samsara: '聖衣' };
  var readiness = function (p) {
    var party = 1 + (p.allies || []).filter(function (a) { return a && !a._downed; }).length;
    var f = p.poly && p.buffs && p.buffs.poly > 0 ? (TIER_N[p.poly.cardAscensionTier] || '一般') : '沒有變身';
    var asc = null; Object.keys(p.eq || {}).forEach(function (k) { var it = p.eq[k]; if (!it || !it.id || k === 'doll' || k === 'pet') return; var m = String(it.id).match(/~a(\d)/), v = m ? Number(m[1]) : -1; asc = asc == null ? v : Math.min(asc, v); });
    var ok = (f === '時空' || f === '聖衣') && asc != null && asc >= 1;
    return { ok: ok, text: '你目前：隊伍 ' + party + ' 人（席琳 HP ' + Math.round(Math.min(1, party / 16) * 100) + '%）、變身 ' + f + '、全身最低 ' + (asc == null ? '—' : asc < 0 ? '未昇華' : '昇華支配 +' + asc) + (ok ? '（達到建議配備）' : '（未達建議配備）') };
  };

  // ── 二轉決戰／單人重打 ──
  var canSecond = function (p) { return !!p && p.rebirth >= 1 && p.rebirth < 2 && firstDone(p) && !rec2(p) && fates() >= 8; };
  window.afkFinalEnter2 = function () {
    var p = P(); if (!p) return;
    if (!FB.dreamOn()) { sys('<span class="text-red-400">只有在席琳夢域鏡的世界裡，才能走進死亡之海。</span>'); return; }
    if (rec2(p)) { sys('<span class="text-slate-300">二轉決戰每個角色只有一次。</span>'); return; }
    if (!canSecond(p)) { sys('<span class="text-red-400">二轉決戰需要：已轉生一次、第一次最終決戰已挑戰過、集齊八職業的不屈的命運（目前 ' + fates() + '／8）。</span>'); return; }
    if (typeof state !== 'undefined' && (state.antharas || state.riftRun || state.prideClimb)) { sys('<span class="text-amber-300">你正身在其他副本之中。</span>'); return; }
    var go = function () {
      p.afkFinal2 = { result: 'lose', pending: true, at: Date.now() };
      FB.startMode('second', '<span class="font-bold" style="color:#f0abfc;">八顆不屈的命運在胸口發燙。死亡之海比上一次更冷——席琳記得你。</span><span class="text-amber-200">二轉決戰：席琳方所有傷害 +5%；區內無法傳送，20 分鐘內打倒她。</span>');
    };
    var rd = readiness(p);
    var msg = '⚠ 二轉決戰：死亡女神 席琳\n\n' + NEED + '\n' + rd.text + '\n\n每個角色只有一次——進場就算用掉，倒下、回村或中途重新整理都算失敗。席琳方所有傷害 +5%。\n打倒：光環「次元突破者」——不能當傭兵、也不能招募傭兵，直到「單人試煉」：一個人再打倒席琳一次（只有一次；席琳不出手，HP 4 億、20 分鐘），打贏才能再當別人的傭兵。\n失敗：光環「封印輪迴」——失去進入席琳夢域鏡的資格（仍可當傭兵）。\n只有決戰勝利才會開放冥王域的第二次轉生。\n\n確定要進入嗎？';
    if (window.AFK_UI && AFK_UI.confirm) AFK_UI.confirm({ title: '二轉決戰', message: msg, okText: '沉入死亡之海', cancelText: '再準備一下', danger: true, onOk: go });
    else if (confirm(msg)) go();
  };
  window.afkFinalSolo = function () {
    var p = P(); if (!p) return;
    if (!breaker(p)) { sys('<span class="text-slate-300">只有次元突破者需要這場試煉。</span>'); return; }
    if (soloDone(p)) { sys('<span class="text-slate-300">單人試煉只有一次，你已經面對過了。</span>'); return; }
    if (typeof state !== 'undefined' && (state.antharas || state.riftRun || state.prideClimb)) { sys('<span class="text-amber-300">你正身在其他副本之中。</span>'); return; }
    (p.allies || []).length && (p.allies = []);
    var go = function () {
    rec2(p).solo = { result: 'lose', pending: true, at: Date.now() };
    FB.startMode('solo', '<span class="font-bold" style="color:#a5f3fc;">你一個人沉入死亡之海。席琳看著你，沒有出手。</span><span class="afk-lore">「次元的彼端只有你自己。讓我看看，你一個人能走多遠。」</span><span class="text-amber-200">單人試煉：席琳不出手；HP 4 億、AC −100、減傷 30、魔防 500、四屬性抗性 400；20 分鐘內打倒她（只有一次）。</span>');
    };
    var msg = '⚠ 單人試煉：死亡女神 席琳\n\n只有一次——進場就算用掉，回村或中途重新整理都算失敗。\n席琳不會出手（傷害 −100%）。她的 HP 4 億、AC −100、減傷 30、魔防 500、四屬性抗性 400，20 分鐘時限（平均每秒約 33.3 萬）。\n她會用凝視壓低你的傷害；血量降到 75% 後召喚使徒，使徒在場時她受到的傷害降低，最後階段還會替她回血。\n傭兵不能跟，寵物、召喚物、守衛可以帶。沒把握的話，先去「單人練習」測一次。\n打贏：可以再當別人的傭兵，也可以招募傭兵。\n打輸：永遠不能當傭兵，但可以開始招募別人（次元突破者以外的角色）。\n\n確定要進入嗎？';
    if (window.AFK_UI && AFK_UI.confirm) AFK_UI.confirm({ title: '單人試煉', message: msg, okText: '一個人沉入死亡之海', cancelText: '再準備一下', danger: true, onOk: go });
    else if (confirm(msg)) go();
  };
  var finish = function (md, result, why) {
    var p = P(); if (!p) return;
    if (md === 'solo') {
      var r = rec2(p) || (p.afkFinal2 = { result: 'win' });
      r.solo = { result: result, pending: false, at: Date.now(), why: why || '' };
      if (result === 'win') sys('<span class="font-bold" style="color:#a5f3fc;">🏆 你一個人打倒了死亡女神。</span><span class="afk-lore">「……原來次元的彼端，也有人願意回頭伸出手。」</span><span class="text-amber-200">次元突破者：可以再當別人的傭兵，也可以招募傭兵了。</span>');
      else sys('<span class="text-slate-300">單人試煉失敗（' + (why || '挑戰失敗') + '）。</span><span class="afk-lore">「你選擇了一個人走。那就一直一個人走吧——但你可以帶著別人。」</span><span class="text-amber-200">你永遠不能當別人的傭兵了，但從現在起可以招募傭兵（次元突破者以外的角色）。</span>');
      return;
    }
    var r2 = p.afkFinal2 = p.afkFinal2 || {};
    r2.result = result; r2.pending = false; r2.at = Date.now(); r2.why = why || '';
    if (result === 'win') {
      // 玩家 11-07：次元突破者不再給 GM 道具
      (p.allies || []).length && (p.allies = []);
      sys('<span class="font-bold" style="color:#f0abfc;">🌌 席琳的身影碎成無數次元的裂縫。</span><span class="afk-lore">「你已經不屬於這個世界了。走吧——去另一個天堂。」</span>'
        + '<span class="text-fuchsia-200">得到光環「次元突破者」。從現在起不能當傭兵、也不能招募傭兵；自己單人再打倒一次席琳，才能再當別人的傭兵。冥王域的第二次轉生已開放。</span>');
    } else {
      p.sherineDream = false; try { applySherineTheme(); } catch (e) {}
      sys('<span class="font-bold text-slate-200">你再一次倒在沉沒神殿（' + (why || '挑戰失敗') + '）。</span><span class="afk-lore">「輪迴不是給你一次次重來的。這一次，我把門關上了。」</span>'
        + '<span class="text-fuchsia-200">得到光環「封印輪迴」：失去進入席琳夢域鏡的資格（仍然可以當傭兵）。決戰失敗，無法第二次轉生。</span>');
    }
  };
  var card = function () {
    var p = P(); if (!p || !(p.rebirth >= 1)) return '';
    var r = rec2(p), f = fates(), dream = FB.dreamOn(), st, btn = '';
    if (r && !r.pending) st = r.result === 'win' ? '<span class="text-fuchsia-300">次元突破者' + (!soloDone(p) ? '（尚未單人試煉）' : r.solo.result === 'win' ? '（單人試煉通過）' : '（單人試煉失敗）') + '</span>' : '<span class="text-slate-300">封印輪迴</span>';
    else st = canSecond(p) ? '<span class="text-sky-300">可挑戰一次</span>' : '<span class="text-slate-400">不屈的命運 ' + f + '／8' + (firstDone(p) ? '' : '、需先完成第一次決戰') + '</span>';
    if (!r) { var ok = canSecond(p) && dream; btn = '<button type="button" class="btn py-3 text-base font-bold ' + (ok ? 'bg-fuchsia-950 hover:bg-fuchsia-900 border-fuchsia-500' : 'bg-slate-700 border-slate-600 opacity-60 cursor-not-allowed') + '" ' + (ok ? '' : 'disabled') + ' onclick="afkFinalEnter2()">' + (ok ? '🌌 二轉決戰：沉入死亡之海' : (dream ? '條件未達成' : '需在席琳夢域鏡中')) + '</button>'; }
    else if (breaker(p) && !soloDone(p)) btn = '<button type="button" class="btn py-3 text-base font-bold bg-cyan-950 hover:bg-cyan-900 border-cyan-500" onclick="afkFinalSolo()">🗡️ 單人試煉：再次打倒席琳（只有一次；席琳方傷害 −100%）</button>';
    return '<div id="afk-final2-card" class="bg-slate-950/80 border border-fuchsia-800 rounded p-3 text-sm leading-relaxed">'
      + '<div class="font-bold mb-1 text-fuchsia-300">🌌 二轉決戰：死亡女神 席琳（' + st + '）</div>'
      + '<div class="afk-lore">「又是你。輪迴一次還不夠嗎？」</div>'
      + (!r ? '<div class="text-amber-300 text-xs font-bold">⚠ ' + NEED + '</div><div class="text-xs ' + (readiness(p).ok ? 'text-emerald-300' : 'text-red-300') + '">' + readiness(p).text + '</div>' : '')
      + '<div class="text-slate-200 text-xs">已轉生、第一次決戰已挑戰過、集齊八職業不屈的命運才能進入；席琳方所有傷害 +5%，每個角色一次。打倒＝「次元突破者」（不能當傭兵也不能招募，直到單人試煉：打贏＝恢復傭兵身分、打輸＝永遠不能當傭兵但可以招募）；失敗＝「封印輪迴」（失去席琳夢域鏡資格）。只有決戰勝利才開放冥王域的第二次轉生。</div>' + '<div class="text-cyan-200 text-xs mt-1"><b>單人試煉</b>（次元突破者才能進，只有一次）：一個人沉入死亡之海再打倒席琳一次。席琳不出手，但 HP 4 億、AC −100、減傷 30、魔防 500、四屬性抗性 400，20 分鐘內要打完（平均每秒約 33.3 萬）；她會用凝視壓低你的傷害，血量降到 75% 後開始召喚使徒，使徒在場時席琳受到的傷害降低、最後階段還會替她回血。傭兵不能跟，寵物、召喚物、守衛可以帶。打贏＝恢復傭兵身分；打輸＝永遠不能當傭兵，但可以招募別人。進場前可以先用下方的「單人練習」測自己打不打得完。</div>' + '</div>' + btn;
  };
  window.afkLineageW = function () { sys('<span class="text-fuchsia-200">次元的裂縫另一頭隱約傳來別的世界的聲音……天堂XXX 還在建設中，敬請期待。</span>'); };

  // ── 冥王域：第二次轉生 ──
  // 入口、確認後與公開 API 共用；不修改已完成二轉的舊角色紀錄。
  var hasFateCount = function (x, id) { return x && x.id === id && (x.cnt == null || (Number.isInteger(x.cnt) && x.cnt >= 1)); };
  var rebirthReason = function (p) {
    if (!p || p.dead || Number(p.rebirth) !== 1) return '需要存活且已完成一次轉生的角色。';
    if (!breaker(p)) return '必須打贏二轉決戰，失敗或尚未完成不能第二次轉生。';
    if (!Number.isFinite(p.lv) || p.lv < 150) return '第二次轉生需要 Lv150。';
    if (typeof state !== 'undefined' && (state.riftRun || state._afkFinal || state.antharas || state.prideClimb)) return '請先離開目前副本，再進入冥王域。';
    var ids = DS.FATE_IDS;
    var MW = window.__afkMatWh, mw = MW && MW.on && MW.on() ? MW : null;   // 11-25 Ping：倉庫裡的也算（轉生時從倉庫拿）
    if (!Array.isArray(ids) || ids.length !== 8 || new Set(ids).size !== 8 || !Array.isArray(p.inv) || !ids.every(function (id) {
      return p.inv.some(function (x) { return hasFateCount(x, id); }) || (mw && mw.wh(id) > 0);
    })) return '八職業的不屈的命運不齊（背包＋倉庫）。';
    return '';
  };
  var oHades = window.enterHades;
  window.enterHades = function () {
    var p = P(); if (!p || !(p.rebirth >= 1)) return oHades.apply(this, arguments);
    if (p.rebirth >= 2) { sys('<span class="text-slate-300">你已經走過兩次輪迴，冥王域不再為你開門。</span>'); return; }
    var why = rebirthReason(p);
    if (why) { sys('<span class="text-red-400">' + why + '</span>'); return; }
    var slot = typeof currentSlot !== 'undefined' ? currentSlot : null;
    var go = function () {
      if (P() !== p || (typeof currentSlot !== 'undefined' && currentSlot !== slot)) return;
      doRebirth2();
    };
    var msg = '⚰️ 第二次轉生\n\n消耗八顆不屈的命運。等級回到 1、經驗歸零（保留目前的等級 HP／MP，屬性、技能、裝備、背包都保留），傳送回說話之島。\n獲得：面板能力再 +50、等級上限 200。\n確定要進入嗎？';
    if (window.AFK_UI && AFK_UI.confirm) AFK_UI.confirm({ title: '⚰️ 第二次轉生', message: msg, okText: '進入冥王域', cancelText: '取消', danger: true, onOk: go });
    else if (confirm(msg)) go();
  };
  window.unlockHades = window.enterHades;
  function collectWarehouseFates(p) {
    var missing = DS.FATE_IDS.filter(function (id) {
      return !p.inv.some(function (item) { return hasFateCount(item, id); });
    });
    if (!missing.length) return true;

    var mw = window.__afkMatWh;
    if (!mw || !mw.on() || typeof loadWarehouse !== 'function' || typeof whTxnCommit !== 'function') return false;
    var warehouse = loadWarehouse();
    var sources = missing.map(function (id) {
      return warehouse.items.find(function (item) { return item && !item.lock && hasFateCount(item, id); });
    });
    if (sources.some(function (item) { return !item; })) return false;

    // 同一次倉庫交易補齊八職材料。中途背包放不下時，先前取出的材料也一起還原。
    var snapshot = whTxnSnapshot();
    try {
      for (var i = 0; i < sources.length; i++) {
        var item = sources[i];
        if (item.cnt > 1) item.cnt--;
        else warehouse.items.splice(warehouse.items.indexOf(item), 1);
        gainItem(item.id, 1, true, true);
        if (!p.inv.some(function (entry) { return hasFateCount(entry, item.id); })) {
          whTxnRestore(snapshot);
          return false;
        }
      }
      return whTxnCommit(warehouse, snapshot);
    } catch (e) {
      whTxnRestore(snapshot);
      return false;
    } finally {
      mw.flush();
    }
  }
  var doRebirth2 = function () {
    var p = P(), why = rebirthReason(p);
    if (!why && !collectWarehouseFates(p)) why = '從倉庫取出不屈的命運失敗，請稍後再試。';
    if (why) { sys('<span class="text-red-400">' + why + '</span>'); return { ok: false, reason: why }; }
    var ids = DS.FATE_IDS;
    var consumed = new Set();
    ids.forEach(function (id) { var it = p.inv.find(function (x) { return hasFateCount(x, id); }); consumed.add(it); it.cnt = (it.cnt == null ? 1 : it.cnt) - 1; });
    p.inv = p.inv.filter(function (x) { return !consumed.has(x) || x.cnt > 0; });
    var lvNow = p.lv || 1, hpA = 0, mpA = 0, hp1 = 0, mp1 = 0;
    try { calcStats(); hpA = p.mhp; mpA = p.mmp; p.lv = 1; calcStats(); hp1 = p.mhp; mp1 = p.mmp; } catch (e) {}
    p.rebirthHpKeep = (Number(p.rebirthHpKeep) || 0) + Math.max(0, Math.round(hpA - hp1));
    p.rebirthMpKeep = (Number(p.rebirthMpKeep) || 0) + Math.max(0, Math.round(mpA - mp1));
    p.rebirth = 2; p.lv = 1; p.exp = 0;
    try { calcStats(); } catch (e) {}
    p.hp = p.mhp; p.mp = p.mmp;
    sys('<span class="c-sherine font-bold">第二次輪迴已畢。</span><span class="text-fuchsia-200">八顆不屈的命運化成光，嵌進你的靈魂——回到 Lv1（保留 Lv' + lvNow + ' 的等級 HP／MP），面板能力再 +50、等級上限 200。</span>');
    try { setMapSelectors('town_talking'); changeMap(true); } catch (e) {}
    try { updateUI(); renderTabs(true); saveGame(); } catch (e) {}
    return { ok: true };
  };
  // 時空裂痕入口的冥王域按鈕文字
  if (typeof window.renderRiftEntrance === 'function') {
    var oEnt = window.renderRiftEntrance;
    window.renderRiftEntrance = function (container) {
      var r = oEnt.apply(this, arguments);
      try {
        var b = container && container.querySelector('#afk-hades-btn'), p = P();
        if (b && p && p.rebirth >= 1) {
          var r2 = rec2(p);
          b.textContent = p.rebirth >= 2 ? '⚰️ 時空裂痕-冥王域（已完成第二次轉生）'
            : '⚰️ 時空裂痕-冥王域・第二次轉生（不屈的命運 ' + fates() + '／8、二轉決戰' + (breaker(p) ? '勝利' : sealedR(p) ? '失敗，無法二轉' : '未完成') + '、需 Lv150）';
        }
      } catch (e) {}
      return r;
    };
  }

  // ── 二轉效果：面板再 +50、等級上限 200 ──
  var oRe = window.recomputeStats;
  window.recomputeStats = function () {
    var r = oRe.apply(this, arguments);
    try {
      var p = typeof player !== 'undefined' ? player : null;
      if (p && p.rebirth >= 2 && p.d) {
        var d = p.d;
        ['meleeDmg', 'meleeHit', 'rangedDmg', 'rangedHit', 'magicDmg', 'magicHit', 'extraMp', 'resFire', 'resWater', 'resWind', 'resEarth', 'mr', 'er'].forEach(function (k) { d[k] = (Number(d[k]) || 0) + 50; });
        d.ac = (Number(d.ac) || 0) - 50; d.itemSp = (Number(d.itemSp) || 0) + 50;
      }
    } catch (e) {}
    return r;
  };
  var oCap = window.__afkLvCap;
  window.__afkLvCap = function (p) { return (p && p.rebirth >= 2) ? 200 : (oCap ? oCap(p) : 100); };
  if (typeof window.getExpReq === 'function') {
    var oReq = window.getExpReq;
    window.getExpReq = function (lv) { if (lv >= 150 && lv < 200) { var b = oReq(99); return isFinite(b) ? Math.floor(b * (1 + 0.1 * (lv - 99))) : b; } return oReq.apply(this, arguments); };
  }
  if (typeof window.getExpGainMult === 'function') {
    var oGain = window.getExpGainMult;
    window.getExpGainMult = function (lv) { if (lv >= 150 && lv < 200) return 1; return oGain.apply(this, arguments); };
  }

  // ── 次元突破者：不能招募、也不能被招募（單人打倒席琳後可再當傭兵）──
  // 存檔原文沒變就沿用上次判定（回城刷新 7 名隊員時，每名都要整份 JSON.parse 一次）
  var lockCache = {};
  var slotLocked = function (slotN) {
    try {
      var raw = _saveUnwrap(_lzGet('lineage_idle_save_' + slotN)).payload; if (!raw) return false;
      var c = lockCache[slotN]; if (c && c.raw === raw) return c.v;
      var v = locked(JSON.parse(raw).p); lockCache[slotN] = { raw: raw, v: v }; return v;
    } catch (e) { return false; }
  };
  if (typeof window.toggleAlly === 'function') {
    var oToggle = window.toggleAlly;
    window.toggleAlly = function (slotN) {
      var p = P();
      var active = p && (p.allies || []).some(function (a) { return a && String(a._slot) === String(slotN); });
      if (p && !active) {
        if (noHire(p)) { sys('<span class="text-red-400">次元突破者只能靠自己——單人試煉之前不能招募傭兵。</span>'); return; }
        if (slotLocked(slotN)) { sys('<span class="text-red-400">存檔 ' + slotN + ' 的角色是次元突破者，不能當別人的傭兵（單人試煉打贏才行）。</span>'); return; }
      }
      return oToggle.apply(this, arguments);
    };
  }
  if (typeof window.buildAlly === 'function') {
    var oBuild = window.buildAlly;
    window.buildAlly = function (slotN) { var p = P(); if ((p && noHire(p)) || slotLocked(slotN)) return null; return oBuild.apply(this, arguments); };
  }
  if (typeof window.allyActiveCap === 'function') {
    var oAC = window.allyActiveCap;
    window.allyActiveCap = function () { var p = P(); return p && noHire(p) ? 0 : oAC.apply(this, arguments); };
  }
  // ── 封印輪迴：不能開啟席琳夢域鏡 ──
  if (typeof window.toggleSherineDream === 'function') {
    var oDream = window.toggleSherineDream;
    window.toggleSherineDream = function () {
      var p = P();
      if (p && sealedR(p) && !p.sherineDream) { sys('<span class="text-slate-300">封印輪迴的光環鎖住了夢的入口——你再也進不了席琳夢域鏡。</span>'); return; }
      return oDream.apply(this, arguments);
    };
  }
  setInterval(function () {
    try {
      var p = P(); if (!p) return;
      if (sealedR(p) && p.sherineDream) { p.sherineDream = false; try { applySherineTheme(); } catch (e) {} }
      if (noHire(p) && (p.allies || []).length) { p.allies = []; sys('<span class="text-fuchsia-200">次元突破者只能靠自己——傭兵已全部解散。</span>'); try { calcStats(); updateUI(); } catch (e) {} }
      var r2 = rec2(p); if (r2 && r2.solo && r2.solo.pending && !(typeof state !== 'undefined' && state._afkFinal)) finish('solo', 'lose', '中途離開');
    } catch (e) {}
  }, 1000);

  // ── 回憶蠟燭（Ping 11-18 15:13）：二轉角色可重配的點數少算了第二輪 Lv50～150 的 101 點 ──
  //   第一次轉生會收回 Lv50～100 的 51 點（之後練回來再拿），第二次轉生沒有收回——所以沒用蠟燭的二轉角色身上有這 101 點；
  //   蠟燭只算「創角點數＋(等級−49)」，用了就少 101 點。改成二轉角色另加 101 點；已經用過蠟燭少掉的，讀檔時自動補回未分配點數。
  var LIFE2 = 101;
  if (typeof window.startRespec === 'function' && !window.startRespec.__afkR2) {
    var oStart = window.startRespec;
    window.startRespec = function () {
      var r = oStart.apply(this, arguments);
      try { var p = P(); if (p && p.rebirth >= 2) (0, eval)('if (_respec && !_respec.afkR2) { _respec.pts += ' + LIFE2 + '; _respec.afkR2 = true; }'); } catch (e) {}
      return r;
    };
    window.startRespec.__afkR2 = true;
    try { (0, eval)('startRespec = window.startRespec'); } catch (e) {}
  }
  var fixPts = function () {
    try {
      var p = P(); if (!p || !(p.rebirth >= 2) || p.classicMode || typeof createBase === 'undefined') return;
      var b = createBase[p.cls]; if (!b) return;
      if (!['str', 'dex', 'con', 'int', 'wis', 'cha'].every(function (k) { return (Number(p.base && p.base[k]) || 0) === (Number(b[k]) || 0); })) return;   // 基礎值被改過的（匯入、GM）不動
      var star = 0; try { star = window.__afkStarRoad ? Number(window.__afkStarRoad.ptsTotal(p)) || 0 : 0; } catch (e) {}
      var want = (Number(b.pts) || 0) + Math.max(0, (p.lv || 1) - 49) + LIFE2 + star;
      var held = ['str', 'dex', 'con', 'int', 'wis', 'cha'].reduce(function (t, k) { return t + (Number(p.alloc && p.alloc[k]) || 0); }, 0) + Math.max(0, Math.floor(Number(p.bonus) || 0));
      if (held < want) {
        var add = want - held; p.bonus = Math.max(0, Math.floor(Number(p.bonus) || 0)) + add;
        sys('<span class="text-amber-300 font-bold">點數校正：二轉角色用回憶蠟燭重新配點時，少算了第二輪 Lv50～150 的升級點數。已補回 ' + add + ' 點未分配點數，請到能力分頁分配。</span>');
        try { calcStats(); updateUI(); saveGame(); } catch (e) {}
      }
    } catch (e) {}
  };
  if (typeof window.loadGame === 'function' && !window.loadGame.__afkR2) {
    var oLoad2 = window.loadGame;
    window.loadGame = function () { var r = oLoad2.apply(this, arguments); setTimeout(fixPts, 2000); return r; };
    window.loadGame.__afkR2 = true;
    try { (0, eval)('loadGame = window.loadGame'); } catch (e) {}
  }
  try { if (typeof window.addEventListener === 'function') window.addEventListener('load', function () { setTimeout(fixPts, 5000); }); } catch (e) {}

  window.__afkRebirth2 = { soloDone: soloDone, noHire: noHire, finish: finish, card: card, rec2: rec2, breaker: breaker, locked: locked, sealed: sealedR, canSecond: canSecond, doRebirth2: doRebirth2 };
  console.log('[AFK-rebirth2] 已啟用：二轉決戰、次元突破者／封印輪迴、第二次轉生');
})();

}catch(e){try{console.error("[pack] afk-rebirth2.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
