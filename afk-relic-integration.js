var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* Complete relic lifecycle integration. Native attacks still own hit rolls,
 * HP mutation, death/loot and skill/potion cooldowns; the runtime supplies
 * source-scoped effects at the anchored pre/post-damage seams. */
(function () {
  'use strict';var __pi=__P.e(8111);try{
  var W=window,R=W.AFK_RELIC_RUNTIME;
  if(!R||typeof DB==='undefined')return;
  var api=R.api,native={},procDepth=0;
  function enabled(){return R.enabled();}
  function weapon(a){var __pi=__P.e(8079);try{return a&&a.eq&&a.eq.wpn&&DB.items[a.eq.wpn.id];}finally{__P.x(__pi)}}
  function live(a){var __pi=__P.e(8080);try{return !!(a&&!a.dead&&!a._downed&&api.hp(a)>0);}finally{__P.x(__pi)}}
  function wrap(name,make){var __pi=__P.e(8081);try{var old=W[name];if(typeof old!=='function'||old._fullRelicIntegration)return;native[name]=old;var next=make(old);next._fullRelicIntegration=true;W[name]=next;}finally{__P.x(__pi)}}
  function locked(a){var __pi=__P.e(8083);try{var b=R.state(a,'_buffs'),now=api.now();return Object.keys(b).some(function(k){var __pi=__P.e(8082);try{return b[k].until>now&&(b[k].values.cannotAct||b[k].values.immobilized);}finally{__P.x(__pi)}});}finally{__P.x(__pi)}}
  function settle(){var __pi=__P.e(8085);try{if(typeof mapState==='undefined'||typeof W.killMob!=='function')return;mapState.mobs.slice().forEach(function(m){var __pi=__P.e(8084);try{if(m&&!m._dead&&api.hp(m)<=0){var i=mapState.mobs.indexOf(m);if(i>=0)W.killMob(i);}}finally{__P.x(__pi)}});}finally{__P.x(__pi)}}
  function attackAction(a,fn,self,args){var __pi=__P.e(8086);try{
    if(!enabled())return fn.apply(self,args);
    if(!live(a)||locked(a))return;
    var prev=R.action(),w=weapon(a),act=R.nextAction(a,'normal');
    act.weapon=w;act.source=w&&w.relicBase;act.context={actor:a,weapon:w,sourceId:act.source,main:true,direct:true,origin:'normal'};
    if(W.AFK_RELIC_GM&&W.AFK_RELIC_GM.active(a)&&!(prev&&prev.gm)){
      var t=typeof getTarget==='function'?getTarget():api.targets()[0];
      var packet=W.AFK_RELIC_GM.packet(a,t);settle();return packet;
    }
    R.setAction(act);
    try{return fn.apply(self,args);}finally{R.finishAction(act);settle();R.setAction(prev);}
  }finally{__P.x(__pi)}}
  wrap('playerAttack',function(old){var __pi=__P.e(8088);try{return function(){var __pi=__P.e(8087);try{return attackAction(player,old,this,arguments);}finally{__P.x(__pi)}};}finally{__P.x(__pi)}});
  wrap('allyAttackOnce',function(old){var __pi=__P.e(8090);try{return function(a){var __pi=__P.e(8089);try{return attackAction(a,old,this,arguments);}finally{__P.x(__pi)}};}finally{__P.x(__pi)}});
  wrap('castSkill',function(old){var __pi=__P.e(8092);try{return function(id){var __pi=__P.e(8091);try{
    if(!enabled())return old.apply(this,arguments);
    if(!live(player)||locked(player))return false;
    var prev=R.action(),act=R.nextAction(player,typeof _autoCastNow!=='undefined'&&_autoCastNow?'auto':'normal'),sk=DB.skills[id],a=player;
    act.weapon=weapon(a);act.calculatingSpell=true;act.context={actor:a,skillId:id,skill:sk,main:false,direct:true,origin:act.origin};
    R.setAction(act);var result=false;
    try {result=old.apply(this,arguments);return result;}
    finally {
      R.finishAction(act);
      if(result){var c=Object.assign({},act.costContext||act.context,{actor:a,skillId:id,skill:sk,success:true,paidMp:act.paidMp||0,damage:act.damage||0,snapshot:act.snapshot||0,main:false,origin:act.origin});R.defenseEvent('onCast',c);}
      settle();R.setAction(prev);
    }
  }finally{__P.x(__pi)}};}finally{__P.x(__pi)}});
  function procAction(old,self,args,sourceItem){var __pi=__P.e(8093);try{
    if(!enabled())return old.apply(self,args);
    var a=player;if(!live(a)||locked(a))return;
    var prev=R.action(),ctx=R.context(),w=sourceItem||ctx&&ctx.item||weapon(a);
    var reuse=prev&&prev.calculatingSpell&&prev.origin==='proc'&&prev.actor===a;
    var act=reuse?prev:R.nextAction(a,'proc');
    if(!reuse){act.weapon=w;act.source=w&&w.relicBase||ctx&&ctx.sourceId;act.context=Object.assign({},ctx||{},{actor:a,sourceId:act.source,item:w,asc:w&&w.relicAsc,main:false,direct:true,origin:'proc'});act.generated=true;act.calculatingSpell=true;act.reflection=!!(ctx&&ctx.origin==='reflection'||prev&&prev.reflection);R.setAction(act);}
    procDepth++;
    try{return old.apply(self,args);}finally{procDepth--;if(!reuse||procDepth===0)R.flushSpellHits(act);if(!reuse){settle();R.setAction(prev);}}
  }finally{__P.x(__pi)}}
  wrap('procFreeMagicSkill',function(old){var __pi=__P.e(8095);try{return function(t,id,en,area,item){var __pi=__P.e(8094);try{if(W.AFK_RELIC_WEAPON_BRIDGE&&item&&item.relicCatalogId<=131)return old.apply(this,arguments);return procAction(old,this,arguments,item);}finally{__P.x(__pi)}};}finally{__P.x(__pi)}});
  wrap('_procWeaponSpellHit',function(old){var __pi=__P.e(8097);try{return function(){var __pi=__P.e(8096);try{var w=weapon(player);if(W.AFK_RELIC_WEAPON_BRIDGE&&w&&w.relicCatalogId<=131)return old.apply(this,arguments);return procAction(old,this,arguments,null);}finally{__P.x(__pi)}};}finally{__P.x(__pi)}});
  wrap('rollHealingSpell',function(old){var __pi=__P.e(8099);try{return function(sk,stats,caster,target){var __pi=__P.e(8098);try{var v=old.apply(this,arguments),a=R.action();return enabled()&&a&&a.actor===caster&&a.healMult?Math.floor(v*a.healMult):v;}finally{__P.x(__pi)}};}finally{__P.x(__pi)}});
  wrap('_supHeal',function(old){var __pi=__P.e(8101);try{return function(target,amount){var __pi=__P.e(8100);try{
    if(target?._noHeal)return 0;
    if(!enabled()||!target)return old.apply(this,arguments);
    var c=R.context();if(c&&c.sourceId&&R.byKey[c.sourceId])return api.heal(target,amount,{owner:c.actor,source:c.sourceId});
    var n=R.foreignHeal(target,amount,'spell',{healer:(R.action()&&R.action().actor)||player});
    if(W.AFK_RELIC_DEFENSE&&W.AFK_RELIC_DEFENSE.healingReduction)n*=1-Math.min(.75,W.AFK_RELIC_DEFENSE.healingReduction(target,api.now())||0);
    var result=old.call(this,target,n);R.foreignHealDone(target,n);return result;
  }finally{__P.x(__pi)}};}finally{__P.x(__pi)}});
  wrap('tryInstakill',function(old){var __pi=__P.e(8103);try{return function(target){var __pi=__P.e(8102);try{var a=R.action(),prev=a&&a.executionTarget;if(a)a.executionTarget=target;try{return old.apply(this,arguments);}finally{if(a)a.executionTarget=prev;}}finally{__P.x(__pi)}};}finally{__P.x(__pi)}});
  wrap('killMob',function(old){var __pi=__P.e(8106);try{return function(idx){var __pi=__P.e(8105);try{
    var m=mapState.mobs[idx];if(!enabled()||!m||m._dead)return old.apply(this,arguments);
    var a=R.action(),src=m._relicLastSource||{},killer=src.actor||a&&a.actor||player;
    var c={actor:killer,target:m,main:false,direct:false,origin:src.origin||a&&a.origin||'normal',wasStone:api.hasStatus(m,'stone'),wasBurning:api.hasStatus(m,'burn'),executed:!!(src.executed||a&&a.executionTarget===m),damage:a&&a.damage||0,snapshot:a&&a.snapshot||0};
    var result=old.apply(this,arguments);
    if(m._dead&&!m._relicKillDispatched&&m.race!=='建築'){
      R.transient(m,'_relicKillDispatched',true);
      if(live(killer))R.dispatch('onKill',c);
      // The death book observes a team kill. Other personal kill effects stay
      // with the actual attacker, including a mercenary or a companion owner.
      api.team().forEach(function(owner){var __pi=__P.e(8104);try{if(owner===killer||!live(owner))return;var s=R.sources(owner).find(function(x){return x.catalogId===196;});if(s)R.dispatch('onKill',Object.assign({},c,{actor:owner}),s);}finally{__P.x(__pi)}});
    }
    return result;
  }finally{__P.x(__pi)}};}finally{__P.x(__pi)}});
  wrap('changeMap',function(old){var __pi=__P.e(8109);try{return function(){var __pi=__P.e(8108);try{var before=mapState.current,result=old.apply(this,arguments);if(enabled()&&before!==mapState.current)api.team().forEach(function(a){var __pi=__P.e(8107);try{var s=R.state(a,'_movement');s.last=api.now();s.movingFor=0;R.dispatch('move',{actor:a,main:false});}finally{__P.x(__pi)}});return result;}finally{__P.x(__pi)}};}finally{__P.x(__pi)}});
  var attr=W.__afkAttrBoost;W.__afkAttrBoost=function(a,d){var __pi=__P.e(8110);try{if(attr)attr.apply(this,arguments);R.earlyStats(a,d);}finally{__P.x(__pi)}};
  // The source-aware ceiling is installed after relicplus; these hooks remain
  // the same entry points used by the native engine and old saves.
  R.init();
  W.__afkRelicTier=R.configure;W.__afkRelicDmg=R.beforeHit;W.__afkRelicHit=R.afterHit;
  W.AFK_RELIC_INTEGRATION={version:1,settle:settle,native:native,locked:locked};
}finally{__P.x(__pi)}})();
