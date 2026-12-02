var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* Fixed final-state GM fixtures. Source projection is synchronous and never saved. */
(function(){
  'use strict';var __pi=__P.e(8072);try{
  var W=window,R=W.AFK_RELIC_RUNTIME;if(!R)return;
  var originals=new WeakMap(),CORE=['leather','bone','dk','silver','oasis','gnome','mage','kurt','steel','mr','guard','kinglord','demon','darkelf','orin','icequeen_charm','frost','bluepirate','emperor','priest'];
  var SHERINE=['紅獅','白鳥','鐵衛','麗人','疾風','月光','學徒','魔女','暗影','幻覺','龍血','狂怒'];
  function eqOf(p){var __pi=__P.e(8050);try{var a=R.action();return originals.get(p)||a&&a.gm&&a.actor===p&&a.gmOriginalEquipment||p&&p.eq||{};}finally{__P.x(__pi)}}
  function armor(p){var __pi=__P.e(8052);try{return R.enabled()&&Object.values(eqOf(p)).some(function(e){var __pi=__P.e(8051);try{return e&&String(e.id)==='99998'&&!!W.LineageOwnerGuard?.allowed(p,e);}finally{__P.x(__pi)}});}finally{__P.x(__pi)}}
  function gm(p){var __pi=__P.e(8054);try{return R.enabled()&&Object.values(eqOf(p)).some(function(e){var __pi=__P.e(8053);try{return e&&['99999','99998'].indexOf(String(e.id))>=0&&!!W.LineageOwnerGuard?.allowed(p,e);}finally{__P.x(__pi)}});}finally{__P.x(__pi)}}
  function install(id,type,name,slot){var __pi=__P.e(8055);try{
    var d={n:name,type:type,slot:slot,req:'all',gmOnly:true,noEnhance:true,noAscUp:true,noTrade:true,noSell:true,noUse:true,gachaWeight:0,p:0,weight:0,relicAsc:5,relicPlus:0,relicFixed:true,c:'text-fuchsia-200',img:type==='wpn'?'assets/icons/weapons/真．冥皇執行劍.png':'assets/icons/armors/真．冥皇鎧甲.png',d:'【GM 專屬・昇華支配＋5】\n'+(type==='wpn'?'萬兵同鳴，萬象歸一。':'千重甲冑，眾神之契。')+'\n同時具備全部 250 件遺物的終階效果；原有觸發條件與各自冷卻照常生效。'+(type==='arm'?'另啟用全部 57 組套裝效果。':'')+'\n同源效果只生效一次。狀態固定，不可強化、合成或進化。'};
    if(type==='wpn'){d.dmgS=1;d.dmgL=1;d.oneHand=true;}
    Object.defineProperty(DB.items,String(id),{value:d,writable:true,configurable:true,enumerable:false});
  }finally{__P.x(__pi)}}
  install(99999,'wpn','萬象支配者・GM 武器','wpn');install(99998,'arm','萬象支配者・GM 神甲','armor');
  function setCount(p,out){var __pi=__P.e(8056);try{if(!armor(p))return out;CORE.forEach(function(k){out[k]=Math.max(out[k]||0,99);});return out;}finally{__P.x(__pi)}}
  W.__afkGmSetCount=setCount;
  var oldSet=W.__afkSetBoost;W.__afkSetBoost=function(p,c){var __pi=__P.e(8057);try{if(oldSet)oldSet.apply(this,arguments);setCount(p,c);}finally{__P.x(__pi)}};
  function pluginSets(p,c,seen){var __pi=__P.e(8058);try{if(!armor(p))return;var I=W.__afkSets&&W.__afkSets.items||{};Object.keys(I).forEach(function(k){seen[k]=1;if(I[k].set)c[I[k].set]=99;});}finally{__P.x(__pi)}}
  function sherine(p,c){var __pi=__P.e(8059);try{if(armor(p))SHERINE.forEach(function(k){c[k]=5;});}finally{__P.x(__pi)}}
  function hasMember(p,id){var __pi=__P.e(8060);try{return armor(p)&&/^acc_(purify_earring|curse_(red|blue|green))$/.test(id)||Object.values(eqOf(p)).some(function(e){return e&&e.id===id;});}finally{__P.x(__pi)}}
  function mergeForms(p){var __pi=__P.e(8065);try{
    if(!armor(p))return;
    var forms=[];if(typeof SET_POLY_FORMS!=='undefined')['dk','kurt','demon','darkelf'].forEach(function(k){var __pi=__P.e(8061);try{if(SET_POLY_FORMS[k])forms.push(SET_POLY_FORMS[k]);}finally{__P.x(__pi)}});
    if(typeof findPolyForm==='function'&&typeof makePolyState==='function')['反王肯恩','賽尼斯'].forEach(function(n){var __pi=__P.e(8062);try{var f=findPolyForm(n);if(f)forms.push(makePolyState(f.form,f.color));}finally{__P.x(__pi)}});
    if(!forms.length)return;
    var f=Object.assign({},forms[0]),stats=['md','mh','rd','rh','ed','eh','mgd','sp','mpr','ac','er','mr'];stats.forEach(function(k){var __pi=__P.e(8063);try{f[k]=forms.reduce(function(s,x){return s+(Number(x[k])||0);},0);}finally{__P.x(__pi)}});
    ['atk','wlk','cast','stun'].forEach(function(k){var __pi=__P.e(8064);try{var ns=forms.map(function(x){return Number(x[k]);}).filter(function(n){return n>0;});if(ns.length)f[k]=Math.min.apply(Math,ns);}finally{__P.x(__pi)}});
    f.n='萬象支配者';p._setPoly=f;
  }finally{__P.x(__pi)}}
  var re=W.recomputeStats;
  if(typeof re==='function')W.recomputeStats=function(){var __pi=__P.e(8068);try{
    var p=player;if(!gm(p)||originals.has(p))return re.apply(this,arguments);
    var real=p.eq,projection={};Object.keys(real).forEach(function(k){var __pi=__P.e(8066);try{var e=real[k],d=e&&DB.items[e.id];if(!d||!R.byKey[d.relicBase||e.id]||d.gmOnly)projection[k]=e;}finally{__P.x(__pi)}});
    R.sources(p).forEach(function(s){var __pi=__P.e(8067);try{var id='gm_source_'+s.catalogId,d=Object.assign({},s.def);d.relicProjected=true;d.weight=0;delete d.set;Object.defineProperty(DB.items,id,{value:d,writable:true,configurable:true,enumerable:false});projection['_gm_'+s.catalogId]={id:id,en:0,_relicVirtual:true};}finally{__P.x(__pi)}});
    originals.set(p,real);p.eq=projection;
    try{return re.apply(this,arguments);}finally{p.eq=real;originals.delete(p);}
  }finally{__P.x(__pi)}};
  function packet(actor,target){var __pi=__P.e(8070);try{
    var B=W.AFK_RELIC_WEAPON_BRIDGE;if(!B||!B.nativeSegment||!target)return false;
    var current=R.action();if(current&&current.gm)return false;
    var sources=R.sources(actor).slice(),a=R.nextAction(actor,'normal'),before=R.setAction(a),total=0,segments=0;
    a.gm=true;a.gmSources=sources;a.gmOriginalEquipment=Object.assign({},eqOf(actor));a.gmRoot=a;a.gmArmor=armor(actor);a.context={actor:actor,target:target,main:true,direct:true,origin:'normal'};
    try{sources.filter(function(s){return s.catalogId<=131;}).forEach(function(s){var __pi=__P.e(8069);try{
      if(actor.dead||actor._downed||R.api.hp(actor)<=0)return;
      if(!target||target._dead||R.api.hp(target)<=0)target=R.api.targets()[0];if(!target)return;
      a.context={actor:actor,target:target,sourceId:s.key,item:s.def,source:s.def,asc:s.asc,stage:s.stage,channelKey:s.key,main:true,direct:true,origin:'normal'};a.source=s.key;
      total+=Number(B.nativeSegment(target,s.def,{id:s.key,en:0,_relicProjection:true},{actor:actor}))||0;segments++;
    }finally{__P.x(__pi)}});}finally{try{R.finishAction(a);}finally{R.setAction(before);if(a.gmRecalc)R.recalc(actor);}}
    return {segments:segments,damage:total};
  }finally{__P.x(__pi)}}
  function grant(){var __pi=__P.e(8071);try{throw new Error('GM 裝備不開放發放，只保留帳號已綁定的原有裝備。');}finally{__P.x(__pi)}}
  W.AFK_RELIC_GM={active:gm,armorActive:armor,realEquipment:eqOf,setCount:setCount,pluginSets:pluginSets,sherine:sherine,hasMember:hasMember,mergeForms:mergeForms,packet:packet,grant:grant,setConfigurations:57};
  W.__afkGM=W.AFK_RELIC_GM;
}finally{__P.x(__pi)}})();
