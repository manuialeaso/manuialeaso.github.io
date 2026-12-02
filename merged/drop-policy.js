var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());(function(W){
 'use strict';var __pi=__P.e(18579);try{
 const data=W.LineageDropPolicyData;if(!data||data.schema!==1)return;
 const blocked=new Map(Object.entries(data.blocked).map(([name,ids])=>[name,new Set(ids)]));
 const protectedIds=new Set(data.protectedIds),optional=new Set(data.optionalCollectionIds);
 const stats={removedEntries:0,filteredEntries:0,blockedEventRewards:0,optionalCollections:optional.size};
 function definitionProtected(id){var __pi=__P.e(18573);try{
  const d=DB.items[id];if(!d)return false;
  const skill=d.ttmiSkill&&DB.skills&&DB.skills[d.ttmiSkill];
  return !!(d.relic||d.doll||d.slot==='doll'||d.type==='skillbk'||d.type==='pot'||d.questItem||d.ttmiBuff||d.ttmiLearn||d.ttmiHaste||d.ttmiMpMin!=null||d.afkSuperSale||d.ttmiDragonOnly||/藥水|藥劑|萬能藥/.test(d.n||'')||['panacea','poly'].includes(d.eff)||['buff','mp','blue','thirdHaste','antidote','poly'].includes(d.ttmiAction)||(d.ttmiAction==='scroll'&&skill&&['buff','heal'].includes(skill.type)));
 }finally{__P.x(__pi)}}
 function allows(mob,id){var __pi=__P.e(18574);try{const name=typeof mob==='string'?mob:mob&&mob.n;return protectedIds.has(id)||definitionProtected(id)||!blocked.get(name)?.has(id);}finally{__P.x(__pi)}}
 function refreshProtection(){var __pi=__P.e(18575);try{
  if(typeof CRAFT_RECIPES!=='undefined')for(const list of Object.values(CRAFT_RECIPES))for(const r of list){protectedIds.add(r.result);for(const q of r.req||r.mats||[])if(q.id)protectedIds.add(q.id);if(r.src)protectedIds.add(r.src);}
  if(typeof TRIAL_Q!=='undefined')for(const q of Object.values(TRIAL_Q)){for(const[id]of q.reqs||[])protectedIds.add(id);for(const id of q.rewards||[])protectedIds.add(id);}
 }finally{__P.x(__pi)}}
 function apply(){var __pi=__P.e(18576);try{
  refreshProtection();
  const tables=[MOB_DROPS,DARK_WEAPON_DROPS,DARK_CRYSTAL_DROPS,DRAGON_DROPS,WARRIOR_DROPS,MEM_DROPS];
  for(const table of tables)for(const name of blocked.keys()){
   const list=table[name];if(!Array.isArray(list))continue;
   const kept=list.filter(e=>allows(name,Array.isArray(e)?e[0]:e&&e.id));
   if(kept.length!==list.length){stats.removedEntries+=list.length-kept.length;table[name]=kept;}
  }
  let collectionChanged=false;
  for(const id of optional){const d=DB.items[id];if(d){const value=!protectedIds.has(id)&&!definitionProtected(id);if(d.lmDropOptional!==value){d.lmDropOptional=value;collectionChanged=true;}}}
  if(collectionChanged&&typeof W.__afkDexCacheBump==='function')W.__afkDexCacheBump();
 }finally{__P.x(__pi)}}
 const oldFilter=W.__afkDropListFilter;
 W.__afkDropListFilter=function(mob,list){var __pi=__P.e(18577);try{const incoming=oldFilter?oldFilter.apply(this,arguments)||list:list;const kept=incoming.filter(e=>allows(mob,Array.isArray(e)?e[0]:e&&e.id));if(!mob?._areaDropPreview)stats.filteredEntries+=incoming.length-kept.length;return kept;}finally{__P.x(__pi)}};
 W.LineageDropPolicy={source:data.source,allows,apply,stats,allowEvent(mob,id){var __pi=__P.e(18578);try{const allowed=allows(mob,id);if(!allowed)stats.blockedEventRewards++;return allowed;}finally{__P.x(__pi)}}};
 apply();W.addEventListener('load',apply);
}finally{__P.x(__pi)}})(window);
