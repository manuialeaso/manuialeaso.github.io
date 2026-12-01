'use strict';
// 12-01 Ping：寵物流派 7 個（測試版，只開給測試裝置）
//   方向：幫主人／幫寵物／幫隊伍／組織大軍／混合系。寵物＝寵物、召喚物、城堡守衛（同伴）。
//   接在 class-cores 後面：只在打出去、被打、同伴出手時加成；不改存檔、不改招式資料。
(function(W){
 const CC=W.LineageClassCombat;if(!CC||!CC.__cores||CC.__pets)return;
 const K=CC.__cores,P=K.state,N=v=>Number(v)||0;
 const T=K.T,API=K.API,live=K.live,hp=K.hp,mhp=K.mhp;
 const DEF={
  v3_elf_10:{n:'靈契使',dir:'混合系'},
  v3_mage_14:{n:'亡靈召喚師',dir:'組織大軍'},
  v3_illusion_30:{n:'夢靈塑師',dir:'幫隊伍'},
  v3_mage_fusion_elf:{n:'元素共鳴者',dir:'幫主人'},
  v3_warrior_fusion_elf:{n:'獸靈鬥士',dir:'幫寵物'},
  v3_dragon_fusion_elf:{n:'翡翠龍使',dir:'混合系'},
  v3_illusion_fusion_elf:{n:'森夢使',dir:'幫隊伍'}
 };
 const rt=()=>K.route();
 const on=()=>K.on&&!!player&&!!player.classPath&&!!DEF[rt()];
 function comps(){const a=API();if(!a)return [];let g=[];try{g=typeof guardAliveList==='function'?guardAliveList():(player.guards||[]);}catch(e){}
  return [...new Set([].concat(a.pets(player)||[],a.summons(player)||[],g||[]))].filter(live);}
 const isComp=x=>!!x&&comps().indexOf(x)>=0;
 const S={bond:0,bondAt:0,healAt:new WeakMap(),eleAt:0,prey:null,preyUntil:0,raiseAt:0,shieldAt:0};
 const target=()=>{try{const t=mapState.mobs[mapState.targetIdx];return live(t)?t:null;}catch(e){return null;}};
 // ---------- 每秒 ----------
 function tick(){
  if(!on()||player.dead)return;const r=rt(),now=T(),cs=comps();
  // 亡靈召喚師：每 8 秒多拉 1 隻骷髏（同伴上限 8）
  if(r==='v3_mage_14'&&now-S.raiseAt>=8&&cs.length<8){S.raiseAt=now;try{
   const form=typeof _sumDefaultForm==='function'?_sumDefaultForm(player):null,e=form&&typeof _sumTierOf==='function'?_sumTierOf(form):null,a=API();
   if(e&&a){const list=player.summonsV2||(player.summonsV2=[]);const extra=list.filter(x=>x._armyExtra&&live(x)).length;
    if(extra<6){list.push({uid:typeof uid==='function'?uid():'army'+Math.random(),skId:'sk_summon',form,lv:e.mob.lv,hp:e.mob.hp,mhp:e.mob.hp,_atkCd:5,_armyExtra:true,_classSpirit:true,_classExpires:a.now()+30});K.log('亡靈大軍：多召一隻（同伴 '+(cs.length+1)+'）');}}
  }catch(e){}}
  if(r==='v3_mage_14'){try{const a=API(),list=player.summonsV2||[];const t=a?a.now():0;for(let i=list.length-1;i>=0;i--){const x=list[i];if(x&&x._armyExtra&&x._classExpires<=t)list.splice(i,1);}}catch(e){}}
  // 靈契使：共鳴層數 10 秒沒疊就慢慢掉
  if(r==='v3_elf_10'&&now-S.bondAt>=10&&S.bond>0){S.bond=Math.max(0,S.bond-1);S.bondAt=now-8;}
 }
 setInterval(()=>{try{tick();}catch(e){}},1000);
 // 12-01：亡靈大軍多召的骷髏到時間就收回——換掉流派後也照樣收（原本只有亡靈召喚師流派時才收，換流派會一直留著）
 setInterval(()=>{try{if(typeof player==='undefined'||!player||!player.summonsV2)return;const a=API();const t=a?a.now():0;const keep=rt()==='v3_mage_14'&&K.on;const list=player.summonsV2;for(let i=list.length-1;i>=0;i--){const x=list[i];if(x&&x._armyExtra&&(!keep||x._classExpires<=t))list.splice(i,1);}}catch(e){}},1000);
 // ---------- 主人出手 ----------
 function outgoing(c){
  const t=c.target;if(c.actor!==player||!t||!(c.damage>0))return;const r=rt(),n=comps().length,now=T();let m=1;
  if(r==='v3_elf_10'){m*=1+Math.min(.2,.05*n);S.bond=Math.min(10,S.bond+1);S.bondAt=now;}
  if(r==='v3_mage_14')m*=.9;
  if(r==='v3_mage_fusion_elf')m*=1+Math.min(.24,.08*n);
  if(r==='v3_warrior_fusion_elf'){m*=.9;S.prey=t;S.preyUntil=now+5;}
  c.damage*=m;
 }
 // ---------- 同伴出手 ----------
 function petHit(c){
  const pet=c.companion,t=c.target;if(!pet||!t)return;const r=rt(),n=comps().length,now=T();
  if(c.actualDamage==null){let m=1;
   if(r==='v3_elf_10')m*=1+.02*S.bond;
   if(r==='v3_mage_14')m*=1+Math.min(.32,.04*n);
   if(r==='v3_mage_fusion_elf')m*=.8;
   if(r==='v3_warrior_fusion_elf'){if(S.prey===t&&now<S.preyUntil)m*=1.3;}
   c.damage*=m;return;}
  if(!(c.actualDamage>0))return;
  if(r==='v3_illusion_30'){const last=S.healAt.get(pet)||0;if(now-last>=1){S.healAt.set(pet,now);const low=K.team().filter(live).filter(x=>!isComp(x)).sort((a,b)=>hp(a)/mhp(a)-hp(b)/mhp(b))[0];const a=API();if(low&&a)a.heal(low,mhp(pet)*.01+mhp(low)*.005,{owner:player,source:'class-pets'});}}
  if(r==='v3_mage_fusion_elf'&&now-S.eleAt>=2){S.eleAt=now;const ELS=['fire','water','wind','earth'];const miss=ELS.filter(x=>!P.elements.has(x));if(miss.length)P.elements.add(miss[Math.floor(Math.random()*miss.length)]);}
  if(r==='v3_dragon_fusion_elf'){const s=K.ms(t);s.weak=Math.min(5,N(s.weak)+1);const cur=(s.vuln&&s.vuln.jade&&s.vuln.jade.until>now)?s.vuln.jade.value:0;K.addVuln(t,'jade',Math.min(.10,cur+.02),5);}
 }
 // ---------- 被打 ----------
 function incoming(c){
  const v=c.actor;if(!(c.damage>0)||!v)return;const r=rt(),cs=comps(),n=cs.length;
  if(isComp(v)){
   if(r==='v3_elf_10')c.damage*=.85;
   if(r==='v3_warrior_fusion_elf')c.damage*=.8;
   if(r==='v3_illusion_fusion_elf')c.damage*=.7;
   return;}
  if(!K.isTeam(v))return;
  if(r==='v3_illusion_30')c.damage*=1-Math.min(.12,.03*n);
  if(r==='v3_illusion_fusion_elf'&&n){const low=K.team().filter(live).filter(x=>!isComp(x)).sort((a,b)=>hp(a)/mhp(a)-hp(b)/mhp(b))[0];
   if(v===low){const pet=cs.sort((a,b)=>hp(b)-hp(a))[0];const moved=c.damage*.3;c.damage-=moved;const a=API();try{if(a&&pet)a.damage(pet,moved*.7,{actor:c.attacker||null,type:'true',source:'class-pets'});}catch(e){}}}
 }
 function stats(c){
  const pet=c.companion;if(!pet)return;const r=rt();
  if(r==='v3_mage_14')c.maxHpMult*=.8;
  if(r==='v3_warrior_fusion_elf'&&N(P.rage)>=50)c.attackSpeedPct=N(c.attackSpeedPct)+20;
 }
 const orig=CC.event;
 CC.event=function(name,c){
  if(!on()||!c)return orig.apply(this,arguments);
  if(name==='beforeHurt'){const r=orig.apply(this,arguments);try{if(!c.__pets){c.__pets=1;incoming(c);}}catch(e){}return r;}
  if(name==='onCompanionStats'){const r=orig.apply(this,arguments);try{stats(c);}catch(e){}return r;}
  const r=orig.apply(this,arguments);
  try{
   if((name==='beforeHit'||name==='beforeSkill')&&!c.__pets){c.__pets=1;outgoing(c);}
   else if(name==='petHit'){const key=c.actualDamage==null?'__petsB':'__petsA';if(!c[key]){c[key]=1;petHit(c);}}
  }catch(e){}
  return r;
 };
 // 森夢使：同伴倒下時全隊 5% 護盾（每 10 秒最多一次）
 setInterval(()=>{try{if(!on()||rt()!=='v3_illusion_fusion_elf')return;const now=T();const cs=comps();const prev=S.prevN||0;S.prevN=cs.length;if(cs.length<prev&&now-S.shieldAt>=10){S.shieldAt=now;const a=API();for(const x of K.team())if(live(x)&&!isComp(x)&&a)a.shield(x,mhp(x)*.05,{source:'class-pets',owner:player});K.log('森夢：同伴倒下，全隊護盾');}}catch(e){}},500);
 CC.__pets={DEF,comps,state:S};
})(window);
