var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());'use strict';
// 12-01 Ping：寵物流派 7 個（測試版，只開給測試裝置）
// 12-02 第四版：四靈契約、亡者軍團、寵物入夢、精靈疊元素、共怒、龍翼合擊、森林精靈。
//   寵物＝寵物、召喚物、城堡守衛（同伴）。接在 class-cores 後面：只在打出去、被打、同伴出手時加成；不改存檔、不改招式資料。
(function(W){var __pi=__P.e(18427);try{
 const ERR=e=>{var __pi=__P.e(18414);try{try{const l=W.__afkCoreErr||(W.__afkCoreErr=[]);if(l.length<50)l.push('class-pets.js: '+String(e&&e.stack||e).slice(0,300));}catch(x){}}finally{__P.x(__pi)}};
 const CC=W.LineageClassCombat;if(!CC||!CC.__cores||CC.__pets)return;
 const K=CC.__cores,P=K.state,N=v=>Number(v)||0;
 const T=K.T,API=K.API,live=K.live,hp=K.hp,mhp=K.mhp,B=K.B;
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
 const comps=()=>K.comps();
 const isComp=x=>!!x&&comps().indexOf(x)>=0;
 const S={pact:new WeakMap(),arrayUntil:0,arrayAt:-99,raised:0,bone:0,dreamAt:-99,dreamUntil:0,dreamBlock:new WeakSet(),wake:null,wakeUntil:0,keepAt:-99,
  petHarvest:false,capAt:-99,wingAt:-99,healAt:-99,prevN:0};
 const ELN={fire:'火',water:'水',wind:'風',earth:'地'},ELS=['fire','water','wind','earth'];
 const target=()=>K.curTarget();
 // 全隊連打（夢醒：每次攻擊 10% 連打 2 下）——給 class-cores 讀
 W.__afkTeamChain=a=>on()&&S.wake==='chain'&&T()<S.wakeUntil&&K.isTeam(a)?.10:0;
 // 元素共鳴者：精靈在場時，每 20 秒有一次元素爆發不消耗層數——給 class-cores 讀
 function keepBurst(){var __pi=__P.e(18415);try{if(!on()||rt()!=='v3_mage_fusion_elf'||!comps().length)return false;const now=T();if(now-S.keepAt<20)return false;S.keepAt=now;return true;}finally{__P.x(__pi)}}
 // ---------- 每 0.5 秒 ----------
 function tick(){var __pi=__P.e(18417);try{
  if(!on()||player.dead)return;harvestWatch();const r=rt(),now=T(),cs=comps();
  // 靈契使：依序簽火、水、風、地契約；四種都在場時「四靈陣」
  if(r==='v3_elf_10'){cs.forEach((x,i)=>{var __pi=__P.e(18416);try{if(!S.pact.has(x))S.pact.set(x,ELS[[...new Set(cs.map(y=>S.pact.get(y)).filter(Boolean))].length%4]);}finally{__P.x(__pi)}});
   const have=new Set(cs.map(x=>S.pact.get(x)));if(have.size>=4&&now>=S.arrayUntil&&now-S.arrayAt>=20){S.arrayAt=now;S.arrayUntil=now+8;K.log('四靈陣：全隊屬性傷害 +15%（8 秒）');}}
  // 亡靈召喚師：骷髏兵 15 秒到期收回；被打倒的化成骨牆
  if(r==='v3_mage_14'){try{const a=API(),list=player.summonsV2||[];const t=a?a.now():0;for(let i=list.length-1;i>=0;i--){const x=list[i];if(!x||!x._armyExtra)continue;
    if(!(N(x.hp)>0)){list.splice(i,1);if(x._capExtra)continue;S.bone=Math.min(5,S.bone+1);K.log('骨牆：替你擋 1 次攻擊');}else if(x._classExpires<=t)list.splice(i,1);}}catch(e){}}
  if(r==='v3_mage_14'&&cs.length&&now-S.capAt>=8){S.capAt=now;raise(true);}   // 召喚上限 +2
  // 夢靈塑師：每 20 秒寵物入夢 5 秒
  if(r==='v3_illusion_30'&&cs.length){if(now-S.dreamAt>=20){S.dreamAt=now;S.dreamUntil=now+5;S.dreamBlock=new WeakSet();K.log('寵物入夢：每位隊友各擋 1 次攻擊');}
   if(S.dreamUntil&&now>=S.dreamUntil){S.dreamUntil=0;const pick=['atk','cut','heal','chain'][Math.floor(Math.random()*4)];S.wake=pick;S.wakeUntil=now+8;
    if(pick==='heal')for(const x of K.team())if(live(x))K.heal(x,mhp(x)*.05);
    K.log('夢醒：'+({atk:'全隊攻擊 +10%',cut:'全隊減傷 +10%',heal:'全隊回 HP 5%',chain:'全隊每次攻擊 10% 連打 2 下'})[pick]+'（8 秒）');}}
  // 森夢使：分身變成森林精靈，每 3 秒治療 HP 最低的隊友；精靈和寵物同時在場時全隊每秒回 1%
  if(r==='v3_illusion_fusion_elf'){const sp=P.cl.length;if(sp&&now-S.healAt>=3){S.healAt=now;const low=K.team().filter(live).filter(x=>!isComp(x)).sort((a,b)=>hp(a)/mhp(a)-hp(b)/mhp(b))[0];if(low)for(let i=0;i<sp;i++)K.heal(low,B()*.5);}
   if(sp&&cs.length&&Math.floor(now*2)%2===0)for(const x of K.team())if(live(x))K.heal(x,mhp(x)*.01);}
 }finally{__P.x(__pi)}}
 setInterval(()=>{try{tick();}catch(e){ERR(e);}},500);
 // 亡者軍團多召的骷髏：換掉流派後也照樣收回
 setInterval(()=>{var __pi=__P.e(18418);try{try{if(typeof player==='undefined'||!player||!player.summonsV2)return;const a=API();const t=a?a.now():0;const keep=rt()==='v3_mage_14'&&K.on;const list=player.summonsV2;for(let i=list.length-1;i>=0;i--){const x=list[i];if(x&&x._armyExtra&&(!keep||x._classExpires<=t))list.splice(i,1);}}catch(e){}}finally{__P.x(__pi)}},1000);
 function raise(cap){var __pi=__P.e(18419);try{try{const list=player.summonsV2||(player.summonsV2=[]);if(!cap&&list.filter(x=>x._armyExtra&&!x._capExtra&&live(x)).length>=5)return;if(cap&&list.filter(x=>x._capExtra&&live(x)).length>=2)return;
  const form=typeof _sumDefaultForm==='function'?_sumDefaultForm(player):null,e=form&&typeof _sumTierOf==='function'?_sumTierOf(form):null,a=API();if(!e||!a)return;
  list.push({uid:typeof uid==='function'?uid():'army'+Math.random(),skId:'sk_summon',form,lv:e.mob.lv,hp:e.mob.hp,mhp:e.mob.hp,_atkCd:5,_armyExtra:true,_capExtra:!!cap,_classSpirit:true,_classExpires:a.now()+(cap?30:15)});if(!cap)K.log('亡者軍團：倒下的怪站起來替你打 15 秒');}catch(e){}}finally{__P.x(__pi)}}
 // ---------- 打倒怪 ----------
 function killed(t,byPet){var __pi=__P.e(18420);try{const r=rt();
  if(r==='v3_mage_14'&&Math.random()<.10)raise();
  if(r==='v3_warrior_fusion_elf'&&byPet)P.rage=Math.min(100,N(P.rage)+5);}finally{__P.x(__pi)}}
 // ---------- 主人出手 ----------
 function outgoing(c){var __pi=__P.e(18421);try{
  const t=c.target;if(!K.isTeam(c.actor)||!t||!(c.damage>0))return;const r=rt(),now=T();let m=1;
  if(r==='v3_elf_10'&&now<S.arrayUntil&&c.element&&c.element!=='none')m*=1.15;
  if(S.wake==='atk'&&now<S.wakeUntil)m*=1.1;
  c.damage*=m;
 }finally{__P.x(__pi)}}
 function afterHit(c){var __pi=__P.e(18422);try{if(c.actor!==player||!c.target||!(c.actualDamage>0))return;if(!(hp(c.target)>0))killed(c.target,false);}finally{__P.x(__pi)}}
 // ---------- 同伴出手 ----------
 function petHit(c){var __pi=__P.e(18423);try{
  const pet=c.companion,t=c.target;if(!pet||!t)return;const r=rt(),now=T();
  if(c.actualDamage==null){let m=1;
   if(r==='v3_elf_10'){m*=1.1;if(now<S.arrayUntil)m*=1.15;const e=S.pact.get(pet);if(e&&!c.element)c.element=e;}
   if(r==='v3_warrior_fusion_elf'&&now<N(P.rageUntil)&&Math.random()<.3)m*=2;           // 共怒：寵物一起狂怒，連打 2 下
   if(r==='v3_dragon_fusion_elf'&&S.petHarvest){S.petHarvest=false;m*=1.6;K.ms(t).weak=0;K.log('龍翼：寵物一起收割');}
   if(S.wake==='atk'&&now<S.wakeUntil)m*=1.1;
   c.damage*=m;return;}
  if(!(c.actualDamage>0))return;
  if(!(hp(t)>0))killed(t,true);
  if(r==='v3_mage_fusion_elf'){const e=c.element&&ELS.indexOf(c.element)>=0?c.element:ELS.filter(x=>!P.elements.has(x))[0];if(e)K.addEle(e,t);}
  if(r==='v3_dragon_fusion_elf'){const s=K.ms(t);s.weak=Math.min(5,N(s.weak)+1);
   const mine=target();if(s.weak>=5&&mine&&K.ms(mine).weak>=5&&now-S.wingAt>=15){S.wingAt=now;for(const m of K.mobs())K.hit(m,B()*2,'physical');s.weak=0;K.ms(mine).weak=0;K.log('龍翼合擊：全體 200%');}}
 }finally{__P.x(__pi)}}
 // ---------- 被打 ----------
 function incoming(c){var __pi=__P.e(18424);try{
  const v=c.actor;if(!(c.damage>0)||!v||!K.isTeam(v))return;const r=rt(),now=T();
  if(r==='v3_mage_14'&&v===player&&S.bone>0){S.bone--;c.damage=0;return;}
  if(r==='v3_illusion_30'&&now<S.dreamUntil&&!S.dreamBlock.has(v)){S.dreamBlock.add(v);c.damage=0;return;}
  if(S.wake==='cut'&&now<S.wakeUntil)c.damage*=.9;
 }finally{__P.x(__pi)}}
 // 翡翠龍使：你收割時寵物一起收割（12-02 效能：併進每 0.5 秒的節拍）
 let lastHarvest=0;function harvestWatch(){var __pi=__P.e(18425);try{if(rt()!=='v3_dragon_fusion_elf')return;const h=N(P.harvestAt);if(h&&h!==lastHarvest){lastHarvest=h;S.petHarvest=true;}}finally{__P.x(__pi)}}
 const orig=CC.event;
 CC.event=function(name,c){var __pi=__P.e(18426);try{
  if(!on()||!c)return orig.apply(this,arguments);
  if(name==='beforeHurt'){const r=orig.apply(this,arguments);try{if(!c.__pets){c.__pets=1;incoming(c);}}catch(e){ERR(e);}return r;}
  const r=orig.apply(this,arguments);
  try{
   if((name==='beforeHit'||name==='beforeSkill')&&!c.__pets){c.__pets=1;outgoing(c);}
   else if(name==='directHit'&&!c.__petsD){c.__petsD=1;afterHit(c);}
   else if(name==='petHit'){const key=c.actualDamage==null?'__petsB':'__petsA';if(!c[key]){c[key]=1;petHit(c);}}
  }catch(e){ERR(e);}
  return r;
 }finally{__P.x(__pi)}};
 CC.__pets={DEF,comps,state:S,keepBurst};
}finally{__P.x(__pi)}})(window);
