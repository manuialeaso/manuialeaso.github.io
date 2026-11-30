'use strict';
// 11-30 Ping：核心機制（測試版，只開給測試裝置）
//   職業底 8 種＋本職 32 個流派核心＋混傷共鳴＋輔助混合易傷。融合派先只有職業底（借來的外職強項下一步）。
//   做法：包住 LineageClassCombat.event，在「打出去／被打／治療」時套用加成；不改存檔、不改招式資料。
(function(W){
 const CC=W.LineageClassCombat,C=W.LineageClassCore;if(!CC||!C||CC.__cores)return;
 const N=v=>Number(v)||0,T=()=>N(typeof state!=='undefined'&&state.ticks)/10;
 const hp=x=>N(x===player?x.hp:x.curHp==null?x.hp:x.curHp),mhp=x=>N(x.mhp||x.maxHp)||1;
 const live=x=>!!(x&&!x.dead&&!x._dead&&!x._downed&&hp(x)>0);
 const API=()=>W.AFK_RELIC_RUNTIME&&AFK_RELIC_RUNTIME.api;
 const mobs=()=>(typeof mapState!=='undefined'&&mapState.mobs||[]).filter(live);
 const team=()=>{try{return CC.team();}catch(e){return [player];}};
 const isTeam=x=>!!x&&(x===player||(player.allies||[]).includes(x));
 const typeOf=k=>k==='magic'?'magic':k==='melee'||k==='ranged'||k==='physical'?'phys':'';
 let on=false;
 // ---------- 每個目標的狀態 ----------
 const MS=new WeakMap();const ms=t=>{let s=MS.get(t);if(!s){s={phys:-99,magic:-99,vuln:{},weak:0,weakAt:0,poison:0,poisonUntil:0};MS.set(t,s);}return s;};
 function addVuln(t,key,value,sec){if(!t)return;ms(t).vuln[key]={value,until:T()+sec};}
 function vulnOf(t){const v=ms(t).vuln,now=T();let n=0;for(const k in v){if(v[k].until>now)n+=v[k].value;else delete v[k];}return Math.min(.5,n);}
 // ---------- 混傷共鳴 ----------
 const mix={phys:0,magic:0,at:0};
 function teamMixed(){const now=T();const d=Math.exp(-(now-mix.at)/30);mix.phys*=d;mix.magic*=d;mix.at=now;const s=mix.phys+mix.magic;return s>0&&mix.phys/s>=.25&&mix.magic/s>=.25;}
 function isMixed(t){const s=ms(t),now=T();return now-s.phys<=4&&now-s.magic<=4;}
 // ---------- 玩家核心狀態 ----------
 const P={stack:0,stackAt:0,rage:0,rageUntil:0,elements:new Set(),burstUntil:0,clones:0,cloneAt:0,order:null,orderUntil:0,orderAt:0,season:0,seasonAt:0,stars:0,barrierUntil:0,shadow:0,guardFlag:false,phrase:0,phraseAt:0,hits:0,gale:0,galeAt:0,bloodAt:0,lastNear:0};
 const route=()=>player&&player.classPath&&player.classPath.route||'';
 const tree=()=>{try{return C.tree(player);}catch(e){return null;}};
 const cls=()=>{const t=tree();return t?t.base:'';};
 const sch=()=>{const m=/^v3_[a-z]+_(\d+)$/.exec(route());return m?+m[1]:-1;};   // 本職派編號 0..31；融合派 -1
 const G=()=>W.GiranCombat;
 function freeMode(){try{return !!(G()&&G().inWorld()&&G().field&&G().field.ready());}catch(e){return false;}}
 function cells(a,b){const g=G();const p=g&&g.point(a),q=g&&g.point(b);if(!p||!q)return null;return {d:Math.max(Math.abs(p.x-q.x),Math.abs(p.y-q.y)),p,q};}
 const B=()=>{try{return CC.baseline(player);}catch(e){return 100;}};
 const SK={id:'class-core',name:'核心',plan:{channel:'magic'}};
 function log(msg){try{if(!state.ff&&typeof logSys==='function')logSys('<span class="text-cyan-300">'+msg+'</span>');}catch(e){}}
 const ORDER={4:'focus',5:'guard',6:'focus',7:'focus'};
 const DIRS=[[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1]];
 // ---------- 每 0.5 秒的節拍 ----------
 function tick(){
  if(!on||typeof player==='undefined'||!player||!player.classPath||player.dead)return;const now=T(),c=cls(),n=sch();
  // 王族 號令
  if(c==='royal'&&now-P.orderAt>=15){P.orderAt=now;const type=ORDER[n]||'focus';let mult=1,dur=6;
   if(n===7){const API_=API();if(API_)API_.payHp(player,mhp(player)*.05);mult=1.5;dur=9;}
   P.order={type,mult};P.orderUntil=now+dur;
   if(n===6){const a=API();for(const m of team())if(live(m)&&a)a.heal(m,mhp(m)*.03,{owner:player,source:'class-core'});}
   log('號令：'+(type==='focus'?'集火':'固守'));}
  if(c==='royal'&&P.order&&now<P.orderUntil&&P.order.type==='focus'){const t=typeof mapState!=='undefined'&&mapState.mobs[mapState.targetIdx];if(live(t)){const base=n===4?.2:.15;addVuln(t,'royal',(base+(n===4&&isMixed(t)?.1:0))*P.order.mult,1);}}
  // 妖精 四季
  if(n===9&&now-P.seasonAt>=10){P.seasonAt=now;P.season=(P.season+1)%4;log('四季：'+['春','夏','秋','冬'][P.season]);}
  if(n===9&&P.season===1)for(const m of mobs())addVuln(m,'summer',.08,1);
  if(n===9&&P.season===3&&Math.floor(now*2)%4===0){const a=API();if(a)for(const m of mobs())a.status(m,'slow',2,20);}
  // 法師 星輝結界
  // 戰士 狂怒
  if(c==='warrior'&&P.rage>=100&&now>=P.rageUntil){P.rageUntil=now+8;P.rage=0;log('狂怒！');}
  if(n===22&&now<P.rageUntil){for(const m of mobs()){const r=freeMode()?cells(player,m):null;if(!r||r.d<=3)addVuln(m,'warcry',.12,1);}}
  // 龍語祭司
  if(n===26&&now-P.phraseAt>=12){P.phraseAt=now;P.phrase=(P.phrase+1)%4;log('龍語：'+['抗性','回復','迅擊','破鱗'][P.phrase]);
   if(P.phrase===1){const a=API();for(const m of team())if(live(m)&&a)a.heal(m,mhp(m)*.03,{owner:player,source:'class-core'});}
   if(P.phrase===3)for(const m of mobs())addVuln(m,'dragonword',.12,6);}
  // 幻術士 分身
  if(c==='illusion'&&now-P.cloneAt>=20&&P.clones<2){P.cloneAt=now;P.clones++;}
  if(n===31&&P.clones<2&&now-P.bloodAt>=10&&hp(player)>mhp(player)*.5){P.bloodAt=now;const a=API();if(a)a.payHp(player,mhp(player)*.03);P.clones++;}
  if(n===29&&P.clones>0)for(const m of mobs())addVuln(m,'mirror',.10,1);
  // 騎士 血咒：扣 2% HP 補印
  if(n===3&&P.stack<3&&now-P.bloodAt>=3&&hp(player)>mhp(player)*.5){P.bloodAt=now;const a=API();if(a)a.payHp(player,mhp(player)*.02);P.stack++;}
  // 妖精 風矢遊俠 疾風
  if(n===8){const t=typeof mapState!=='undefined'&&mapState.mobs[mapState.targetIdx];const r=freeMode()&&t?cells(player,t):null;const near=r&&r.d<=2;if(near)P.lastNear=now;if(!near&&now-P.galeAt>=3){P.galeAt=now;P.gale=Math.min(3,P.gale+1);}if(near)P.gale=0;}
 }
 setInterval(()=>{try{tick();}catch(e){}},500);
 // ---------- 出手加成 ----------
 function outgoing(c){
  const a=c.actor,t=c.target;if(!isTeam(a)||!t||!(c.damage>0))return;
  let m=1;
  // 混傷共鳴（全隊）
  if(isMixed(t))m*=teamMixed()?1.15:1.10;
  // 易傷（全隊）
  m*=1+vulnOf(t);
  if(a!==player||!player.classPath){c.damage*=m;return;}
  const k=cls(),n=sch(),now=T(),skill=!!c.skillId,free=freeMode();
  if(k==='knight'&&P.stack>=(n===1?5:3)&&n!==1){m*=n===3?1.8:n===0?1.6*1.3:1.6;if(n===2){const ap=API();for(const x of team())if(live(x)&&ap)ap.heal(x,mhp(x)*.04,{owner:player,source:'class-core'});}P.stack=0;}
  if(k==='royal'&&P.order&&now<P.orderUntil&&P.order.type==='focus'&&n===4)m*=1.15;
  if(k==='elf'){let r=free?cells(player,t):null;let bonus=r?Math.min(n===8?.4:.3,r.d*.03)-(r.d<=3?.15:0):.15;if(n===11)bonus*=1.5;m*=1+bonus;if(n===8)m*=1+.05*P.gale;if(n===11&&!skill&&c.kind==='ranged'){const ap=API();if(ap)ap.payHp(player,mhp(player)*.005);}}
  if(k==='mage'&&now<P.burstUntil&&n===12)m*=1.2;
  if(k==='dark'){let back=false;if(free){const r=cells(player,t);if(r&&r.d<=2){const h=N(r.q.heading),[bx,by]=DIRS[h]||[0,1];back=(r.p.x-r.q.x)*bx+(r.p.y-r.q.y)*by<0;}}else{P.hits++;back=P.hits%3===0;}
   if(back){let b=n===19?.7:.4;if(n===19){const ap=API();if(ap)ap.payHp(player,mhp(player)*.01);}m*=1+b;if(Math.random()<.15)m*=1.5;}}
  if(k==='warrior'&&now<P.rageUntil){m*=1.25;if(n===20)m*=1.3;}
  if(k==='dragon'&&skill&&n!==25){const s=ms(t);if(s.weak>=(n===24?5:5)){m*=1.6;s.weak=0;}}
  if(k==='illusion'&&n===28&&P.clones>0&&!skill)m*=1+.15*P.clones;
  c.damage*=m;
 }
 // ---------- 被打 ----------
 function incoming(c){
  const v=c.actor;if(!isTeam(v)||!(c.damage>0))return;const now=T(),k=cls(),n=sch();if(!player.classPath)return;let m=1;
  // 隊伍減傷：守誓君主固守、四季秋、星輝結界、龍語抗性、鏡域
  if(k==='royal'&&P.order&&now<P.orderUntil&&P.order.type==='guard'&&v!==player)m*=1-.2*P.order.mult;
  if(n===9&&P.season===2)m*=.9;
  if(n===13){m*=1-.02*P.stars;if(now<P.barrierUntil)m*=.7;}
  if(n===26&&P.phrase===0&&now-P.phraseAt<12)m*=.92;
  if(n===29&&P.clones>0)m*=.9;
  if(n===18&&P.guardFlag&&v!==player){const low=team().filter(live).sort((a,b)=>hp(a)/mhp(a)-hp(b)/mhp(b))[0];if(v===low){P.guardFlag=false;c.damage=0;return;}}
  if(v===player){
   if(k==='knight'&&n===1)m*=1-.04*P.stack;
   if(k==='warrior'&&now<P.rageUntil)m*=n===21?.7:.85;
   if(k==='dragon'&&n===25){const t=typeof mapState!=='undefined'&&mapState.mobs[mapState.targetIdx];m*=1-.03*(t?ms(t).weak:0);}
   if(n===18)m*=1-.03*P.shadow;
   if(k==='illusion'&&P.clones>0&&n!==29){P.clones--;c.damage=0;if(n===31&&live(c.attacker)){const ap=API();if(ap)ap.damage(c.attacker,B()*1.2,{actor:player,type:'magic',source:'class-core'});}return;}
  }
  c.damage*=m;
 }
 // ---------- 命中後 ----------
 function afterHit(c){
  const a=c.actor,t=c.target;if(!isTeam(a)||!t||!(c.actualDamage>0))return;
  const ty=typeOf(c.kind);const now=T();if(ty){ms(t)[ty]=now;mix[ty]+=c.actualDamage;}
  if(a!==player||!player.classPath)return;const k=cls(),n=sch(),skill=!!c.skillId;
  if(k==='warrior'){P.rage=Math.min(100,P.rage+(skill?3:2)*(n===23&&hp(player)<mhp(player)*.5?2:1));if(n===21&&P.rage%10===0){const ap=API();if(ap)ap.shield(player,mhp(player)*.02,{source:'class-core',owner:player});}}
  if(k==='dragon'){const s=ms(t);s.weak=Math.min(5,s.weak+1+(n===27&&skill?1:0));if(n===27&&skill){const ap=API();if(ap)ap.payHp(player,mhp(player)*.01);}}
  if(k==='mage'&&skill&&/^(fire|water|wind|earth)$/.test(c.element||'')){P.elements.add(c.element);
   if(n===15&&P.elements.size===3&&hp(player)>mhp(player)*.3){const ap=API();if(ap)ap.payHp(player,mhp(player)*.03);P.elements.add('blood');}
   if(P.elements.size>=4){P.elements.clear();const dmg=B()*(t.boss?2.5:2.5);for(const m of mobs()){try{CC.damage(player,m,dmg,SK,{kind:'magic'});}catch(e){}}P.burstUntil=now+5;log('元素爆發！');}}
 }
 function hurtAfter(c,before){
  const v=c.actor;if(v!==player||!player.classPath)return;const k=cls(),n=sch(),now=T();
  if(k==='knight'&&before>0&&(c.kind==='melee'||c.normalAttack)&&now-P.stackAt>=1){P.stackAt=now;const cap=n===1?5:3;P.stack=Math.min(cap,P.stack+1);
   if(n===1&&P.stack>=5){P.stack=0;try{for(const m of mobs()){const r=freeMode()?cells(player,m):null;if((!r||r.d<=2)&&!m.boss&&typeof ironGuardTaunt==='function'){ironGuardTaunt(m,player);if(m._ironGuardTaunt)m._ironGuardTaunt.until=state.ticks+30;}}}catch(e){}const ap=API();if(ap)ap.heal(player,mhp(player)*.05,{owner:player,source:'class-core'});log('守護：嘲諷並回復');}}
  if(k==='warrior'&&before>0)P.rage=Math.min(100,P.rage+1);
  if(n===18&&before>0&&c.damage===0){P.shadow=Math.min(5,P.shadow+1);if(P.shadow>=5){P.shadow=0;P.guardFlag=true;}}
 }
 function heals(name,c){
  if(!player.classPath)return;const n=sch(),now=T();
  if(name==='beforeHeal'){let m=1;if(n===9&&P.season===0)m*=1.2;if(n===6&&P.order&&now<P.orderUntil)m*=1.2;if(n===2&&(c.healer===player||c.owner===player))m*=1+.1*P.stack;c.amount*=m;}
  if(name==='onHeal'&&c.actualHeal>0&&(c.healer===player||c.owner===player||c.actor===player)&&c.source!=='class-core'&&n===13){P.stars=Math.min(5,P.stars+1);if(P.stars>=5){P.stars=0;P.barrierUntil=now+4;log('星輝結界');}}
 }
 // ---------- 毒影行者：每層毒易傷 +2% ----------
 function poison(c){if(sch()!==17||c.actor!==player||!c.target)return;const s=ms(c.target),now=T();if(now>s.poisonUntil)s.poison=0;s.poison=Math.min(10,s.poison+1);s.poisonUntil=now+6;addVuln(c.target,'poison',.02*s.poison,6);}
 // ---------- 包住事件 ----------
 const orig=CC.event;
 CC.event=function(name,c){
  if(!on)return orig.apply(this,arguments);
  if(name==='beforeHurt'){const before=N(c&&c.damage);const r=orig.apply(this,arguments);try{if(c&&!c.__core){c.__core=1;incoming(c);}hurtAfter(c,before);}catch(e){}return r;}
  const r=orig.apply(this,arguments);
  try{
   if((name==='beforeHit'||name==='beforeSkill')&&c&&!c.__core){c.__core=1;outgoing(c);}
   else if(name==='petHit'&&c&&c.actualDamage==null&&c.target&&!c.__core){c.__core=1;let m=1+vulnOf(c.target);if(isMixed(c.target))m*=teamMixed()?1.15:1.1;c.damage*=m;}
   else if(name==='beforeDot'&&c&&c.target&&isTeam(c.actor)){c.damage*=1+vulnOf(c.target);if(c.dotKind==='poison')poison(c);}
   else if(name==='directHit')afterHit(c);
   else if(name==='beforeHeal'||name==='onHeal')heals(name,c);
  }catch(e){}
  return r;
 };
 CC.__cores={state:P,vulnOf,isMixed,teamMixed,mix,get on(){return on;}};
 (function wait(n){if(W.__giranTester===true){on=true;return;}if(W.__giranTester===false||n>120)return;setTimeout(()=>wait(n+1),250);})(0);
})(window);
