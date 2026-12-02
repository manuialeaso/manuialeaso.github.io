var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());'use strict';
// 12-01 Ping：融合派「借來的外職強項」8 種＋連動規則（測試版，只開給測試裝置）
// 12-02 第四版：黑妖改成背刺 +25%、爆擊傷害 +30%、每 15 秒一次影步；戰士狂怒改成 20% 連打 2 下；新增「雙核共振」合擊（每 20 秒最多一次）
//   本職職業底觸發時（滿印、下號令、背刺、狂怒、收割、放分身、元素爆發、妖精每 10 擊），借來強項的數字 ×1.5，持續 4 秒。
//   接在 class-cores 後面：用它匯出的狀態與工具，不改存檔、不改招式資料。
(function(W){var __pi=__P.e(18413);try{
 const ERR=e=>{var __pi=__P.e(18398);try{try{const l=W.__afkCoreErr||(W.__afkCoreErr=[]);if(l.length<50)l.push('class-borrow.js: '+String(e&&e.stack||e).slice(0,300));}catch(x){}}finally{__P.x(__pi)}};
 const CC=W.LineageClassCombat;if(!CC||!CC.__cores||CC.__borrow)return;
 const K=CC.__cores,P=K.state,N=v=>Number(v)||0;
 const T=K.T,API=K.API,live=K.live,hp=K.hp,mhp=K.mhp,B=K.B;
 const ptn=()=>{var __pi=__P.e(18399);try{try{const t=K.tree();return t&&t.requiresFusionTransfer?t.partnerKey||'':'';}catch(e){return '';}}finally{__P.x(__pi)}};
 const on=()=>K.on&&!!player&&!!player.classPath&&!!ptn();
 const NAME={knight:'守護印',royal:'集火令',elf:'精靈夥伴',mage:'元素共鳴',dark:'背刺',warrior:'血怒',dragon:'弱點',illusion:'替身'};
 // ---------- 連動 ----------
 const S={linkUntil:0,last:{},hits:0,guard:0,guardAt:0,guardArmed:false,guardHit:false,mark:null,markUntil:0,markAt:0,
  spiritAt:0,spiritHits:0,els:new Set(),noEle:0,dHits:0,rage:0,rageUntil:0,weak:new WeakMap(),decoyAt:0,decoy:false,comboAt:-99,backAt:-99,stepReady:false,stepAt:0};
 const L=()=>T()<S.linkUntil?1.5:1;
 function link(why){var __pi=__P.e(18400);try{S.linkUntil=T()+4;K.log('連動：'+why+' → '+NAME[ptn()]+' ×1.5（4 秒）');try{combo();}catch(e){ERR(e);}}finally{__P.x(__pi)}}
 // ---------- 雙核共振（12-02）：本職職業底和借來的強項同時在觸發狀態時，放出一次合擊 ----------
 function armed(k){var __pi=__P.e(18401);try{const t=target();switch(k){case 'knight':return S.guardArmed;case 'royal':return !!S.mark&&T()<S.markUntil;case 'elf':return true;case 'mage':return S.els.size>=2;
  case 'dark':return S.stepReady||T()-S.backAt<=2;case 'warrior':return T()<S.rageUntil||S.rage>=50;case 'dragon':return !!t&&(S.weak.get(t)||0)>=2;case 'illusion':return !!S.decoy;}return false;}finally{__P.x(__pi)}}
 function combo(){var __pi=__P.e(18402);try{const k=ptn(),now=T();const cd=20-(Number((W.__afkCoreHooks||{}).comboCdr)||0);if(!k||now-S.comboAt<cd||!armed(k))return;const t=target();S.comboAt=now;S.busy=1;
  try{switch(k){
   case 'knight':if(t)K.stun(t,1);S.guard=0;S.guardArmed=true;break;
   case 'royal':S.markUntil+=5;if(now<S.rageUntil)S.rageUntil+=5;if(now<P.orderUntil)P.orderUntil+=5;if(now<P.rageUntil)P.rageUntil+=5;if(now<P.burstUntil)P.burstUntil+=5;break;
   case 'elf':if(t)for(let i=0;i<3;i++)K.hit(t,B()*.25*1.5,'magic');break;
   case 'mage':for(const m of K.mobs())K.hit(m,B(),'magic');break;
   case 'dark':if(t)for(let i=0;i<3;i++)K.hit(t,B()*1.25,'physical');break;
   case 'warrior':S.rage=Math.min(100,S.rage+30);break;
   case 'dragon':if(t){K.hit(t,B()*1.4,'physical');S.weak.set(t,0);}break;
   case 'illusion':S.decoy=2;if(K.cls()==='illusion')K.cloneAdd();break;}}catch(e){}S.busy=0;
  K.log('雙核共振：'+({knight:'盾擊',royal:'王命',elf:'精靈連射',mage:'元素追爆',dark:'影襲',warrior:'怒火',dragon:'斷鱗',illusion:'雙生'})[k]);}finally{__P.x(__pi)}}
 function watchBase(){var __pi=__P.e(18403);try{
  const b=K.cls(),now=T(),last=S.last;
  const sig={knight:P.stack,royal:P.orderAt,mage:P.burstUntil,dark:P.lastBack&&P.lastBack.at,warrior:P.rageUntil,dragon:P.harvestAt,illusion:P.cloneAt}[b];
  if(b==='knight'){if(last.v>=3&&sig===0)link('反擊印滿層');}
  else if(b!=='elf'&&sig!=null&&last.v!=null&&sig!==last.v&&(b!=='warrior'||sig>now))link({royal:'下號令',mage:'元素爆發',dark:'背刺',warrior:'狂怒',dragon:'收割',illusion:'放出分身'}[b]||'職業底');
  last.v=sig;
 }finally{__P.x(__pi)}}
 const target=()=>{var __pi=__P.e(18404);try{try{const t=mapState.mobs[mapState.targetIdx];return live(t)?t:null;}catch(e){return null;}}finally{__P.x(__pi)}};
 const lowest=()=>K.team().filter(live).filter(x=>!x.skId&&!x.form).sort((a,b)=>hp(a)/mhp(a)-hp(b)/mhp(b))[0];
 // ---------- 每 0.5 秒 ----------
 function tick(){var __pi=__P.e(18405);try{
  if(!on()||player.dead)return;const k=ptn(),now=T();
  // 12-01：換流派（借來的外職變了）時，借用強項的層數與連動歸零
  if(S.partner!==k){const was=S.partner;S.partner=k;if(was!==undefined){Object.assign(S,{linkUntil:0,last:{},hits:0,guard:0,guardAt:0,guardArmed:false,guardHit:false,mark:null,markUntil:0,spiritHits:0,noEle:0,dHits:0,rage:0,rageUntil:0,decoy:false,stepReady:false,stepAt:0});S.els.clear();S.weak=new WeakMap();}}
  watchBase();
  if(k==='royal'){if(now-S.markAt>=15){const t=target();if(t){S.markAt=now;S.mark=t;S.markUntil=now+6;K.log('集火令：標記 '+(t.n||'目標'));}}
   if(S.mark&&now<S.markUntil&&live(S.mark))K.addVuln(S.mark,'borrow-royal',.15*L(),1);}
  if(k==='elf'&&now-S.spiritAt>=1.5){const t=target();if(t){S.spiritAt=now;S.busy=1;const a=API();try{if(a)a.damage(t,B()*.25*L(),{actor:player,type:'magic',source:'class-core'});}catch(e){}S.busy=0;}}
  if(k==='illusion'&&!S.decoy&&now-S.decoyAt>=20){S.decoyAt=now;S.decoy=true;K.log('替身：準備好了');}
  if(k==='dark'&&!S.stepReady&&now-S.stepAt>=15)S.stepReady=true;
  if(k==='warrior'&&S.rage>=100&&now>=S.rageUntil){S.rage=0;S.rageUntil=now+6;K.log('血怒：狂怒 6 秒');}
 }finally{__P.x(__pi)}}
 setInterval(()=>{try{tick();}catch(e){ERR(e);}},500);
 // ---------- 出手 ----------
 function outgoing(c){var __pi=__P.e(18406);try{
  const t=c.target;if(S.busy||c.actor!==player||!t||!(c.damage>0))return;const k=ptn(),now=T();let m=1;
  if(k==='knight'&&S.guardHit){S.guardHit=false;m*=1+.4*L();}
  if(k==='dark'){let back=false;if(S.stepReady){S.stepReady=false;S.stepAt=now;back=true;}else if(K.freeMode()){const r=K.cells(player,t);if(r&&r.d<=2){const DIRS=[[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1]];const h=N(r.q.heading),[bx,by]=DIRS[h]||[0,1];back=(r.p.x-r.q.x)*bx+(r.p.y-r.q.y)*by<0;}}else{S.dHits++;back=S.dHits%4===0;}
   if(back){S.backAt=now;m*=(1+.25*L())*K.critBoost(c,30*L());}}
  const rg=k==='warrior'&&now<S.rageUntil&&!K.chaining&&Math.random()<.2*L();
  if(k==='dragon'&&c.skillId){const w=S.weak.get(t)||0;if(w>=3){m*=1+.4*L();S.weak.set(t,0);}}
  c.damage*=m;
  if(rg)K.chain(player,t,c.damage);
 }finally{__P.x(__pi)}}
 // ---------- 被打 ----------
 function incoming(c){var __pi=__P.e(18407);try{
  const v=c.actor;if(!K.isTeam(v)||!(c.damage>0))return;const k=ptn();
  if(k==='knight'&&S.guardArmed&&v===lowest()&&v!==player){S.guardArmed=false;S.guardHit=true;c.damage*=1-Math.min(.9,.5*L());K.log('守護印：替隊友擋下一半');}
  if(k==='illusion'&&S.decoy&&v===lowest()){S.decoy=typeof S.decoy==='number'&&S.decoy>1?S.decoy-1:false;c.damage=0;const a=API();try{if(a){const st=v.statuses||{};const bad=Object.keys(st).find(x=>st[x]>0&&/poison|burn|scald|bleed|stun|freeze|silence|slow|weaken|disease|blind|curse|magicseal/.test(x));if(bad&&a.removeStatus)a.removeStatus(v,bad);a.shield(v,mhp(v)*.05*L(),{source:'class-core',owner:player});}}catch(e){}K.log('替身：擋下一擊');return;}
  if(v===player){if(k==='elf')c.damage*=.95;if(k==='warrior'&&T()<S.rageUntil)c.damage*=.9;}
 }finally{__P.x(__pi)}}
 // 12-01 Ping：守護印、血怒的怒氣要真的受到傷害（實際扣到生命）才算
 function hurtAfter(c){var __pi=__P.e(18408);try{
  if(c.actor!==player||!(N(c.actualDamage)>0)||c.origin==='reflection')return;const k=ptn(),now=T();
  if(k==='knight'&&now-S.guardAt>=1){S.guardAt=now;S.guard=Math.min(3,S.guard+1);if(S.guard>=3){S.guard=0;S.guardArmed=true;}}
  if(k==='warrior')S.rage=Math.min(100,S.rage+1);
 }finally{__P.x(__pi)}}
 // ---------- 命中後 ----------
 const ELS=['fire','water','wind','earth'];
 function afterHit(c){var __pi=__P.e(18409);try{
  const t=c.target;if(S.busy||c.actor!==player||!t||!(c.actualDamage>0)||c.source==='class-core')return;const k=ptn(),b=K.cls();
  S.hits++;if(b==='elf'&&S.hits%10===0)link('連續命中');
  if(k==='elf'&&++S.spiritHits%5===0){S.busy=1;const a=API();try{if(a)a.damage(t,B()*.25*L(),{actor:player,type:'magic',source:'class-core'});}catch(e){}S.busy=0;}
  if(k==='warrior')S.rage=Math.min(100,S.rage+2);
  if(k==='dragon')S.weak.set(t,Math.min(3,(S.weak.get(t)||0)+1));
  if(k==='mage'){const e=c.element;if(ELS.indexOf(e)>=0)S.els.add(e);else if(++S.noEle>=6){S.noEle=0;const miss=ELS.find(x=>!S.els.has(x));if(miss)S.els.add(miss);}
   if(S.els.size>=4){S.els.clear();S.busy=1;for(const m of K.mobs()){try{CC.damage(player,m,B()*1.8*L(),{id:'class-core',name:'元素爆發',plan:{channel:'magic'}},{kind:'magic'});}catch(e){}}S.busy=0;K.log('元素共鳴：爆發');}}
 }finally{__P.x(__pi)}}
 // 血怒：魔力不夠時改扣 3% HP；每次扣 HP 怒氣 +10
 function beforeCast(c){var __pi=__P.e(18410);try{
  if(ptn()!=='warrior'||c.actor!==player)return;const need=N(c.mpCost);if(need>0&&N(player.mp)<need&&hp(player)>mhp(player)*.2){c.mpCost=0;const a=API();if(a)a.payHp(player,mhp(player)*.03);}
 }finally{__P.x(__pi)}}
 try{const a=API();if(a&&a.payHp&&!a.payHp.__borrow){const o=a.payHp;a.payHp=function(who){var __pi=__P.e(18411);try{const r=o.apply(this,arguments);try{if(who===player&&on()&&ptn()==='warrior')S.rage=Math.min(100,S.rage+10);}catch(e){}return r;}finally{__P.x(__pi)}};a.payHp.__borrow=1;}}catch(e){}
 const orig=CC.event;
 CC.event=function(name,c){var __pi=__P.e(18412);try{
  if(!on()||!c)return orig.apply(this,arguments);
  if(name==='beforeHurt'){const before=N(c.damage);const r=orig.apply(this,arguments);try{if(!c.__brw){c.__brw=1;incoming(c);}}catch(e){ERR(e);}return r;}
  if(name==='afterHurt'){const r=orig.apply(this,arguments);try{if(!c.__brwAfter){c.__brwAfter=1;hurtAfter(c);}}catch(e){ERR(e);}return r;}
  if(name==='beforeCast'){try{beforeCast(c);}catch(e){ERR(e);}return orig.apply(this,arguments);}
  const r=orig.apply(this,arguments);
  try{if((name==='beforeHit'||name==='beforeSkill')&&!c.__brw){c.__brw=1;outgoing(c);}else if(name==='directHit')afterHit(c);}catch(e){ERR(e);}
  return r;
 }finally{__P.x(__pi)}};
 CC.__borrow={state:S,partner:ptn,NAME,link:()=>T()<S.linkUntil};
}finally{__P.x(__pi)}})(window);
