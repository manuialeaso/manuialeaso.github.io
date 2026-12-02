var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* Native status and legacy armor-healing adapters.
 * beforeStatus is a pure query. A resolved attempt is reported once, after the
 * native status assignment or confirmed resistance; damage is never restored.
 * Runtime state and pending attempts are transient, outside character saves.
 */
(function(W){
  'use strict';var __pi=__P.e(8049);try{
  var R=W.AFK_RELIC_RUNTIME;if(!R)return;
  var pending=new WeakMap(),originals={},seq=0,counterContext=null;
  var enabled=function(){var __pi=__P.e(8001);try{return R.enabled?R.enabled():!W.AFK_TOGGLES||W.AFK_TOGGLES.enabled('relicfx');}finally{__P.x(__pi)}};
  var playerNow=function(){var __pi=__P.e(8002);try{return typeof player!=='undefined'?player:null;}finally{__P.x(__pi)}};
  var now=function(){var __pi=__P.e(8003);try{return R.api.now?R.api.now():typeof state!=='undefined'?Number(state.ticks||0)/10:0;}finally{__P.x(__pi)}};
  var num=function(n){var __pi=__P.e(8004);try{return Number.isFinite(Number(n))?Number(n):0;}finally{__P.x(__pi)}};
  var canonical=function(k){var __pi=__P.e(8005);try{return {slowAtk:'slow',slowatk:'slow',bind:'root',potionfrost:'potionFrost',foulwater:'foulWater'}[k]||k;}finally{__P.x(__pi)}};
  var nativeKey=function(k){var __pi=__P.e(8006);try{return {slow:'slowAtk',root:'bind'}[k]||k;}finally{__P.x(__pi)}};
  var IMM={freeze:'immFreeze',stun:'immStun',stone:'immStone',paralyze:'immParalyze',sleep:'immSleep',slow:'immSlow',root:'immBind',poison:'immPoison',burn:'immBurn',blind:'immBlind',silence:'immSilence',fear:'immFear'};
  var RES={freeze:'freezeResist',stun:'stunResist',paralyze:'paralyzeResist',sleep:'sleepResist',slow:'slowResist',poison:'poisonResist'};
  var STATUS_KEYS=['freeze','stun','stone','sleep','paralyze','poison','burn','scald','bleed','blind','weaken','disease','silence','magicseal','slow','slowAtk','bind','fear','potionFrost','foulWater','armorBreak','evilAura','cleave','broken'];
  function slots(){var __pi=__P.e(8007);try{return typeof WEIGHT_COUNT_SLOTS!=='undefined'?WEIGHT_COUNT_SLOTS:['wpn','offwpn','shield','helm','armor','shin','tshirt','cloak','gloves','boots','amulet','ear1','ear2','ring1','ring2','ring3','ring4','belt','eye','pet','doll'];}finally{__P.x(__pi)}}
  function definitions(actor){var __pi=__P.e(8009);try{
    var G=W.AFK_RELIC_GM,eq=G&&G.realEquipment?G.realEquipment(actor):actor&&actor.eq||{},src=R.sources(actor),keys={};
    src.forEach(function(s){keys[s.key]=true;});
    var out=slots().map(function(k){var __pi=__P.e(8008);try{var e=eq[k],d=e&&DB.items[e.id];return d&&!keys[d.relicBase||e.id]?d:null;}finally{__P.x(__pi)}}).filter(Boolean);
    return out.concat(src.map(function(s){return s.def;}));
  }finally{__P.x(__pi)}}
  function inferredAttacker(attacker){var __pi=__P.e(8010);try{var c=R.context&&R.context();return attacker||c&&c.attacker||null;}finally{__P.x(__pi)}}
  function teamStatus(actor,kind){var __pi=__P.e(8012);try{
    var out={immune:false,resist:0},members=R.api.team?R.api.team():[actor];if(members.indexOf(actor)<0)return out;
    members.forEach(function(a){var __pi=__P.e(8011);try{var c=R.state(a,'_derived').context;if(!c)return;if((c.teamImmunities||[]).indexOf(kind)>=0)out.immune=true;out.resist+=num(c.teamAbnormalResist);}finally{__P.x(__pi)}});
    return out;
  }finally{__P.x(__pi)}}
  function immunity(actor,kind,roll){var __pi=__P.e(8015);try{
    var field=IMM[kind],resField=RES[kind],imm=!!(actor&&field&&actor[field]),pct=0,d=actor&&actor.d||{};
    definitions(actor).forEach(function(def){var __pi=__P.e(8013);try{if(field&&def[field])imm=true;if(resField)pct+=num(def[resField]);pct+=num(def.abnormalResist);}finally{__P.x(__pi)}});
    if(field&&d[field])imm=true;
    if((kind==='poison'||kind==='paralyze')&&d.immPoison)imm=true;
    if(kind==='stun'&&(actor.skills||[]).indexOf('sk_royal_kingguard')>=0)pct+=20;
    var team=teamStatus(actor,kind);imm=imm||team.immune;pct+=team.resist;
    var derived=R.state(actor,'_derived').context;if(kind==='fear'&&derived&&derived.immuneFear)imm=true;
    var buffs=R.state(actor,'_buffs');Object.keys(buffs).forEach(function(k){var __pi=__P.e(8014);try{var b=buffs[k],v=b.values&&b.values.immune;if(b.until>now()&&(v===kind||Array.isArray(v)&&v.indexOf(kind)>=0))imm=true;}finally{__P.x(__pi)}});
    return {immune:imm||!!(roll&&pct>0&&Math.random()*100<Math.min(100,pct)),nativeImmune:imm,resistPct:Math.min(100,pct)};
  }finally{__P.x(__pi)}}
  function prepare(actor,kind,duration,attacker,opt){var __pi=__P.e(8016);try{
    opt=opt||{};kind=canonical(kind);var check=enabled()?immunity(actor,kind,!!opt.roll):{immune:false};
    var c={actor:actor,recipient:actor,target:inferredAttacker(attacker),attacker:inferredAttacker(attacker),statusKind:kind,duration:Math.max(0,num(duration)),
      immune:!!(opt.immune||check.immune),blocked:false,applied:false,main:false,direct:false,statusAttemptId:++seq,native:true};
    if(enabled())R.dispatch('beforeStatus',c);c.blocked=!!c.immune;return c;
  }finally{__P.x(__pi)}}
  function report(c){var __pi=__P.e(8017);try{
    if(!c||c._statusReported||!enabled())return c;c._statusReported=true;c.resolved=true;c.blocked=!!c.immune;
    R.dispatch('onStatusAttempt',c);return c;
  }finally{__P.x(__pi)}}
  function resisted(actor,kind,attacker){var __pi=__P.e(8018);try{
    if(!actor)return false;var k=canonical(kind),c=prepare(actor,k,0,attacker,{roll:true});
    var all=pending.get(actor)||{};pending.set(actor,all);all[k]={context:c,at:now()};
    if(c.immune){delete all[k];report(c);}return !!c.immune;
  }finally{__P.x(__pi)}}
  function knownImmune(actor,kind,flag,attacker){var __pi=__P.e(8019);try{
    if(!flag)return false;if(!enabled())return true;
    var c=prepare(actor,kind,0,attacker,{immune:true});report(c);return true;
  }finally{__P.x(__pi)}}
  function ended(actor,key,reason){var __pi=__P.e(8020);try{
    if(!enabled()||!actor||STATUS_KEYS.indexOf(key)<0)return;
    R.dispatch('onStatusEnd',{actor:actor,recipient:actor,statusKind:canonical(key),removed:reason!=='natural',natural:reason==='natural',reason:reason||'cleanse',main:false,direct:false});
  }finally{__P.x(__pi)}}
  function setStatus(actor,key,ticks,attacker){var __pi=__P.e(8021);try{
    if(!actor)return 0;var st=actor.statuses||actor._statuses||actor.st||(actor.statuses={}),old=num(st[key]);ticks=Math.max(0,num(ticks));
    if(!enabled()){st[key]=ticks;return ticks;}
    if(ticks<=0){st[key]=0;if(old>0)ended(actor,key,'cleanse');return 0;}
    var k=canonical(key),all=pending.get(actor),saved=all&&all[k],c;
    if(saved&&saved.at===now()&&(!attacker||!saved.context.attacker||saved.context.attacker===attacker)){
      c=saved.context;delete all[k];c.duration=ticks/10;c.attacker=inferredAttacker(attacker)||c.attacker;c.target=c.attacker;
      R.dispatch('beforeStatus',c);c.blocked=!!c.immune;
    }else c=prepare(actor,k,ticks/10,attacker,{roll:false});
    if(c.immune){report(c);return old;}
    st[key]=Math.max(1,Math.round(c.duration*10));c.applied=true;c.duration=st[key]/10;report(c);
    return st[key];
  }finally{__P.x(__pi)}}
  function shortenStatus(actor,key,ticks){var __pi=__P.e(8022);try{var st=actor&&(actor.statuses||actor._statuses||actor.st);if(!st)return 0;var old=num(st[key]);st[key]=Math.max(0,num(ticks));if(old>0&&st[key]===0)ended(actor,key,'hit');return st[key];}finally{__P.x(__pi)}}
  function legacyStatusHeal(actor,before){var __pi=__P.e(8024);try{
    if(!before||!actor||actor.dead||actor._downed||R.api.hp(actor)<=0)return;
    var st=actor.statuses||actor._statuses||{};if(!STATUS_KEYS.some(function(k){return st[k]>0&&!before[k];}))return;
    R.sources(actor).filter(function(s){return s.def.statusHealHp;}).forEach(function(s){var __pi=__P.e(8023);try{var actual=R.procHeal(actor,num(s.def.statusHealHp),s.key);if(actual>0&&typeof W.logCombat==='function')W.logCombat('【'+s.def.n+'】異常狀態激發生機，恢復 '+actual+' 點 HP。','heal',actor===playerNow()?undefined:'mercenary');}finally{__P.x(__pi)}});
  }finally{__P.x(__pi)}}
  function legacyDamageHeal(actor,old,args,receiver){var __pi=__P.e(8025);try{
    if(!enabled())return old.apply(receiver,args);
    if(!actor||actor.dead||actor._downed||R.api.hp(actor)<=0)return;
    var d=actor.d||{};if(!d.onDmgHeal)return old.apply(receiver,args);var s=R.sources(actor).find(function(x){return x.def.onDmgHeal===d.onDmgHeal;});if(!s)return old.apply(receiver,args);
    var skill=s.def.onDmgHeal,amount=R.api.healSpellAmount?R.api.healSpellAmount(actor,skill,actor):0;
    var actual=R.api.heal(actor,amount,{owner:actor,source:s.key,cd:Math.max(10,num(s.def.onDmgHealCd))});
    if(actual>0){actor._shellHealCd=Math.round((now()+Math.max(10,num(s.def.onDmgHealCd)))*10);if(typeof W.logCombat==='function')W.logCombat('【'+s.def.n+'】受擊自癒，恢復 '+actual+' 點 HP。','heal',actor===playerNow()?undefined:'mercenary');if(typeof W.updateUI==='function')W.updateUI();}
    return actual;
  }finally{__P.x(__pi)}}
  // This idle game has no manual position controls. Its actual walking time
  // is the speed-scaled encounter queue after the field has been cleared.
  // Refilling a vacant slot while enemies remain, and fixed boss respawns,
  // are not movement. Every living party member follows the same encounter.
  function syncMovement(){var __pi=__P.e(8029);try{
    if(!enabled()||typeof state==='undefined'||typeof mapState==='undefined')return;
    var map=mapState.current,p=playerNow(),time=now(),rows=mapState.mobs||[];
    var fixed=typeof PURE_BOSS_MAPS!=='undefined'&&PURE_BOSS_MAPS.indexOf(map)>=0||typeof KING_ROOMS!=='undefined'&&!!KING_ROOMS[map]||map==='antharas_lair';
    var alive=rows.some(function(m){return m&&!m._dead&&R.api.hp(m)>0;});
    var queued=(mapState.spawnAt||[]).some(function(t){var __pi=__P.e(8026);try{return t!=null&&Number.isFinite(Number(t))&&Number(t)>=Number(state.ticks);}finally{__P.x(__pi)}});
    var walking=!!(state.running&&p&&!p.dead&&!/^town_/.test(map||'')&&!fixed&&!alive&&queued);
    (R.api.team?R.api.team():[p]).filter(Boolean).forEach(function(actor){var __pi=__P.e(8028);try{
      var m=R.state(actor,'_movement');
      if(m.map!==map){m.map=map;m.last=time;m.moving=false;m.movingSince=null;m.movingFor=0;}
      var buffs=R.state(actor,'_buffs'),blocked=Object.keys(buffs).some(function(k){var __pi=__P.e(8027);try{return buffs[k].until>time&&(buffs[k].values.immobilized||buffs[k].values.cannotAct);}finally{__P.x(__pi)}});
      var moving=walking&&!blocked&&!actor.dead&&!actor._downed&&R.api.hp(actor)>0,started=moving&&!m.moving;
      if(started){m.movingSince=time;m.last=time;}
      else if(!moving&&m.moving){m.last=time;m.movingSince=null;}
      m.moving=moving;m.movingFor=moving?Math.max(0,time-m.movingSince):0;
      if(moving)m.last=time;
      if(started)R.dispatch('move',{actor:actor,main:false,direct:false,reason:'encounter-travel'});
    }finally{__P.x(__pi)}});
  }finally{__P.x(__pi)}}
  function wrap(name,make){var __pi=__P.e(8030);try{var old=W[name];if(typeof old!=='function'||old._relicDefenseBridge)return;originals[name]=old;var next=make(old);next._relicDefenseBridge=true;W[name]=next;}finally{__P.x(__pi)}}
  // A monster's counter barrier reuses the normal physical attack functions.
  // Their anchored incoming hooks already protect HP; preserve that path while
  // identifying the return attack so it cannot count as another main attack.
  wrap('trollCounterBarrierOnDamage',function(old){var __pi=__P.e(8032);try{return function(mob,damage,ally){var __pi=__P.e(8031);try{
    if(!enabled())return old.apply(this,arguments);
    var previous=counterContext;counterContext={actor:ally||playerNow(),attacker:mob};
    try{return old.apply(this,arguments);}finally{counterContext=previous;}
  }finally{__P.x(__pi)}};}finally{__P.x(__pi)}});
  var incoming=R.incoming;
  R.incoming=function(actor,amount,attacker,options){var __pi=__P.e(8033);try{
    if(counterContext&&counterContext.actor===actor&&counterContext.attacker===attacker)
      options=Object.assign({},options||{},{origin:'reflection',main:false});
    return incoming.call(this,actor,amount,attacker,options);
  }finally{__P.x(__pi)}};
  // Weapon bridge owns weapon procs. Armor/accessory free spells need the same
  // native ally settlement seam, including their spell multiplier and source.
  // Ordinary ally spells and weapon relics continue through their own path.
  var B=W.AFK_RELIC_WEAPON_BRIDGE,allySpellHit=B&&B.allySpellHit;
  if(allySpellHit)B.allySpellHit=function(actor,target,amount,skill,def,extra){var __pi=__P.e(8034);try{
    if(!enabled()||!def||def.relicCatalogId<132||def.relicCatalogId>250||!def.relicBase)return allySpellHit.apply(this,arguments);
    var act=R.action&&R.action(),mult=Number(W.__afkSpellMult)||1;
    amount=Math.max(0,Math.floor(amount*mult*(typeof W.royalAllyMult==='function'?W.royalAllyMult():1)));
    amount=R.spellDamage(actor,target,amount,skill,extra||{});
    R.api.damage(target,amount,{actor:actor,source:def.relicBase,ascended:def.relicAsc!=null,type:'magic',element:skill&&skill.ele||'none',origin:act&&act.reflection?'reflection':'proc',react:false,snapshot:true,reflect:!(act&&act.reflection),settle:false});
    R.flushSpellHits(act);
    if(R.api.hp(actor)>0&&!actor.dead&&!actor._downed&&R.api.hp(target)<=0&&!target._dead&&typeof W.killMob==='function'){var ix=mapState.mobs.indexOf(target);if(ix>=0)W.killMob(ix);}
    return true;
  }finally{__P.x(__pi)}};
  wrap('maybeSpawnMobs',function(old){var __pi=__P.e(8036);try{return function(){var __pi=__P.e(8035);try{if(enabled())syncMovement();try{return old.apply(this,arguments);}finally{if(enabled())syncMovement();}}finally{__P.x(__pi)}};}finally{__P.x(__pi)}});
  wrap('playerStatusResisted',function(old){var __pi=__P.e(8038);try{return function(kind,attacker){var __pi=__P.e(8037);try{return enabled()?resisted(playerNow(),kind,attacker):old.apply(this,arguments);}finally{__P.x(__pi)}};}finally{__P.x(__pi)}});
  wrap('allyStatusResisted',function(old){var __pi=__P.e(8040);try{return function(actor,kind,attacker){var __pi=__P.e(8039);try{return enabled()?resisted(actor,kind,attacker):old.apply(this,arguments);}finally{__P.x(__pi)}};}finally{__P.x(__pi)}});
  wrap('_statusInflictHeal',function(old){var __pi=__P.e(8042);try{return function(before){var __pi=__P.e(8041);try{return enabled()?legacyStatusHeal(playerNow(),before):old.apply(this,arguments);}finally{__P.x(__pi)}};}finally{__P.x(__pi)}});
  wrap('_allyStatusInflictHeal',function(old){var __pi=__P.e(8044);try{return function(actor,before){var __pi=__P.e(8043);try{return enabled()?legacyStatusHeal(actor,before):old.apply(this,arguments);}finally{__P.x(__pi)}};}finally{__P.x(__pi)}});
  wrap('_relicOnDamageHeal',function(old){var __pi=__P.e(8046);try{return function(){var __pi=__P.e(8045);try{return legacyDamageHeal(playerNow(),old,arguments,this);}finally{__P.x(__pi)}};}finally{__P.x(__pi)}});
  wrap('_allyRelicOnDamageHeal',function(old){var __pi=__P.e(8048);try{return function(actor){var __pi=__P.e(8047);try{return legacyDamageHeal(actor,old,arguments,this);}finally{__P.x(__pi)}};}finally{__P.x(__pi)}});
  W.AFK_RELIC_DEFENSE_BRIDGE={prepareStatus:prepare,reportStatus:report,resisted:resisted,knownImmune:knownImmune,setStatus:setStatus,shortenStatus:shortenStatus,statusEnded:ended,canonicalStatus:canonical,legacyStatusHeal:legacyStatusHeal,syncMovement:syncMovement};
}finally{__P.x(__pi)}})(window);
