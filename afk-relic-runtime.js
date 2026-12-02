var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* Relic event runtime. All time values in this module are seconds of game time.
 * Damage and healing hooks run BEFORE HP mutation. Generated effects cannot
 * recursively generate primary attacks. Persistent game objects contain no
 * function references, and transient source state lives in WeakMaps.
 */
(function () {
  'use strict';var __pi=__P.e(5287);try{
  var W = window, T = W.AFK_TOGGLES;
  var enabled = function () { return !T || T.enabled('relicfx'); };
  var catalog = W.AFK_RELIC_CATALOG || [], byKey = {}, byId = {};
  catalog.forEach(function (c) { byKey[c.key] = c; byId[c.id] = c; });
  var actorStates = new WeakMap(), cooldowns = new WeakMap(), caches = new WeakMap(), delayed = [], observers = [];
  var baseDefs = {}, revision = 1, active = null, action = null, seq = 0, depth = 0;
  var battle = 1, lastMap = null, lastTick = -1, GM_IDS = ['99999', '99998'];
  var finite = function (v) {var __pi=__P.e(5151);try{ return Number.isFinite(Number(v)) ? Number(v) : 0; }finally{__P.x(__pi)}};
  var now = function () {var __pi=__P.e(5152);try{ return typeof state !== 'undefined' ? finite(state.ticks) / 10 : 0; }finally{__P.x(__pi)}};
  var clone = function (v) {var __pi=__P.e(5153);try{ return JSON.parse(JSON.stringify(v)); }finally{__P.x(__pi)}};
  function transient(e, key, value) {var __pi=__P.e(5154);try{
    if (!e) return value;
    var own = Object.getOwnPropertyDescriptor(e, key);
    if (own && own.enumerable && own.configurable) { delete e[key]; own = null; }   // 舊存檔讀回來的是可列舉的，改成不可列舉
    if (!own) Object.defineProperty(e,key,{value:value,writable:true,configurable:true,enumerable:false});
    else e[key]=value;
    return e[key];
  }finally{__P.x(__pi)}}
  function trace(kind, data) {var __pi=__P.e(5155);try{ if (observers.length) observers.forEach(function (fn) { fn(kind,data); }); }finally{__P.x(__pi)}}
  var hpKey = function (e) {var __pi=__P.e(5156);try{ return e && (e.curHp != null) ? 'curHp' : 'hp'; }finally{__P.x(__pi)}};
  var hp = function (e) {var __pi=__P.e(5157);try{ return e ? Math.max(0, finite(e[hpKey(e)])) : 0; }finally{__P.x(__pi)}};
  var mhp = function (e) {var __pi=__P.e(5158);try{ var C=W.AFK_RELIC_COMPANIONS;return e ? Math.max(1,finite(C&&C.maxHp?C.maxHp(e):(e.mhp != null ? e.mhp : e.hp))) : 1; }finally{__P.x(__pi)}};
  var targets = function () {var __pi=__P.e(5160);try{ return typeof mapState !== 'undefined' && mapState.mobs ? mapState.mobs.filter(function (m) {var __pi=__P.e(5159);try{ if(m&&!m._relicDefenseMarks)transient(m,'_relicDefenseMarks',{});return m && hp(m) > 0 && !m._dead; }finally{__P.x(__pi)}}) : []; }finally{__P.x(__pi)}};
  // Same result and the same mark side effect as targets().length > 0, without building the array.
  var hasTargets = function () {var __pi=__P.e(5161);try{ if (typeof mapState === 'undefined' || !mapState.mobs) return false; var ms = mapState.mobs, any = false; for (var i = 0; i < ms.length; i++) { var m = ms[i]; if (m && !m._relicDefenseMarks) transient(m,'_relicDefenseMarks',{}); if (!any && m && hp(m) > 0 && !m._dead) any = true; } return any; }finally{__P.x(__pi)}};
  var ownerPlayer = function () {var __pi=__P.e(5162);try{ return typeof player !== 'undefined' ? player : null; }finally{__P.x(__pi)}};
  var team = function () {var __pi=__P.e(5164);try{ var p = ownerPlayer(); return p ? [p].concat(GiranPartyView.combatAllies(p).filter(function (a) {var __pi=__P.e(5163);try{ return a && !a._downed && hp(a) > 0; }finally{__P.x(__pi)}})) : []; }finally{__P.x(__pi)}};
  var pets = function () {var __pi=__P.e(5166);try{ var p = ownerPlayer(); return p && p.pets ? p.pets.filter(function (x) {var __pi=__P.e(5165);try{ return x && !x._downed && hp(x) > 0 && !x.stored; }finally{__P.x(__pi)}}) : []; }finally{__P.x(__pi)}};
  var summons = function () {var __pi=__P.e(5167);try{ var p = ownerPlayer(); return p ? (p.summons || []).concat(p.spirits || []).filter(function (x) { return x && hp(x) > 0; }) : []; }finally{__P.x(__pi)}};
  function stateOf(actor, id) {var __pi=__P.e(5168);try{
    if (!actor || typeof actor !== 'object') return {};
    var bag = actorStates.get(actor); if (!bag) { bag = {}; actorStates.set(actor, bag); }
    return bag[id || (active && active.sourceId) || 'runtime'] || (bag[id || (active && active.sourceId) || 'runtime'] = {});
  }finally{__P.x(__pi)}}
  function stageOf(d) {var __pi=__P.e(5169);try{ return d && d.relicAsc != null ? (d.relicAsc >= 5 ? 4 : 3) : d && d.relicPlus >= 10 ? 2 : d && d.relicPlus >= 5 ? 1 : 0; }finally{__P.x(__pi)}}
  function isGM(actor) {var __pi=__P.e(5171);try{ return !!(actor && actor.eq && Object.keys(actor.eq).some(function (k) {var __pi=__P.e(5170);try{ var e = actor.eq[k]; return e && GM_IDS.indexOf(String(e.id)) >= 0 && !!W.LineageOwnerGuard?.allowed(actor,e); }finally{__P.x(__pi)}})); }finally{__P.x(__pi)}}
  function sourceInfo(id, def, inst) {var __pi=__P.e(5172);try{
    var key = def && def.relicBase || String(id).split('~')[0], c = byKey[key];
    return c ? { id: key, sourceId: key, catalogId: c.id, key: key, def: def, item: def, inst: inst, stage: stageOf(def), n: finite(def.relicPlus), asc: def.relicAsc == null ? null : def.relicAsc } : null;
  }finally{__P.x(__pi)}}
  var srcGen = 0;
  var hookSrcGen = function () {var __pi=__P.e(5175);try{
    ['calcStats', 'recomputeStats'].forEach(function (fn) {var __pi=__P.e(5174);try{
      var o = W[fn]; if (typeof o !== 'function' || o.__afkSrcGen) return;
      var f = function () {var __pi=__P.e(5173);try{ srcGen++; try { return o.apply(this, arguments); } finally { srcGen++; } }finally{__P.x(__pi)}}; f.__afkSrcGen = true; W[fn] = f;
      try { (0, eval)(fn + ' = window.' + fn); } catch (e) {}
    }finally{__P.x(__pi)}});
  }finally{__P.x(__pi)}};
  hookSrcGen(); W.addEventListener('load', hookSrcGen);
  function sourceList(actor) {var __pi=__P.e(5179);try{
    if (!enabled() || !actor || !actor.eq || typeof DB === 'undefined') return [];
    if(action&&action.gm&&action.actor===actor&&action.gmSources)return action.gmSources;
    // Equipment mutates in place, so object identity alone is not sufficient.
    // Compare the same slot/id information as the former sorted string, without
    // allocating/sorting/joining a new signature on every hot-path query.
    // Validate against the slot order/ids snapshot with a for-in walk (same own
    // keys in the same order as Object.keys for plain equipment objects) instead
    // of allocating a key array and doing dictionary lookups on every query.
    var eq=actor.eq,old=caches.get(actor);
    var tkNow=(typeof state!=='undefined'&&state)?state.ticks:-1;
    // A weapon channel or follower can change equipment during the same game tick.
    // Reuse the effect list after checking its existing slot snapshot.
    if(old&&old.revision===revision){
      var okeys=old.keys,oids=old.idList,at=0,same=true;
      for(var sk in eq){if(okeys[at]!==sk){same=false;break;}var entry=eq[sk],eid=entry&&entry.id||'';if(typeof eid!=='string')eid=String(eid);if(oids[at]!==eid){same=false;break;}at++;}
      if(same&&at===okeys.length){old.t=tkNow;old.g=srcGen;return old.sources;}
    }
    var keys=Object.keys(eq);
    var selected = {};
    keys.forEach(function (k) {var __pi=__P.e(5177);try{
      var e = actor.eq[k]; if (!e || e._relicVirtual) return;
      var d = DB.items[e.id], data=W.__afkRelicData||W.__afkRelicPlus; if (!d && data) { data.ensure(e.id); d = DB.items[e.id]; }
      var s = sourceInfo(e.id, d, e); if (s && (!selected[s.key] || selected[s.key].stage < s.stage || selected[s.key].stage === s.stage && selected[s.key].n < s.n)) selected[s.key] = s;
      // 11-30（afk-affixup）：第二／第三詞綴提升到 +5 以上 → 繼承的那件遺物照那個階段算分段效果（跟自己身上同一件比，取高的）
      try {
        [[d && d.relicFx, d && d.relicFxStage], [d && d.relicFx3, d && d.relicFx3Stage]].forEach(function (x) {var __pi=__P.e(5176);try{
          var fk = x[0], st = x[1] | 0; if (!fk || st < 2 || !byKey[fk] || !data || !data.buildDef) return;
          var mx = 15; try { var bd = DB.items[fk]; mx = bd && bd.type === 'acc' ? 10 : 15; } catch (e2) {}
          var a = st === 2 ? [5, null] : st === 3 ? [10, null] : st === 4 ? [mx, 0] : [mx, 5];
          var dd = data.buildDef(fk, a[0], null, a[1], null, null), si = sourceInfo(fk, dd, e);
          if (si && (!selected[si.key] || selected[si.key].stage < si.stage)) selected[si.key] = si;
        }finally{__P.x(__pi)}});
      } catch (e3) {}
    }finally{__P.x(__pi)}});
    if (isGM(actor)) catalog.forEach(function (c) {var __pi=__P.e(5178);try{
      var d = ultimate(c.key); if (d) selected[c.key] = sourceInfo(c.key, d, { id: c.key, en: 0, _relicProjection: true });
    }finally{__P.x(__pi)}});
    var list = Object.keys(selected).map(function (k) { return selected[k]; }).sort(function (a, b) { return a.catalogId - b.catalogId; });
    var idList=new Array(keys.length);for(var ix=0;ix<keys.length;ix++){var e=actor.eq[keys[ix]];idList[ix]=String(e&&e.id||'');}
    caches.set(actor, { revision:revision,keys:keys,idList:idList,sources:list,t:tkNow,g:srcGen }); return list;
  }finally{__P.x(__pi)}}
  // Identity-based base effects (e.g. necromancy) also work when inherited.
  // Keep these out of sources()/dispatch: their copied fields are already on
  // the host item, so registering a second full donor would double stats/procs.
  function inheritedSource(actor, id, field) {var __pi=__P.e(5180);try{
    var list=sourceList(actor),meta=byId[id];if(!meta)return null;
    for(var i=0;i<list.length;i++){
      var host=list[i],rows=host.def.relicInheritedEffects||[];
      for(var j=0;j<rows.length;j++){
        var row=rows[j];if(row.key!==meta.key||row.fields.indexOf(field)<0||!host.def[field])continue;
        var def={n:meta.name||meta.key,relicBase:meta.key,relicPlus:0,relicAsc:null};
        row.fields.forEach(function(k){if(k in host.def)def[k]=host.def[k];});
        return sourceInfo(meta.key,def,host.inst);
      }
    }
    return null;
  }finally{__P.x(__pi)}}
  var ultimateCache = {};
  function ultimate(key) {var __pi=__P.e(5182);try{
    if (ultimateCache[key]) return ultimateCache[key];
    var b = baseDefs[key] || (typeof DB !== 'undefined' && DB.items[key]); if (!b) return null;
    var data=W.__afkRelicData||W.__afkRelicPlus;
    if (data && data.buildDef) {
      var full = data.buildDef(key, b.type==='acc'?10:15, null, byKey[key].id===29?0:5, null);
      ultimateCache[key]=full;return full;
    }
    var d = clone(b); d.relicBase = key; d.relicPlus = 15; d.relicAsc = byKey[key].id === 29 ? 0 : 5;
    configure(d, b, d.relicPlus, d.relicAsc);
    if (d.relicAsc > 0) {
      var a = d.relicAsc;
      if (d.type === 'wpn') { d.dmgS = finite(d.dmgS) + 10 * a; d.dmgL = finite(d.dmgL) + 10 * a; }
      else { if (d.type === 'arm') { d.hpR = finite(d.hpR) + 50 * a; d.mpR = finite(d.mpR) + 50 * a; } ['str','dex','con','int','wis','cha','er','mr','dr'].forEach(function (f) { d[f] = finite(d[f]) + a; }); d.ac = finite(d.ac) + a; ['Fire','Water','Wind','Earth'].forEach(function (e) {var __pi=__P.e(5181);try{ d['res' + e] = finite(d['res' + e]) + 10 * a; }finally{__P.x(__pi)}}); }
    }
    ultimateCache[key] = d; return d;
  }finally{__P.x(__pi)}}
  var aliasesWeapon = { afterHit: 'hit', afterHurt: 'hurt', beforeCast: 'beforeCastCost', onKill: 'kill', onMarkConsume: 'markConsumed' };
  // Equipment source vectors are immutable until sourceList replaces the cache.
  // Index their dispatch views once, including each GM weapon channel. This only
  // removes repeated filtering; callback order and GM armor deduplication remain
  // exactly the same, including callbacks whose current stage has no effect.
  var dispatchViews = new WeakMap();
  var channelEvents = {beforeAttack:1,beforeHit:1,afterHit:1,miss:1,counter:1,beforeCounter:1,beforeSkill:1,skill:1,resonance:1,magicStrike:1,combo:1,doubleBlade:1,pierce:1,elementHit:1,directHit:1};
  var gmOnceEvents = {afterHit:1,miss:1,onCast:1};
  function dispatchList(list, module, channel) {var __pi=__P.e(5183);try{
    var view=dispatchViews.get(list);
    if(!view){view={all:list,weapon:[],defense:[],channels:Object.create(null)};for(var i=0;i<list.length;i++){var s=list[i];if(s&&s.def)(s.catalogId<=131?view.weapon:view.defense).push(s);}dispatchViews.set(list,view);}
    if(module==='defense')return view.defense;
    if(!channel)return module==='weapon'?view.weapon:view.all;
    var selected=view.channels[channel];
    if(!selected){selected={weapon:[],all:[]};for(var j=0;j<list.length;j++){var x=list[j];if(!x||!x.def)continue;if(x.catalogId>131)selected.all.push(x);else if(x.key===channel){selected.weapon.push(x);selected.all.push(x);}}view.channels[channel]=selected;}
    return module==='weapon'?selected.weapon:selected.all;
  }finally{__P.x(__pi)}}
  // Sources whose module returns before doing anything for this event (the
  // module's own event tables say so) are left out of the loop. Lists are the
  // immutable cached views above, so the filtered copy is cached with them.
  var runViews = new WeakMap();
  function runnable(list, event, weaponEvent, wm, dm) {var __pi=__P.e(5184);try{
    var byEvent=runViews.get(list);if(!byEvent){byEvent=Object.create(null);runViews.set(list,byEvent);}
    var r=byEvent[event];
    if(r&&r.wm===wm&&r.dm===dm)return r;
    var out=[],tail=null,wh=wm&&typeof wm.handles==='function'?wm.handles:null,dh=dm&&typeof dm.handles==='function'?dm.handles:null;
    for(var i=0;i<list.length;i++){var s=list[i];if(!s||!s.def)continue;tail=s;
      var weapon=s.catalogId<=131,skip=weapon?(wh&&!wh(weaponEvent)):(dh&&s.catalogId&&!dh(event,Number(s.catalogId)));
      if(!skip)out.push(s);}
    r={wm:wm,dm:dm,list:out,tail:tail};byEvent[event]=r;return r;
  }finally{__P.x(__pi)}}
  var HALF_EV={beforeAttack:1,beforeHit:1,afterHit:1,miss:1,counter:1,beforeCounter:1,beforeSkill:1,skill:1,resonance:1,magicStrike:1,combo:1,doubleBlade:1,pierce:1,elementHit:1,directHit:1,trackingHit:1,trackingChance:1,petHit:1,onKill:1,beforeHurt:1,afterHurt:1,beforeAllyHurt:1,beforeDot:1,afterDot:1,beforeCast:1,castPaid:1,onHeal:1,beforeHeal:1,regen:1,shieldBreak:1,knockback:1,beforeStatus:1,onStatusAttempt:1,beforeDeath:1,beforePetSkillCost:1};
  function riftHalf(a){var __pi=__P.e(5185);try{try{var T=W.TwistedSpace;if(!T||!(T.here()||(T.gdHere&&T.gdHere())))return false;   /* 11-30 Ping：只在扭亂時空、GD之子的期待 */var p=typeof player!=='undefined'?player:null;return !!(a&&p&&(a===p||(p.allies||[]).indexOf(a)>=0));}catch(e){return false;}}finally{__P.x(__pi)}}
  function dispatch(event, ctx, only) {var __pi=__P.e(5186);try{
    if (!enabled() || !ctx || !ctx.actor || depth > 16) return ctx;
    ctx.now = now(); ctx.actionId = ctx.actionId || (action && action.id) || ++seq; ctx.battleId = battle;
    ctx.inBattle = typeof mapState !== 'undefined' && !/^town_/.test(mapState.current || '') && hasTargets();
    var movement = stateOf(ctx.actor, '_movement'); ctx.stationaryFor = Math.max(0, now() - (movement.last || 0)); ctx.movingFor = movement.movingFor || 0; ctx.moving = !!movement.moving;
    var list = only ? [only] : sourceList(ctx.actor), prior = active;
    list=dispatchList(list,ctx._module,channelEvents[event]&&ctx.channelKey);
    var weaponModule=W.AFK_RELIC_WEAPONS,defenseModule=W.AFK_RELIC_DEFENSE,weaponEvent=aliasesWeapon[event]||event,once=gmOnceEvents[event];
    var tail=null;
    if(!only&&!(action&&action.gm)){var run=runnable(list,event,weaponEvent,weaponModule,defenseModule);list=run.list;tail=run.tail;}
    // 11-30 Ping（隱藏規則）：扭亂時空、GD之子的期待裡，我方遺物特效每次觸發時機各有一半機率不發動（狀態、統計類事件不受影響）
    var halfGate=HALF_EV[event]&&riftHalf(ctx.actor);
    depth++;
    try {
      for(var ix=0,length=list.length;ix<length;ix++) {
        var s=list[ix];if(!s||!s.def)continue;
        if(halfGate&&Math.random()<0.5)continue;
        if (action && action.gm && s.catalogId > 131 && once) {
          var uk = event + ':' + s.key + ':' + (ctx.target && ctx.target.uid || '');
          if (action.seen[uk]) continue; action.seen[uk] = true;
        }
        ctx.source = ctx.item = s.def; ctx.sourceId = s.key; ctx.catalogId = s.catalogId; ctx.stage = s.stage; ctx.n = s.n; ctx.asc = s.asc; ctx.api = api;
        active = ctx;
        var weapon=s.catalogId<=131,mod=weapon?weaponModule:defenseModule;
        if (mod && typeof mod.dispatch === 'function') mod.dispatch(weapon?weaponEvent:event, ctx, api);
      }
      // Skipped sources only had their fields written into ctx; leave ctx exactly as the full loop would.
      if(tail&&(!length||list[length-1]!==tail)){ctx.source = ctx.item = tail.def; ctx.sourceId = tail.key; ctx.catalogId = tail.catalogId; ctx.stage = tail.stage; ctx.n = tail.n; ctx.asc = tail.asc; ctx.api = api;}
    } finally { depth--; active = prior; }
    if (W.LineageGrowth) W.LineageGrowth.event(event, ctx);
    // Permanent set bonuses must precede the class combat baseline snapshot.
    if (event === 'onStats' && W.LineageSherine) W.LineageSherine.event(event, ctx);
    if (W.LineageClassCombat) W.LineageClassCombat.event(event, ctx);
    if (event !== 'onStats' && W.LineageSherine) W.LineageSherine.event(event, ctx);
    return ctx;
  }finally{__P.x(__pi)}}
  function configure(d, b, n, asc) {var __pi=__P.e(5187);try{
    var key = d.relicBase || Object.keys(byKey).find(function (k) { return DB.items[k] === b; }), c = byKey[key]; if (!c) return;
    d.relicBase = key; d.relicCatalogId = c.id; d.relicPlus = n || 0; d.relicAsc = asc == null ? null : asc;
    delete d.rfx;
    var mod = c.id <= 131 ? W.AFK_RELIC_WEAPONS : W.AFK_RELIC_DEFENSE;
    if (mod) { var f = mod.configure || mod.tier; if (typeof f === 'function') f(d, b, n || 0, asc); }
    var s = stageOf(d), lore = typeof mod?.describe === 'function' ? mod.describe(d, c) : '';
    d.d = lore || (d.relicLore?d.d:describe(c,s));
    d.relicRuntime = true;
    if (c.id === 29 && asc != null) d.noAscUp = true;
  }finally{__P.x(__pi)}}
  function describe(c, stage) {var __pi=__P.e(5190);try{
    var parts = [c.base_effect];
    ['plus5','plus10','ascend','ascend5'].forEach(function (k, i) {var __pi=__P.e(5188);try{ if (i < stage && c[k] && !/無此終階|未明確列出|階段歸屬/.test(c[k])) parts.push(c[k]); }finally{__P.x(__pi)}});
    return '【遺物】' + c.design_concept.replace(/原稿|原本|沿用/g, '') + '\n' + parts.map(function (x) {var __pi=__P.e(5189);try{ return x.replace(/D×/g, '本次普通攻擊傷害×').replace(/\bCD\b/g, '冷卻').replace(/Boss/g, '首領').replace(/〔本階標籤暫定〕/g, '').replace(/×(\d+(?:\.\d+)?)/g, '$1 倍'); }finally{__P.x(__pi)}}).join('\n');
  }finally{__P.x(__pi)}}
  // 遺物治療冷卻：原本每件至少 10 秒，玩家 2026-10-31 01:56 改成 5 秒（10 秒以下的治療冷卻一律算 5 秒；更長的照原本）。經典模式不變。
  function healGap(sec) {var __pi=__P.e(5191);try{ sec = finite(sec); var cl = false; try { cl = !!(W.player && W.player.classicMode); } catch (e) {} return (!cl && sec > 0 && sec <= 10) ? 5 : sec; }finally{__P.x(__pi)}}
  function cooldown(actor, source, key, seconds, exact) {var __pi=__P.e(5192);try{
    if (!actor) return false;
    if (key === 'heal' && !exact) seconds = healGap(seconds);   // exact＝照傳入的秒數（巨靈的承諾免費救援維持 10 秒）
    var all=cooldowns.get(actor);if(!all){all={};cooldowns.set(actor,all);}
    var st=all[source]||(all[source]={}), k = '_cd_' + key;
    if (finite(st[k]) > now()) return false;
    st[k] = now() + Math.max(0, finite(seconds)); return true;
  }finally{__P.x(__pi)}}
  function heal(target, amount, opt) {var __pi=__P.e(5193);try{
    opt = opt || {}; var ctx = active, owner = opt.owner || ctx && ctx.actor || target, source = opt.source || ctx && ctx.sourceId || 'relic';
    if (!target || target._noHeal || target.dead || target._downed || hp(target) <= 0 || amount <= 0) return 0;
    var cd = Math.max(10, finite(opt.cd) || 10), group = opt.group;
    var st = stateOf(owner, source), permitted = !!opt.prepaid;
    if (!permitted && group != null && st._healGroup === group) permitted = true;
    if (!permitted) { if (!cooldown(owner, source, 'heal', cd)) return 0; st._healGroup = group; }
    var hc = { actor: target, recipient: target, healer: owner, amount: amount, healSource: 'relic', healingSourceId: source, main: false, direct: true };
    dispatch('beforeHeal', hc); amount = Math.max(0, finite(hc.amount));
    if (typeof foulWaterHealMult === 'function' && !opt.ignoreReduction) amount *= foulWaterHealMult(target);
    if (W.AFK_RELIC_DEFENSE && W.AFK_RELIC_DEFENSE.healingReduction) amount *= 1-Math.min(.75,W.AFK_RELIC_DEFENSE.healingReduction(target,now())||0);
    var hr=statusValue(target,'healReduction'); if(hr) amount*=1-Math.min(.75,hr);
    if (W.__afkAcHealMult) amount *= W.__afkAcHealMult(owner, source);
    var before = hp(target), actual = Math.max(0,Math.min(mhp(target) - before, Math.floor(amount)));
    target[hpKey(target)] = before + actual; hc.actualHeal = actual; hc.overheal = Math.max(0, Math.floor(amount) - actual);
    if (opt.overhealShield && hc.overheal > 0) {var os=Object.assign({source:source},opt.overhealShield);if(os.cap>0&&os.cap<=1)os.cap*=mhp(target);shield(target,hc.overheal*os.ratio,os);}
    if(opt.overflowShield&&hc.overheal>0)shield(target,hc.overheal,{source:source,cap:mhp(target)*opt.overflowShield,duration:opt.shieldDuration||10});
    dispatch('onHeal', hc); trace('heal',{actor:owner,target:target,source:source,actual:actual,amount:amount,cd:cd});return actual;
  }finally{__P.x(__pi)}}
  function healGroup(rows, opt) {var __pi=__P.e(5195);try{
    opt = opt || {}; var ctx = active, owner = opt.owner || ctx && ctx.actor, src = opt.source || ctx && ctx.sourceId;
    if (!owner || !cooldown(owner, src, 'heal', Math.max(10, opt.cd || 10))) return 0;
    return rows.reduce(function (sum, r) {var __pi=__P.e(5194);try{ return sum + heal(r.actor || r.target, r.amount, Object.assign({}, opt, { owner: owner, source: src, prepaid: true })); }finally{__P.x(__pi)}}, 0);
  }finally{__P.x(__pi)}}
  function shield(actor, amount, opt) {var __pi=__P.e(5196);try{
    opt = opt || {}; if (!actor || amount <= 0) return 0;
    var owner=opt.owner||active&&active.actor||actor;if(W.LineageGrowth)amount*=1+W.LineageGrowth.pct(owner,'healing')/100+(W.LineageTalents&&W.LineageTalents.has(owner,'support','N3',1)?.04:0);
    if(W.LineageSherine)amount*=W.LineageSherine.shieldMultiplier(owner);
    var src = opt.source || active && active.sourceId || 'relic', bag = stateOf(actor, '_shields');
    var old = bag[src], prior=old&&old.until>now()?old.amount:0,value = Math.min(finite(opt.cap) || mhp(actor), opt.additive?prior+finite(amount):Math.max(prior, finite(amount)));
    bag[src] = { amount: value, until: now() + (opt.duration || 10), source: src, owner: opt.owner || active && active.actor || actor, onBreakHeal:opt.onBreakHeal||0,healPrepaid:!!opt.healPrepaid,kind:opt.kind, classOnlyDirect:!!opt.classOnlyDirect, classSingle:!!opt.classSingle }; return value;
  }finally{__P.x(__pi)}}
  function absorb(actor, damage, context) {var __pi=__P.e(5198);try{
    var bag = stateOf(actor, '_shields');
    Object.keys(bag).forEach(function (k) {var __pi=__P.e(5197);try{
      var s = bag[k]; if (s.until <= now() || s.amount <= 0) { delete bag[k]; return; }
      if(s.kind&&s.kind!==context.kind)return;
      if(s.classOnlyDirect&&(context.redirected||context.reflection||context.isDot||context.environment||context.direct===false||['environment','dot','self','redirect','reflection'].includes(context.origin)))return;
      if(s.classSingle&&(!context.normalAttack||context.aoe))return;
      var v = Math.min(damage, s.amount); s.amount -= v; damage -= v;
      if(v>0&&W.LineageClassCombat)W.LineageClassCombat.event('shieldAbsorb',Object.assign({},context,{actor:actor,shieldSource:k,absorbed:v}));
      if (s.amount <= 0) { delete bag[k]; dispatch('shieldBreak', Object.assign({}, context, { actor: actor, shieldSource: k, damage: v, main: false })); if(s.onBreakHeal)heal(actor,s.onBreakHeal,{owner:s.owner,source:k,prepaid:s.healPrepaid}); }
    }finally{__P.x(__pi)}}); return damage;
  }finally{__P.x(__pi)}}
  var markDefs = { water: { key: '_wetUntil', name: '潮濕', by: 'wind', mult: 2 }, fire: { key: '_afkScorch', name: '灼熱', by: 'water', mult: 2 }, earth: { key: '_afkMud', name: '泥濘', by: 'fire', mult: 2 }, wind: { key: '_afkErode', name: '風化', by: 'earth', mult: 2 }, none: { key: '_afkExpose', name: '蝕刻', by: '*', mult: 1.5 } };
  function markDef(kind) {var __pi=__P.e(5200);try{ var aliases={wet:'water',scorch:'fire',scorched:'fire',muddy:'earth',eroded:'wind',exposed:'none',breach:'none'};return markDefs[aliases[kind]||kind] || Object.values(markDefs).find(function (m) {var __pi=__P.e(5199);try{ return m.name === kind || m.key === kind; }finally{__P.x(__pi)}}); }finally{__P.x(__pi)}}
  function mark(target, kind, duration, opt) {var __pi=__P.e(5201);try{ var m = markDef(kind); if (!m || !target || hp(target) <= 0) return false; target[m.key] = Math.max(target[m.key] || 0, Math.round((now() + (duration || 10)) * 10)); var owners=stateOf(target,'_marks');owners[m.key]=opt&&opt.source||active&&active.sourceId;return true; }finally{__P.x(__pi)}}
  function consumeMark(target, element) {var __pi=__P.e(5203);try{
    if (!target || !markDefs[element] || element === 'none') return 1;
    var mult = 1;
    Object.keys(markDefs).forEach(function (k) {var __pi=__P.e(5202);try{ var m = markDefs[k]; if (finite(target[m.key]) > now() * 10 && (m.by === element || m.by === '*')) { target[m.key] = 0; mult *= m.mult; var c = active || action && action.context; if (c && c.actor) { var mk={water:'wet',fire:'scorch',earth:'muddy',wind:'eroded',none:'exposed'}[k];c.consumedMarks=(c.consumedMarks||[]).concat(mk);dispatch('onMarkConsume', Object.assign({}, c, { target: target, element: element, mark: mk,markName:m.name, markKind: mk,markSource:stateOf(target,'_marks')[m.key],reaction: m.mult,main:c.main })); } } }finally{__P.x(__pi)}});
    return mult;
  }finally{__P.x(__pi)}}
  function addMarkAfter(ctx) {var __pi=__P.e(5204);try{
    if (!ctx.main || !ctx.target || hp(ctx.target) <= 0) return;
    var d = ctx.weapon || ctx.item || {}, ele = ctx.element || d.ele || 'none';
    if (!sourceList(ctx.actor).length || (!d.relic && !isGM(ctx.actor))) return;
    if (!d.onHitWet && Math.random() >= 0.2) return;
    if (d.onHitWet) ele = 'water';
    if (action && action.gm) (action.gmRoot||action).marks.push({ target: ctx.target, kind: ele }); else mark(ctx.target, ele, 10);
  }finally{__P.x(__pi)}}
  function dotCap(target, amount, source) {var __pi=__P.e(5205);try{
    amount = Math.max(0, finite(amount)); if (!target) return amount;
    if (typeof W.__afkDotGate === 'function') { try { return W.__afkDotGate(target, amount, source && source.owner, !!(source && source.ascended)); } catch (e) {} }
    if (source && source.ascended && target._relicAscHit) return amount;
    var sec = Math.floor(now()); if (target._relicDotSecond !== sec) { target._relicDotSecond = sec; target._relicDotUsed = 0; }
    var cap = Math.max(0, mhp(target) * 0.01), v = Math.min(amount, Math.max(0, cap - finite(target._relicDotUsed)));
    target._relicDotUsed = finite(target._relicDotUsed) + v; return v;
  }finally{__P.x(__pi)}}
  function dot(target, kind, opt) {var __pi=__P.e(5209);try{
    opt = opt || {}; if (!target || hp(target) <= 0) return;
    var ctx = active, owner = opt.owner || ctx && ctx.actor || ownerPlayer(), source = opt.source || ctx && ctx.sourceId || 'ordinary';
    var asc = opt.ascended != null ? opt.ascended : !!(ctx && ctx.asc != null);
    if (asc) target._relicAscHit = true;
    if((kind==='poison'&&(target.immPoison||target.d&&target.d.immPoison))||(kind==='bleed'&&target.immBleed))return false;
    var layers = Math.max(1, Math.floor(opt.layers || 1)), cap = kind==='poison'||kind==='bleed'?50:Math.max(1,Math.min(50,Math.floor(opt.cap||1)));
    var list = target._relicDots || transient(target,'_relicDots',[]);
    for (var i = 0; i < layers; i++) {
      if (opt.srcCap) { var mine = list.filter(function (x) {var __pi=__P.e(5206);try{ return x.kind === kind && x.source === source && x.owner === owner; }finally{__P.x(__pi)}}); if (mine.length >= opt.srcCap) list.splice(list.indexOf(mine[0]), 1); }   /* 2026-11-02 平衡 A：單一來源層數上限（無數鋸齒的邪惡利牙 30 層） */
      var pool=list.filter(function(x){return x.kind===kind;}),same = pool.filter(function (x) {var __pi=__P.e(5207);try{ return x.source === source && x.owner === owner; }finally{__P.x(__pi)}});
      var nativeCount=kind==='bleed'?(target.bleeds||[]).length:kind==='poison'&&target.st&&target.st.poison>0?Math.max(1,target.st.poisonStacks||1):0;
      if (pool.length+nativeCount >= cap) { var replace=same[0]||pool.slice().sort(function(a,b){return a.damage-b.damage;})[0];if(!replace||!same.length&&replace.damage>opt.damage)continue;list.splice(list.indexOf(replace),1); }
      if(kind==='burn'&&same.length)list.splice(list.indexOf(same[0]),1);
      list.push({ kind: kind, source: source, owner: owner, ascended: asc, damage: Math.max(0, finite(opt.damage)),duration:opt.duration||10, until: opt.forever||opt.duration===Infinity ? Number.MAX_SAFE_INTEGER : now() + Math.max(0.1, finite(opt.duration) || 10), next: now() + 1, cap: cap,element:opt.element||'none' });
    }
    if (opt.refresh) { var nu = now() + Math.max(0.1, finite(opt.duration) || 10); list.forEach(function (x) {var __pi=__P.e(5208);try{ if (x.kind === kind && x.source === source && x.owner === owner) x.until = Math.max(x.until, nu); }finally{__P.x(__pi)}}); }   /* 重新疊層時刷新同來源的持續時間 */
    return true;
  }finally{__P.x(__pi)}}
  function statusValue(target,kind) {var __pi=__P.e(5210);try{ var st=stateOf(target,'_statuses')[kind];return st&&st.until>now()?st.strength||1:0; }finally{__P.x(__pi)}}
  function status(target, kind, duration, strength) {var __pi=__P.e(5212);try{
    if (!target) return false;
    var originalKind=kind,S=W.AFK_RELIC_DEFENSE_BRIDGE,attacker=active&&active.actor,blocked=!!(target['imm'+kind[0].toUpperCase()+kind.slice(1)]);if(!blocked&&!target.eq&&target.st&&typeof W.__afkDebuffResist==='function'&&!W.__afkDebuffResist(target))blocked=true;/* 玩家 2026-10-26：頭目不再免疫、對怪物的負面效果一律判定抵抗 */
    var sc=S?S.prepareStatus(target,kind,duration,attacker,{immune:blocked,roll:false}):{actor:target,target:attacker,attacker:attacker,statusKind:kind,duration:duration,immune:blocked,applied:false,main:false};sc.strength=strength;
    var immuneBuffs=stateOf(target,'_buffs');Object.keys(immuneBuffs).forEach(function(k){var __pi=__P.e(5211);try{if(immuneBuffs[k].until>now()&&immuneBuffs[k].values.immune===kind)sc.immune=true;}finally{__P.x(__pi)}});
    if(!S)dispatch('beforeStatus',sc);if(sc.immune){sc.blocked=true;if(S)S.reportStatus(sc);else dispatch('onStatusAttempt',sc);return false;}duration=sc.duration;strength=sc.strength;
    kind = kind === 'silence' && target.curHp != null && !target.eq ? 'magicseal' : kind;
    var st = target.st || target.statuses || target._statuses || (target.eq?target.statuses={}:target.st={});
    var custom=['attackDelay','attackSlow','moveSlow','fireVulnerability','waterVulnerability','earthVulnerability','windVulnerability','fireResistanceDown','earthResistanceDown','flatReductionDown','physicalDamageDown','magicDamageDown','directDamageDown','physicalVulnerability','healReduction','revealed'];
    if(custom.indexOf(kind)>=0){stateOf(target,'_statuses')[kind]={until:now()+(duration||1),strength:strength};if(kind==='attackDelay')target._atkCd=Math.max(target._atkCd||0,(duration||1)*10);}
    else {if(kind==='root')kind='bind';if(kind==='slow'&&st!==target.st)kind='slowAtk';st[kind] = Math.max(st[kind] || 0, Math.round((duration || 1) * 10));}
    sc.applied=true;sc.statusKind=originalKind;if(S)S.reportStatus(sc);else dispatch('onStatusAttempt',sc);return true;
  }finally{__P.x(__pi)}}
  function buff(actor, key, values, duration) {var __pi=__P.e(5213);try{
    if (!actor) return null; var list = stateOf(actor, '_buffs'), old = list[key];
    var b = { values: Object.assign({}, values), until: now() + (duration || 1), source: active && active.sourceId };
    list[key] = b;
    if (!old || JSON.stringify(old.values) !== JSON.stringify(values)) recalc(actor);
    return b;
  }finally{__P.x(__pi)}}
  var inRecalc = false;
  function recalc(actor) {var __pi=__P.e(5214);try{ if(action&&action.gm&&action.actor===actor){(action.gmRoot||action).gmRecalc=true;return;}if (inRecalc) return; inRecalc = true; try { var p=ownerPlayer();if (actor === p && typeof recomputeStats === 'function') recomputeStats();else if(typeof _allyLevelRecompute==='function'&&p&&(p.allies||[]).indexOf(actor)>=0)_allyLevelRecompute(actor); } finally { inRecalc = false; } }finally{__P.x(__pi)}}
  function damage(target, amount, opt) {var __pi=__P.e(5215);try{
    opt = opt || {}; var ctx = active||action&&action.context, actor = opt.actor||opt.owner || ctx && ctx.actor || ownerPlayer();
    if(!GiranPartyView.canFight(actor)||!GiranPartyView.canFight(target))return 0;
    if (!target || hp(target) <= 0 || !(amount > 0)||actor&&(actor.dead||actor._downed||hp(actor)<=0)) return 0;
    var typ=opt.trueDamage?'true':opt.type||opt.kind||'physical',src=opt.source||ctx&&ctx.sourceId,asc=opt.ascended!=null?opt.ascended:!!(ctx&&ctx.asc!=null),reflection=!!(opt.reflection||ctx&&ctx.origin==='reflection'||action&&action.reflection);
    // A transferred hit and a self cost retain their identity even when paid
    // inside a reflected hit. Their owner is not an enemy to retaliate against.
    var redirected=!!opt.redirected, self=target===actor||opt.origin==='self';
    var origin=redirected||opt.origin==='redirect'?'redirect':self?'self':reflection?'reflection':opt.origin||(typ==='dot'?'dot':'relic');
    // 11-27 Ping：自由走動連持續傷害也要在施放者的魔法射程內才扣血（原本全場的怪都在跳 DoT 數字）
    if(!self&&!redirected&&!reflection&&window.GiranCombat?.inWorld() &&
       mapState.mobs.includes(target)&&!GiranCombat.onTerrain(actor,target,typ==='physical'&&opt.range!=='ranged'?'basic':'magic'))return 0;
    amount = Math.max(0, finite(amount)); var ele = opt.element || 'none';
    if (typ !== 'true' && !opt.snapshot && opt.raw) {
      if (typeof elementCounterMult === 'function') amount *= elementCounterMult(ele, target.e);
      if (typ === 'magic' && typeof mrMult === 'function') amount *= mrMult(target.mr || 0);
    }
    if (opt.react === true) amount *= consumeMark(target, ele);
    if (asc) target._relicAscHit = true;
    if(typ==='dot'&&!opt.budgeted)amount=dotCap(target,amount,{ascended:asc,owner:actor});
    var before = hp(target), value = Math.floor(amount); if(window.AFK_CARD_COMBAT)value=window.AFK_CARD_COMBAT.damage(actor,target,value,{nativeRefund:typ==='dot'?null:opt.reflect!==false&&(typ!=='true'||opt.reflect===true)?'full':typ!=='true'?'terror':null,kind:typ==='physical'||typ==='true'&&opt.reflect===true?'melee':typ, /* card-combat:runtime-refund */origin:origin,reflection:reflection,redirected:redirected,ascended:asc,dotCapped:typ==='dot'&&(!opt.budgeted||opt.dotKind==='poison'||opt.dotKind==='bleed'),inherited:!!opt.cardInherited}); /* card-combat:runtime-damage */
    var friendly=target.eq||target===ownerPlayer(), attacker=self?null:(opt.attacker||actor);
    var incomingOpts={kind:typ==='magic'?'magic':typ==='dot'?'dot':typ==='ranged'?'ranged':'melee',element:ele,direct:opt.direct==null?typ!=='dot':!!opt.direct,main:false,origin:origin,dotKind:opt.dotKind,redirected:redirected,noProc:!!opt.noProc,damageSource:src,damageOwner:actor,reflection:reflection};
    if (friendly) value = W.AFK_RELIC_RUNTIME.incoming(target, value, attacker, incomingOpts);
    target[hpKey(target)] -= value; target.justHit = ele === 'none' ? 'magic' : ele;
    if (typeof mobWake === 'function' && !friendly) mobWake(target);
    transient(target,'_relicLastSource',{actor:actor,source:src,ascended:asc,executed:!!opt.execute,origin:origin});
    if(friendly)afterIncoming(target,value,attacker,incomingOpts);
    else if(typ!=='dot'&&origin!=='reflection'&&!opt.reflection){var rk=typ==='magic'?'magic':typ==='ranged'?'ranged':'melee';if(opt.reflect!==false&&(typ!=='true'||opt.reflect===true)&&typeof reflectWallOnDamage==='function')reflectWallOnDamage(target,value,rk,actor===ownerPlayer()?null:actor);else if(typ!=='true'&&typeof terrorVisageOnDamage==='function')terrorVisageOnDamage(target,value,rk);}
    var actual = Math.max(0,Math.min(before,before-hp(target)));
    trace('damage',{actor:actor,target:target,source:src,amount:value,actual:actual,kind:typ,origin:origin,ascended:asc});
    if(opt.settle&&hp(target)<=0&&!target._dead&&typeof killMob==='function'){var ix=mapState.mobs.indexOf(target);if(ix>=0)killMob(ix);}
    return actual;
  }finally{__P.x(__pi)}}
  var castDepth = 0;
  function cast(target, skillId, opt) {var __pi=__P.e(5216);try{
    opt = opt || {}; if (castDepth >= 8 || !target || hp(target) <= 0) return 0;
    var ctx = active, owner = opt.actor||opt.owner || ctx && ctx.actor || ownerPlayer(), source = opt.source || ctx && ctx.sourceId;
    if(skillId==='@dual'){var B=W.AFK_RELIC_WEAPON_BRIDGE;return B&&B.dualSpell?B.dualSpell(target,ctx&&ctx.item,opt.parts,opt.mult||1,true,owner):0;}
    if (skillId === '@auto'||skillId==='auto') { var el = typeof document !== 'undefined' && document.getElementById('sel-atk-skill'); skillId = owner && (owner._autoAtkSkill||owner.atkSkill) || el && el.value; }
    if (skillId !== '@weapon' && !(typeof DB !== 'undefined' && DB.skills[skillId])) return 0;
    var def = opt.spell || ctx && ctx.item && ctx.item.spellProc;
    var victims=targets(),before = victims.reduce(function (s, m) { return s + hp(m); }, 0), old = W.__afkSpellMult, previous = action,oldPlayer=ownerPlayer();
    W.__afkSpellMult = finite(opt.mult) || 1; castDepth++;
    action = { id: ++seq, origin: 'proc', actor: owner, context:ctx&&Object.assign({},ctx), source: source, marks: [], seen: {},hits:[],calculatingSpell:true,generated:true,reflection:!!(ctx&&ctx.origin==='reflection'||previous&&previous.reflection) };
    if(previous&&previous.gm){action.gm=true;action.gmRoot=previous.gmRoot||previous;action.gmSources=previous.gmSources;action.gmOriginalEquipment=previous.gmOriginalEquipment;action.gmArmor=previous.gmArmor;action.seen=previous.seen;}
    try {
      for (var i = 0; i < Math.max(1, Math.min(20, opt.count || 1)); i++) {
        if (hp(target) <= 0||hp(owner)<=0||owner.dead||owner._downed) break;
        if(owner!==oldPlayer){if(skillId==='@weapon'&&def&&typeof allyProcWeaponSpell==='function')allyProcWeaponSpell(owner,target,def,0);else if(typeof allyProcFreeMagicSkill==='function')allyProcFreeMagicSkill(owner,target,skillId,0,false,ctx&&ctx.item);}
        else if (skillId === '@weapon' && def && typeof procWeaponSpell === 'function') procWeaponSpell(target, def, 0);
        else if (typeof procFreeMagicSkill === 'function') procFreeMagicSkill(target, skillId, 0, false, ctx && ctx.item);
      }
    } finally { flushSpellHits(action);player=oldPlayer;action = previous; W.__afkSpellMult = old; castDepth--; }
    return Math.max(0, before - victims.reduce(function (s, m) { return s + hp(m); }, 0));
  }finally{__P.x(__pi)}}
  function incoming(actor, amount, attacker, opts) {var __pi=__P.e(5219);try{
    if (!enabled()) return amount; opts = opts || {};
    var c = Object.assign({ actor: actor, target: attacker, attacker: attacker, damage: amount, snapshot: amount, hpBefore: hp(actor), direct: true, kind: 'melee', element: 'none', main: true }, opts);
    c.singleTarget=c.singleTarget==null?c.single:c.singleTarget;c.normalAttack=c.main&&c.kind!=='magic'&&c.kind!=='dot';c.isDot=c.kind==='dot';c.damageType=c.kind==='magic'?'magic':c.kind==='dot'?'dot':'physical';c.now=now();
    var allies=team();allies.forEach(function(owner){var __pi=__P.e(5217);try{if(owner===actor)return;var linked=Object.assign({},c,{actor:owner,recipient:actor,ally:actor});dispatch('beforeAllyHurt',linked);c.damage=linked.damage;}finally{__P.x(__pi)}});
    if (W.AFK_RELIC_DEFENSE&&W.AFK_RELIC_DEFENSE.incomingModifiers) W.AFK_RELIC_DEFENSE.incomingModifiers(c);
    dispatch('beforeHurt', c);
    var bs=stateOf(actor,'_buffs');Object.keys(bs).forEach(function(k){var __pi=__P.e(5218);try{if(bs[k].until<=now())return;var b=bs[k].values;if(b.invulnerable)c.damage=0;if(c.normalAttack&&b.evadeNextNormal){c.damage=0;delete bs[k];}if(c.direct){if(b.directReduction)c.damage*=1-b.directReduction;if(b.physicalReduction&&c.damageType==='physical')c.damage*=1-b.physicalReduction;}}finally{__P.x(__pi)}});
    if(attacker&&c.direct){var dr=statusValue(attacker,'directDamageDown');if(dr)c.damage*=1-dr;var kr=statusValue(attacker,c.kind==='magic'?'magicDamageDown':'physicalDamageDown');if(kr)c.damage*=1-kr;}
    if(!(W.LineageGrowthDeferred&&W.LineageGrowthDeferred.depth)){c.damage = absorb(actor, Math.max(0, finite(c.damage)), c);
    if (c.damage >= hp(actor)) dispatch('beforeDeath', c);}
    c.damage = Math.max(0, finite(c.damage));
    var st = stateOf(actor, '_incoming'); st.pending = c;
    return c.damage;
  }finally{__P.x(__pi)}}
  function afterIncoming(actor, amount, attacker, opts) {var __pi=__P.e(5220);try{
    var st = stateOf(actor, '_incoming'), c = st.pending || Object.assign({ actor: actor, target: attacker, attacker: attacker, damage: amount }, opts);
    st.pending = null; c.actualDamage = Math.min(c.hpBefore || amount, Math.max(0, amount));
    dispatch('afterHurt', c);trace('hurt',c); return c;
  }finally{__P.x(__pi)}}
  function attackFlags(actor, target, weapon, origin) {var __pi=__P.e(5221);try{
    var key = weapon && (weapon.relicBase || byKey[weapon.id] && weapon.id), c = { actor: actor, target: target, weapon: weapon, channelKey: key, targetHpBefore: hp(target), damage: 0, main: origin == null || origin === 'normal', direct: true, origin: origin || 'normal', kind: weapon && weapon.ranged ? 'ranged' : 'melee', element: weapon && weapon.ele || 'none' };
    if (weapon) { c.forceHit = !!weapon.relicAlwaysHit; c.forceHeavy = !!weapon.relicForceHeavy; }
    dispatch('beforeAttack', c); return c;
  }finally{__P.x(__pi)}}
  function beforeHit(actor, target, amount, weapon, result) {var __pi=__P.e(5222);try{
    if(!enabled())return amount;
    result = result || {}; var c = Object.assign({},result.relicFlags||{}, { actor: actor, target: target, weapon: weapon, channelKey: weapon && weapon.relicBase, damage: amount, snapshot: amount, targetHpBefore: hp(target), main:!action||['normal','auto','gm'].indexOf(action.origin)>=0, direct: true, origin: action && action.origin || 'normal', kind: result.ranged || weapon && weapon.ranged ? 'ranged' : 'melee', element: result.element||weapon && weapon.ele || 'none', critical: !!result.crit, heavy: !!result.heavy, graze: !!result.graze }, result);
    c.now=now();if(target&&!target._relicDefenseMarks)transient(target,'_relicDefenseMarks',{});
    if(typeof getWpnEle==='function'&&!result.element)c.element=getWpnEle(actor.eq&&actor.eq.wpn,weapon,actor)||'none';
    c.element2=typeof W.__afkDualElePartner==='function'&&W.__afkDualElePartner(c.element,actor,actor.eq&&actor.eq.wpn,weapon)||null;   // 雙屬性武器（afk-dualele）：另一個屬性的印記、易傷也算
    c.elements=typeof W.__afkEleSet==='function'&&W.__afkEleSet(c.actor)||null;   // 12-01：左右手屬性都算
    applyVulnerability(c);
    if(W.AFK_RELIC_DEFENSE&&W.AFK_RELIC_DEFENSE.targetModifiers)W.AFK_RELIC_DEFENSE.targetModifiers(c,api);
    dispatch('beforeHit', c);
    if (weapon && weapon.relicAsc != null) target._relicAscHit = true;
    c.damage = Math.max(0, finite(c.damage)); c.snapshot = c.damage;result.relicSnapshot=c.snapshot;
    var prev=active;active=c;try{c.damage*=consumeMark(target,c.element);if(c.element2)c.damage*=consumeMark(target,c.element2);}finally{active=prev;}
    stateOf(actor, '_attack').pending = c; return c.damage;
  }finally{__P.x(__pi)}}
  function afterHit(actor, target, amount, weapon) {var __pi=__P.e(5223);try{
    if(!enabled())return;
    var st = stateOf(actor, '_attack'), c = st.pending || { actor: actor, target: target, weapon: weapon, channelKey: weapon && weapon.relicBase, damage: amount, snapshot: amount, targetHpBefore: hp(target) + amount, main: true, direct: true, origin: 'normal', kind: weapon && weapon.ranged ? 'ranged' : 'melee', element: weapon && weapon.ele || 'none' };
    st.pending = null; c.actualDamage = Math.max(0,Math.min(amount,(c.targetHpBefore||amount)-hp(target)));transient(target,'_relicLastSource',{actor:actor,source:weapon&&weapon.relicBase,ascended:!!(weapon&&weapon.relicAsc!=null)});
    if(actor.dead||actor._downed||hp(actor)<=0)return c;
    dispatch('afterHit', c);if(c.doubleBlade||c.dualx2)moduleEvent('weapon','doubleBlade',Object.assign({},c));dispatch('directHit',Object.assign({},c));if(c.element!=='none')dispatch('elementHit',Object.assign({},c));addMarkAfter(c);
    trace('damage',{actor:actor,target:target,source:weapon&&weapon.relicBase,amount:amount,actual:c.actualDamage,snapshot:c.snapshot,kind:c.kind,origin:c.origin});if(W.LineageGrowth)W.LineageGrowth.trueHit(c);return c;
  }finally{__P.x(__pi)}}
  function spellDamage(actor, target, amount, skill, extra) {var __pi=__P.e(5224);try{
    if(!enabled())return amount;
    var c = Object.assign({ actor: actor, target: target, damage: amount, snapshot: amount, targetHpBefore: hp(target), skillId: skill && skill.id, element: skill && skill.ele || 'none', kind: 'magic', origin: action && action.origin || 'normal', main: false, direct: true, paid: !!(action && action.paid) }, extra || {});
    if(action&&action.reflection)c.origin='reflection';
    c.channelKey=action&&action.source;c.weapon=action&&action.weapon||actor.eq&&actor.eq.wpn&&DB.items[actor.eq.wpn.id];
    if(c.main&&c.weapon)c.channelKey=c.weapon.relicBase;
    if(target&&!target._relicDefenseMarks)transient(target,'_relicDefenseMarks',{});
    c.damage *= action && finite(action.damageMult) || 1;
    c.skillName=skill&&skill.n;c.damageType=skill&&skill.dmgType||'magic';c.skillHitIndex=action?(action.skillHitCount||0):0;if(action)action.skillHitCount=c.skillHitIndex+1;c.generated=!!(action&&action.generated);c.now=now();
    if(c.main&&c.weapon&&W.AFK_RELIC_WEAPON_BRIDGE){var flags=W.AFK_RELIC_WEAPON_BRIDGE.qiguFlags(actor,target,c.weapon);c=Object.assign({},flags,c);}
    applyVulnerability(c);
    if(W.AFK_RELIC_DEFENSE&&W.AFK_RELIC_DEFENSE.targetModifiers)W.AFK_RELIC_DEFENSE.targetModifiers(c,api);
    moduleEvent('weapon',c.main?'beforeHit':'beforeSkill',c);moduleEvent('defense','beforeHit',c);c.snapshot=c.damage;
    var prev=active;active=c;try{c.damage*=consumeMark(target,c.element);}finally{active=prev;}
    var asc=!!(action&&action.context&&action.context.asc!=null||c.main&&c.weapon&&c.weapon.relicAsc!=null);if(asc)target._relicAscHit=true;
    transient(target,'_relicLastSource',{actor:actor,source:action&&action.source,ascended:asc});
    if(action){action.hits=action.hits||[];action.hits.push(c);action.damage=(action.damage||0)+c.damage;action.snapshot=(action.snapshot||0)+c.snapshot;}
    return Math.max(0, finite(c.damage));
  }finally{__P.x(__pi)}}
  function flushSpellHits(a) {var __pi=__P.e(5226);try{
    if(!a||!a.hits)return;var hs=a.hits.splice(0);
    hs.forEach(function(c){var __pi=__P.e(5225);try{c.actualDamage=Math.max(0,Math.min(c.damage,c.targetHpBefore-hp(c.target)));if(!c.actor.dead&&!c.actor._downed&&hp(c.actor)>0){moduleEvent('defense','afterHit',c);moduleEvent('weapon',c.main?'afterHit':'skill',c);dispatch('directHit',Object.assign({},c));if(c.element!=='none')dispatch('elementHit',Object.assign({},c));if(c.main)addMarkAfter(c);}trace('damage',{actor:c.actor,target:c.target,amount:c.damage,actual:c.actualDamage,snapshot:c.snapshot,kind:c.kind,origin:c.origin,skillId:c.skillId});if(W.LineageGrowth)W.LineageGrowth.trueHit(c);}finally{__P.x(__pi)}});
  }finally{__P.x(__pi)}}
  function applyVulnerability(c){var __pi=__P.e(5227);try{if(!c.target||c.snapshotCopy)return;var n=statusValue(c.target,c.element+'Vulnerability');if(c.element2)n=Math.max(finite(n),finite(statusValue(c.target,c.element2+'Vulnerability')));if(n)c.damage*=1+n;if(c.kind!=='magic'&&c.kind!=='dot'){var p=statusValue(c.target,'physicalVulnerability');if(p)c.damage*=1+p;}}finally{__P.x(__pi)}}
  function moduleEvent(mod,event,c){var __pi=__P.e(5228);try{var old=c._module;c._module=mod;try{return dispatch(event,c);}finally{c._module=old;}}finally{__P.x(__pi)}}
  function tickRuntime() {var __pi=__P.e(5237);try{
    if (!enabled() || typeof state === 'undefined' || lastTick === state.ticks) return;
    lastTick = state.ticks; var current = typeof mapState !== 'undefined' ? mapState.current : null;
    if(W.AFK_RELIC_DEFENSE_BRIDGE&&W.AFK_RELIC_DEFENSE_BRIDGE.syncMovement)W.AFK_RELIC_DEFENSE_BRIDGE.syncMovement();
    if (current !== lastMap) {
      team().forEach(function (a) {var __pi=__P.e(5229);try{ dispatch('battleEnd', { actor: a }); }finally{__P.x(__pi)}}); battle++; lastMap = current;
      team().forEach(function (a) {var __pi=__P.e(5230);try{ dispatch('battleStart', { actor: a }); }finally{__P.x(__pi)}});
    }
    var due = delayed.filter(function (d) { return d.at <= now(); }); delayed = delayed.filter(function (d) { return d.at > now(); });
    due.forEach(function (d) {var __pi=__P.e(5231);try{ if (d.battle !== battle) return; var prev = active; active = d.context; try { d.fn(); } finally { active = prev; } }finally{__P.x(__pi)}});
    team().forEach(function (a) {var __pi=__P.e(5234);try{
      var bs = stateOf(a, '_buffs'), expired = false; Object.keys(bs).forEach(function (k) {var __pi=__P.e(5232);try{ if (bs[k].until <= now()) { delete bs[k]; expired = true; } }finally{__P.x(__pi)}}); if (expired) recalc(a);
      dispatch('tick', { actor: a,target:targets()[0], dt: 0.1, main: false });
      var ss=stateOf(a,'_statuses');Object.keys(ss).forEach(function(k){var __pi=__P.e(5233);try{if(ss[k].until<=now()){delete ss[k];dispatch('onStatusEnd',{actor:a,statusKind:k,main:false});}}finally{__P.x(__pi)}});
      var defense=W.AFK_RELIC_DEFENSE,derived=stateOf(a,'_derived');
      if(defense&&defense.dynamicStatsKey&&derived.dynamicStatsKey!==defense.dynamicStatsKey(a,api))recalc(a);
    }finally{__P.x(__pi)}});
    targets().forEach(function (m) {var __pi=__P.e(5236);try{
      var list = m._relicDots || [], keep = [];
      list.forEach(function (d) {var __pi=__P.e(5235);try{
        if (d.next <= now() && d.next <= d.until) {
          var dc={actor:d.owner,owner:d.owner,target:m,damage:Math.max(0,d.damage),snapshot:d.damage,dotKind:d.kind,dotSourceId:d.source,critChance:0,critMult:1.5,kind:'dot',isDot:true,direct:false,main:false,origin:'dot'};
          dispatch('beforeDot',dc);var n=dc.damage;if(Math.random()<dc.critChance)n*=dc.critMult;if (d.kind === 'poison' || d.kind === 'bleed' || d.kind === 'burn') n = dotCap(m, n, d);   /* 2026-11-02 平衡 A：燃燒也算進每秒上限 */
          var prev = active; active = { actor: d.owner, sourceId: d.source, asc: d.ascended ? 0 : null };
          try { dc.actualDamage=damage(m, n, { type: 'dot', source: d.source,budgeted:true,reflect:false,element:d.element,dotKind:d.kind } /* card-combat:runtime-dot-kind */);dispatch('afterDot',dc); } finally { active = prev; }
          d.next += 1;
        }
        if (d.until > now()) keep.push(d);
      }finally{__P.x(__pi)}}); transient(m, '_relicDots', keep);   /* 不可列舉：裡面的 owner 是整個角色物件，被序列化進存檔會讓存檔暴增（2026-11-01 四龍副本卡頓） */
      if(hp(m)<=0&&!m._dead&&typeof killMob==='function'){var ix=mapState.mobs.indexOf(m);if(ix>=0)killMob(ix);}
    }finally{__P.x(__pi)}});
  }finally{__P.x(__pi)}}
  function stats(actor, d) {var __pi=__P.e(5240);try{
    d._relicWeightCapacityMult = 1;
    if(!enabled())return;
    var oldSpeed=d.atkSpdPct||0,oldAspd=d.aspd,aliases={mcrit:'meleeCrit',rcrit:'rangedCrit',evade:'er',moveSpdPct:'moveSpeedPct',immuneStun:'immStun',immuneParalyze:'immParalyze',immuneSlow:'immSlow'},bs = stateOf(actor, '_buffs'); Object.keys(bs).forEach(function (k) {var __pi=__P.e(5239);try{ var b = bs[k]; if (b.until <= now()) return; Object.keys(b.values).forEach(function (f) {var __pi=__P.e(5238);try{ if(['str','dex','con','int','wis','cha'].indexOf(f)>=0)return;var to=aliases[f]||f;if (typeof b.values[f] === 'number') d[to] = finite(d[to]) + b.values[f]; else d[to] = b.values[f]; }finally{__P.x(__pi)}}); }finally{__P.x(__pi)}});
    var c={actor:actor,stats:d,main:false};if(W.AFK_RELIC_COMPANIONS&&W.AFK_RELIC_COMPANIONS.weightInfo)Object.assign(c,W.AFK_RELIC_COMPANIONS.weightInfo(actor,d));dispatch('onStats',c);
    if(c.maxHpAdd)actor.mhp+=c.maxHpAdd;if(c.weightCapacityMult){d._relicWeightCapacityMult=c.weightCapacityMult;var priorTier=d.loadTier||0;d.weightCapacity=(d.weightCapacity||c.weightCapacity||1)*c.weightCapacityMult;d.weightPct=Math.floor((d.equippedWeight||0)/d.weightCapacity*100);d.loadTier=d.weightPct<=49?0:d.weightPct<=81?1:d.weightPct<=99?2:3;d.aspd*=Math.max(1,d.loadTier)/Math.max(1,priorTier);}
    // Missing-HP speed uses the final HP ceiling, including devour/weight HP.
    // Otherwise a later maxHpAdd could leave both the stat and its key stale.
    var defense=W.AFK_RELIC_DEFENSE;
    if(c.relicHpSpeedBonus!=null&&defense&&defense.hpSpeedBonus)d.atkSpdPct+=defense.hpSpeedBonus(actor,api)-c.relicHpSpeedBonus;
    if(d.atkSpdPct!==oldSpeed&&d.aspd>0)d.aspd*=Math.max(.01,1+oldSpeed/100)/Math.max(.01,1+d.atkSpdPct/100);
    if(oldAspd>0&&d.aspdOff>0)d.aspdOff*=d.aspd/oldAspd;stateOf(actor,'_derived').context=c;
    if(defense&&defense.dynamicStatsKey)stateOf(actor,'_derived').dynamicStatsKey=defense.dynamicStatsKey(actor,api);
  }finally{__P.x(__pi)}}
  function companionDamage(owner,entity,target,amount,extra){var __pi=__P.e(5241);try{
    if(!enabled())return amount;
    var C=W.AFK_RELIC_COMPANIONS,meta=C&&C.companionContext?C.companionContext(owner,entity,extra):C&&C.context?C.context():null;
    var c=Object.assign({actor:owner||ownerPlayer(),owner:owner||ownerPlayer(),companion:entity,pet:entity,target:target,damage:amount,snapshot:amount,targetHpBefore:hp(target),origin:entity&&entity.skId?'summon':'pet',main:false,direct:true,now:now()},extra||{},meta||{});
    c.companionKind=c.kind==='pet'?'pet':'summon';c.kind=extra&&extra.damageType||(extra&&extra.element&&extra.element!=='none'?'magic':'melee');
    if(C&&C.damageMult)c.damage*=C.damageMult(c.actor,entity);if(meta&&meta.mult!=null)c.damage*=meta.mult;
    if(W.AFK_RELIC_DEFENSE&&W.AFK_RELIC_DEFENSE.targetModifiers)W.AFK_RELIC_DEFENSE.targetModifiers(c,api);
    moduleEvent('weapon','petHit',c);c.snapshot=c.damage;
    var q=stateOf(c.actor,'_companions');(q.hits||(q.hits=[])).push(c);return Math.max(0,Math.floor(c.damage));
  }finally{__P.x(__pi)}}
  function flushCompanionHits(owner){var __pi=__P.e(5243);try{var q=stateOf(owner||ownerPlayer(),'_companions'),list=q.hits||[];q.hits=[];list.forEach(function(c){var __pi=__P.e(5242);try{c.actualDamage=Math.max(0,Math.min(c.damage,c.targetHpBefore-hp(c.target)));moduleEvent('defense','petHit',c);trace('damage',{actor:c.actor,target:c.target,amount:c.damage,actual:c.actualDamage,kind:c.kind,origin:c.origin});}finally{__P.x(__pi)}});}finally{__P.x(__pi)}}
  function foreignHeal(actor,amount,source,extra){var __pi=__P.e(5244);try{var c=Object.assign({actor:actor,recipient:actor,amount:amount,hpBefore:hp(actor),healSource:source,main:false},extra||{});dispatch('beforeHeal',c);stateOf(actor,'_healing').pending=c;return Math.max(0,Math.floor(c.amount));}finally{__P.x(__pi)}}
  function foreignHealDone(actor,amount,event){var __pi=__P.e(5245);try{var s=stateOf(actor,'_healing'),c=s.pending||{actor:actor,recipient:actor,hpBefore:hp(actor)-amount,healSource:event==='onPotion'?'potion':'spell'};s.pending=null;c.actualHeal=Math.max(0,hp(actor)-c.hpBefore);c.overheal=Math.max(0,amount-c.actualHeal);dispatch('onHeal',c);if(event)dispatch(event,c);return c;}finally{__P.x(__pi)}}
  function castCost(actor,skill,id,cost){var __pi=__P.e(5246);try{var c={actor:actor,target:typeof getTarget==='function'?getTarget():targets()[0],skill:skill,skillId:id,skillName:skill.n,skillType:skill.type,element:skill.ele||'none',damageType:skill.dmgType||'magic',mpCost:cost,hpCost:0,origin:action&&action.origin||'normal',main:false,damageMult:1,healMult:1};dispatch('beforeCast',c);if(action){action.costContext=c;action.damageMult=c.damageMult;action.healMult=c.healMult;}if(c.blocked)return Number.MAX_SAFE_INTEGER;return Math.max(0,Math.ceil(c.mpCost));}finally{__P.x(__pi)}}
  function castPaid(actor,cost){var __pi=__P.e(5247);try{if(!enabled()||!action)return;var c=action.costContext;action.paid=cost>0;action.paidMp=cost;if(c&&!c._paid){if(c.hpCost)api.payHp(actor,c.hpCost);c._paid=true;dispatch('castPaid',c);}}finally{__P.x(__pi)}}
  function earlyStats(actor,d){var __pi=__P.e(5250);try{if(!enabled())return;var bs=stateOf(actor,'_buffs');Object.keys(bs).forEach(function(k){var __pi=__P.e(5249);try{var b=bs[k];if(b.until<=now())return;['str','dex','con','int','wis','cha'].forEach(function(f){var __pi=__P.e(5248);try{if(b.values[f])d[f]=finite(d[f])+finite(b.values[f]);}finally{__P.x(__pi)}});}finally{__P.x(__pi)}});}finally{__P.x(__pi)}}
  var api = {
    damage: damage, dot: dot, heal: heal, healGroup: healGroup, shield: shield, cast: cast, buff: buff, status: status,
    hp: hp, mhp: mhp, state: stateOf, cooldown: cooldown, targets: targets, team: team, pets: pets, summons: summons,
    mp: function (a, v) {var __pi=__P.e(5251);try{ if (!a) return 0; var key = a.curMp != null ? 'curMp' : 'mp', before = finite(a[key]); a[key] = Math.max(0, Math.min(finite(a.mmp), before + finite(v))); return a[key] - before; }finally{__P.x(__pi)}},
    delay: function (s, fn) {var __pi=__P.e(5252);try{ delayed.push({ at: now() + s, fn: fn, context: active && Object.assign({}, active), battle: battle }); }finally{__P.x(__pi)}},
    mark: mark, hasMark: function (t, k) {var __pi=__P.e(5253);try{ var d = markDef(k); return !!(t && d && t[d.key] > now() * 10); }finally{__P.x(__pi)}},
    hasStatus: function (e, k) {var __pi=__P.e(5255);try{ var s = e && (e.st || e.statuses || e._statuses),nativeKey=k==='silence'&&s===e?.st?'magicseal':k==='slow'&&s!==e?.st?'slowAtk':k==='root'?'bind':k; return !!(s && s[nativeKey] > 0 ||k==='bleed'&&e&&e.bleeds&&e.bleeds.length||e&&statusValue(e,k)|| e && e._relicDots && e._relicDots.some(function (d) {var __pi=__P.e(5254);try{ return d.kind === k && d.until > now(); }finally{__P.x(__pi)}})); }finally{__P.x(__pi)}},
    removeStatus: function (e, k) {var __pi=__P.e(5256);try{if(!e)return;var one=/:one$/.test(k);k=k.replace(/:one$/,'');var s = e.st || e.statuses || e._statuses,nativeKey=k==='silence'&&s===e.st?'magicseal':k==='slow'&&s!==e.st?'slowAtk':k==='root'?'bind':k; if (s) s[nativeKey]=0;delete stateOf(e,'_statuses')[k];if(k==='bleed'&&e.bleeds){if(one)e.bleeds.shift();else e.bleeds=[];}if(e._relicDots){if(one){var at=e._relicDots.findIndex(function(d){return d.kind===k;});if(at>=0)e._relicDots.splice(at,1);}else transient(e,'_relicDots',e._relicDots.filter(function(d){return d.kind!==k;}));}dispatch('onStatusEnd',{actor:e,statusKind:k,removed:true,main:false}); }finally{__P.x(__pi)}},
    execute: function (t) { if (t) t[hpKey(t)] = 0; },
    random: function () { return Math.random(); }, now: now,
    dotLayers:function(t,k,src){var __pi=__P.e(5258);try{return(t&&t._relicDots||[]).filter(function(d){var __pi=__P.e(5257);try{return d.kind===k&&(!src||d.source===src)&&d.until>now();}finally{__P.x(__pi)}}).length;}finally{__P.x(__pi)}},
    dotDamage:function(t,k,src){var __pi=__P.e(5260);try{return(t&&t._relicDots||[]).filter(function(d){var __pi=__P.e(5259);try{return d.kind===k&&(!src||d.source===src)&&d.until>now();}finally{__P.x(__pi)}}).reduce(function(sum,d){return sum+d.damage;},0);}finally{__P.x(__pi)}},
    hasDot:function(t,k,src){return api.dotLayers(t,k,src)>0;},
    transferDots:function(from,to,opt){var __pi=__P.e(5263);try{(from&&from._relicDots||[]).slice().filter(function(d){var __pi=__P.e(5261);try{return d.owner===opt.owner&&opt.kinds.indexOf(d.kind)>=0;}finally{__P.x(__pi)}}).forEach(function(d){var __pi=__P.e(5262);try{dot(to,d.kind,{owner:d.owner,source:d.source,damage:d.damage,layers:1,ascended:d.ascended,duration:opt.resetDuration?d.duration:Math.max(.1,d.until-now()),cap:d.cap});}finally{__P.x(__pi)}});}finally{__P.x(__pi)}},
    shieldAmount:function(a,src){var __pi=__P.e(5264);try{var b=stateOf(a,'_shields')[src];return b&&b.until>now()?b.amount:0;}finally{__P.x(__pi)}},
    wearHardSkin:function(t,v){var __pi=__P.e(5265);try{if(t&&t.hardSkin>0)t.hardSkin=Math.max(0,t.hardSkin-v);}finally{__P.x(__pi)}},
    expose:function(t,n,opt){var __pi=__P.e(5266);try{if(!t)return;t.st=t.st||(typeof newMobStatus==='function'?newMobStatus():{});t.st.expose=Math.min(3,(t.st.expose||0)+n);}finally{__P.x(__pi)}},
    payHp:function(a,n){var __pi=__P.e(5267);try{var actual=Math.max(0,Math.min(hp(a)-1,n));a[hpKey(a)]-=actual;return actual;}finally{__P.x(__pi)}},
    selfDamage:function(a,n,opt){var __pi=__P.e(5268);try{return damage(a,n,Object.assign({actor:a,origin:'self',type:'dot',reflect:false,budgeted:true},opt||{}));}finally{__P.x(__pi)}},
    selfCast:function(a,id,opt){var __pi=__P.e(5269);try{var sk=DB.skills[id];if(!a||!sk)return false;a.buffs=a.buffs||{};a.buffs[id]=Math.max(a.buffs[id]||0,sk.dur||sk.duration||30);recalc(a);return true;}finally{__P.x(__pi)}},
    attack:function(a,t,opt){var __pi=__P.e(5270);try{var B=W.AFK_RELIC_WEAPON_BRIDGE,e=a.eq&&a.eq.wpn,d=e&&DB.items[e.id];if(B&&B.nativeSegment&&d)return B.nativeSegment(t,d,e,Object.assign({actor:a},opt||{}));return 0;}finally{__P.x(__pi)}},
    healSpellAmount:function(t,id,owner){var __pi=__P.e(5271);try{return typeof rollHealingSpell==='function'&&DB.skills[id]?rollHealingSpell(DB.skills[id],owner.d,owner,t):0;}finally{__P.x(__pi)}},
    activeContext:function(){return active;},
    weakTo:function(t,e){var __pi=__P.e(5272);try{return typeof elementCounterMult==='function'?elementCounterMult(e,t.e)>1:({water:'fire',fire:'earth',earth:'wind',wind:'water'})[e]===t.e;}finally{__P.x(__pi)}},
    threat:function(a,m){stateOf(a,'_threat').mult=m;}
  };
  var R = W.AFK_RELIC_RUNTIME = { api: api, catalog: catalog, byKey: byKey, byId: byId, configure: configure, sources: sourceList, ultimate: ultimate,
    dispatch: dispatch, beforeHit: beforeHit, afterHit: afterHit, attackFlags: attackFlags, incoming: incoming, afterIncoming: afterIncoming, spellDamage: spellDamage,
    stats: stats, tick: tickRuntime, marks: markDefs, consumeMark: consumeMark, dotCap: dotCap, isGM: isGM,enabled:enabled,
    context:function(){return active;},weaponEvent:function(e,c){return moduleEvent('weapon',e,c);},defenseEvent:function(e,c){return moduleEvent('defense',e,c);},
    companionDamage:companionDamage,flushCompanionHits:flushCompanionHits,flushSpellHits:flushSpellHits,castCost:castCost,castPaid:castPaid,earlyStats:earlyStats,foreignHeal:foreignHeal,foreignHealDone:foreignHealDone,
    ownsBleed:function(w){var __pi=__P.e(5273);try{var d=typeof w==='string'?DB.items[w]:w;return!!(enabled()&&d&&d.relicOwnsBleed);}finally{__P.x(__pi)}},
    statusValue:statusValue,transient:transient,recalc:recalc,
    ignorePotionReduction:function(a){var __pi=__P.e(5274);try{var c=stateOf(a,'_healing').pending;return!!(c&&c.ignoreHealingReduction);}finally{__P.x(__pi)}},
    procHeal:function(a,n,src){var __pi=__P.e(5275);try{if(!a||a.dead||a._downed||hp(a)<=0)return 0;var c=active||action&&action.context,source=src||action&&action.source||c&&c.sourceId;if(enabled()&&source&&byKey[source])return heal(a,n,{owner:a,source:source});var v=Math.min(n,mhp(a)-hp(a));a[hpKey(a)]+=Math.max(0,v);return Math.max(0,v);}finally{__P.x(__pi)}},
    growthFinishIncoming:function(actor,n){var __pi=__P.e(5276);try{var c=stateOf(actor,'_incoming').pending||{actor:actor};c.damage=absorb(actor,Math.max(0,finite(n)),c);if(c.damage>=hp(actor))dispatch('beforeDeath',c);return Math.max(0,finite(c.damage));}finally{__P.x(__pi)}},
    observe:function(fn){var __pi=__P.e(5278);try{observers.push(fn);return function(){var __pi=__P.e(5277);try{observers=observers.filter(function(x){return x!==fn;});}finally{__P.x(__pi)}};}finally{__P.x(__pi)}},
    state: stateOf, invalidate: function () { revision++; ultimateCache = {}; },
    action: function () { return action; }, setAction: function (a) {var __pi=__P.e(5279);try{ var old = action; action = a; return old; }finally{__P.x(__pi)}},
    nextAction: function (actor, origin) {var __pi=__P.e(5280);try{ return { id: ++seq, actor: actor, origin: origin || 'normal', marks: [], seen: {},hits:[] }; }finally{__P.x(__pi)}},
    finishAction: function (a) {var __pi=__P.e(5281);try{flushSpellHits(a);if(a&&(!a.gm||!a.gmRoot||a.gmRoot===a))a.marks.splice(0).forEach(function (m) { mark(m.target, m.kind, 10); });}finally{__P.x(__pi)}},
    originalBase: function (key) { return baseDefs[key]; }, inheritedSource: inheritedSource
  };
  W.__afkRelicTier = configure;
  W.__afkRelicDmg = beforeHit; W.__afkRelicHit = afterHit;
  W.__afkRelicNoUp = function (id) {var __pi=__P.e(5282);try{ var d = typeof DB !== 'undefined' && DB.items[id]; return GM_IDS.indexOf(String(id)) >= 0 || !!(d && d.noAscUp); }finally{__P.x(__pi)}};
  W.__afkMarks = markDefs;
  W.consumeWetMult = function (target, ele) {var __pi=__P.e(5283);try{ if(enabled()&&action&&(action.calculatingPhysical||action.calculatingSpell))return 1;return enabled() ? consumeMark(target, ele) : target && ele === 'wind' && target._wetUntil > now() * 10 ? (target._wetUntil = 0, 2) : 1; }finally{__P.x(__pi)}};
  function init() {var __pi=__P.e(5286);try{
    catalog.forEach(function (c) {var __pi=__P.e(5284);try{ var d = DB.items[c.key]; if (!d) throw new Error('Missing relic: ' + c.key); if (!baseDefs[c.key]) baseDefs[c.key] = clone(d); configure(d, baseDefs[c.key], 0, null); }finally{__P.x(__pi)}});
    // This source-aware budget supersedes the old target-wide ascended exemption.
    W.__afkDotCap = function (m, damage, source) {var __pi=__P.e(5285);try{ if (typeof W.__afkDsHoly === 'function' && W.__afkDsHoly(m)) return 0; return enabled() ? dotCap(m, damage, source) : damage; }finally{__P.x(__pi)}};   // 暗夢星迴聖結界：持續傷害也擋（afk-dreamstar）
    revision++;
  }finally{__P.x(__pi)}}
  R.init = init;
  if (typeof setTimeout === 'function') setTimeout(init, 0);
}finally{__P.x(__pi)}})();
