var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* Native companion adapters for relic effects. Runtime entities stay in WeakMaps
 * or the engine's existing transient lists; no skills or save slots are granted.
 * Extra actions reuse the original species skill tables, hit rolls and death path.
 */
(function (W) {
  'use strict';var __pi=__P.e(8000);try{
  var R=W.AFK_RELIC_RUNTIME;if(!R)return;
  var native={},extraKings=new WeakMap(),summonHp=new WeakMap(),contexts=[],necroKills=new WeakMap();
  var enabled=function(){var __pi=__P.e(7855);try{return !W.AFK_TOGGLES||W.AFK_TOGGLES.enabled('relicfx');}finally{__P.x(__pi)}};
  var num=function(x){var __pi=__P.e(7856);try{return Number.isFinite(Number(x))?Number(x):0;}finally{__P.x(__pi)}};
  var playerNow=function(){var __pi=__P.e(7857);try{return typeof player!=='undefined'?player:null;}finally{__P.x(__pi)}};
  var now=function(){var __pi=__P.e(7858);try{return R.api.now?R.api.now():typeof state!=='undefined'?num(state.ticks)/10:0;}finally{__P.x(__pi)}};
  var hp=function(e){var __pi=__P.e(7859);try{return e?Math.max(0,num(e.curHp!=null?e.curHp:e.hp)):0;}finally{__P.x(__pi)}};
  var live=function(e){var __pi=__P.e(7860);try{return !!(e&&!e.dead&&!e._downed&&hp(e)>0);}finally{__P.x(__pi)}};
  var uniq=function(a){var __pi=__P.e(7861);try{return a.filter(function(e,i){return e&&a.indexOf(e)===i;});}finally{__P.x(__pi)}};
  var context=function(){var __pi=__P.e(7862);try{return contexts[contexts.length-1]||null;}finally{__P.x(__pi)}};
  var active=function(){var __pi=__P.e(7863);try{return R.api.activeContext?R.api.activeContext():R.context?R.context():null;}finally{__P.x(__pi)}};
  var inheritedFields={189:'summonCtrl',196:'necroBook',212:'polyAtkSpdPct',232:'autoReviveScroll',245:'petReviveBuff'};
  function source(owner,id){var __pi=__P.e(7864);try{return R.sources(owner).find(function(x){return x.catalogId===id;})||(inheritedFields[id]&&R.inheritedSource?R.inheritedSource(owner,id,inheritedFields[id]):null)||null;}finally{__P.x(__pi)}}
  function teamSource(id){var __pi=__P.e(7866);try{var best=null;characters().forEach(function(owner){var __pi=__P.e(7865);try{var s=source(owner,id);if(s&&(!best||s.stage>best.source.stage||s.stage===best.source.stage&&num(s.n)>num(best.source.n)))best={owner:owner,source:s};}finally{__P.x(__pi)}});return best;}finally{__P.x(__pi)}}
  // Loop forms of [p].concat(allies).filter(...) and uniq(characters().concat(guards)): same members, same order.
  function characters(includeDown){var __pi=__P.e(7867);try{var p=playerNow();if(!p)return [];var out=[],keep=includeDown?Boolean:live;if(keep(p))out.push(p);var al=GiranPartyView.combatAllies(p);for(var i=0;i<al.length;i++){if(!(i in al))continue;var a=al[i];if(keep(a))out.push(a);}return out;}finally{__P.x(__pi)}}
  function team(){var __pi=__P.e(7868);try{var out=characters(),n=out.length,dup=false;for(var i=1;i<n&&!dup;i++)if(out.lastIndexOf(out[i],i-1)>=0)dup=true;if(dup)out=uniq(out);if(typeof W.guardAliveList==='function'){var g=W.guardAliveList();for(var j=0;j<g.length;j++){var e=g[j];if(e&&out.indexOf(e)<0)out.push(e);}}return out;}finally{__P.x(__pi)}}
  function pets(owner,includeDown){var __pi=__P.e(7869);try{
    var p=playerNow();owner=owner||p;if(!p||owner!==p)return [];
    var a=typeof W.petsOutList==='function'?W.petsOutList():p.pets||[];
    return a.filter(includeDown?Boolean:live);
  }finally{__P.x(__pi)}}
  function necroSkeletons(includeDown){var __pi=__P.e(7870);try{return typeof W.necroSkeletonList==='function'?W.necroSkeletonList().filter(includeDown?Boolean:live):[];}finally{__P.x(__pi)}}
  function ownerOf(e){var __pi=__P.e(7871);try{
    var p=playerNow();if(!e)return p;
    if(e._relicOwner)return e._relicOwner;
    if(e._necroOwnerKey&&typeof W._necroOwnerByKey==='function')return W._necroOwnerByKey(e._necroOwnerKey)||p;
    if(p&&(p.allies||[]).some(function(a){return a&&a.summon===e;}))return (p.allies||[]).find(function(a){return a&&a.summon===e;});
    return p;
  }finally{__P.x(__pi)}}
  // Same membership test as pets(null,true).indexOf(e)>=0 (e is truthy here), without the two copies.
  function isOutPet(e){var __pi=__P.e(7872);try{var p=playerNow();if(!p)return false;var a=typeof W.petsOutList==='function'?W.petsOutList():p.pets||[];return a.indexOf(e)>=0;}finally{__P.x(__pi)}}
  function kindOf(e){var __pi=__P.e(7873);try{if(!e)return 'summon';if(e.skId==='sk_elf_summon'||e.skId==='sk_elf_summon2')return 'spirit';if(isOutPet(e))return 'pet';return 'summon';}finally{__P.x(__pi)}}
  // Training whip (18) summon HP over the whole team, summed in the original order.
  function teamSummonHp(){var __pi=__P.e(7874);try{var list=characters(),n=0;for(var i=0;i<list.length;i++){var ss=R.sources(list[i]);for(var j=0;j<ss.length;j++){var s=ss[j];if(s.catalogId===18)n=n+num(s.def.relicSummonHp);}}return n;}finally{__P.x(__pi)}}
  function summons(owner,includeDown){var __pi=__P.e(7875);try{
    var p=playerNow();owner=owner||p;if(!owner)return [];
    var a=owner===p?(p.summonsV2||[]).slice():[];
    if(owner.summon&&num(owner.summon.mhp)>0)a.push(owner.summon);
    a=a.concat(necroSkeletons(true).filter(function(e){return ownerOf(e)===owner;}),extraKings.get(owner)||[]);
    return uniq(a).filter(includeDown?Boolean:live);
  }finally{__P.x(__pi)}}
  function beneficiaries(){var __pi=__P.e(7876);try{return uniq(team().concat(pets(),characters().flatMap(function(a){return summons(a);})));}finally{__P.x(__pi)}}
  function stamp(e,k,v){var __pi=__P.e(7877);try{if(!e)return;Object.defineProperty(e,k,{value:v,writable:true,configurable:true,enumerable:false});}finally{__P.x(__pi)}}
  function dispatchCompanion(event,owner,e,more){var __pi=__P.e(7878);try{
    var c=Object.assign({actor:owner,owner:owner,companion:e,pet:e,companionKind:kindOf(e),main:false,direct:true},more||{});
    R.dispatch(event,c);return c;
  }finally{__P.x(__pi)}}
  function companionStats(owner,e,stats){var __pi=__P.e(7881);try{
    var k=kindOf(e),c=dispatchCompanion('onCompanionStats',owner,e,{stats:stats||{},maxHpMult:1,directDamageMult:1});
    // Training whip protects and strengthens the entire team, including allies' summons.
    c.maxHpAdd=k==='pet'?0:teamSummonHp();
    var B=W.AFK_RELIC_WEAPON_BRIDGE;if(B&&B.companionDamageMult)c.directDamageMult*=B.companionDamageMult(owner,e);
    var speed=k==='pet'?0:R.sources(owner).reduce(function(n,s){var __pi=__P.e(7879);try{return Math.max(n,num(s.def.relicCompanionAttackSpeed));}finally{__P.x(__pi)}},0);c.attackSpeedPct=speed+num(c.attackSpeedPct);
    var buffs=R.state(e,'_buffs');Object.keys(buffs).forEach(function(k){var __pi=__P.e(7880);try{var b=buffs[k];if(b.until>now()&&b.values&&b.values.directDamageMult)c.directDamageMult*=b.values.directDamageMult;}finally{__P.x(__pi)}});
    return c;
  }finally{__P.x(__pi)}}
  function maxHp(e){var __pi=__P.e(7882);try{
    if(!e)return 1;
    if(kindOf(e)==='pet'&&native.petMhpEff){var c=companionStats(playerNow(),e,{});return Math.max(1,Math.floor(native.petMhpEff(e)*(c.maxHpMult||1)));}
    var meta=summonHp.get(e);return Math.max(1,num(meta?meta.effective:e.mhp!=null?e.mhp:e.hp));
  }finally{__P.x(__pi)}}
  // Pet bonuses installed after this adapter are included by the current
  // public HP query. Do not use this inside maxHp (petMhpEff wraps maxHp).
  function reviveMaxHp(e){var __pi=__P.e(7883);try{return kindOf(e)==='pet'&&typeof W.petMhpEff==='function'?W.petMhpEff(e):maxHp(e);}finally{__P.x(__pi)}}
  function syncSummonHp(e,owner,fill){var __pi=__P.e(7884);try{
    if(!e||!(num(e.mhp)>0))return;
    var meta=summonHp.get(e);
    if(!meta){meta={base:num(e.mhp),effective:num(e.mhp)};summonHp.set(e,meta);}
    else if(num(e.mhp)!==meta.effective)meta.base=num(e.mhp);
    var c=companionStats(owner||ownerOf(e),e,{}),amount=Math.max(1,Math.floor((meta.base+(c.maxHpAdd||0))*(c.maxHpMult||1)));
    meta.effective=amount;e.mhp=amount;e.hp=fill?amount:Math.min(hp(e),amount);
  }finally{__P.x(__pi)}}
  function damageMult(owner,e){var __pi=__P.e(7885);try{return enabled()?companionStats(owner||ownerOf(e),e,{}).directDamageMult||1:1;}finally{__P.x(__pi)}}
  function companionContext(owner,e,meta){var __pi=__P.e(7886);try{
    var current=context(),k=kindOf(e),c=Object.assign({owner:owner||ownerOf(e),companion:e,companionKind:k,petElement:e&&e.ele||'none',origin:k==='pet'?'pet':'summon',mult:1},meta||{});
    if(current&&current.companion===e){c.origin=current.origin==='relic'?'relic':k==='pet'?'pet':'summon';c.mult=current.mult||1;c.skillId=c.skillId||current.skillId;c.actionFirstHit=!current.hitSeen;current.hitSeen=true;}
    if(k==='pet'){var trainer=teamSource(188);if(trainer){c.petTrainingOwner=trainer.owner;c.petTrainingSource=trainer.source.key;}}
    return c;
  }finally{__P.x(__pi)}}
  function withContext(c,fn){var __pi=__P.e(7888);try{contexts.push(c);try{return fn();}finally{
    if(typeof R.flushCompanionHits==='function'){
      var hits=(R.state(c.owner,'_companions').hits||[]).slice();R.flushCompanionHits(c.owner);
      hits.forEach(function(h){var __pi=__P.e(7887);try{if(h.petTrainingOwner&&h.petTrainingOwner!==h.actor){var s=source(h.petTrainingOwner,188);if(s)R.dispatch('petHit',Object.assign({},h,{actor:h.petTrainingOwner}),s);}}finally{__P.x(__pi)}});
    }contexts.pop();}}finally{__P.x(__pi)}}
  function wrap(name,make){var __pi=__P.e(7889);try{var old=W[name];if(typeof old!=='function'||old._relicCompanionWrapper)return;native[name]=old;var next=make(old);next._relicCompanionWrapper=true;W[name]=next;}finally{__P.x(__pi)}}

  function summonSkeleton(owner,opt){var __pi=__P.e(7893);try{
    opt=opt||{};if(!enabled()||!owner||typeof W.necroBookPassiveEnabled!=='function'||!W.necroBookPassiveEnabled(owner))return 0;
    var ac=active(),corpse=ac&&ac.target;
    if(corpse&&corpse.race==='建築')return 0;
    // One kill creates one group; two holders cannot bypass the global skeleton cap.
    if(corpse&&necroKills.has(corpse))return 0;
    var holders=characters().filter(function(a){return W.necroBookPassiveEnabled(a);}),best=null;
    holders.forEach(function(a){var __pi=__P.e(7890);try{var s=source(a,196);if(s&&(!best||s.stage>best.source.stage))best={owner:a,source:s};}finally{__P.x(__pi)}});
    if(!best)return 0;
    var cfg=best.source.def.relicNecro||{cap:6,count:1,hpMult:1,damageMult:1},cap=Math.min(20,Math.max(6,num(cfg.cap||opt.cap))),count=Math.max(1,num(cfg.count||opt.count));
    var list=W.necroSkeletonList(),added=0;
    if(corpse)necroKills.set(corpse,true);
    for(var i=0;i<count&&necroSkeletons().length<cap;i++){
      var legal=holders.filter(function(a){var __pi=__P.e(7891);try{return W._necroTierForOwner(a)&&W._necroOwnerKey(a);}finally{__P.x(__pi)}});if(!legal.length)break;
      legal.sort(function(a,b){var __pi=__P.e(7892);try{return necroSkeletons().filter(function(x){return ownerOf(x)===a;}).length-necroSkeletons().filter(function(x){return ownerOf(x)===b;}).length;}finally{__P.x(__pi)}});
      var own=legal[0],s=source(own,196),sc=s.def.relicNecro||{hpMult:1,damageMult:1},tier=W._necroTierForOwner(own),baseHp=tier.hp*(sc.hpMult||1);
      var ent={uid:typeof W.uid==='function'?W.uid():'relic-skeleton-'+now()+'-'+i,skId:'sk_zombie',form:'骷髏',formGfx:'骷髏召喚物',lv:tier.lv,hp:baseHp,mhp:baseHp,_atkCd:5,_necroSkeleton:true,_noHeal:true,_necroOwnerKey:W._necroOwnerKey(own)};
      stamp(ent,'_relicOwner',own);stamp(ent,'_relicNecroSource',s.key);stamp(ent,'_relicNecroDamage',sc.damageMult||1);syncSummonHp(ent,own,true);list.push(ent);added++;
    }
    if(added&&typeof W.renderSummonPanel==='function')W.renderSummonPanel(true);return added;
  }finally{__P.x(__pi)}}
  function summonKing(element,count,opt){var __pi=__P.e(7897);try{
    opt=opt||{};var ac=active(),owner=opt.owner||ac&&ac.actor||playerNow();
    if(!enabled()||!live(owner)||typeof W._spiritSpec!=='function'||!['fire','water','wind','earth'].includes(element))return [];
    var key=opt.source||ac&&ac.sourceId,src=R.sources(owner).find(function(s){var __pi=__P.e(7894);try{return s.key===key&&s.def.relicExtraKings;}finally{__P.x(__pi)}});if(!src)return [];
    var list=extraKings.get(owner)||[],existing=list.filter(function(e){var __pi=__P.e(7895);try{return e._relicKingSource===key&&live(e);}finally{__P.x(__pi)}});
    count=Math.min(2,Math.max(0,Math.floor(count||1)));
    existing.slice(count).forEach(function(e){var __pi=__P.e(7896);try{list=list.filter(function(x){return x!==e;});}finally{__P.x(__pi)}});
    for(var i=existing.length;i<count;i++){
      var spec=W._spiritSpec('sk_elf_summon2',element,true),zh={fire:'火',water:'水',wind:'風',earth:'地'}[element];
      var e={uid:typeof W.uid==='function'?W.uid():'relic-king-'+element+'-'+now()+'-'+i,skId:'sk_elf_summon2',ele:element,_king:true,lv:spec.lv,form:zh+'之精靈王',formGfx:'強力'+zh+'屬性精靈',hp:spec.hp,mhp:spec.hp,_atkCd:5};
      stamp(e,'_relicOwner',owner);stamp(e,'_relicKingSource',key);stamp(e,'_relicExtraKing',true);syncSummonHp(e,owner,true);list.push(e);
    }
    extraKings.set(owner,list);return list.filter(function(e){return e._relicKingSource===key;});
  }finally{__P.x(__pi)}}
  function commandKings(element,target,seconds,opt){var __pi=__P.e(7899);try{var ac=active(),owner=opt&&opt.owner||ac&&ac.actor||playerNow(),src=opt&&opt.source;var count=0;(extraKings.get(owner)||[]).forEach(function(e){var __pi=__P.e(7898);try{if(e.ele===element&&(!src||e._relicKingSource===src)){stamp(e,'_relicCommand',{target:target,until:now()+seconds});count++;}}finally{__P.x(__pi)}});return count;}finally{__P.x(__pi)}}
  function companionAttack(owner,e,target,opt){var __pi=__P.e(7902);try{
    opt=opt||{};if(!enabled()||!live(owner)||!live(e)||!target||hp(target)<=0)return 0;
    var count=Math.max(1,Math.min(5,Math.floor(opt.count||1))),done=0;
    for(var i=0;i<count&&live(e)&&hp(target)>0;i++){
      var c={owner:owner,companion:e,origin:'relic',mult:opt.mult||1,free:!!opt.free,skillId:opt.skill?'pet-skill':null,hitSeen:false};
      withContext(c,function(){var __pi=__P.e(7901);try{
        var run=function(){var __pi=__P.e(7900);try{if(kindOf(e)==='pet'){var d=W.petDerive(e);if(opt.skill){if(W.petCastSkill(e,d,target))done++;}else{W.petAttackOnce(e,d,target);done++;}}
          else if(kindOf(e)==='spirit'){W.spiritAttackOnce(e,target,owner);done++;}
          else {var d=W._sumDeriveAny(e,owner);W.summonV2AttackOnce(e,d,target,owner);done++;}}finally{__P.x(__pi)}};
        if(typeof W.threatWrap==='function')W.threatWrap(e,run);else run();
      }finally{__P.x(__pi)}});
    }return done;
  }finally{__P.x(__pi)}}
  function petSkillCost(e,amount){var __pi=__P.e(7903);try{
    if(!enabled())return Math.max(0,num(amount));var current=context();if(current&&current.companion===e&&current.free)return 0;
    var c={actor:playerNow(),companion:e,mpCost:num(amount),main:false},trainer=teamSource(188);
    if(trainer)R.dispatch('beforePetSkillCost',Object.assign(c,{actor:trainer.owner}),trainer.source);
    return Math.max(0,Math.ceil(c.mpCost));
  }finally{__P.x(__pi)}}
  function nextPetSkillWait(e,base){var __pi=__P.e(7904);try{var m=e&&e._relicNextSkillWait||1;if(e)delete e._relicNextSkillWait;return Math.max(0,base*m);}finally{__P.x(__pi)}}
  function downedCompanions(owner){var __pi=__P.e(7905);try{var p=playerNow();if(!p||owner&&owner!==p)return [];return GiranPartyView.combatAllies(p).concat(pets(p,true)).filter(function(e){return e&&e._downed;});}finally{__P.x(__pi)}}
  function hasReviveScroll(){var __pi=__P.e(7907);try{var p=playerNow();return !!(p&&(p.inv||[]).some(function(x){var __pi=__P.e(7906);try{return x.id==='scroll_revive'&&num(x.cnt)>0;}finally{__P.x(__pi)}}));}finally{__P.x(__pi)}}
  function revive(e,opt){var __pi=__P.e(7909);try{
    opt=opt||{};if(!e||!e._downed)return false;var p=playerNow();if(!p)return false;
    var DC=W.__afkDreamCost;if(DC&&DC.onCd&&DC.onCd())return false;
    if(e._afkCharmDoom&&typeof mapState!=='undefined'&&!/^town_/.test(mapState.current||''))return false;
    if(opt.consumeScroll&&!opt.free){var scroll=(p.inv||[]).find(function(x){var __pi=__P.e(7908);try{return x.id==='scroll_revive'&&num(x.cnt)>0;}finally{__P.x(__pi)}});if(!scroll)return false;scroll.cnt--;if(scroll.cnt<=0)p.inv=p.inv.filter(function(x){return x!==scroll;});}
    var isPet=kindOf(e)==='pet';e._downed=false;e._reviveCd=0;e._animAct=null;
    if(isPet){e._statuses=typeof W.newMobStatus==='function'?W.newMobStatus():{};e.hp=Math.max(1,Math.floor(reviveMaxHp(e)*(opt.hpPct||.5)));e.mp=num(e.mmp)+(W.petDerive(e).mmpBonus||0);W.petDevotionGrant(e);e.hp=Math.max(1,Math.floor(reviveMaxHp(e)*(opt.hpPct||.5)));if(typeof W.petMarkDirty==='function')W.petMarkDirty();}
    else {e.statuses={};e.curHp=Math.max(1,Math.floor(maxHp(e)*(opt.hpPct||.5)));e.mp=num(e.mmp);}
    if(opt.invulnerable)R.api.buff(e,(opt.source||'relic')+':reviveGuard',{invulnerable:true},opt.invulnerable);
    if(typeof W.renderSquadPanel==='function')W.renderSquadPanel();return true;
  }finally{__P.x(__pi)}}
  function incoming(e,amount,enemy,opt){var __pi=__P.e(7910);try{
    if(enemy?._twisted)amount=W.TwistedSpace.monsterDamage(enemy,amount);
    if(!enabled())return amount;opt=opt||{};
    if(opt.kind==='magic'&&!opt.skill?.fixedDmg&&['fire','water','wind','earth'].includes(opt.element)){
      const resist=W.LineageClassCombat?.value(e,'resist')||0;
      if(resist)amount*=Math.max(0,1-effResistPct(resist)/100);
    }
    var value=R.incoming(e,amount,enemy,opt);
    var B=W.AFK_RELIC_WEAPON_BRIDGE;if(B&&B.companionIncoming)value=B.companionIncoming(e,value,enemy,opt.kind);
    return value;
  }finally{__P.x(__pi)}}
  function afterIncoming(e,amount,enemy){var __pi=__P.e(7911);try{
    if(!enabled())return;var result=R.afterIncoming(e,amount,enemy),owner=ownerOf(e);
    dispatchCompanion('petHurt',owner,e,Object.assign({},result,{actor:owner,companion:e,recipient:e,attacker:enemy,target:enemy,actualDamage:Math.min(result.hpBefore||amount,amount)}));
  }finally{__P.x(__pi)}}
  function petSlots(base){var __pi=__P.e(7912);try{if(!enabled())return base;var c=R.dispatch('petSlots',{actor:playerNow(),value:base,main:false});return Math.max(base,Math.floor(c.value));}finally{__P.x(__pi)}}
  function trackingChance(base){var __pi=__P.e(7913);try{if(!enabled())return base;return Math.max(0,Math.min(1,R.dispatch('trackingChance',{actor:playerNow(),value:base,main:false}).value));}finally{__P.x(__pi)}}
  function isTracked(owner,target){var __pi=__P.e(7914);try{return !!(owner&&target&&owner.tracking&&owner.tracking.until>Date.now()&&typeof mapState!=='undefined'&&owner.tracking.map===mapState.current&&(target.id===owner.tracking.mob||target._id===owner.tracking.mob||target.mobId===owner.tracking.mob));}finally{__P.x(__pi)}}
  function trackingHit(owner,target,value){var __pi=__P.e(7915);try{return enabled()?R.dispatch('trackingHit',{actor:owner,target:target,trackedTarget:isTracked(owner,target),value:value,main:false}).value:value;}finally{__P.x(__pi)}}
  function regenAmount(owner,value,kind){var __pi=__P.e(7916);try{return enabled()?R.dispatch('regen',{actor:owner,value:value,regenKind:kind,blockedByWeight:!!(owner.d&&owner.d.loadTier>0),main:false}).value:value;}finally{__P.x(__pi)}}
  function knockback(owner,value){var __pi=__P.e(7917);try{return enabled()?R.dispatch('knockback',{actor:owner,value:value,main:false}).value:value;}finally{__P.x(__pi)}}
  function realEquipment(owner){var __pi=__P.e(7918);try{var G=W.AFK_RELIC_GM;return G&&G.realEquipment?G.realEquipment(owner):owner&&owner.eq||{};}finally{__P.x(__pi)}}
  function weightSlots(){var __pi=__P.e(7919);try{return typeof WEIGHT_COUNT_SLOTS!=='undefined'?WEIGHT_COUNT_SLOTS:['wpn','offwpn','shield','helm','armor','shin','tshirt','cloak','gloves','boots','amulet','ear1','ear2','ring1','ring2','ring3','ring4','belt','eye','pet','doll'];}finally{__P.x(__pi)}}
  function itemWeight(def){var __pi=__P.e(7920);try{
    if(!def||def.relicProjected)return 0;if(def.weight!=null)return Math.max(0,num(def.weight));
    var base=def.relicBase&&typeof DB!=='undefined'?DB.items[def.relicBase]:null,n=base&&base.n||def.n;
    return typeof ITEM_WEIGHTS!=='undefined'?Math.max(0,num(ITEM_WEIGHTS[n])):0;
  }finally{__P.x(__pi)}}
  function equipmentWeight(owner){var __pi=__P.e(7922);try{var eq=realEquipment(owner);return weightSlots().reduce(function(sum,k){var __pi=__P.e(7921);try{var e=eq[k];return sum+(e&&!e._relicVirtual?itemWeight(DB.items[e.id]):0);}finally{__P.x(__pi)}},0);}finally{__P.x(__pi)}}
  function equipmentCapacity(owner,fallback){var __pi=__P.e(7925);try{
    if(!enabled())return fallback;var eq=realEquipment(owner),sources=R.sources(owner),seen={},cap=0;
    weightSlots().forEach(function(k){var __pi=__P.e(7923);try{var e=eq[k],d=e&&DB.items[e.id];if(!d||e._relicVirtual)return;var key=d.relicBase||e.id,s=sources.find(function(x){return x.key===key;});
      if(!s)cap+=num(d.weightCap);else if(!seen[key]){cap+=num(s.def.weightCap);seen[key]=true;}
      if(d.slot==='belt')cap+=Math.min(num(e.en),5)*20;
    }finally{__P.x(__pi)}});
    sources.forEach(function(s){var __pi=__P.e(7924);try{if(!seen[s.key])cap+=num(s.def.weightCap);}finally{__P.x(__pi)}});return cap;
  }finally{__P.x(__pi)}}
  function weightInfo(owner,d){var __pi=__P.e(7926);try{d=d||owner.d||{};return {equippedWeight:equipmentWeight(owner),weightCapacity:num(d.weightCapacity)};}finally{__P.x(__pi)}}
  function threat(owner,mult){var __pi=__P.e(7928);try{if(!owner||typeof W.threatKey!=='function')return;var k=W.threatKey(owner);R.api.targets().forEach(function(m){var __pi=__P.e(7927);try{if(typeof W._threatDecayMob==='function')W._threatDecayMob(m);if(m._threat&&m._threat[k]!=null)m._threat[k]*=Math.max(0,mult);}finally{__P.x(__pi)}});}finally{__P.x(__pi)}}
  function healSpellAmount(target,skillId,caster){var __pi=__P.e(7929);try{
    var sk=typeof DB!=='undefined'&&DB.skills[skillId];if(!sk||typeof W.rollHealingSpell!=='function')return 0;
    // Runtime applies healing reduction once; avoid including foul water in the roll too.
    var proxy=Object.create(target||{});proxy.statuses=Object.assign({},target&&target.statuses,{foulWater:0});proxy._statuses=Object.assign({},target&&target._statuses,{foulWater:0});
    return W.rollHealingSpell(sk,caster&&caster.d,caster,proxy);
  }finally{__P.x(__pi)}}
  function extraTick(){var __pi=__P.e(7934);try{
    if(!enabled())return;var p=playerNow();if(!p)return;
    characters(true).forEach(function(owner){var __pi=__P.e(7933);try{
      var list=extraKings.get(owner)||[];
      if(!live(owner)||typeof W._petInWild==='function'&&!W._petInWild()){if(list.length)extraKings.set(owner,[]);return;}
      list=list.filter(function(e){var __pi=__P.e(7931);try{return live(e)&&R.sources(owner).some(function(s){var __pi=__P.e(7930);try{return s.key===e._relicKingSource&&s.def.relicExtraKings;}finally{__P.x(__pi)}});}finally{__P.x(__pi)}});extraKings.set(owner,list);
      list.forEach(function(e){var __pi=__P.e(7932);try{syncSummonHp(e,owner,false);e._atkCd=num(e._atkCd)-1;if(e._atkCd>0)return;var d=W._sumDeriveAny(e,owner);e._atkCd=d.aspd;var t=W._petPickTarget(e);if(t)companionAttack(owner,e,t,{count:1,mult:1,free:true});}finally{__P.x(__pi)}});
    }finally{__P.x(__pi)}});
  }finally{__P.x(__pi)}}

  wrap('necroBookEquipped',function(old){var __pi=__P.e(7936);try{return function(owner){var __pi=__P.e(7935);try{return enabled()?!!source(owner,196):old.apply(this,arguments);}finally{__P.x(__pi)}};}finally{__P.x(__pi)}});
  wrap('necroBookOnKill',function(old){var __pi=__P.e(7940);try{return function(mob){var __pi=__P.e(7939);try{
    if(!enabled())return old.apply(this,arguments);if(!mob||mob.race==='建築')return;
    var holders=characters().filter(function(a){return !!source(a,196);}),enhanced=holders.some(function(a){return source(a,196).stage>0;});
    if(enhanced)return;var before=necroSkeletons();if(holders.length)summonSkeleton(holders[0],{count:1,cap:6});
    holders.forEach(function(owner){var __pi=__P.e(7938);try{var s=source(owner,196);if(R.api.cooldown(owner,s.key,'heal',10)){beneficiaries().forEach(function(e){var __pi=__P.e(7937);try{R.api.heal(e,maxHp(e)*.01,{owner:owner,source:s.key,prepaid:true,cd:10});}finally{__P.x(__pi)}});if(before.length>=6){var weakest=before.slice().sort(function(a,b){return hp(a)-hp(b);})[0];if(weakest)R.api.heal(weakest,maxHp(weakest),{owner:owner,source:s.key,prepaid:true,cd:10});}}}finally{__P.x(__pi)}});
  }finally{__P.x(__pi)}};}finally{__P.x(__pi)}});
  wrap('_necroSkeletonDerive',function(old){var __pi=__P.e(7942);try{return function(e,owner){var __pi=__P.e(7941);try{var d=old.apply(this,arguments);if(enabled()&&e._relicNecroDamage)d.dmgMult*=e._relicNecroDamage;return d;}finally{__P.x(__pi)}};}finally{__P.x(__pi)}});
  wrap('hasSummonCtrlRing',function(old){var __pi=__P.e(7944);try{return function(owner){var __pi=__P.e(7943);try{owner=owner||playerNow();return old.apply(this,arguments)||(enabled()&&!!source(owner,189));}finally{__P.x(__pi)}};}finally{__P.x(__pi)}});
  // Native ID equality misses enhanced and inherited transformation leaves.
  // Resolve equipped provenance only; carrying a leaf is still insufficient.
  wrap('hasPolyRing',function(old){var __pi=__P.e(7946);try{return function(){var __pi=__P.e(7945);try{return old.apply(this,arguments)||(enabled()&&!!source(playerNow(),212));}finally{__P.x(__pi)}};}finally{__P.x(__pi)}});
  wrap('_sumCountFor',function(old){var __pi=__P.e(7948);try{return function(name,owner){var __pi=__P.e(7947);try{owner=owner||playerNow();if(!enabled())return old.apply(this,arguments);var e=W._sumTierOf(name);if(!e)return 0;var original=old.apply(this,arguments),src=source(owner,189);if(!src)return original;var cap=W.hasSummonCtrlRing(owner)?e.tier.ringCap:e.tier.cap,c=R.dispatch('summonLimit',{actor:owner,value:cap,main:false},src);if(e.tier.fixedCount)return Math.max(1,Math.floor(c.value));return Math.max(0,Math.min(Math.floor(c.value),Math.floor((num(owner.d&&owner.d.cha)+6)/e.tier.div)));}finally{__P.x(__pi)}};}finally{__P.x(__pi)}});
  wrap('_sumDeriveAny',function(old){var __pi=__P.e(7950);try{return function(e,owner){var __pi=__P.e(7949);try{owner=owner||ownerOf(e);if(enabled())syncSummonHp(e,owner,false);var d=old.call(this,e,owner);if(enabled()){var c=companionStats(owner,e,{});d=Object.assign({},d);if(c.attackSpeedPct)d.aspd/=1+c.attackSpeedPct/100;}return d;}finally{__P.x(__pi)}};}finally{__P.x(__pi)}});
  wrap('petDerive',function(old){var __pi=__P.e(7952);try{return function(e){var __pi=__P.e(7951);try{var d=old.apply(this,arguments);if(!enabled()||!d)return d;var c=companionStats(playerNow(),e,d);d._relicCritChance=c.stats.critChance||0;if(c.attackSpeedPct)d.atkItv/=1+c.attackSpeedPct/100;return d;}finally{__P.x(__pi)}};}finally{__P.x(__pi)}});
  wrap('petMhpEff',function(old){var __pi=__P.e(7954);try{return function(e){var __pi=__P.e(7953);try{return enabled()?maxHp(e):old.apply(this,arguments);}finally{__P.x(__pi)}};}finally{__P.x(__pi)}});
  wrap('petAttackOnce',function(old){var __pi=__P.e(7956);try{return function(e,d,target,forceCrit,addDmg,skName){var __pi=__P.e(7955);try{if(!enabled())return old.apply(this,arguments);var self=this,args=Array.prototype.slice.call(arguments),cur=context();if(!forceCrit&&d&&Math.random()<(d._relicCritChance||0))args[3]=true;var c=cur&&cur.companion===e?cur:{owner:playerNow(),companion:e,origin:'normal',mult:1,skillId:skName||null,hitSeen:false};return withContext(c,function(){return old.apply(self,args);});}finally{__P.x(__pi)}};}finally{__P.x(__pi)}});
  wrap('petCastSkill',function(old){var __pi=__P.e(7958);try{return function(e,d,target){var __pi=__P.e(7957);try{if(!enabled())return old.apply(this,arguments);var self=this,args=arguments,cur=context(),c=cur&&cur.companion===e?cur:{owner:playerNow(),companion:e,origin:'normal',mult:1,skillId:'pet-skill',hitSeen:false};return withContext(c,function(){return old.apply(self,args);});}finally{__P.x(__pi)}};}finally{__P.x(__pi)}});
  ['summonV2AttackOnce','spiritAttackOnce'].forEach(function(name){var __pi=__P.e(7961);try{wrap(name,function(old){var __pi=__P.e(7960);try{return function(e){var __pi=__P.e(7959);try{if(!enabled())return old.apply(this,arguments);var self=this,args=arguments,owner=(name==='spiritAttackOnce'?args[2]:args[3])||ownerOf(e),cur=context(),c=cur&&cur.companion===e?cur:{owner:owner,companion:e,origin:'normal',mult:1,skillId:null,hitSeen:false};return withContext(c,function(){return old.apply(self,args);});}finally{__P.x(__pi)}};}finally{__P.x(__pi)}});}finally{__P.x(__pi)}});
  wrap('summonV2CastFor',function(old){var __pi=__P.e(7964);try{return function(){var __pi=__P.e(7963);try{var before=(playerNow().summonsV2||[]).slice(),result=old.apply(this,arguments);if(enabled()&&result)(playerNow().summonsV2||[]).forEach(function(e){var __pi=__P.e(7962);try{if(before.indexOf(e)<0)syncSummonHp(e,playerNow(),true);}finally{__P.x(__pi)}});return result;}finally{__P.x(__pi)}};}finally{__P.x(__pi)}});
  wrap('buildSummon',function(old){var __pi=__P.e(7966);try{return function(sk,def,duration,owner){var __pi=__P.e(7965);try{var e=old.apply(this,arguments);if(enabled())syncSummonHp(e,owner||playerNow(),true);return e;}finally{__P.x(__pi)}};}finally{__P.x(__pi)}});
  wrap('summonV2List',function(old){var __pi=__P.e(7968);try{return function(){var __pi=__P.e(7967);try{var list=old.apply(this,arguments);return enabled()?list.concat(extraKings.get(playerNow())||[]):list;}finally{__P.x(__pi)}};}finally{__P.x(__pi)}});
  wrap('summonRenderList',function(old){var __pi=__P.e(7970);try{return function(){var __pi=__P.e(7969);try{var list=old.apply(this,arguments);return enabled()?uniq(list.concat(characters().flatMap(function(a){return extraKings.get(a)||[];}))):list;}finally{__P.x(__pi)}};}finally{__P.x(__pi)}});
  wrap('_petPickTarget',function(old){var __pi=__P.e(7972);try{return function(e){var __pi=__P.e(7971);try{var c=e&&e._relicCommand;return enabled()&&c&&c.until>now()&&live(c.target)?c.target:old.apply(this,arguments);}finally{__P.x(__pi)}};}finally{__P.x(__pi)}});
  wrap('summonV2Tick',function(old){var __pi=__P.e(7974);try{return function(){var __pi=__P.e(7973);try{var result=old.apply(this,arguments);extraTick();return result;}finally{__P.x(__pi)}};}finally{__P.x(__pi)}});
  wrap('petDevotionGrant',function(old){var __pi=__P.e(7976);try{return function(e){var __pi=__P.e(7975);try{var before=maxHp(e),ratio=hp(e)/before,result=old.apply(this,arguments);if(enabled()){var owner=playerNow(),s=source(owner,245);if(s){e._reviveGuardUntil=Math.max(e._reviveGuardUntil||0,Math.round(now()*10)+80);dispatchCompanion('petRevive',owner,e,{});e.hp=Math.min(maxHp(e),Math.max(hp(e),Math.floor(maxHp(e)*ratio)));}}return result;}finally{__P.x(__pi)}};}finally{__P.x(__pi)}});
  // 巨靈的承諾（232）：照說明「傭兵或寵物倒下時立即消耗卷軸復活」。
  // 付費救援走原作的耳環路徑（不等冷卻、每人各扣 1 張；席琳夢域鏡的卷軸倍率與死者之門冷卻照舊）；
  // +5／+10 只在原作復活之後補 HP、無敵；昇華另有每 10 秒一次的免費救援（先免費、其餘照付費立即救）。
  function djinnSource(){var __pi=__P.e(7977);try{var p=playerNow();return enabled()&&p?source(p,232):null;}finally{__P.x(__pi)}}
  function djinnBonus(e,s){var __pi=__P.e(7978);try{
    if(!e||e._downed||!s)return;var pct=s.stage>=2?1:s.stage>=1?.8:0;
    if(pct){var m=reviveMaxHp(e),want=Math.max(1,Math.floor(m*pct));if(e.curHp!=null&&kindOf(e)!=='pet')e.curHp=Math.max(num(e.curHp),want);else e.hp=Math.max(num(e.hp),want);}
    if(s.stage>=2)R.api.buff(e,s.key+':reviveGuard',{invulnerable:true},5);
    if(s.stage>=4)R.api.buff(e,s.key+':renewed',{directDamageMult:2},10);
  }finally{__P.x(__pi)}}
  function djinnFree(){var __pi=__P.e(7981);try{
    var s=djinnSource();if(!s||s.stage<3)return;var p=playerNow(),DC=W.__afkDreamCost,mercCd=!!(DC&&DC.onCd&&DC.onCd());
    var wild=typeof W._petInWild!=='function'||W._petInWild();
    var fallen=downedCompanions(p).filter(function(e){var __pi=__P.e(7979);try{var pet=kindOf(e)==='pet';return !mercCd&&!e._afkCharmDoom&&(pet?wild:!p.dead);}finally{__P.x(__pi)}});
    if(!fallen.length||!R.api.cooldown(p,s.key,'heal',10,true))return;
    (s.stage>=4?fallen:fallen.slice(0,1)).forEach(function(e){var __pi=__P.e(7980);try{if(revive(e,{owner:p,source:s.key,hpPct:1,free:true})){djinnBonus(e,s);try{W.logSys('<span class="text-emerald-300 font-bold">【巨靈的承諾】免費救回 '+(e._allyName||e.form||'同伴')+'。</span>');}catch(_){}}}finally{__P.x(__pi)}});
  }finally{__P.x(__pi)}}
  wrap('playerHasAutoReviveEarring',function(old){var __pi=__P.e(7983);try{return function(){var __pi=__P.e(7982);try{return enabled()&&source(playerNow(),232)?true:old.apply(this,arguments);}finally{__P.x(__pi)}};}finally{__P.x(__pi)}});
  wrap('tryAutoReviveMercScroll',function(old){var __pi=__P.e(7985);try{return function(ally){var __pi=__P.e(7984);try{var was=!!(ally&&ally._downed),r=old.apply(this,arguments);if(was&&ally&&!ally._downed)djinnBonus(ally,djinnSource());return r;}finally{__P.x(__pi)}};}finally{__P.x(__pi)}});
  wrap('_petReviveDone',function(old){var __pi=__P.e(7987);try{return function(e,via){var __pi=__P.e(7986);try{var r=old.apply(this,arguments);if(/自動/.test(String(via||'')))djinnBonus(e,djinnSource());return r;}finally{__P.x(__pi)}};}finally{__P.x(__pi)}});
  wrap('alliesTick',function(old){var __pi=__P.e(7989);try{return function(){var __pi=__P.e(7988);try{try{djinnFree();}catch(e){}return old.apply(this,arguments);}finally{__P.x(__pi)}};}finally{__P.x(__pi)}});
  wrap('petsTick',function(old){var __pi=__P.e(7991);try{return function(){var __pi=__P.e(7990);try{try{djinnFree();}catch(e){}return old.apply(this,arguments);}finally{__P.x(__pi)}};}finally{__P.x(__pi)}});
  wrap('hasLoadFreeRegen',function(old){var __pi=__P.e(7993);try{return function(){var __pi=__P.e(7992);try{var s=source(playerNow(),239);return old.apply(this,arguments)||(enabled()&&s&&s.stage>=3);}finally{__P.x(__pi)}};}finally{__P.x(__pi)}});
  wrap('computeThreatMult',function(old){var __pi=__P.e(7995);try{return function(owner){var __pi=__P.e(7994);try{var value=old.apply(this,arguments);return enabled()&&owner&&owner.eq?R.dispatch('threat',{actor:owner,value:value,main:false}).value:value;}finally{__P.x(__pi)}};}finally{__P.x(__pi)}});

  Object.assign(R.api,{team:team,pets:pets,summons:summons,mhp:maxHp,necroSkeletons:necroSkeletons,healBeneficiaries:beneficiaries,
    summonSkeleton:summonSkeleton,summonKing:summonKing,commandKings:commandKings,companionAttack:companionAttack,
    downedCompanions:downedCompanions,hasReviveScroll:hasReviveScroll,revive:revive,threat:threat,healSpellAmount:healSpellAmount,
    healSpell:function(target,skillId,opt){var __pi=__P.e(7996);try{opt=opt||{};var ac=active(),owner=opt.owner||ac&&ac.actor||playerNow();return R.api.heal(target,healSpellAmount(target,skillId,owner)*(opt.mult||1),opt);}finally{__P.x(__pi)}},
    reduceCompanionSkillCooldown:function(e,mult){var __pi=__P.e(7997);try{if(e._castCd>0)e._castCd*=mult;else stamp(e,'_relicNextSkillWait',mult);}finally{__P.x(__pi)}},
    payHp:function(e,amount){var __pi=__P.e(7998);try{var key=e.curHp!=null?'curHp':'hp',paid=Math.min(Math.max(0,hp(e)-1),Math.max(0,amount));e[key]-=paid;return paid;}finally{__P.x(__pi)}}
  });
  W.AFK_RELIC_COMPANIONS={context:context,companionContext:companionContext,companionStats:companionStats,damageMult:damageMult,maxHp:maxHp,ownerOf:ownerOf,kindOf:kindOf,
    petSkillCost:petSkillCost,nextPetSkillWait:nextPetSkillWait,incoming:incoming,afterIncoming:afterIncoming,petSlots:petSlots,trackingChance:trackingChance,trackingHit:trackingHit,isTracked:isTracked,
    regenAmount:regenAmount,knockback:knockback,weightInfo:weightInfo,itemWeight:itemWeight,equipmentCapacity:equipmentCapacity,tick:extraTick,summonSkeleton:summonSkeleton,summonKing:summonKing,commandKings:commandKings,
    companionAttack:companionAttack,revive:revive,extraKings:function(owner){var __pi=__P.e(7999);try{return (extraKings.get(owner||playerNow())||[]).slice();}finally{__P.x(__pi)}}};
}finally{__P.x(__pi)}})(window);
