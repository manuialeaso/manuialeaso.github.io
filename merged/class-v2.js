'use strict';
// 12-04 Ping：流派第二版（設計稿 claude/class-redesign-v2-full-1204.md、class-aura-ult-dragon-redesign-1204.md）
//   1. 融合 56 流派：龍魔法 504 招全部重寫（名字、說明、效果），倍率、冷卻照共用表。
//   2. 光環 176 個：本職、血咒 32 派照第一版表；融合 56 派＝組合規則一條＋【流派】手寫一句；雙核共振後 4 秒光環數字 ×1.5。
//   3. 大絕跟職業底連動（每個職業一條），融合派施放大絕算觸發一次本職職業底；大絕裡的我方攻速、施法速度改成連打、免費再放。
//   接在 class-cores、class-borrow、class-pets 後面；改的是招式資料（說明、效果），不改存檔。
(function(W){
 const ERR=e=>{try{const l=W.__afkCoreErr||(W.__afkCoreErr=[]);if(l.length<50)l.push('class-v2.js: '+String(e&&e.stack||e).slice(0,300));}catch(x){}};
 const CC=W.LineageClassCombat,C=W.LineageClassCore,D=W.LineageClassCatalog;if(!CC||!CC.__cores||!C||!D||CC.__v2)return;
 const K=CC.__cores,P=K.state,BR=CC.__borrow||null,S=BR?BR.state:{weak:new WeakMap(),els:new Set()};
 const N=v=>Number(v)||0,T=K.T,live=K.live,hp=K.hp,mhp=K.mhp,API=K.API;
 const isBoss=m=>!!(m&&(m.boss||m.isBoss||m.rank==='boss'));
 const tree=()=>{try{return K.tree();}catch(e){return null;}};
 const base=()=>{try{return K.cls();}catch(e){return '';}};
 const ptn=()=>{try{const t=tree();return t&&t.requiresFusionTransfer?t.partnerKey||'':'';}catch(e){return '';}};
 const on=()=>{try{return K.on&&typeof player!=='undefined'&&!!player&&!!player.classPath&&!player.classicMode;}catch(e){return false;}};
 const ELS=['fire','water','wind','earth'];
 const log=m=>{try{K.log(m);}catch(e){}};
 const ens=()=>K.mobs();
 const mainT=()=>K.curTarget();
 const comps=()=>{try{return K.comps();}catch(e){return [];}};
 const guards=()=>{try{return (player.guardsV2||[]).filter(live);}catch(e){return [];}};
 const pets=()=>{try{const a=API();return a?(a.pets(player)||[]).filter(live):[];}catch(e){return [];}};
 const team=()=>K.team().filter(live);
 const B=()=>K.B();
 const hasPet=()=>{try{return pets().length>0;}catch(e){return false;}};
 // ---------- 第二版自己的狀態（換流派歸零）----------
 const FRESH=()=>({gale:0,galeUntil:0,pois:new WeakMap(),poisList:new Set(),flags:new WeakMap(),win:{},dflag:null,hits10:0,spiritSeen:new WeakSet(),lastHitAt:0,ultAt:-99,auraBoost:0,cnt:{},once:{}});
 let V=FRESH(),lastRoute=null;
 function sync(){const r=player&&player.classPath&&player.classPath.route||'';if(r!==lastRoute){const was=lastRoute;lastRoute=r;if(was!=null)V=FRESH();}}
 const now=()=>T();
 const win=(k,sec,data)=>{V.win[k]=Object.assign({until:now()+sec},data||{});return V.win[k];};
 const inWin=k=>{const w=V.win[k];return !!(w&&w.until>now());};
 const wv=k=>inWin(k)?V.win[k]:null;
 // ---------- 資源：本職與借來的外職 ----------
 const R={
  // 劍誓（騎士本職）
  oath:()=>base()==='knight'?N(P.stack):0,
  addOath(n){if(base()!=='knight')return;P.stack=Math.min(3,N(P.stack)+n);},
  // 借劍誓（借騎士）：滿 3 層變成「替隊友擋一次」
  boath:()=>ptn()==='knight'?(S.guardArmed?3:N(S.guard)):0,
  addBoath(n){if(ptn()!=='knight')return;let g=N(S.guard)+n;if(g>=3){S.guard=0;S.guardArmed=true;emit('boathFull');}else S.guard=g;},
  // 怒氣：戰士本職用自己的，借戰士用血怒
  rage:()=>base()==='warrior'?N(P.rage):ptn()==='warrior'?N(S.rage):0,
  addRage(n){if(base()==='warrior')P.rage=Math.min(100,N(P.rage)+n);else if(ptn()==='warrior')S.rage=Math.min(100,N(S.rage)+n);},
  raging:()=>base()==='warrior'?now()<N(P.rageUntil):ptn()==='warrior'?now()<N(S.rageUntil):false,
  fullRage(){R.addRage(100);},
  // 王旗（王族本職）
  flagOn:()=>base()==='royal'&&!!P.order&&now()<N(P.orderUntil),
  // 小王旗（借王族）：原本的集火令標記＋第二版多插的
  isFlag:t=>!!t&&((S.mark===t&&now()<N(S.markUntil))||N(V.flags.get(t))>now()),
  plant(t,sec){if(!live(t))return;const ext=inWin('cloneFlagExt')&&R.clones()>0?5:0;V.flags.set(t,Math.max(N(V.flags.get(t)),now()+sec+ext));},
  // 精靈：借妖精一定在；妖精本職看屬性精靈
  spirit:()=>ptn()==='elf'||base()==='elf',
  // 替身（借幻術）、分身（幻術本職）
  decoys:()=>ptn()==='illusion'?(S.decoy===true?1:N(S.decoy)):0,
  addDecoy(){if(ptn()!=='illusion')return;S.decoy=Math.min(3,R.decoys()+1);},
  clones:()=>base()==='illusion'?(P.cl||[]).length:0,
  addClone(){if(base()==='illusion')try{K.cloneAdd();}catch(e){}},
  doubles:()=>R.decoys()+R.clones(),
  // 小元素輪盤（借法師）、元素（法師本職）
  wheel:()=>ptn()==='mage'?S.els.size:0,
  addWheel(n,el){if(ptn()!=='mage')return;for(let i=0;i<n;i++){const e=el&&!S.els.has(el)?el:ELS.find(x=>!S.els.has(x));if(e)S.els.add(e);if(S.els.size>=4){wheelBurst();break;}}},
  nextWheel:()=>ELS.find(x=>!S.els.has(x))||'fire',
  eles:()=>base()==='mage'?(P.elements?P.elements.size:0):0,
  addEle(n,t){if(base()!=='mage')return;for(let i=0;i<n;i++){const e=ELS.find(x=>!P.elements.has(x));if(!e)break;try{K.addEle(e,t||mainT());}catch(x){}}},
  // 淺剝落（借龍騎）最多 3 層、剝落（龍騎本職）最多 5 層
  weakL:t=>ptn()==='dragon'&&t?N(S.weak.get(t)):0,
  addWeakL(t,n){if(ptn()!=='dragon'||!live(t))return;const w=Math.min(3,N(S.weak.get(t))+n);S.weak.set(t,w);if(w>=3)emit('weakFull',{t});},
  clearWeakL(t){if(t)S.weak.set(t,0);},
  weakB:t=>base()==='dragon'&&t?N(K.ms(t).weak):0,
  addWeakB(t,n){if(base()!=='dragon'||!live(t))return;const s=K.ms(t);s.weak=Math.min(5,N(s.weak)+n);},
  clearWeakB(t){if(t)K.ms(t).weak=0;},
  weak:t=>R.weakL(t)+R.weakB(t),
  addWeak(t,n){R.addWeakL(t,n);R.addWeakB(t,n);},
  // 疾風（第二版自己的，最多 3 層，10 秒沒有再疊就散）
  gale:()=>now()<V.galeUntil?V.gale:0,
  addGale(n){V.gale=Math.min(3,R.gale()+n);V.galeUntil=now()+10;},
 };
 // ---------- 毒（第二版自己的層數；每層每秒 6% 基準傷害，8 秒，最多 10 層）----------
 const PSK={id:'class-v2-poison',name:'毒',plan:{channel:'magic'}};
 const pz=t=>{const z=t&&V.pois.get(t);return z&&z.until>now()?z:null;};
 const poison=t=>{const z=pz(t);return z?z.n:0;};
 function addPoison(t,n,sec){if(!live(t)||!(n>0)||t.immPoison||t.poisonImmune)return;let z=pz(t);if(!z){z={n:0,until:0,next:now()+1};V.pois.set(t,z);V.poisList.add(t);}z.n=Math.min(10,z.n+n);z.until=Math.max(z.until,now()+(sec||8));emit('poisonAdd',{t});}
 function poisonPerSec(t,z){let m=1;if(inWin('dflagPoison')&&inDFlag(player))m+=N(V.win.dflagPoison.v);if(R.weakL(t)>0&&V.hookPoisonWeak)m+=.2;return B()*.06*z.n*m;}
 function poisonLeft(t){const z=pz(t);if(!z)return 0;return poisonPerSec(t,z)*Math.max(0,z.until-now());}
 function settlePoison(t,mult){const n=poisonLeft(t)*(mult||1);V.pois.delete(t);if(n>0)try{CC.damage(player,t,Math.min(n,B()*40),PSK,{kind:'magic',dot:true,poison:true});}catch(e){}return n;}
 function settleAll(t,mult){let n=settlePoison(t,mult);try{const a=CC.state(player);const left=(a.dots||[]).filter(x=>x.target===t&&x.until>now());let d=0;for(const x of left)d+=x.damage*Math.max(0,x.until-now());a.dots=(a.dots||[]).filter(x=>!left.includes(x));if(d>0)CC.damage(player,t,Math.min(d*(mult||1),B()*40),PSK,{kind:'magic',dot:true});n+=d;}catch(e){}return n;}
 function poisonTick(){for(const t of Array.from(V.poisList)){const z=V.pois.get(t);if(!z||!live(t)||z.until<=now()){V.poisList.delete(t);if(z&&!live(t))V.pois.delete(t);continue;}
  if(z.next<=now()){z.next=now()+1;try{CC.damage(player,t,poisonPerSec(t,z),PSK,{kind:'magic',dot:true,poison:true});}catch(e){}}}}
 // ---------- 小工具 ----------
 const SK=id=>C.skills.get(id);
 function dmg(t,amount,kind,s,attacker){if(!live(t)||!(amount>0))return 0;try{return N(CC.damage(player,t,amount,s||{id:'class-v2',name:'龍魔法',plan:{channel:kind||'magic'}},{kind:kind||'magic',attacker}));}catch(e){return 0;}}
 function status(t,kind,sec,str){const a=API();if(!a||!live(t))return false;try{return a.status(t,kind,sec,str)!==false;}catch(e){return false;}}
 function slowT(t,pct,sec){sec=sec||8;if(isBoss(t))sec/=2;status(t,'slow',sec,pct*100);status(t,'moveSlow',sec,pct);}
 function aspdT(t,pct,sec){status(t,'attackSlow',sec||8,pct);}
 function atkT(t,pct,sec){status(t,'physicalDamageDown',sec||8,pct);status(t,'magicDamageDown',sec||8,pct);}
 function hard(t,kind,sec){if(isBoss(t)){slowT(t,.3,sec);return;}status(t,kind,sec);}
 function buff(x,key,val,sec,src){try{const st=CC.state(x);st.buffs['v2:'+(src||key)+':'+key]={key,value:val,until:now()+sec};}catch(e){}}
 function shieldTo(x,amount,sec){const a=API();if(!a||!live(x)||!(amount>0))return;try{a.shield(x,amount,{source:'class:v2',owner:player,duration:sec||10});}catch(e){}}
 function healTo(x,amount){if(live(x)&&amount>0)try{K.heal(x,amount);}catch(e){}}
 function mpTo(x,ratio){if(x&&N(x.mmp)>0)x.mp=Math.min(x.mmp,N(x.mp)+Math.floor(x.mmp*ratio));}
 function dispel(t){try{const bs=W.AFK_RELIC_RUNTIME.state(t,'_buffs');const k=Object.keys(bs).find(k=>bs[k].until>now());if(k){delete bs[k];return true;}}catch(e){}try{const b=t.buffs||{};const k=Object.keys(b).find(k=>N(b[k])>0);if(k){b[k]=0;return true;}}catch(e){}return false;}
 function taunt(t,sec){if(!live(t)||isBoss(t)||typeof ironGuardTaunt!=='function')return;try{ironGuardTaunt(t,player);if(t._ironGuardTaunt)t._ironGuardTaunt.until=state.ticks+sec*10;}catch(e){}}
 function nearOf(t,n){try{return K.others(t,n);}catch(e){return [];}}
 function front2(){const l=ens();return K.freeMode()?l:l.slice(0,2);}
 function cleanseTeam(n){const kinds=['stun','freeze','stone','sleep','paralyze','paralysis','bind','fear','confuse','silence','magicseal'];for(const x of team()){const z=x.statuses||x.st||{};let k=0;for(const s of kinds)if(N(z[s])>0&&k<n){z[s]=0;k++;}}}
 // 背刺：黑妖本職照本職的倍率（+40%），借黑妖 +25%；第二版的「算背刺」也會觸發背刺相關的光環
 const backMult=()=>base()==='dark'?.4:.25;
 function markBack(t){if(base()==='dark')P.lastBack={t,at:now(),crit:false};if(ptn()==='dark')S.backAt=now();emit('back',{t});}
 // 元素爆發（借法師的小元素輪盤）
 function wheelBurst(){V.selfBurst=1;S.els.clear();for(const m of ens())dmg(m,B()*1.8,'magic',{id:'class-core',name:'元素爆發',plan:{channel:'magic'}});log('元素共鳴：爆發');emit('wheelBurst');}
 // 龍旗（三段輔）：插在你腳下，自由走動旗子周圍 8×8；次元模式全隊
 function inDFlag(x){const f=V.dflag;if(!f||f.until<=now())return false;if(!K.freeMode()||!f.at)return true;const q=K.pt(x);if(!q)return true;return Math.max(Math.abs(q.x-f.at.x),Math.abs(q.y-f.at.y))<=4;}
 // ---------- 事件（光環、窗口效果掛在這裡）----------
 const HOOKS={};
 function hook(ev,f){(HOOKS[ev]||(HOOKS[ev]=[])).push(f);}
 function onEv(ev,c){const l=HOOKS[ev];if(!l)return;for(const f of l)try{f(c||{});}catch(e){ERR(e);}}
 W.__afkV2={R,V:()=>V,poison,addPoison,onEv,inWin,win};
 // ============================================================================
 // 一、龍魔法：九格共用的效果（倍率、冷卻照舊）
 // ============================================================================
 const SLOTS=['1a','1d','1s','2a','2d','2s','3a','3d','3s'];
 const SLOT_CD={'1a':6,'1d':20,'1s':8,'2a':20,'2d':20,'2s':10,'3a':12,'3d':30,'3s':20};
 const SLOT_TXT={'1a':'主目標 800%','1d':'全隊各得 15% 最大 HP 護盾（10 秒）','1s':'主目標 600%','2a':'全部敵人各 400%（頭目 800%）','2d':'全隊 8 秒受到的傷害 −35%','2s':'全部敵人 8 秒','3a':'全部敵人各 600%（頭目 1200%）','3d':'全隊無敵 2 秒、回 15% HP','3s':'插一面 15 秒龍旗：旗下全隊每次攻擊 30% 連打 2 下、每次施法 30% 免費再放一次'};
 const SLOT_DUR={'1a':0,'1d':10,'1s':0,'2a':0,'2d':8,'2s':8,'3a':0,'3d':2,'3s':15};
 function baseOps(slot,ch){switch(slot){
  case '1a':return [{kind:'hit',scale:8,channel:ch}];
  case '1d':return [{kind:'shield',target:'team',count:99,ratio:.15,cap:99,seconds:10}];
  case '1s':return [{kind:'hit',scale:6,channel:ch}];
  case '2a':return [{kind:'hit',scale:4,all:true,bossMult:2,channel:ch}];
  case '2d':return [{kind:'buff',target:'team',count:99,key:'reduction',value:.35,seconds:8}];
  case '2s':return [];
  case '3a':return [{kind:'hit',scale:6,all:true,bossMult:2,channel:ch}];
  case '3d':return [{kind:'buff',target:'team',count:99,key:'invuln',value:1,seconds:2},{kind:'heal',target:'team',count:99,ratio:.15,cap:99}];
  case '3s':return [];}return [];}
 // 二段輔的減益：sl 緩速、as 攻速、at 攻擊力（數字是百分比的小數）
 function eye(m,opt){opt=opt||{};return c=>{for(const t of ens()){let x=1;if(opt.only&&!opt.only(t))continue;if(opt.x)x*=opt.x(t);
   if(m.sl)slowT(t,m.sl*x);if(m.as)aspdT(t,m.as*x);if(m.at)atkT(t,m.at*x);if(opt.more)opt.more(t);}};}
 const DEC=(m)=>[m.at?'攻擊力 −'+Math.round(m.at*100)+'%':'',m.as?'攻速 −'+Math.round(m.as*100)+'%':'',m.sl?'緩速 '+Math.round(m.sl*100)+'%':''].filter(Boolean);
 // 共用小動作
 const echo=(ratio,n,who)=>c=>{const k=typeof n==='function'?n(c):(n||1);for(let i=0;i<k;i++){if(c.all){for(const t of c.hitList)if(live(t))dmg(t,B()*c.scale*(isBoss(t)?c.bossMult:1)*ratio*(1+c.bonus),c.kind,c.s,who&&who());}else if(live(c.t))dmg(c.t,B()*c.scale*ratio*(1+c.bonus),c.kind,c.s,who&&who());}};
 const firstGuard=()=>guards()[0];
 const firstPet=()=>pets()[0];
 const nDec=c=>Math.max(1,R.decoys());
 const nClone=c=>Math.max(1,R.clones());
 const eachHit=f=>c=>{for(const t of c.hitList)if(live(t)||t.curHp<=0)f(t,c);};
 const plantHit=sec=>eachHit(t=>R.plant(t,sec));
 const backHit=c=>{c.add(backMult());markBack(c.t);};
 const payHp=f=>{const a=API();try{if(a)a.payHp(player,mhp(player)*f);}catch(e){}};
 // 自己的護盾額外加量（共用護盾 15% 之外）
 const selfShield=r=>shieldTo(player,mhp(player)*r,10);
 const lostTop=(ratio)=>c=>{const lost=mhp(player)-hp(player);const want=Math.max(mhp(player)*.15,lost*ratio);if(want>mhp(player)*.15)shieldTo(player,want-mhp(player)*.15,10);};
 const shieldPerWeak=per=>c=>{const w=R.weak(mainT());if(w>0)for(const x of team())shieldTo(x,mhp(x)*per*w,10);};
 const shieldWin=(k,data)=>c=>win(k,10,Object.assign({shield:1},data||{}));
 const invWin=(k,data)=>c=>win(k,2,data);
 const afterInv=(k,sec,data)=>c=>win('afterInv:'+k,2,{then:k,sec,data});
 // 每格的 d 是流派自己加上去的那一句（說明會自動接在共用效果後面）
 const M=(n,d,o)=>Object.assign({n,d},o||{});
 const LATER=[];
 const later=(sec,f)=>LATER.push({at:now()+sec,f});
 const invEnd=f=>c=>later(2,f);
 const teamPick=()=>team().filter(x=>x&&x.cls);
 // ============================================================================
 // 二、56 個融合流派的九招（照設計稿逐字）
 // ============================================================================
 const SCH={
 // ───────── 騎士 ─────────
 '王庭近衛':[
  M('護駕斬','對「正在打隊友」的怪，劍誓每層 +8%',{pre:c=>{const t=c.t;if(t&&(t._lastVictim&&t._lastVictim!==player||t._ironGuardTaunt==null))c.add(.08*R.oath());}}),
  M('近衛盾牆','守衛也拿到護盾；護盾還在時守衛每打 2 秒替你 +1 劍誓',{post:c=>{for(const g of guards())shieldTo(g,mhp(g)*.15,10);win('guardOath',10,{shield:1,at:0});}}),
  M('王命處決','目標有小王旗時，打完立刻重插小王旗並 +2 劍誓',{pre:c=>{c.had=R.isFlag(c.t);},post:c=>{if(c.had){R.plant(c.t,6);R.addOath(2);}}}),
  M('近衛衝鋒','打中的敵人 8 秒只打你〔次元：前排 2 隻〕',{post:c=>{const l=K.freeMode()?c.hitList:front2();for(const t of l)taunt(t,8);}}),
  M('禁衛方陣','期間每有一名隊友被打，你 +1 劍誓（每秒最多 1 層）',{post:c=>win('allyHitOath',8,{at:0})}),
  M('威壓之眼','攻擊力 −15%；被小王旗標記的再緩速 15%',{post:eye({at:.15},{more:t=>{if(R.isFlag(t))slowT(t,.15);}})}),
  M('王庭誓裁','劍誓滿層時算一次誓約斬（+20%），而且不消耗劍誓',{pre:c=>{if(R.oath()>=3)c.add(.2);}}),
  M('殉道之誓','無敵期間每挨一下，之後 5 秒全隊傷害 +2%（最多 +20%）',{post:c=>win('martyr',2,{n:0})}),
  M('近衛龍旗','守衛也在旗下，守衛的攻擊同樣吃連打',{post:c=>win('dflagGuards',15)})],
 '風誓劍衛':[
  M('風誓突刺','必中；之後 3 秒你的一般攻擊每下多 20% 風屬性傷害',{pre:c=>c.sure=1,post:c=>win('windEdge',3)}),
  M('翠風之盾','護盾被打破的瞬間，精靈對攻擊者射一箭（100%）',{post:shieldWin('breakArrow',{r:1})}),
  M('追風斬','打完精靈追擊同一個目標兩次（各 30%）',{post:c=>{for(let i=0;i<2;i++)spiritHit(c.t,.3*B()*c.scale);}}),
  M('疾風環斬','每打中一隻 +1 層疾風（最多 3 層）',{post:c=>R.addGale(c.hitList.length)}),
  M('風之守誓','期間迴避 +30，每迴避一次 +1 劍誓',{post:c=>{buff(player,'dodge',30,8,'v2dodge');win('dodgeOath',8);}}),
  M('迷風之眼','緩速 15%；被精靈追擊過的再攻速 −15%',{post:eye({sl:.15},{more:t=>{if(V.spiritSeen.has(t))aspdT(t,.15);}})}),
  M('天風裁決','你身上每層疾風 +15%',{pre:c=>c.add(.15*R.gale())}),
  M('風誓庇護','無敵結束時精靈對全場放一次風刃（100%）',{post:invEnd(()=>{for(const m of ens())spiritHit(m,B()*6,'wind');})}),
  M('風誓龍旗','旗下隊友遠距命中 +20',{post:c=>teamBuffFlag('hit',20,{filter:'ranged'})})],
 '秘典劍使':[
  M('秘典劍鳴','屬性照小元素輪盤的下一格，打完輪盤 +1 層',{ele:()=>R.nextWheel(),post:c=>R.addWheel(1,c.el)}),
  M('法紋之盾','護盾期間全隊受到的魔法傷害再 −15%',{post:shieldWin('magicCut',{v:.15,team:1})}),
  M('封咒斬','主目標 6 秒不能施法（頭目改成施法間隔 +30%）',{post:c=>{if(isBoss(c.t))status(c.t,'attackSlow',6,.3);else status(c.t,'silence',6);}}),
  M('元素劍陣','分成火水風地四段各 25%，打完小元素輪盤 +2 層',{split4:1,post:c=>R.addWheel(2)}),
  M('秘典屏障','期間全隊不會被敵人的法術暈眩、冰凍、沉默',{post:c=>win('immune',8,{kinds:['stun','freeze','silence','magicseal'],team:1})}),
  M('解咒之眼','攻擊力 −15%，並拔掉每隻身上 1 個增益',{post:eye({at:.15},{more:t=>dispel(t)})}),
  M('秘典終章','小元素輪盤滿層時直接爆發，這一招 +30%',{pre:c=>{if(R.wheel()>=3){c.add(.3);c.burstAfter=1;}},post:c=>{if(c.burstAfter&&S.els.size>0)wheelBurst();}}),
  M('不朽法誓','無敵期間你的法術不耗 MP',{post:c=>win('freeMp',2)}),
  M('秘典龍旗','旗下隊友魔法傷害 +10%',{post:c=>teamBuffFlag('damage',.10,{filter:'magic'})})],
 '蝕毒影衛':[
  M('蝕毒刺','算背刺，附 3 層毒',{pre:backHit,post:c=>addPoison(c.t,3)}),
  M('毒霧之壁','護盾期間打你的怪各上 1 層毒',{post:shieldWin('poisonWall')}),
  M('毒誓引爆','目標每層毒讓這一擊 +8%，打完毒層數減半',{pre:c=>c.add(.08*poison(c.t)),post:c=>{const z=pz(c.t);if(z)z.n=Math.floor(z.n/2);}}),
  M('毒影旋斬','每隻上 2 層毒',{post:eachHit(t=>addPoison(t,2))}),
  M('影衛身法','期間迴避 +40，每迴避一次對攻擊者上 1 層毒',{post:c=>{buff(player,'dodge',40,8,'v2dodge');win('dodgePoison',8);}}),
  M('腐蝕之眼','攻擊力 −15%、攻速 −15%；只對中毒的敵人生效，效果 ×1.3',{post:eye({at:.15,as:.15},{only:t=>poison(t)>0,x:()=>1.3})}),
  M('蝕滅','每隻身上的毒剩下的傷害一次結算，再各上 3 層',{post:eachHit(t=>{if(live(t)){settlePoison(t);addPoison(t,3);}})}),
  M('影誓不滅','無敵結束後 5 秒，你的攻擊都算背刺',{post:invEnd(()=>win('allBack',5))}),
  M('蝕毒龍旗','旗下隊友的攻擊 15% 上 1 層毒',{post:c=>win('dflagPoisonHit',15,{p:.15})})],
 '血怒狂戰士':[
  M('血怒劈','扣 3% HP，這一擊 +30%',{pre:c=>{payHp(.03);c.add(.3);}}),
  M('血甲','護盾量改成你已損失 HP 的 30%（至少 15%）',{post:lostTop(.3)}),
  M('狂血斬','回這一擊傷害 5% 的 HP',{post:c=>healTo(player,c.res*.05)}),
  M('血旋風','每打中一隻 +5 怒',{post:c=>R.addRage(5*c.hitList.length)}),
  M('不屈血誓','期間 HP 不會掉到 1 以下，結束時回 10%',{post:c=>{buff(player,'hpFloor',1,8,'v2floor');later(8,()=>healTo(player,mhp(player)*.1));}}),
  M('怒吼之眼','攻擊力 −15%、緩速 15%',{post:eye({at:.15,sl:.15})}),
  M('狂戰誓裁','狂怒中施放 +25%',{pre:c=>{if(R.raging())c.add(.25);}}),
  M('血誓重生','回復量改成 25%，代價是扣你 10% MP',{post:c=>{for(const x of team())healTo(x,mhp(x)*.10);player.mp=Math.max(0,N(player.mp)-Math.floor(N(player.mmp)*.1));}}),
  M('血怒龍旗','旗下隊友的連打機率改成 35%',{post:c=>win('dflagChain',15,{v:.35})})],
 '龍語連刃':[
  M('連刃三響','分三段各 266%，每段 +1 淺剝落',{ops:ch=>[{kind:'hit',scale:2.66,hits:3,channel:ch}],post:c=>R.addWeakL(c.t,3)}),
  M('鱗紋之盾','主目標每層淺剝落讓護盾 +2%',{post:shieldPerWeak(.02)}),
  M('斷鱗','淺剝落滿 3 層時收割，這一擊 +40%',{pre:c=>{if(R.weakL(c.t)>=3){c.add(.4);R.clearWeakL(c.t);emit('harvest',{t:c.t});}}}),
  M('龍語連環','每隻 +1 淺剝落',{post:eachHit(t=>R.addWeakL(t,1))}),
  M('鱗甲連守','期間你每攻擊一次減傷再 +1%（最多 +10%）',{post:c=>win('hitGuard',8,{n:0})}),
  M('裂鱗之眼','攻速 −15%；有淺剝落的再攻擊力 −15%',{post:eye({as:.15},{more:t=>{if(R.weakL(t)>0)atkT(t,.15);}})}),
  M('龍語終刃','這一場你每打出 10 段連擊 +5%（最多 +50%）',{pre:c=>c.add(Math.min(.5,.05*Math.floor(N(V.cnt.combo)/10)))}),
  M('龍語守誓','無敵期間你的攻擊每下 +1 淺剝落',{post:c=>win('invWeak',2)}),
  M('連刃龍旗','旗下隊友每打 4 下多一段 20% 追擊',{post:c=>win('dflagFourth',15)})],
 '鏡心騎士':[
  M('鏡心斬','替身同時斬一次（30%）',{post:echo(.3)}),
  M('鏡面之盾','護盾期間把 20% 法術傷害反射給施法者',{post:shieldWin('magicReflect',{v:.2})}),
  M('破心斬','打完解除全隊各 1 個控制狀態',{post:c=>cleanseTeam(1)}),
  M('鏡刃風暴','替身各補一刀（30%）',{post:echo(.3,nDec)}),
  M('心鏡守護','期間全隊不會被暈眩、冰凍',{post:c=>win('immune',8,{kinds:['stun','freeze'],team:1})}),
  M('惑心之眼','攻擊力 −15%',{post:eye({at:.15})}),
  M('鏡心裁決','每個替身 +15%',{pre:c=>c.add(.15*R.decoys())}),
  M('鏡中不滅','無敵結束時多一個替身',{post:invEnd(()=>R.addDecoy())}),
  M('鏡心龍旗','旗下隊友受到的法術傷害 −10%',{post:c=>win('dflagMagicCut',15,{v:.10})})],
 // ───────── 王族 ─────────
 '王盾統帥':[
  M('王盾衝撞','借劍誓每層 +10%',{pre:c=>c.add(.10*R.boath())}),
  M('統帥之盾','你自己拿到的護盾 ×2',{post:c=>selfShield(.15)}),
  M('盾擊號令','守衛立刻對同一個目標再攻擊兩次',{post:c=>{for(const g of guards())for(let i=0;i<2;i++)guardHit(g,c.t);}}),
  M('盾陣推進','打中的敵人 8 秒只打你〔次元：前排 2 隻〕',{post:c=>{const l=K.freeMode()?c.hitList:front2();for(const t of l)taunt(t,8);}}),
  M('鐵衛王陣','期間守衛受到的傷害再 −50%',{post:c=>{for(const g of guards())buff(g,'reduction2',.5,8,'v2guard');}}),
  M('震懾之眼','攻擊力 −15%、攻速 −15%',{post:eye({at:.15,as:.15})}),
  M('王盾裁決','王旗在場時 +25%',{pre:c=>{if(R.flagOn())c.add(.25);}}),
  M('統帥不倒','無敵結束時，守衛各回 30% HP',{post:invEnd(()=>{for(const g of guards())healTo(g,mhp(g)*.3);})}),
  M('王盾龍旗','旗下隊友 AC −10',{post:c=>teamBuffFlag('ac',-10)})],
 '森庭領主':[
  M('森庭一矢','遠距；精靈同時射一箭（50%）',{ch:'ranged',post:c=>spiritHit(c.t,B()*c.scale*.5)}),
  M('森之庇護','精靈與守衛也拿到護盾',{post:c=>{for(const g of comps())shieldTo(g,mhp(g)*.15,10);}}),
  M('獵令','主目標 8 秒受到守衛與精靈的傷害 +30%',{post:c=>{try{CC.mobState(c.t).debuffs['v2:hunt']={key:'guardVuln',value:.3,until:now()+8};}catch(e){}win('spiritVuln',8,{t:c.t,v:.3});}}),
  M('萬箭號令','守衛各補一箭（30%）',{post:c=>{for(const g of guards())for(const t of c.hitList)if(live(t))dmg(t,B()*c.scale*.3,'ranged',c.s,g);}}),
  M('綠蔭','期間全隊迴避 +20',{post:c=>{for(const x of team())buff(x,'dodge',20,8,'v2shade');}}),
  M('森羅之眼','緩速 15%、攻速 −15%',{post:eye({sl:.15,as:.15})}),
  M('森庭天罰','精靈與守衛各再補一次（50%）',{post:c=>{for(const t of c.hitList)if(live(t)){spiritHit(t,B()*c.scale*.5);for(const g of guards())dmg(t,B()*c.scale*.5,c.kind,c.s,g);}}}),
  M('林間復甦','精靈與守衛也回 15% HP',{post:c=>{for(const g of comps())healTo(g,mhp(g)*.15);}}),
  M('森庭龍旗','旗下隊友遠距傷害 +10%',{post:c=>teamBuffFlag('damage',.10,{filter:'ranged'})})],
 '王庭咒師':[
  M('王咒彈','魔法；屬性照小元素輪盤的下一格',{ch:'magic',ele:()=>R.nextWheel()}),
  M('咒文屏障','護盾期間全隊魔防 +30',{post:c=>{for(const x of team())buff(x,'mr',30,10,'v2mr');}}),
  M('王命詛咒','主目標 8 秒受到的魔法傷害 +20%',{post:c=>debuffMain(c.t,'magicVuln',.2,8)}),
  M('魔庭爆裂','守衛 8 秒內的攻擊帶隨機屬性',{post:c=>win('guardEle',8)}),
  M('法陣守護','期間全隊受到的法術傷害再 −20%',{post:c=>win('magicCut2',8,{v:.2,team:1})}),
  M('咒縛之眼','攻擊力 −15%、緩速 15%',{post:eye({at:.15,sl:.15})}),
  M('王庭咒滅','小元素輪盤每層 +10%',{pre:c=>c.add(.10*R.wheel())}),
  M('星泉回流','無敵期間全隊回 10% MP',{post:c=>{for(const x of team())mpTo(x,.10);}}),
  M('王咒龍旗','旗下隊友魔法命中 +10',{post:c=>teamBuffFlag('hit',10,{filter:'magic'})})],
 '夜冠君主':[
  M('夜冠龍息','算背刺；目標每層毒讓這一擊 +10%（最多 +50%），毒不清掉',{pre:c=>{backHit(c);c.add(Math.min(.5,.1*poison(c.t)));}}),
  M('影旗龍鱗','王旗在場時，護盾被打破的瞬間對攻擊者背刺一次（100%）',{post:shieldWin('breakBack')}),
  M('毒冠龍涎','把目標身上的毒（層數、剩餘時間）傳給周圍 2 隻〔次元：場上另外 2 隻〕',{post:c=>{const z=pz(c.t);if(z)for(const o of nearOf(c.t,2))addPoison(o,z.n,z.until-now());}}),
  M('夜冠龍潮','被打中的敵人 8 秒內，守衛打它算背刺',{post:eachHit(t=>{(V.guardBack||(V.guardBack=new WeakMap())).set(t,now()+8);})}),
  M('暗幕龍翼','期間王旗變成夜旗，旗下隊友迴避 +20',{post:c=>{for(const x of team())if(K.inFlag(x))buff(x,'dodge',20,8,'v2night');}}),
  M('毒冠龍眼','攻擊力 −15%、緩速 15%；中毒的敵人效果 ×1.5',{post:eye({at:.15,sl:.15},{x:t=>poison(t)>0?1.5:1})}),
  M('夜冠龍皇','身上有毒的敵人，剩下的毒傷一次結算',{post:eachHit(t=>{if(live(t)&&poison(t)>0)settlePoison(t);})}),
  M('影王龍魂','無敵期間全隊的攻擊都算背刺',{post:c=>win('teamBack',2)}),
  M('夜冠龍旗','旗倒下時全部敵人上 2 層毒',{post:c=>later(15,()=>{for(const m of ens())addPoison(m,2);})})],
 '戰旗暴君':[
  M('暴君戰斧','扣 3% HP，+30%；守衛同時砍一下',{pre:c=>{payHp(.03);c.add(.3);},post:c=>{for(const g of guards())guardHit(g,c.t);}}),
  M('血旗護甲','護盾量改成全隊已損失 HP 的 20%（至少 15%）',{post:c=>{const lost=team().reduce((n,x)=>n+Math.max(0,mhp(x)-hp(x)),0);for(const x of team()){const want=Math.max(mhp(x)*.15,lost*.2);if(want>mhp(x)*.15)shieldTo(x,Math.min(want,mhp(x))-mhp(x)*.15,10);}}}),
  M('暴政','打完你 +20 怒',{post:c=>R.addRage(20)}),
  M('戰旗衝鋒','王旗立刻移到你身邊並多插 5 秒',{post:c=>{if(P.order){P.flag=K.pt(player);P.orderUntil=Math.max(N(P.orderUntil),now())+5;}}}),
  M('鐵血陣','期間你受到的傷害有 30% 轉成怒',{post:c=>win('hurtRage',8,{v:.3})}),
  M('戰慄之眼','攻速 −15%',{post:eye({as:.15})}),
  M('暴君怒斬','狂怒中 +30%',{pre:c=>{if(R.raging())c.add(.3);}}),
  M('不倒王旗','無敵期間王旗不會倒，結束後再多 5 秒',{post:c=>{if(P.order)P.orderUntil=Math.max(N(P.orderUntil),now()+2)+5;}}),
  M('戰旗龍旗','旗下隊友近戰傷害 +10%',{post:c=>teamBuffFlag('damage',.10,{filter:'melee'})})],
 '龍誓王':[
  M('龍誓斬','+2 淺剝落',{post:c=>R.addWeakL(c.t,2)}),
  M('龍鱗王盾','主目標每層淺剝落讓護盾 +1%',{post:shieldPerWeak(.01)}),
  M('集火令','標記主目標 8 秒，全隊對它 +15%',{post:c=>K.addVuln(c.t,'v2focus',.15,8)}),
  M('龍誓衝鋒','每隻 +1 淺剝落',{post:eachHit(t=>R.addWeakL(t,1))}),
  M('龍王鱗甲','期間守衛也受傷 −35%',{post:c=>{for(const g of guards())buff(g,'reduction',.35,8,'v2gscale');}}),
  M('龍威之眼','攻擊力 −15%；有淺剝落的再緩速 15%',{post:eye({at:.15},{more:t=>{if(R.weakL(t)>0)slowT(t,.15);}})}),
  M('龍王收割','每層淺剝落 +8%（最多 +24%），打完清空',{pre:c=>{c.add(Math.min(.24,.08*R.weakL(c.t)));},post:c=>R.clearWeakL(c.t)}),
  M('龍誓不朽','無敵結束時標記全部敵人 5 秒',{post:invEnd(()=>{for(const m of ens())K.addVuln(m,'v2focus',.15,5);})}),
  M('龍誓龍旗','旗下隊友對有淺剝落的目標 +10%',{post:c=>win('dflagWeak',15,{v:.10})})],
 '鏡廷之主':[
  M('鏡廷審判','替身同時施放一次（30%）',{post:echo(.3)}),
  M('幻廷護盾','護盾期間敵人的攻擊 20% 打到替身上',{post:shieldWin('decoyTake',{v:.2})}),
  M('心之誘餌','主目標 8 秒只打替身',{post:c=>{(V.lure||(V.lure=new WeakMap())).set(c.t,now()+8);}}),
  M('鏡廷亂舞','守衛和替身各補一次',{post:c=>{for(const g of guards())guardHit(g,c.t);echo(.3,nDec)(c);}}),
  M('虛像大廳','期間全隊受到的單體攻擊再 −20%',{post:c=>win('singleCut',8,{v:.2})}),
  M('迷魂之眼','緩速 15%、攻擊力 −15%',{post:eye({sl:.15,at:.15})}),
  M('萬鏡之王','每個替身 +15%',{pre:c=>c.add(.15*R.decoys())}),
  M('鏡廷重生','無敵結束時多一個替身',{post:invEnd(()=>R.addDecoy())}),
  M('鏡廷龍旗','旗下隊友不會被嘲諷、魅惑',{post:c=>win('immune',15,{kinds:['confuse','charm','taunt'],team:1,flag:1})})],
 // ───────── 妖精 ─────────
 '森林盾衛':[
  M('枝盾突射','近身時 +30%',{pre:c=>{const r=K.freeMode()&&c.t?K.cells(player,c.t):null;if(!K.freeMode()||r&&r.d<=2)c.add(.3);}}),
  M('森盾','護盾期間你的遠距攻擊不會因為被近身而降低',{post:shieldWin('noNearCut')}),
  M('擊退箭','擊退主目標〔次元：1 秒內受傷 +10%〕並 +1 借劍誓',{post:c=>{K.addVuln(c.t,'v2knock',.10,1);R.addBoath(1);}}),
  M('盾衛箭雨','每打中一隻 +1 疾風',{post:c=>R.addGale(c.hitList.length)}),
  M('樹皮護甲','期間借劍誓每層再減傷 3%',{post:c=>win('boathCut',8,{v:.03})}),
  M('荊棘之眼','攻速 −15%、緩速 15%',{post:eye({as:.15,sl:.15})}),
  M('森林制裁','借劍誓每層 +10%',{pre:c=>c.add(.10*R.boath())}),
  M('古樹之誓','你自己另外拿到 10% 護盾',{post:c=>shieldTo(player,mhp(player)*.1,10)}),
  M('森盾龍旗','旗下隊友受到的近戰傷害 −10%',{post:c=>win('dflagMeleeCut',15,{v:.10})})],
 '王庭遊俠':[
  M('王令狙擊','對小王旗目標 +25%',{pre:c=>{if(R.isFlag(c.t))c.add(.25);}}),
  M('遊俠斗篷','護盾期間迴避 +25',{post:c=>buff(player,'dodge',25,10,'v2cloak')}),
  M('獵物指定','插小王旗 8 秒，全隊對它 +15%',{post:c=>{R.plant(c.t,8);K.addVuln(c.t,'v2prey',.15,8);}}),
  M('王弓箭雨','打中的都插上 4 秒小王旗',{post:plantHit(4)}),
  M('遊俠撤退','期間你移動時不中斷攻擊〔次元：迴避 +20〕',{post:c=>buff(player,'dodge',20,8,'v2retreat')}),
  M('王弓破綻','攻速 −15%；小王旗目標再攻擊力 −15%',{post:eye({as:.15},{more:t=>{if(R.isFlag(t))atkT(t,.15);}})}),
  M('王庭一擊','對小王旗目標 +40%',{pre:c=>{if(R.isFlag(c.t))c.add(.4);}}),
  M('遊俠凱歌','無敵結束時精靈箭立刻連射 3 支',{post:invEnd(()=>{const t=mainT();for(let i=0;i<3;i++)spiritArrow(t);})}),
  M('王弓龍旗','旗下隊友對小王旗目標 +10%',{post:c=>win('dflagFlag',15,{v:.10})})],
 '星弦術師':[
  M('星弦一矢','屬性照小元素輪盤的下一格',{ele:()=>R.nextWheel()}),
  M('星光屏障','護盾期間全隊火水風地抗性各 +20',{post:c=>resBuff(20,10,true)}),
  M('星落','打完小元素輪盤 +2 層',{post:c=>R.addWheel(2)}),
  M('流星箭雨','每一隻各帶一種隨機屬性',{rndEle:1}),
  M('星辰庇護','期間全隊受到的屬性傷害再 −20%',{post:c=>win('eleCut',8,{v:.2,team:1})}),
  M('星蝕之眼','攻擊力 −15%',{post:eye({at:.15})}),
  M('星弦終章','小元素輪盤每層 +10%',{pre:c=>c.add(.10*R.wheel())}),
  M('星之回聲','無敵期間每支精靈箭都替小元素輪盤 +1 層',{post:c=>win('spiritWheel',2)}),
  M('星弦龍旗','旗下隊友屬性傷害 +8%',{post:c=>win('dflagEle',15,{v:.08})})],
 '暗林獵手':[
  M('暗林毒矢','附 3 層毒',{post:c=>addPoison(c.t,3)}),
  M('隱跡','護盾期間敵人的攻擊 30% 找不到你（落空）',{post:c=>buff(player,'decoy',.3,10,'v2hide')}),
  M('毒爆箭','目標每層毒 +8%',{pre:c=>c.add(.08*poison(c.t))}),
  M('毒林箭雨','每隻 2 層毒',{post:eachHit(t=>addPoison(t,2))}),
  M('林影潛伏','期間迴避 +40',{post:c=>buff(player,'dodge',40,8,'v2dodge')}),
  M('麻痺之眼','攻速 −15%、攻擊力 −15%；只對中毒的敵人',{post:eye({as:.15,at:.15},{only:t=>poison(t)>0})}),
  M('暗林絕殺','算背刺；中毒的目標再 +25%',{pre:c=>{backHit(c);if(poison(c.t)>0)c.add(.25);}}),
  M('林中再起','無敵結束時進入隱跡 3 秒',{post:invEnd(()=>{buff(player,'decoy',.3,3,'v2hide');win('hidden',3);})}),
  M('暗林龍旗','旗下隊友打中毒的目標 +10%',{post:c=>win('dflagPoisoned',15,{v:.10})})],
 '荒野戰弓':[
  M('蓄力重箭','扣 3% HP，+40%',{pre:c=>{payHp(.03);c.add(.4);}}),
  M('荒野韌皮','你每 10 怒讓護盾 +1%',{post:c=>{const r=.01*Math.floor(R.rage()/10);if(r>0)for(const x of team())shieldTo(x,mhp(x)*r,10);}}),
  M('穿甲箭','主目標 8 秒 AC +20（更容易被打中）',{post:c=>debuffMain(c.t,'ac',20,8,true)}),
  M('狂野箭雨','每打中一隻 +3 怒',{post:c=>R.addRage(3*c.hitList.length)}),
  M('野性堅韌','期間每損失 5% HP +5 怒',{post:c=>win('lostRage',8,{per:.05,v:5,acc:0})}),
  M('咆哮之眼','攻擊力 −15%、緩速 15%',{post:eye({at:.15,sl:.15})}),
  M('荒野怒矢','狂怒中 +30%',{pre:c=>{if(R.raging())c.add(.3);}}),
  M('野性復甦','無敵結束時滿怒',{post:invEnd(()=>R.fullRage())}),
  M('荒野龍旗','旗下隊友重擊傷害 +15%',{post:c=>win('dflagHeavy',15,{v:.15})})],
 '龍鱗射手':[
  M('鱗箭','+2 淺剝落',{post:c=>R.addWeakL(c.t,2)}),
  M('龍鱗披風','護盾期間你受到的遠距攻擊 −20%',{post:shieldWin('rangedCut',{v:.2})}),
  M('破鱗箭','淺剝落滿 3 層時收割，這一擊 +40%',{pre:c=>{if(R.weakL(c.t)>=3){c.add(.4);R.clearWeakL(c.t);emit('harvest',{t:c.t});}}}),
  M('鱗箭雨','每隻 +1 淺剝落',{post:eachHit(t=>R.addWeakL(t,1))}),
  M('鱗甲伏擊','期間你每命中一次減傷再 +1%（最多 +10%）',{post:c=>win('hitGuard',8,{n:0})}),
  M('鱗箭破綻','緩速 15%',{post:eye({sl:.15})}),
  M('龍弓破格','每層淺剝落 +8%（最多 +24%），打完清空',{pre:c=>c.add(Math.min(.24,.08*R.weakL(c.t))),post:c=>R.clearWeakL(c.t)}),
  M('龍鱗再起','無敵結束時全部敵人 +1 淺剝落',{post:invEnd(()=>{for(const m of ens())R.addWeakL(m,1);})}),
  M('鱗箭龍旗','旗下隊友對有淺剝落的目標爆擊傷害 +15%',{post:c=>win('dflagWeakCrit',15,{v:.15})})],
 '鏡羽幻射':[
  M('鏡羽箭','替身同時射一支（30%）',{post:echo(.3)}),
  M('羽幻','護盾期間第一次被控制立刻解除',{post:shieldWin('ctrlOnce')}),
  M('幻羽易傷','主目標 8 秒受到的爆擊傷害 +20%',{post:c=>debuffMain(c.t,'critVuln',.2,8)}),
  M('鏡羽風暴','替身各補一支（30%）',{post:echo(.3,nDec)}),
  M('幻羽','期間全隊不會被暈眩、緩速',{post:c=>win('immune',8,{kinds:['stun','slow','slowAtk','moveSlow'],team:1})}),
  M('鏡羽鎮魂','緩速 15%、攻速 −15%',{post:eye({sl:.15,as:.15})}),
  M('萬羽','每個替身 +15%',{pre:c=>c.add(.15*R.decoys())}),
  M('鏡羽重生','無敵結束時多一個替身',{post:invEnd(()=>R.addDecoy())}),
  M('鏡羽龍旗','旗下隊友被控制的時間 −30%',{post:c=>teamBuffFlag('control',.3)})],
 // ───────── 法師 ─────────
 '符甲賢者':[
  M('符甲彈','元素 +1、借劍誓 +1',{post:c=>{R.addEle(1,c.t);R.addBoath(1);}}),
  M('符甲','你自己拿到的護盾 ×2',{post:c=>selfShield(.15)}),
  M('符文封印','主目標 8 秒對你的傷害 −30%',{post:c=>{(V.seal||(V.seal=new WeakMap())).set(c.t,now()+8);}}),
  M('符陣爆裂','一次疊兩種元素',{post:c=>R.addEle(2,c.t)}),
  M('鐵符陣','期間借劍誓每層再減傷 3%',{post:c=>win('boathCut',8,{v:.03})}),
  M('符縛之眼','攻速 −15%、攻擊力 −15%',{post:eye({as:.15,at:.15})}),
  M('賢者裁決','借劍誓每層 +10%',{pre:c=>c.add(.10*R.boath())}),
  M('符甲不朽','無敵結束時你拿到 20% 護盾',{post:invEnd(()=>shieldTo(player,mhp(player)*.2,10))}),
  M('符甲龍旗','旗下隊友 AC −10、魔防 +20',{post:c=>{teamBuffFlag('ac',-10);teamBuffFlag('mr',20);}})],
 '星冠導師':[
  M('星冠飛彈','對小王旗目標 +25%',{pre:c=>{if(R.isFlag(c.t))c.add(.25);}}),
  M('星冠屏障','護盾期間全隊魔防 +30',{post:c=>{for(const x of team())buff(x,'mr',30,10,'v2mr');}}),
  M('星之標記','插小王旗 8 秒，全隊對它的魔法傷害 +20%',{post:c=>{R.plant(c.t,8);debuffMain(c.t,'magicVuln',.2,8);}}),
  M('星雨號令','打中的都插上 4 秒小王旗',{post:plantHit(4)}),
  M('導師庇護','期間全隊施法不會被打斷',{post:c=>win('noBreak',8,{team:1})}),
  M('星墜之眼','攻擊力 −15%、緩速 15%',{post:eye({at:.15,sl:.15})}),
  M('星冠審判','對小王旗目標 +40%',{pre:c=>{if(R.isFlag(c.t))c.add(.4);}}),
  M('星冠回流','全隊另外回 15% MP',{post:c=>{for(const x of team())mpTo(x,.15);}}),
  M('星冠龍旗','旗下隊友魔法傷害 +10%',{post:c=>teamBuffFlag('damage',.10,{filter:'magic'})})],
 '元素共鳴者':[
  M('共鳴彈','精靈同時打一次（50%），屬性相同',{post:c=>spiritHit(c.t,B()*c.scale*.5,c.el)}),
  M('元素之盾','護盾帶契約屬性，被那一種屬性打到時護盾量 ×2',{post:c=>win('eleShield',10,{e:player.elfEle||R.nextWheel(),shield:1})}),
  M('契約引爆','你身上每種元素 +10%',{pre:c=>c.add(.10*R.eles())}),
  M('元靈崩解','分成火水風地四段各 25%',{split4:1}),
  M('元素庇護','期間全隊火水風地抗性各 +30',{post:c=>resBuff(30,8,true)}),
  M('元靈之眼','緩速 15%、攻速 −15%',{post:eye({sl:.15,as:.15})}),
  M('共鳴終章','打完直接觸發一次元素爆發',{post:c=>{try{K.burst(c.t,'v2');}catch(e){}}}),
  M('元素再生','精靈也回滿 HP',{post:c=>{for(const x of comps())if(x.skId&&/elf/.test(x.skId))healTo(x,mhp(x));}}),
  M('共鳴龍旗','旗下隊友的屬性相剋倍率 +10%',{post:c=>win('dflagCounter',15,{v:.10})})],
 '暗蝕咒師':[
  M('暗蝕彈','魔法；附 3 層毒',{ch:'magic',post:c=>addPoison(c.t,3)}),
  M('蝕影護罩','護盾期間迴避 +25',{post:c=>buff(player,'dodge',25,10,'v2cloak')}),
  M('腐蝕詛咒','主目標 8 秒魔防 −30',{post:c=>debuffMain(c.t,'mr',-30,8,true)}),
  M('暗蝕瘟疫','每隻 2 層毒',{post:eachHit(t=>addPoison(t,2))}),
  M('影蝕潛行','期間迴避 +40',{post:c=>buff(player,'dodge',40,8,'v2dodge')}),
  M('腐心之眼','攻擊力 −15%、攻速 −15%',{post:eye({at:.15,as:.15})}),
  M('暗蝕終焉','每隻身上的毒剩下的傷害一次結算',{post:eachHit(t=>{if(live(t))settlePoison(t);})}),
  M('蝕影重生','無敵結束後 3 秒，你的法術算背刺',{post:invEnd(()=>win('spellBack',3))}),
  M('暗蝕龍旗','旗下隊友上的毒每秒傷害 +20%',{post:c=>win('dflagPoison',15,{v:.2})})],
 '血焰術士':[
  M('血焰彈','扣 3% HP 代替 MP，+30%',{pre:c=>{payHp(.03);c.add(.3);player.mp=Math.min(player.mmp,N(player.mp)+Math.ceil(N(player.mmp)*.08));}}),
  M('焰血護甲','護盾量改成你已損失 HP 的 30%（至少 15%）',{post:lostTop(.3)}),
  M('灼血','主目標燃燒 8 秒，每秒 40%',{post:c=>pushDot(c.t,B()*.4,8,'fire')}),
  M('血焰風暴','每打中一隻 +3 怒',{post:c=>R.addRage(3*c.hitList.length)}),
  M('燃血不屈','期間 HP 不會掉到 1 以下',{post:c=>buff(player,'hpFloor',1,8,'v2floor')}),
  M('焚心之眼','攻擊力 −15%、緩速 15%',{post:eye({at:.15,sl:.15})}),
  M('血焰爆裂','狂怒中 +30%',{pre:c=>{if(R.raging())c.add(.3);}}),
  M('浴火','回復量改成 25%',{post:c=>{for(const x of team())healTo(x,mhp(x)*.10);}}),
  M('血焰龍旗','旗下隊友火屬性傷害 +15%',{post:c=>win('dflagFire',15,{v:.15,e:'fire'})})],
 '龍語法師':[
  M('龍吟彈','+2 淺剝落',{post:c=>R.addWeakL(c.t,2)}),
  M('龍語結界','主目標每層淺剝落讓護盾 +1%',{post:shieldPerWeak(.01)}),
  M('回響','你的下一招法術再放一次（50%）',{post:c=>win('echoNext',30,{v:.5})}),
  M('龍語爆裂','每隻 +1 淺剝落',{post:eachHit(t=>R.addWeakL(t,1))}),
  M('龍鱗法衣','期間全隊魔防 +30',{post:c=>{for(const x of team())buff(x,'mr',30,8,'v2mr');}}),
  M('龍吟之眼','攻速 −15%',{post:eye({as:.15})}),
  M('龍吟終章','每層淺剝落 +8%（最多 +24%），打完清空',{pre:c=>c.add(Math.min(.24,.08*R.weakL(c.t))),post:c=>R.clearWeakL(c.t)}),
  M('龍語不朽','無敵期間每招法術回響一次（30%）',{post:c=>win('echoAll',2,{v:.3})}),
  M('龍吟龍旗','旗下隊友對有淺剝落的目標魔法傷害 +10%',{post:c=>win('dflagWeakMagic',15,{v:.10})})],
 '幻夢編織者':[
  M('幻夢彈','替身同時施放一次（30%）',{post:echo(.3)}),
  M('夢紗','護盾期間施法不會被打斷',{post:shieldWin('noBreak')}),
  M('夢魘','主目標睡 3 秒（頭目改成緩速 30%）',{post:c=>hard(c.t,'sleep',3)}),
  M('幻夢潮','替身各補一次（30%）',{post:echo(.3,nDec)}),
  M('夢境守護','期間敵人的攻擊 20% 打到替身',{post:c=>win('decoyTake',8,{v:.2})}),
  M('迷夢之眼','緩速 15%、攻速 −15%',{post:eye({sl:.15,as:.15})}),
  M('編織終章','每個替身 +15%',{pre:c=>c.add(.15*R.decoys())}),
  M('夢中甦醒','無敵結束時多一個替身',{post:invEnd(()=>R.addDecoy())}),
  M('幻夢龍旗','旗下隊友施法被打斷時不損失 MP',{post:c=>win('noBreakMp',15)})],
 // ───────── 黑暗妖精 ─────────
 '暗誓衛':[
  M('暗誓刺','算背刺；+1 借劍誓',{pre:backHit,post:c=>R.addBoath(1)}),
  M('暗影之盾','護盾期間每迴避一次 +1 借劍誓',{post:shieldWin('dodgeBoath')}),
  M('誓約影刺','借劍誓每層 +10%',{pre:c=>c.add(.10*R.boath())}),
  M('暗誓旋刃','每隻上 1 層毒',{post:eachHit(t=>addPoison(t,1))}),
  M('影衛','期間你替 HP 最低的隊友承受 50% 傷害',{post:c=>win('cover',8,{v:.5,low:1})}),
  M('威影之眼','攻擊力 −15%、緩速 15%',{post:eye({at:.15,sl:.15})}),
  M('暗誓斷罪','算背刺，+25%',{pre:c=>{backHit(c);c.add(.25);}}),
  M('誓影重生','無敵結束後 5 秒迴避 +30',{post:invEnd(()=>buff(player,'dodge',30,5,'v2oathShadow'))}),
  M('暗誓龍旗','旗下隊友受到的爆擊傷害 −20%',{post:c=>win('dflagCritCut',15,{v:.2})})],
 '夜幕密使':[
  M('密令刺殺','對小王旗目標算背刺',{pre:c=>{if(R.isFlag(c.t))backHit(c);}}),
  M('夜幕護送','護送對象拿到的護盾 ×2',{post:c=>{const x=escort();if(x)shieldTo(x,mhp(x)*.15,10);}}),
  M('暗殺令','插小王旗 8 秒，全隊對它爆擊傷害 +15%',{post:c=>{R.plant(c.t,8);debuffMain(c.t,'critVuln',.15,8);}}),
  M('夜幕突襲','打中的都插上 4 秒小王旗',{post:plantHit(4)}),
  M('密使斗篷','期間護送對象受到的傷害再 −50%',{post:c=>{const x=escort();if(x)buff(x,'reduction2',.5,8,'v2escort');}}),
  M('夜幕之眼','攻速 −15%、攻擊力 −15%',{post:eye({as:.15,at:.15})}),
  M('夜幕裁決','對小王旗目標 +40%',{pre:c=>{if(R.isFlag(c.t))c.add(.4);}}),
  M('夜中密約','護送對象另外再回 15% HP',{post:c=>{const x=escort();if(x)healTo(x,mhp(x)*.15);}}),
  M('密使龍旗','旗下隊友的背刺與爆擊傷害 +10%',{post:c=>{teamBuffFlag('critDamage',10);win('dflagBack',15,{v:.10});}})],
 '月影獵刃':[
  M('月影刺','必中而且必定爆擊',{pre:c=>{c.sure=1;c.add(critX());}}),
  M('月光紗','護盾期間迴避 +30',{post:c=>buff(player,'dodge',30,10,'v2cloak')}),
  M('獵刃標記','主目標 8 秒受到的精靈追擊傷害 +50%',{post:c=>win('spiritVuln',8,{t:c.t,v:.5})}),
  M('月影穿空','每隻都有一次精靈追擊（30%）',{post:eachHit((t,c)=>{if(live(t))spiritHit(t,B()*c.scale*.3);})}),
  M('月下疾走','期間迴避 +40，移動時不中斷攻擊',{post:c=>{buff(player,'dodge',40,8,'v2dodge');win('moveAttack',8);}}),
  M('月影天誅','緩速 15%',{post:eye({sl:.15})}),
  M('獵刃暴烈','算背刺，+30%',{pre:c=>{backHit(c);c.add(.3);}}),
  M('月影再臨','無敵結束後 3 秒，你的攻擊都算背刺',{post:invEnd(()=>win('allBack',3))}),
  M('月影龍旗','旗下隊友命中 +20',{post:c=>teamBuffFlag('hit',20)})],
 '秘毒術士':[
  M('秘毒刺','魔法毒；附 3 層毒',{ch:'magic',post:c=>addPoison(c.t,3)}),
  M('毒法屏障','護盾期間魔防 +30',{post:c=>buff(player,'mr',30,10,'v2mr')}),
  M('毒咒','目標每層毒讓它受到的魔法傷害 +3%（8 秒）',{post:c=>debuffMain(c.t,'magicVuln',.03*poison(c.t),8)}),
  M('毒霧法陣','每隻 2 層毒，小元素輪盤 +1 層',{post:c=>{for(const t of c.hitList)addPoison(t,2);R.addWheel(1);}}),
  M('秘法隱身','期間迴避 +30',{post:c=>buff(player,'dodge',30,8,'v2dodge')}),
  M('毒蝕之眼','攻擊力 −15%、緩速 15%',{post:eye({at:.15,sl:.15})}),
  M('秘毒爆發','每隻身上的毒剩下的傷害 ×1.2 一次結算',{post:eachHit(t=>{if(live(t))settlePoison(t,1.2);})}),
  M('毒法不朽','無敵期間施法不耗 MP',{post:c=>win('freeMp',2)}),
  M('秘毒龍旗','旗下隊友對中毒目標的魔法傷害 +10%',{post:c=>win('dflagPoisonMagic',15,{v:.10})})],
 '血爪狂徒':[
  M('血爪撕裂','扣 3% HP，+30%；流血 5 秒，每秒 30%',{pre:c=>{payHp(.03);c.add(.3);},post:c=>pushDot(c.t,B()*.3,5,'bleed')}),
  M('血肉之盾','護盾量改成你已損失 HP 的 30%（至少 15%）',{post:lostTop(.3)}),
  M('嗜血','回這一擊 8% 的 HP',{post:c=>healTo(player,c.res*.08)}),
  M('血爪旋風','每打中一隻 +3 怒',{post:c=>R.addRage(3*c.hitList.length)}),
  M('狂徒之血','期間你受到的傷害 30% 轉成怒',{post:c=>win('hurtRage',8,{v:.3})}),
  M('血吼之眼','攻擊力 −15%、攻速 −15%',{post:eye({at:.15,as:.15})}),
  M('血爪絕殺','狂怒中算背刺，+30%',{pre:c=>{if(R.raging()){backHit(c);c.add(.3);}}}),
  M('血債重生','回復量改成 25%',{post:c=>{for(const x of team())healTo(x,mhp(x)*.10);}}),
  M('血爪龍旗','旗下隊友吸血 +2%',{post:c=>teamBuffFlag('leech2',.02)})],
 '蝕龍獵手':[
  M('蝕龍刺','+2 淺剝落、2 層毒',{post:c=>{R.addWeakL(c.t,2);addPoison(c.t,2);}}),
  M('龍蝕護甲','護盾期間打你的怪 +1 淺剝落',{post:shieldWin('hitBackWeak')}),
  M('毒鱗爆','目標每層毒 +5%、每層淺剝落 +8%',{pre:c=>c.add(.05*poison(c.t)+.08*R.weakL(c.t))}),
  M('蝕龍旋刃','每隻 +1 淺剝落、1 層毒',{post:eachHit(t=>{R.addWeakL(t,1);addPoison(t,1);})}),
  M('蝕鱗','期間迴避 +30',{post:c=>buff(player,'dodge',30,8,'v2dodge')}),
  M('蝕龍之眼','緩速 15%、攻擊力 −15%',{post:eye({sl:.15,at:.15})}),
  M('蝕龍終結','收割淺剝落，同時把毒剩下的傷害一次結算',{pre:c=>{if(R.weakL(c.t)>=3)c.add(.4);},post:c=>{R.clearWeakL(c.t);emit('harvest',{t:c.t});if(live(c.t))settlePoison(c.t);}}),
  M('蝕龍再起','無敵結束時全部敵人上 2 層毒',{post:invEnd(()=>{for(const m of ens())addPoison(m,2);})}),
  M('蝕龍龍旗','旗下隊友對同時中毒又有淺剝落的目標 +12%',{post:c=>win('dflagPoisonWeak',15,{v:.12})})],
 '影鏡殺手':[
  M('影鏡刺','替身同時刺一次（30%），算背刺',{pre:backHit,post:echo(.3)}),
  M('鏡影','護盾期間敵人的攻擊 20% 打到替身',{post:shieldWin('decoyTake',{v:.2})}),
  M('精神補刀','目標 HP 低於 30% 時 +50%',{pre:c=>{if(c.t&&hp(c.t)<mhp(c.t)*.3)c.add(.5);}}),
  M('影鏡亂舞','替身各補一刀（30%）',{post:echo(.3,nDec)}),
  M('鏡中隱身','期間迴避 +40',{post:c=>buff(player,'dodge',40,8,'v2dodge')}),
  M('心魘之眼','攻速 −15%、緩速 15%',{post:eye({as:.15,sl:.15})}),
  M('萬鏡殺','每個替身 +15%',{pre:c=>c.add(.15*R.decoys())}),
  M('影鏡重生','無敵結束時多一個替身',{post:invEnd(()=>R.addDecoy())}),
  M('影鏡龍旗','旗下隊友對 HP 低於 30% 的目標 +15%',{post:c=>win('dflagLow',15,{v:.15})})],
 // ───────── 戰士 ─────────
 '鐵壁破陣者':[
  M('破陣重擊','必定重擊；+1 借劍誓',{pre:c=>c.add(.5),post:c=>R.addBoath(1)}),
  M('鐵壁','你自己拿到的護盾 ×2',{post:c=>selfShield(.15)}),
  M('盾擊','主目標暈 2 秒（頭目改成緩速 30%）',{post:c=>hard(c.t,'stun',2)}),
  M('破陣衝鋒','打中的敵人 8 秒只打你〔次元：前排 2 隻〕',{post:c=>{const l=K.freeMode()?c.hitList:front2();for(const t of l)taunt(t,8);}}),
  M('鐵壁陣','期間你替全隊承受 30% 傷害',{post:c=>win('cover',8,{v:.3})}),
  M('震地之眼','攻速 −15%、攻擊力 −15%',{post:eye({as:.15,at:.15})}),
  M('破陣裁決','借劍誓每層 +10%',{pre:c=>c.add(.10*R.boath())}),
  M('不破之壁','無敵結束時你拿到 20% 護盾',{post:invEnd(()=>shieldTo(player,mhp(player)*.2,10))}),
  M('鐵壁龍旗','旗下隊友受到的重擊傷害 −30%',{post:c=>win('dflagHeavyCut',15,{v:.3})})],
 '戰旗統領':[
  M('統領戰斧','對小王旗目標 +25%',{pre:c=>{if(R.isFlag(c.t))c.add(.25);}}),
  M('戰旗之盾','守衛也拿到護盾',{post:c=>{for(const g of guards())shieldTo(g,mhp(g)*.15,10);}}),
  M('集火號令','插小王旗 8 秒，全隊對它重擊傷害 +20%',{post:c=>{R.plant(c.t,8);win('heavyFlag',8,{t:c.t,v:.2});}}),
  M('號令衝鋒','打中的都插上 4 秒小王旗',{post:plantHit(4)}),
  M('統領之威','期間每有隊友打中小王旗目標，你 +2 怒',{post:c=>win('flagRage',8)}),
  M('號令之眼','攻擊力 −15%',{post:eye({at:.15})}),
  M('統領之怒','狂怒中對小王旗目標 +40%',{pre:c=>{if(R.raging()&&R.isFlag(c.t))c.add(.4);}}),
  M('戰旗不倒','無敵結束時滿怒',{post:invEnd(()=>R.fullRage())}),
  M('統領龍旗','旗下隊友對小王旗目標 +10%',{post:c=>win('dflagFlag',15,{v:.10})})],
 '獸靈鬥士':[
  M('獸靈重擊','寵物同時攻擊一次（100%）',{post:c=>{const x=firstPet();if(x)dmg(c.t,B()*c.scale,c.kind,c.s,x);}}),
  M('獸皮之盾','寵物拿到的護盾 ×2',{post:c=>{for(const x of pets())shieldTo(x,mhp(x)*.15,10);}}),
  M('獸靈之吼','寵物 8 秒傷害 +30%',{post:c=>{for(const x of pets())buff(x,'damage',.3,8,'v2roar');}}),
  M('野性天誅','寵物各補一次（50%）',{post:c=>{for(const x of pets())for(const t of c.hitList)if(live(t))dmg(t,B()*c.scale*.5,c.kind,c.s,x);}}),
  M('野性守護','期間寵物受到的傷害再 −50%',{post:c=>{for(const x of pets())buff(x,'reduction2',.5,8,'v2wild');}}),
  M('野性之眼','緩速 15%、攻速 −15%',{post:eye({sl:.15,as:.15})}),
  M('獸靈之怒','每隻出戰寵物 +10%',{pre:c=>c.add(.10*pets().length)}),
  M('群獸復甦','倒下的寵物立刻站起來',{post:c=>{try{for(const x of (API().pets(player)||[]))if(x&&(x._downed||x.dead||hp(x)<=0)){x._downed=false;x.dead=false;x._dead=false;if(x.curHp!=null)x.curHp=Math.max(1,Math.floor(mhp(x)*.15));else x.hp=Math.max(1,Math.floor(mhp(x)*.15));}}catch(e){}}}),
  M('獸靈龍旗','旗下寵物傷害 +15%',{post:c=>{for(const x of pets())if(inDFlagAt(x))buff(x,'damage',.15,15,'v2petflag');}})],
 '符文戰狂':[
  M('符文龍息','屬性照小元素輪盤的下一格；每 10 怒 +5%（最多 +50%）',{ele:()=>R.nextWheel(),pre:c=>c.add(Math.min(.5,.05*Math.floor(R.rage()/10)))}),
  M('符甲龍鱗','護盾刻上目前的元素，被那一種屬性打到時護盾量 ×2',{post:c=>win('eleShield',10,{e:R.nextWheel(),shield:1})}),
  M('刻印龍涎','小元素輪盤直接 +2 層',{post:c=>R.addWheel(2)}),
  M('符文龍潮','分成火水風地四段各 25%，各吃各的相剋',{split4:1}),
  M('狂符龍翼','期間你每損失 1% HP +1 怒',{post:c=>win('lostRage',8,{per:.01,v:1,acc:0})}),
  M('碎符龍眼','攻速 −15%、攻擊力 −15%；元素輪盤滿層時改成火水風地抗性各 −20',{post:c=>{if(R.wheel()>=3){for(const t of ens())for(const e of ELS)debuffMain(t,'eleRes_'+e,20,8);}else eye({as:.15,at:.15})(c);}}),
  M('符文龍皇','狂怒中施放，立刻觸發一次小元素爆發',{post:c=>{if(R.raging())wheelBurst();}}),
  M('戰魂龍魂','你立刻滿怒',{post:c=>R.fullRage()}),
  M('符戰龍旗','旗在場時，元素輪盤每層讓全隊那一種屬性傷害 +5%',{post:c=>win('dflagWheel',15,{v:.05})})],
 '影爪狂徒':[
  M('影爪重擊','算背刺；爆擊傷害 +30%',{pre:c=>{backHit(c);c.add(.3);}}),
  M('影甲','護盾期間迴避 +30',{post:c=>buff(player,'dodge',30,10,'v2cloak')}),
  M('爪毒','附 3 層毒',{post:c=>addPoison(c.t,3)}),
  M('影爪旋風','每隻上 1 層毒',{post:eachHit(t=>addPoison(t,1))}),
  M('影之狂舞','期間迴避 +40，每迴避一次 +3 怒',{post:c=>{buff(player,'dodge',40,8,'v2dodge');win('dodgeRage',8);}}),
  M('影威之眼','攻擊力 −15%、攻速 −15%',{post:eye({at:.15,as:.15})}),
  M('影爪絕殺','狂怒中算背刺，+30%',{pre:c=>{if(R.raging()){backHit(c);c.add(.3);}}}),
  M('影中再起','無敵結束後 3 秒，你的攻擊都算背刺',{post:invEnd(()=>win('allBack',3))}),
  M('影爪龍旗','旗下隊友迴避 +15',{post:c=>teamBuffFlag('dodge',15)})],
 '龍血破軍':[
  M('破軍斧','+2 淺剝落',{post:c=>R.addWeakL(c.t,2)}),
  M('龍血甲','主目標每層淺剝落讓護盾 +2%',{post:shieldPerWeak(.02)}),
  M('斷鱗重擊','淺剝落滿 3 層時收割，這一擊 +40%',{pre:c=>{if(R.weakL(c.t)>=3){c.add(.4);R.clearWeakL(c.t);emit('harvest',{t:c.t});}}}),
  M('破軍旋斧','每隻 +1 淺剝落',{post:eachHit(t=>R.addWeakL(t,1))}),
  M('龍血不屈','期間 HP 不會掉到 1 以下',{post:c=>buff(player,'hpFloor',1,8,'v2floor')}),
  M('龍嘯之眼','攻擊力 −15%、緩速 15%',{post:eye({at:.15,sl:.15})}),
  M('破軍收割','每層淺剝落 +8%，打完清空，每清掉一層 +10 怒',{pre:c=>{c.w=R.weakL(c.t);c.add(.08*c.w);},post:c=>{R.clearWeakL(c.t);R.addRage(10*N(c.w));}}),
  M('龍血重生','回復量改成 25%',{post:c=>{for(const x of team())healTo(x,mhp(x)*.10);}}),
  M('破軍龍旗','旗下隊友重擊傷害 +15%',{post:c=>win('dflagHeavy',15,{v:.15})})],
 '幻甲巨人':[
  M('幻甲重擊','替身同時砍一次（30%）',{post:echo(.3)}),
  M('幻甲','護盾期間你受到的法術傷害 −30%',{post:shieldWin('selfMagicCut',{v:.3})}),
  M('碎幻','拔掉主目標身上 1 個增益',{post:c=>dispel(c.t)}),
  M('巨人踐踏','替身各補一次（30%）',{post:echo(.3,nDec)}),
  M('幻甲之壁','期間全隊受到的法術傷害再 −20%',{post:c=>win('magicCut2',8,{v:.2,team:1})}),
  M('巨影之眼','攻速 −15%、緩速 15%',{post:eye({as:.15,sl:.15})}),
  M('幻甲巨擊','每個替身 +15%',{pre:c=>c.add(.15*R.decoys())}),
  M('幻甲重生','無敵結束時多一個替身',{post:invEnd(()=>R.addDecoy())}),
  M('幻甲龍旗','旗下隊友被法術控制的時間 −30%',{post:c=>teamBuffFlag('control',.3)})],
 // ───────── 龍騎士 ─────────
 '龍盾守望':[
  M('龍盾鏈擊','+2 剝落、+1 借劍誓',{post:c=>{R.addWeakB(c.t,2);R.addBoath(1);}}),
  M('龍鱗盾','你自己拿到的護盾 ×2',{post:c=>selfShield(.15)}),
  M('盾鏈束縛','主目標定身 3 秒（頭目改成緩速 30%）',{post:c=>hard(c.t,'bind',3)}),
  M('龍盾橫掃','每隻 +1 剝落',{post:eachHit(t=>R.addWeakB(t,1))}),
  M('守望之誓','期間逆鱗反彈的量 +50%',{post:c=>win('reflectUp',8,{v:.5})}),
  M('盾威之眼','攻擊力 −15%、攻速 −15%',{post:eye({at:.15,as:.15})}),
  M('龍盾收割','借劍誓每層 +10%',{pre:c=>c.add(.10*R.boath())}),
  M('守望不倒','無敵結束時你拿到 20% 護盾',{post:invEnd(()=>shieldTo(player,mhp(player)*.2,10))}),
  M('龍盾龍旗','旗下隊友 AC −10、傷害減免 +5',{post:c=>{teamBuffFlag('ac',-10);teamBuffFlag('dr',5);}})],
 '龍庭旗手':[
  M('旗手鏈擊','對小王旗目標 +2 剝落',{post:c=>{if(R.isFlag(c.t))R.addWeakB(c.t,2);}}),
  M('龍庭之盾','守衛也拿到護盾',{post:c=>{for(const g of guards())shieldTo(g,mhp(g)*.15,10);}}),
  M('龍庭號令','插小王旗 8 秒，全隊對它 +15%',{post:c=>{R.plant(c.t,8);K.addVuln(c.t,'v2prey',.15,8);}}),
  M('龍旗橫掃','打中的都插上 4 秒小王旗',{post:plantHit(4)}),
  M('龍庭守護','期間守衛受到的傷害再 −50%',{post:c=>{for(const g of guards())buff(g,'reduction2',.5,8,'v2guard');}}),
  M('旗威之眼','緩速 15%、攻擊力 −15%',{post:eye({sl:.15,at:.15})}),
  M('龍庭收割','對小王旗目標收割，+40%',{pre:c=>{if(R.isFlag(c.t)){c.add(.4);R.clearWeakB(c.t);emit('harvest',{t:c.t});}}}),
  M('龍庭再起','無敵結束時插一面 5 秒王旗',{post:invEnd(()=>{const t=mainT();if(t)R.plant(t,5);for(const m of ens())K.addVuln(m,'v2flag5',.15,5);})}),
  M('龍庭龍旗','旗下隊友對有剝落的目標 +10%',{post:c=>win('dflagWeak',15,{v:.10})})],
 '翡翠龍使':[
  M('翡翠鏈','精靈同時打一次（50%）',{post:c=>spiritHit(c.t,B()*c.scale*.5)}),
  M('翡翠之盾','護盾期間火水風地抗性各 +30',{post:c=>resBuff(30,10,false)}),
  M('碧龍印記','主目標 8 秒受到的精靈傷害 +50%',{post:c=>win('spiritVuln',8,{t:c.t,v:.5})}),
  M('碧龍滅界','精靈各補一次（30%）',{post:eachHit((t,c)=>{if(live(t))spiritHit(t,B()*c.scale*.3);})}),
  M('翡翠庇護','期間全隊受到的屬性傷害再 −30%',{post:c=>win('eleCut',8,{v:.3,team:1})}),
  M('碧龍之眼','緩速 15%、攻速 −15%',{post:eye({sl:.15,as:.15})}),
  M('翡翠收割','精靈在場時 +20%',{pre:c=>{if(R.spirit())c.add(.2);}}),
  M('翡翠復甦','精靈也回滿 HP',{post:c=>{for(const x of comps())if(x.skId&&/elf/.test(x.skId))healTo(x,mhp(x));}}),
  M('翡翠龍旗','旗下隊友風屬性傷害 +15%',{post:c=>win('dflagFire',15,{v:.15,e:'wind'})})],
 '古語龍巫':[
  M('古語鏈咒','魔法；屬性照小元素輪盤的下一格',{ch:'magic',ele:()=>R.nextWheel()}),
  M('古語結界','護盾期間魔防 +30',{post:c=>buff(player,'mr',30,10,'v2mr')}),
  M('咒鏈','目標每層剝落讓它受到的魔法傷害 +4%（8 秒）',{post:c=>debuffMain(c.t,'magicVuln',.04*R.weakB(c.t),8)}),
  M('古語風暴','小元素輪盤 +2 層',{post:c=>R.addWheel(2)}),
  M('龍巫守護','期間全隊受到的屬性傷害再 −20%',{post:c=>win('eleCut',8,{v:.2,team:1})}),
  M('古咒之眼','攻擊力 −15%、攻速 −15%',{post:eye({at:.15,as:.15})}),
  M('古語收割','每層剝落 +8%，打完清空，清掉的層數換成小元素輪盤層',{pre:c=>{c.w=R.weakB(c.t);c.add(.08*c.w);},post:c=>{R.clearWeakB(c.t);R.addWheel(Math.min(4,N(c.w)));}}),
  M('龍巫回流','全隊另外回 15% MP',{post:c=>{for(const x of team())mpTo(x,.15);}}),
  M('古語龍旗','旗下隊友魔法傷害 +10%',{post:c=>teamBuffFlag('damage',.10,{filter:'magic'})})],
 '暗鱗獵殺者':[
  M('暗鱗鏈刺','算背刺；+1 剝落',{pre:backHit,post:c=>R.addWeakB(c.t,1)}),
  M('暗鱗甲','護盾期間迴避 +30',{post:c=>buff(player,'dodge',30,10,'v2cloak')}),
  M('鱗毒','目標每層剝落附 1 層毒',{post:c=>addPoison(c.t,R.weakB(c.t))}),
  M('暗鱗旋鏈','每隻 +1 剝落、1 層毒',{post:eachHit(t=>{R.addWeakB(t,1);addPoison(t,1);})}),
  M('鱗影','期間迴避 +40',{post:c=>buff(player,'dodge',40,8,'v2dodge')}),
  M('暗鱗之眼','緩速 15%、攻擊力 −15%',{post:eye({sl:.15,at:.15})}),
  M('暗鱗收割','收割，同時把毒剩下的傷害一次結算',{pre:c=>{if(R.weakB(c.t)>0){c.add(.6);R.clearWeakB(c.t);emit('harvest',{t:c.t});}},post:c=>{if(live(c.t))settlePoison(c.t);}}),
  M('暗鱗再起','無敵結束後 3 秒，你的攻擊都算背刺',{post:invEnd(()=>win('allBack',3))}),
  M('暗鱗龍旗','旗下隊友迴避 +10、上的毒每秒傷害 +10%',{post:c=>{teamBuffFlag('dodge',10);win('dflagPoison',15,{v:.1});}})],
 '龍血狂戰':[
  M('赤鱗鏈斬','扣 3% HP；+2 剝落',{pre:c=>payHp(.03),post:c=>R.addWeakB(c.t,2)}),
  M('血鱗甲','護盾量改成你已損失 HP 的 30%（至少 15%）',{post:lostTop(.3)}),
  M('血祭鏈','主目標剝落直接 +3',{post:c=>R.addWeakB(c.t,3)}),
  M('赤鱗橫掃','每打中一隻 +3 怒',{post:c=>R.addRage(3*c.hitList.length)}),
  M('龍血不倒','期間 HP 不會掉到 1 以下',{post:c=>buff(player,'hpFloor',1,8,'v2floor')}),
  M('赤鱗之眼','攻速 −15%',{post:eye({as:.15})}),
  M('龍血收割','狂怒中收割 +30%',{pre:c=>{if(R.raging()&&R.weakB(c.t)>0){c.add(.3+.6);R.clearWeakB(c.t);emit('harvest',{t:c.t});}}}),
  M('赤鱗重生','回復量改成 25%',{post:c=>{for(const x of team())healTo(x,mhp(x)*.10);}}),
  M('赤鱗龍旗','旗下隊友吸血 +2%',{post:c=>teamBuffFlag('leech2',.02)})],
 '夢鱗行者':[
  M('夢鱗鏈','替身同時打一次（30%）',{post:echo(.3)}),
  M('夢鱗幻盾','護盾期間敵人的攻擊 20% 打到替身',{post:shieldWin('decoyTake',{v:.2})}),
  M('夢魘鏈','主目標睡 3 秒（頭目改成緩速 30%）',{post:c=>hard(c.t,'sleep',3)}),
  M('夢鱗潮','替身各補一次（30%）',{post:echo(.3,nDec)}),
  M('夢中鱗甲','期間你受到的法術傷害 −30%',{post:c=>win('selfMagicCut',8,{v:.3})}),
  M('夢鱗之眼','緩速 15%、攻速 −15%',{post:eye({sl:.15,as:.15})}),
  M('夢鱗收割','每個替身 +15%',{pre:c=>c.add(.15*R.decoys())}),
  M('夢鱗重生','無敵結束時多一個替身',{post:invEnd(()=>R.addDecoy())}),
  M('夢鱗龍旗','旗下隊友被控制的時間 −30%',{post:c=>teamBuffFlag('control',.3)})],
 // ───────── 幻術士 ─────────
 '鏡盾騎士':[
  M('鏡盾擊','分身同時打一次（30%）；+1 借劍誓',{post:c=>{echo(.3)(c);R.addBoath(1);}}),
  M('鏡盾','你自己拿到的護盾 ×2',{post:c=>selfShield(.15)}),
  M('鏡反','下一次打你的法術整個反射回去',{post:c=>win('reflectOnce',30)}),
  M('鏡盾衝擊','分身各補一次（30%）',{post:echo(.3,nClone)}),
  M('鏡盾陣','期間每個分身替隊友擋 1 次攻擊',{post:c=>win('cloneCover',8,{n:R.clones()})}),
  M('鏡威之眼','攻擊力 −15%、緩速 15%',{post:eye({at:.15,sl:.15})}),
  M('鏡盾裁決','借劍誓每層 +10%',{pre:c=>c.add(.10*R.boath())}),
  M('鏡盾不碎','無敵結束時多一個分身',{post:invEnd(()=>R.addClone())}),
  M('鏡盾龍旗','旗下隊友魔防 +30',{post:c=>teamBuffFlag('mr',30)})],
 '幻廷指揮者':[
  M('幻廷令','對小王旗目標 +25%',{pre:c=>{if(R.isFlag(c.t))c.add(.25);}}),
  M('幻廷之盾','守衛也拿到護盾',{post:c=>{for(const g of guards())shieldTo(g,mhp(g)*.15,10);}}),
  M('幻影標記','插小王旗 8 秒，分身打它 +50%',{post:c=>{R.plant(c.t,8);win('cloneVuln',8,{t:c.t,v:.5});}}),
  M('幻廷亂陣','打中的都插上 4 秒小王旗',{post:plantHit(4)}),
  M('指揮幻陣','期間敵人的攻擊 20% 打到分身',{post:c=>win('decoyTake',8,{v:.2})}),
  M('幻威之眼','攻速 −15%、攻擊力 −15%',{post:eye({as:.15,at:.15})}),
  M('幻廷審判','對小王旗目標 +40%',{pre:c=>{if(R.isFlag(c.t))c.add(.4);}}),
  M('幻廷重生','無敵結束時多一個分身',{post:invEnd(()=>R.addClone())}),
  M('幻廷龍旗','旗下隊友對小王旗目標 +10%',{post:c=>win('dflagFlag',15,{v:.10})})],
 '森夢使':[
  M('森夢一擊','精靈同時打一次（50%）',{post:c=>spiritHit(c.t,B()*c.scale*.5)}),
  M('森夢紗','護盾期間火水風地抗性各 +30',{post:c=>resBuff(30,10,false)}),
  M('林靈入夢','主目標睡 3 秒（頭目改成緩速 30%）',{post:c=>hard(c.t,'sleep',3)}),
  M('林靈崩解','精靈各補一次（30%）',{post:eachHit((t,c)=>{if(live(t))spiritHit(t,B()*c.scale*.3);})}),
  M('森夢庇護','期間全隊受到的屬性傷害再 −30%',{post:c=>win('eleCut',8,{v:.3,team:1})}),
  M('林靈之眼','緩速 15%、攻速 −15%',{post:eye({sl:.15,as:.15})}),
  M('森夢終章','精靈在場時 +20%',{pre:c=>{if(R.spirit())c.add(.2);}}),
  M('森夢復甦','精靈也回滿 HP',{post:c=>{for(const x of comps())if(x.skId&&/elf/.test(x.skId))healTo(x,mhp(x));}}),
  M('森夢龍旗','旗下隊友地屬性傷害 +15%',{post:c=>win('dflagFire',15,{v:.15,e:'earth'})})],
 '秘夢賢者':[
  M('秘夢彈','屬性照小元素輪盤的下一格',{ele:()=>R.nextWheel()}),
  M('秘夢結界','護盾期間魔防 +30',{post:c=>buff(player,'mr',30,10,'v2mr')}),
  M('心智灼燒','主目標 8 秒施法間隔 +30%',{post:c=>status(c.t,'attackSlow',8,.3)}),
  M('秘夢潮','小元素輪盤 +2 層',{post:c=>R.addWheel(2)}),
  M('秘夢庇護','期間全隊受到的屬性傷害再 −20%',{post:c=>win('eleCut',8,{v:.2,team:1})}),
  M('秘咒之眼','攻擊力 −15%、緩速 15%',{post:eye({at:.15,sl:.15})}),
  M('秘夢終章','小元素輪盤每層 +10%',{pre:c=>c.add(.10*R.wheel())}),
  M('秘夢回流','全隊另外回 15% MP',{post:c=>{for(const x of team())mpTo(x,.15);}}),
  M('秘夢龍旗','旗下隊友屬性傷害 +8%',{post:c=>win('dflagEle',15,{v:.08})})],
 '夜夢刺客':[
  M('夜夢刺','算背刺；附 3 層毒',{pre:backHit,post:c=>addPoison(c.t,3)}),
  M('夜紗','護盾期間迴避 +30',{post:c=>buff(player,'dodge',30,10,'v2cloak')}),
  M('噩夢之毒','目標每層毒 +8%',{pre:c=>c.add(.08*poison(c.t))}),
  M('夜夢亂舞','每隻 2 層毒',{post:eachHit(t=>addPoison(t,2))}),
  M('夢中隱身','期間迴避 +40',{post:c=>buff(player,'dodge',40,8,'v2dodge')}),
  M('夜魘之眼','攻速 −15%、攻擊力 −15%',{post:eye({as:.15,at:.15})}),
  M('夜夢絕殺','算背刺，+25%',{pre:c=>{backHit(c);c.add(.25);}}),
  M('夜夢重生','無敵結束時多一個分身',{post:invEnd(()=>R.addClone())}),
  M('夜夢龍旗','旗下隊友打中毒的目標 +10%',{post:c=>win('dflagPoisoned',15,{v:.10})})],
 '血鏡鬥士':[
  M('血鏡擊','扣 3% HP，+30%；分身同時打一次（30%）',{pre:c=>{payHp(.03);c.add(.3);},post:echo(.3)}),
  M('血鏡','護盾量改成你已損失 HP 的 30%（至少 15%）',{post:lostTop(.3)}),
  M('血幻','分身破掉時對周圍造成你 5% 最大 HP 的傷害〔次元：場上另外 2 隻〕',{post:c=>win('cloneBomb',30)}),
  M('血幻旋風','每打中一隻 +3 怒',{post:c=>R.addRage(3*c.hitList.length)}),
  M('血鏡不屈','期間 HP 不會掉到 1 以下',{post:c=>buff(player,'hpFloor',1,8,'v2floor')}),
  M('血幻之眼','攻擊力 −15%',{post:eye({at:.15})}),
  M('血鏡怒擊','狂怒中 +30%',{pre:c=>{if(R.raging())c.add(.3);}}),
  M('血鏡重生','回復量改成 25%',{post:c=>{for(const x of team())healTo(x,mhp(x)*.10);}}),
  M('血幻龍旗','旗下隊友吸血 +2%',{post:c=>teamBuffFlag('leech2',.02)})],
 '龍夢塑形師':[
  M('龍夢吐息','+2 淺剝落',{post:c=>R.addWeakL(c.t,2)}),
  M('龍夢鱗','主目標每層淺剝落讓護盾 +1%',{post:shieldPerWeak(.01)}),
  M('夢龍印','淺剝落滿 3 層時收割，這一擊 +40%',{pre:c=>{if(R.weakL(c.t)>=3){c.add(.4);R.clearWeakL(c.t);emit('harvest',{t:c.t});}}}),
  M('夢龍潮','每隻 +1 淺剝落',{post:eachHit(t=>R.addWeakL(t,1))}),
  M('夢龍鱗甲','期間你受到的法術傷害 −30%',{post:c=>win('selfMagicCut',8,{v:.3})}),
  M('夢龍之眼','緩速 15%、攻擊力 −15%',{post:eye({sl:.15,at:.15})}),
  M('龍夢終焉','每層淺剝落 +8%（最多 +24%），打完清空',{pre:c=>c.add(Math.min(.24,.08*R.weakL(c.t))),post:c=>R.clearWeakL(c.t)}),
  M('龍夢重生','無敵結束時多一個分身',{post:invEnd(()=>R.addClone())}),
  M('龍夢龍旗','旗下隊友對有淺剝落的目標 +10%',{post:c=>win('dflagWeak',15,{v:.10})})],
 };
 // ---------- 招式用到的小工具 ----------
 function critX(){const d=player.d||{};return Math.min(2,.5+Math.max(N(d.meleeCritDmg),N(d.rangedCritDmg),N(d.magicCritDmg))/100);}
 function escort(){const l=team().filter(x=>x!==player&&x.cls).sort((a,b)=>hp(a)/mhp(a)-hp(b)/mhp(b));return l[0]||player;}
 function resBuff(v,sec,all){for(const x of all?team():[player])buff(x,'resist',v,sec,'v2res');}
 function buffX(x,key,val,sec,src,extra){try{const st=CC.state(x);st.buffs['v2:'+(src||key)+':'+key]=Object.assign({key,value:val,until:now()+sec},extra||{});}catch(e){}}
 function teamBuffFlag(key,val,opt){opt=opt||{};for(const x of team())if(inDFlag(x))buffX(x,key,val,15,'v2flag:'+key+(opt.filter||''),opt.filter?{filter:opt.filter}:null);try{W.AFK_RELIC_RUNTIME.recalc(player);}catch(e){}}
 const inDFlagAt=x=>inDFlag(x);
 function debuffMain(t,key,val,sec,real){if(!live(t))return;try{const m=CC.mobState(t),src='v2:'+key,old=m.debuffs[src];const VIR=!real;if(old&&!VIR)t[old.key]-=old.value;m.debuffs[src]={key,value:val,until:now()+sec};if(!VIR)t[key]=N(t[key])+val;}catch(e){}}
 function pushDot(t,perSec,sec,ele){if(!live(t))return;try{const a=CC.state(player);a.dots=a.dots||[];a.dots.push({target:t,skill:{id:'class-v2-dot',name:ele==='bleed'?'流血':'燃燒',plan:{channel:'magic'}},poison:false,damage:perSec,until:now()+sec,next:now()+1});}catch(e){}}
 function spiritHit(t,amount,ele){if(!live(t)||!(amount>0))return 0;let m=1;const w=wv('spiritVuln');if(w&&w.t===t)m+=w.v;if(V.auraSpirit)m+=V.auraSpirit;V.spiritSeen.add(t);const n=dmg(t,amount*m,'magic',{id:'class-v2-spirit',name:'精靈',plan:{channel:'magic'}});emit('spiritHit',{t,ele});return n;}
 function spiritArrow(t){if(!live(t))return;const l=[t].concat(K.freeMode()?nearOf(t,2):K.rows(t));for(const m of l)dmg(m,B(),'ranged',{id:'class-v2-arrow',name:'精靈箭',plan:{channel:'ranged'}});emit('spiritArrow',{t});}
 function guardHit(g,t){if(!live(t)||!live(g))return;dmg(t,B()*.3,'melee',{id:'class-v2-guard',name:'守衛',plan:{channel:'melee'}},g);emit('guardHit',{g,t});}
 // ============================================================================
 // 三、把設計稿寫進招式資料（名字、說明、效果）
 // ============================================================================
 const FAM=['a','d','s'];
 function rewriteDragons(){let n=0;
  for(const t of D.trees){if(!t.requiresFusionTransfer)continue;const L=SCH[t.name];if(!L)continue;
   for(const s of t.skills){if(s.type!=='龍魔法')continue;const slot=s.stage+FAM[N(s.dragonFamily)],i=SLOTS.indexOf(slot),m=L[i];if(!m)continue;
    const ch=m.ch||t.channel||'melee',hasSlow=/緩速/.test(m.d);
    const desc=(slot==='2s'?'全部敵人 8 秒：'+m.d:SLOT_TXT[slot]+'；'+m.d)+(slot==='2s'&&hasSlow?'（緩速對頭目減半）':'')+'。冷卻 '+SLOT_CD[slot]+' 秒；所有龍語絕技另共用 5 秒施法間隔。';
    const ops=m.ops?m.ops(ch):baseOps(slot,ch);
    const plan={mp:.08,hp:0,cd:SLOT_CD[slot],duration:SLOT_DUR[slot],channel:ch,ops,castTime:0,v3ult:true,dragonFamily:s.dragonFamily,v2:{school:t.name,i,slot}};
    const patch={name:t.name+'・'+m.n,shortName:m.n,description:desc,plan};
    Object.assign(s,patch);const e=C.skills.get(s.id);if(e)Object.assign(e,patch);n++;}}
  return n;}
 // ============================================================================
 // 四、施放：前置加成→原本的施放→施放後效果
 // ============================================================================
 const ND='v2:nextDamage';
 function ctxOf(s,t){const slot=s.plan.v2.slot,o=s.plan.ops.find(x=>x.kind==='hit')||{};const all=!!o.all;
  const c={s,t,slot,kind:s.plan.channel,all,scale:N(o.scale)*(o.hits||1)||0,bossMult:N(o.bossMult)||1,bonus:0,res:0,hitList:all?ens().slice():[t].filter(Boolean)};c.add=x=>{c.bonus+=N(x);};return c;}
 const oCast=CC.cast;
 CC.cast=function(id,target,selected,p){
  const pp=p||player,s=C.skills.get(id);
  if(!on()||pp!==player||!s||!s.plan)return oCast.apply(this,arguments);
  sync();
  if(s.type==='大絕')return ultCast.call(this,arguments,s,target);
  if(s.type==='法術')return spellCast.call(this,arguments,s,target);
  if(s.type!=='龍魔法'||!s.plan.v2)return oCast.apply(this,arguments);
  let t=target;try{if(!t)t=W.GiranCombat&&W.GiranCombat.inWorld()?(typeof getTarget==='function'?getTarget():mainT()):ens()[0];}catch(e){t=mainT();}
  let why='';try{why=CC.reason(pp,s,t);}catch(e){}
  if(why)return oCast.apply(this,arguments);
  const L=SCH[s.plan.v2.school],m=L&&L[s.plan.v2.i];if(!m)return oCast.apply(this,arguments);
  const c=ctxOf(s,t);let saved=null,r;
  try{if(m.pre)m.pre(c);}catch(e){ERR(e);}
  // 這一次施放臨時改效果（屬性、拆四段、隨機屬性、必中）
  try{const ops=s.plan.ops;let tmp=null;
   if(m.ele){c.el=m.ele();tmp=ops.map(o=>o.kind==='hit'?Object.assign({},o,{element:c.el}):o);}
   if(m.split4){tmp=[];for(const o of ops){if(o.kind==='hit')for(const e of ELS)tmp.push(Object.assign({},o,{scale:o.scale*.25,element:e,channel:'magic'}));else tmp.push(o);}}
   if(m.rndEle){c.rnd=ops.find(o=>o.kind==='hit'&&o.all);tmp=ops.filter(o=>o!==c.rnd);}
   if(tmp){saved=ops;s.plan.ops=tmp;}}catch(e){ERR(e);}
  if(c.sure)buffX(player,'nextHit',999,2,'v2sure');
  if(c.bonus)buffX(player,'nextDamage',c.bonus,2,'v2nd',{charges:1});
  if(inWin('freeMp'))c.mp0=N(player.mp);
  try{r=oCast.apply(this,arguments);}finally{if(saved)s.plan.ops=saved;try{delete CC.state(player).buffs['v2:v2nd:nextDamage'];delete CC.state(player).buffs['v2:v2sure:nextHit'];}catch(e){}}
  if(r&&r.ok&&c.rnd){const o=c.rnd;for(const e of c.hitList)if(live(e))try{r.actual=N(r.actual)+N(CC.damage(player,e,B()*o.scale*(isBoss(e)?N(o.bossMult)||1:1)*(1+c.bonus),s,{kind:o.channel||s.plan.channel,element:ELS[Math.floor(Math.random()*4)]}));}catch(x){}}
  if(r&&r.ok){c.res=N(r.actual);if(c.mp0!=null)player.mp=Math.max(N(player.mp),c.mp0);
   if(c.slot==='3s'){V.dflag={until:now()+15,at:K.freeMode()?K.pt(player):null,sid:s.id};}
   try{if(m.post)m.post(c);}catch(e){ERR(e);}
   emit('dragonCast',{s,c});}
  return r;};
 // ---------- 法術（融合派的一般流派技能）：免費再放、回響、無敵期間不耗 MP ----------
 let echoing=0;
 function recastChance(){let ch=0;const w=V.dflag;if(w&&w.until>now()&&inDFlag(player))ch=Math.max(ch,.3);ch=Math.max(ch,N(V.auraRecast));try{ch=Math.max(ch,CC.value(player,'v2recast'));}catch(e){}return ch;}
 function spellCast(args,s,target){
  const free=inWin('freeMp'),mp0=N(player.mp);const r=oCast.apply(this,args);
  if(r&&r.ok&&!echoing){if(free)player.mp=Math.max(N(player.mp),mp0);
   const t=target||mainT();
   try{echoing=1;
    if(inWin('echoNext')){const w=V.win.echoNext;w.until=0;buffX(player,'nextDamage',-(1-w.v),2,'v2echo',{charges:1});CC.perform(player,s,t);}
    if(inWin('echoAll')){buffX(player,'nextDamage',-(1-V.win.echoAll.v),2,'v2echo',{charges:1});CC.perform(player,s,t);}
    if(Math.random()<recastChance()){CC.perform(player,s,t);}
   }catch(e){ERR(e);}finally{echoing=0;try{delete CC.state(player).buffs['v2:v2echo:nextDamage'];}catch(e){}}}
  return r;}
 // 一般技能（遊戲原本的魔法）：龍旗、光環的免費再放
 {const oCS=W.castSkill;if(typeof oCS==='function'){W.castSkill=function(id){const r=oCS.apply(this,arguments);
   try{if(r&&on()&&!echoing&&!C.skills.has(id)){let free=false;try{free=(0,eval)('_echoFree');}catch(e){}
    if(!free){const echoN=inWin('echoNext'),echoA=inWin('echoAll'),roll=Math.random()<recastChance();if(echoN)V.win.echoNext.until=0;
     if(echoN||echoA||roll){echoing=1;try{(0,eval)('_echoFree=true');W.castSkill(id);}catch(e){}finally{try{(0,eval)('_echoFree=false');}catch(e){}echoing=0;}}}}}catch(e){ERR(e);}
   return r;};try{(0,eval)('castSkill = window.castSkill');}catch(e){}}}
 // ============================================================================
 // 五、光環
 // ============================================================================
 // 雙核共振（融合派）觸發後 4 秒，光環的數字 ×1.5
 const AM=()=>{const t=tree();let m=t&&t.requiresFusionTransfer&&now()-N(S.comboAt)<=4?1.5:1;try{if(W.__afkShrReso)m*=W.__afkShrReso.auraMul();}catch(e){}return m;};
 const ally=x=>!!x&&x!==player&&K.isTeam(x);
 const ELN={fire:'火',water:'水',wind:'風',earth:'地'};
 const SUF='包含自己、隊友與寵物、召喚物、守衛；同名取最高；不能再被分享。';
 // a：光環效果。out(c,m)＝隊伍打出去的傷害倍率（回傳加成）；inc(c,m)＝隊伍受到的傷害倍率（回傳減免）；on：事件
 const AUR={
  // ── 騎士本職 ──
  'b0:0':{n:'劍印共鳴',d:'你每次誓約斬附上的屬性，全隊 5 秒內該屬性傷害 +12%',on:{oath:(c,m)=>{const e=ELS[(N(P.seq)+3)%4];win('eleUp',5,{e,v:.12*m});}}},
  'b0:1':{n:'元素回誓',d:'隊友打出火、水、風、地任一屬性傷害時，你 8% 機率 +1 劍誓（每 2 秒最多 1 次）',on:{hit:(c,m)=>{if(ally(c.actor)&&ELS.includes(c.element)&&now()-N(V.cnt.eo)>=2&&Math.random()<.08*m){V.cnt.eo=now();R.addOath(1);}}}},
  'b1:0':{n:'同盾',d:'你每層劍誓讓全隊受傷 −2%（5 層 −10%）',inc:(c,m)=>.02*R.oath()*m},
  'b1:1':{n:'代受',d:'隊友被打時你 +1 劍誓（每秒最多 1）；你舉盾的 3 秒內隊友受傷再 −10%',on:{hurt:(c,m)=>{if(ally(c.actor)&&now()-N(V.cnt.dt)>=1){V.cnt.dt=now();P.stack=Math.min(5,N(P.stack)+1);}}},inc:(c,m)=>ally(c.actor)&&now()<N(P.shieldUntil)?.10*m:0},
  'b2:0':{n:'聖痕',d:'誓約斬命中後 5 秒，全隊受到的治療 +15%',on:{oath:(c,m)=>{for(const x of team())buffX(x,'healingIn',.15*m,5,'v2holy');}}},
  'b2:1':{n:'禱聲',d:'隊友單次被治療超過最大 HP 10% 時，你下一次誓約斬 +15%（可累積 3 次）',on:{heal:(c,m)=>{const x=c.recipient||c.actor;if(ally(x)&&N(c.actualHeal)>mhp(x)*.1)V.cnt.pray=Math.min(3,N(V.cnt.pray)+1);},oathPre:(c,m)=>{if(V.cnt.pray>0){c.damage*=1+.15*V.cnt.pray*m;V.cnt.pray=0;}}}},
  'b3:0':{n:'血誓',d:'你 HP 每少 10%，全隊傷害 +1.5%（最多 +9%）；維持只扣你自己的 HP',out:(c,m)=>Math.min(.09,.015*Math.floor((1-hp(player)/mhp(player))*10))*m},
  'b3:1':{n:'血償',d:'隊友打倒怪時你回 2% HP',on:{kill:(c,m)=>{if(ally(c.actor))healTo(player,mhp(player)*.02*m);}}},
  // ── 王族本職 ──
  'b4:0':{n:'集火號令',d:'被征服之旗標記的目標，全隊對它的爆擊傷害 +20%',tick:m=>{if(live(P.mark))debuffMain(P.mark,'critVuln',.2*m,1);}},
  'b4:1':{n:'戰功',d:'隊友打倒被標記的目標時，下一面王旗提早 3 秒',on:{kill:(c,m)=>{if(ally(c.actor)&&c.target===P.mark)P.flagCut=N(P.flagCut)+3;}}},
  'b5:0':{n:'牆後',d:'王旗在場時全隊受傷 −8%，寵物與城堡護衛 −15%',inc:(c,m)=>R.flagOn()?(c.actor&&!c.actor.cls?.15:.08)*m:0},
  'b5:1':{n:'殉守',d:'寵物或護衛倒下時，全隊得到 8% 最大 HP 的護盾（10 秒一次）',on:{compDown:(c,m)=>{if(now()-N(V.cnt.ms)<10)return;V.cnt.ms=now();for(const x of team())shieldTo(x,mhp(x)*.08*m,10);}}},
  'b6:0':{n:'光輝餘暉',d:'插旗治療溢出的量，30% 變成隊友的護盾',on:{heal:(c,m)=>{const x=c.recipient||c.actor;if(R.flagOn()&&N(c.overheal)>0&&x!==player)shieldTo(x,N(c.overheal)*.3*m,10);}}},
  'b6:1':{n:'眾望',d:'隊友每被治療一次，下一面王旗的治療 +1%（最多 +10%）',on:{heal:(c,m)=>{const x=c.recipient||c.actor;if(ally(x))V.cnt.fav=Math.min(10,N(V.cnt.fav)+1);},order:(c,m)=>{if(V.cnt.fav>0){for(const x of team())if(K.inFlag(x))healTo(x,mhp(x)*.01*V.cnt.fav*m);V.cnt.fav=0;}}}},
  'b7:0':{n:'血宴',d:'血旗期間全隊吸血再 +2%',tick:m=>{if(R.flagOn())for(const x of team())buffX(x,'leech2',.02*m,1.2,'v2feast');}},
  'b7:1':{n:'貢血',d:'隊友吸到的 HP 另外有 10% 補給你（不會讓隊友少吸）',on:{heal:(c,m)=>{const x=c.recipient||c.actor;if(ally(x)&&/leech|吸/.test(String(c.source||'')))healTo(player,N(c.actualHeal)*.1*m);}}},
  // ── 妖精本職 ──
  'b8:0':{n:'順風',d:'你每層疾風讓全隊遠距傷害 +4%（3 層 +12%）',out:(c,m)=>c.kind==='ranged'?.04*N(P.gale)*m:0},
  'b8:1':{n:'掩護',d:'隊友嘲諷或替你承受一次攻擊，你的疾風計時 −0.5 秒',on:{hurt:(c,m)=>{if(ally(c.actor))P.galeAt=N(P.galeAt)-.5*m;}}},
  'b9:0':{n:'季風',d:'當季的效果對隊友再 +25%',out:(c,m)=>ally(c.actor)&&N(P.season)===1?.02*m:0,inc:(c,m)=>ally(c.actor)&&N(P.season)===2?.025*m:0},
  'b9:1':{n:'輪替',d:'隊友每施放一次大絕，立刻換到下一季（上一季照樣留一半 5 秒）',on:{allyUlt:(c,m)=>{P.seasonAt=-99;}}},
  'b10:0':{n:'契約共享',d:'四靈陣期間，隊友的寵物、召喚物、護衛也 +15% 屬性傷害',petOut:(c,m)=>{const ps=CC.__pets&&CC.__pets.state;return ps&&now()<N(ps.arrayUntil)?.15*m:0;}},
  'b10:1':{n:'靈應',d:'任何隊友的同伴打倒怪，你的下一個契約立刻簽訂',on:{kill:(c,m)=>{if(c.actor&&!c.actor.cls&&c.actor!==player){const ps=CC.__pets&&CC.__pets.state;if(ps)ps.arrayAt=-99;}}}},
  'b11:0':{n:'血月之光',d:'你在血月狀態時全隊吸血 +3%',tick:m=>{if(hp(player)<mhp(player)*.5)for(const x of team())buffX(x,'leech2',.03*m,1.2,'v2moon');}},
  'b11:1':{n:'月蝕',d:'隊友 HP 低於 50% 時，你的精靈箭對他正在打的目標 +20%',out:(c,m)=>c.actor===player&&c.source==='class-core'&&team().some(x=>ally(x)&&hp(x)<mhp(x)*.5)?.2*m:0},
  // ── 法師本職 ──
  'b12:0':{n:'殘響共鳴',d:'元素爆發後 5 秒，全隊對被爆發打中的怪魔法傷害 +12%',on:{burst:(c,m)=>{for(const t of ens())debuffMain(t,'magicVuln',.12*m,5);}}},
  'b12:1':{n:'借火',d:'隊友打出的屬性傷害也替你疊元素（每種屬性每 3 秒 1 層）',on:{hit:(c,m)=>{if(ally(c.actor)&&ELS.includes(c.element)){const k='bf'+c.element;if(now()-N(V.cnt[k])>=3){V.cnt[k]=now();try{K.addEle(c.element,c.target);}catch(e){}}}}}},
  'b13:0':{n:'星幕',d:'每顆星讓全隊受傷再 −1%（合計每星 −3%）',inc:(c,m)=>.01*N(P.stars)*m},
  'b13:1':{n:'星願',d:'隊友被治療時 20% 機率替你 +1 星',on:{heal:(c,m)=>{const x=c.recipient||c.actor;if(ally(x)&&Math.random()<.2*m)P.stars=Math.min(5,N(P.stars)+1);}}},
  'b14:0':{n:'軍勢',d:'場上每隻骷髏兵讓全隊的同伴傷害 +3%（最多 +15%）',petOut:(c,m)=>Math.min(.15,.03*((player.summonsV2||[]).filter(x=>live(x)).length))*m},
  'b14:1':{n:'徵召',d:'隊友打倒的怪也有 5% 站起來變成你的骷髏兵',on:{kill:(c,m)=>{if(ally(c.actor)&&Math.random()<.05*m)raiseOne();}}},
  'b15:0':{n:'血沸',d:'你用血代替元素的那一次爆發，全隊 5 秒魔法傷害 +10%',on:{burst:(c,m)=>{if(c.blood)for(const x of team())buffX(x,'damage',.10*m,5,'v2boil',{filter:'magic'});}}},
  'b15:1':{n:'獻血',d:'隊友被治療溢出的量，20% 轉成你的 HP',on:{heal:(c,m)=>{const x=c.recipient||c.actor;if(ally(x)&&N(c.overheal)>0)healTo(player,N(c.overheal)*.2*m);}}},
  // ── 黑暗妖精本職 ──
  'b16:0':{n:'影襲號令',d:'你背刺的目標，全隊 3 秒內對它的爆擊傷害 +20%',on:{back:(c,m)=>{if(c.t)debuffMain(c.t,'critVuln',.2*m,3);}}},
  'b16:1':{n:'引影',d:'隊友嘲諷目標或被它攻擊時，你的下一擊算背刺（每 4 秒一次）',on:{hurt:(c,m)=>{if(ally(c.actor)&&now()-N(V.cnt.lure)>=4){V.cnt.lure=now();P.stepReady=true;}}}},
  'b17:0':{n:'毒霧共染',d:'全隊攻擊中毒的目標時 15% 再疊 1 層毒',on:{hit:(c,m)=>{const t=c.target;if(ally(c.actor)&&t&&K.ms(t).poison>0&&Math.random()<.15*m){const s=K.ms(t);s.poison=Math.min(10,s.poison+1);s.poisonUntil=now()+6;K.addVuln(t,'poison',.02*s.poison,6);}}}},
  'b17:1':{n:'毒發',d:'隊友打倒中毒的怪，毒霧多擴散 1 隻',on:{kill:(c,m)=>{const t=c.target;if(ally(c.actor)&&t&&K.ms(t).poison>0){const o=nearOf(t,1)[0];if(o){const s=K.ms(o);s.poison=Math.max(s.poison,5);s.poisonUntil=now()+6;K.addVuln(o,'poison',.02*s.poison,6);}}}}},
  'b18:0':{n:'夜幕',d:'你每個影讓全隊迴避 +1（5 影 +5）',tick:m=>{const n=N(P.shadow);if(n>0)for(const x of team())buffX(x,'dodge',n*m,1.2,'v2night');}},
  'b18:1':{n:'借影',d:'隊友迴避成功也替你 +1 影（每 2 秒 1 次）',on:{dodge:(c,m)=>{if(ally(c.actor)&&now()-N(V.cnt.bs)>=2){V.cnt.bs=now();P.shadow=Math.min(5,N(P.shadow)+1);}}}},
  'b19:0':{n:'血祭',d:'你背刺爆擊時全隊回 1% HP',on:{back:(c,m)=>{if(c.crit)for(const x of team())healTo(x,mhp(x)*.01*m);}}},
  'b19:1':{n:'血債',d:'隊友每損失 10% 最大 HP，你下一次背刺 +5%（最多 +25%）',on:{hurt:(c,m)=>{if(ally(c.actor)){V.cnt.debt=N(V.cnt.debt)+N(c.actualDamage)/mhp(c.actor);}}},backPre:(c,m)=>{const n=Math.min(5,Math.floor(N(V.cnt.debt)*10));if(n>0){c.damage*=1+.05*n*m;V.cnt.debt=0;}}},
  // ── 戰士本職 ──
  'b20:0':{n:'震波',d:'泰坦踏地後 5 秒，全隊對被踏中的怪重擊傷害 +15%',on:{rageEnd:(c,m)=>{if(K.sch()===20)win('stomp',5,{v:.15*m});}},out:(c,m)=>c.heavy&&inWin('stomp')?V.win.stomp.v:0},
  'b20:1':{n:'助威',d:'隊友打出重擊時你 +3 怒',on:{hit:(c,m)=>{if(ally(c.actor)&&c.heavy)R.addRage(3*m);}}},
  'b21:0':{n:'鐵壁',d:'你狂怒期間全隊受傷 −10%',inc:(c,m)=>R.raging()?.10*m:0},
  'b21:1':{n:'守望',d:'隊友 HP 低於 30% 時你 +10 怒（同一名隊友 15 秒一次）',on:{hurt:(c,m)=>{const x=c.actor;if(ally(x)&&hp(x)<mhp(x)*.3){const w=V.watch||(V.watch=new WeakMap());if(now()-N(w.get(x))>=15){w.set(x,now());R.addRage(10*m);}}}}},
  'b22:0':{n:'戰吼回響',d:'狂怒結束後，全隊的連打效果再留 4 秒（機率減半）',on:{rageEnd:(c,m)=>win('cryEcho',4,{v:.075*m})}},
  'b22:1':{n:'齊呼',d:'隊友每連打一次你 +2 怒',on:{chain:(c,m)=>{if(ally(c.actor))R.addRage(2*m);}}},
  'b23:0':{n:'血戰',d:'你 HP 低於 50% 時全隊近戰傷害 +10%',out:(c,m)=>c.kind==='melee'&&hp(player)<mhp(player)*.5?.10*m:0},
  'b23:1':{n:'血仇',d:'隊友倒下時你立刻滿怒（30 秒一次）',on:{allyDown:(c,m)=>{if(now()-N(V.cnt.rev)>=30){V.cnt.rev=now();R.fullRage();}}}},
  // ── 龍騎士本職 ──
  'b24:0':{n:'破鱗',d:'目標身上每層剝落讓全隊對它傷害 +2%（5 層 +10%）',out:(c,m)=>c.target?.02*R.weakB(c.target)*m:0},
  'b24:1':{n:'協獵',d:'隊友爆擊有剝落的目標時 20% 再 +1 層',on:{hit:(c,m)=>{if(ally(c.actor)&&c.critical&&R.weakB(c.target)>0&&Math.random()<.2*m)R.addWeakB(c.target,1);}}},
  'b25:0':{n:'龍鱗庇護',d:'逆鱗翻起時全隊得到 5% 最大 HP 的護盾',on:{scaleUp:(c,m)=>{for(const x of team())shieldTo(x,mhp(x)*.05*m,10);}}},
  'b25:1':{n:'分擔',d:'隊友被打時你下一次逆鱗反彈的量 +10%（最多 +50%）',on:{hurt:(c,m)=>{if(ally(c.actor))V.cnt.share=Math.min(.5,N(V.cnt.share)+.1*m);}}},
  'b26:0':{n:'龍語共鳴',d:'當前那一句龍語對隊友的效果 +25%',out:(c,m)=>ally(c.actor)&&K.phraseOn&&K.phraseOn(3)?.03*m:0,inc:(c,m)=>ally(c.actor)&&K.phraseOn&&K.phraseOn(0)?.02*m:0},
  'b26:1':{n:'應和',d:'隊友每施放一次大絕，下一句龍語提早 3 秒',on:{allyUlt:(c,m)=>{P.phraseAt=N(P.phraseAt)-3;}}},
  'b27:0':{n:'血鱗共振',d:'你每次扣 HP，全隊 3 秒內對有剝落的目標傷害 +6%',on:{pay:(c,m)=>win('bloodScale',3,{v:.06*m})},out:(c,m)=>inWin('bloodScale')&&R.weakB(c.target)>0?V.win.bloodScale.v:0},
  'b27:1':{n:'血祭鱗',d:'隊友損失 HP 時 10% 替目標 +1 層剝落',on:{hurt:(c,m)=>{if(ally(c.actor)&&Math.random()<.1*m){const t=mainT();if(t)R.addWeakB(t,1);}}}},
  // ── 幻術士本職 ──
  'b28:0':{n:'幻刃共舞',d:'分身在場時，全隊每 5 擊多一段 15% 的幻影追擊',on:{hit:(c,m)=>{if(R.clones()>0&&K.isTeam(c.actor)&&c.source!=='class-v2'){const w=V.five||(V.five=new WeakMap());const n=N(w.get(c.actor))+1;w.set(c.actor,n);if(n%5===0)dmg(c.target,N(c.actualDamage)*.15*m,'physical');}}}},
  'b28:1':{n:'影從',d:'隊友打倒怪時，你的分身立刻多攻擊一次',on:{kill:(c,m)=>{if(ally(c.actor)){const t=mainT();if(t)for(let i=0;i<R.clones();i++)dmg(t,B()*.15*m,'physical');}}}},
  'b29:0':{n:'鏡域擴張',d:'鏡域裡的易傷對全隊再 +3%',tick:m=>{if(R.clones()>0)for(const t of ens())K.addVuln(t,'v2mirror',.03*m,1);}},
  'b29:1':{n:'折光',d:'隊友被法術打中時 10% 觸發一次鏡面反彈',inc:(c,m)=>{if(ally(c.actor)&&c.kind==='magic'&&Math.random()<.1*m&&live(c.attacker)){dmg(c.attacker,N(c.damage),'magic');return 1;}return 0;}},
  'b30:0':{n:'共夢',d:'寵物入夢時，也替隊友的同伴各擋 1 次攻擊',inc:(c,m)=>{const ps=CC.__pets&&CC.__pets.state;if(ps&&now()<N(ps.dreamUntil)&&c.actor&&!c.actor.cls&&c.actor!==player){const b=V.dreamBlock||(V.dreamBlock=new WeakSet());if(!b.has(c.actor)){b.add(c.actor);return 1;}}return 0;}},
  'b30:1':{n:'夢引',d:'隊友的同伴每攻擊 5 次，入夢冷卻 −1 秒',on:{petHit:(c,m)=>{if(c.companion&&!comps().includes(c.companion)){V.cnt.dreamN=N(V.cnt.dreamN)+1;if(V.cnt.dreamN%5===0){const ps=CC.__pets&&CC.__pets.state;if(ps)ps.dreamAt=N(ps.dreamAt)-1*m;}}}}},
  'b31:0':{n:'碎鏡餘波',d:'分身爆炸炸到的怪，5 秒內受到全隊傷害 +8%',on:{cloneGone:(c,m)=>{for(const t of K.freeMode()?nearOf(mainT(),3):ens().slice(0,3))K.addVuln(t,'v2shard',.08*m,5);}}},
  'b31:1':{n:'鏡償',d:'隊友一次被打掉 10% 以上 HP 時，你免費多 1 個分身（12 秒一次）',on:{hurt:(c,m)=>{if(ally(c.actor)&&N(c.actualDamage)>=mhp(c.actor)*.1&&now()-N(V.cnt.mc)>=12){V.cnt.mc=now();R.addClone();}}}},
 };
 function raiseOne(){try{const list=player.summonsV2||(player.summonsV2=[]);if(list.filter(x=>x._armyExtra&&live(x)).length>=5)return;const form=W.__afkMainSumForm?W.__afkMainSumForm():(typeof _sumDefaultForm==='function'?_sumDefaultForm(player):null),e=form&&typeof _sumTierOf==='function'?_sumTierOf(form):null,a=API();if(!e||!a)return;
  list.push({uid:typeof uid==='function'?uid():'army'+Math.random(),skId:'sk_summon',form,lv:e.mob.lv,hp:e.mob.hp,mhp:e.mob.hp,_atkCd:5,_armyExtra:true,_classSpirit:true,_classExpires:a.now()+15});}catch(e){}}
 // ── 融合派：光環一（本職）、光環二（借來的外職）——組合規則那一條 ──
 const F1={
  knight:{n:'誓約共鳴',d:'你放出誓約斬時，全隊 4 秒傷害 +8%',on:{oath:(c,m)=>win('vowUp',4,{v:.08*m})},out:(c,m)=>inWin('vowUp')?V.win.vowUp.v:0},
  royal:{n:'旗下連擊',d:'王旗範圍內的隊友每次攻擊 5% 連打 2 下〔次元：全隊〕',chain:(a,m)=>R.flagOn()&&K.inFlag(a)?.05*m:0},
  elf:{n:'精靈箭標記',d:'精靈箭命中後 4 秒，全隊對該目標的遠距與魔法傷害 +8%',on:{arrow:(c,m)=>{if(c.t)(V.arrowMark||(V.arrowMark=new WeakMap())).set(c.t,{until:now()+4,v:.08*m});}},out:(c,m)=>{const z=V.arrowMark&&c.target&&V.arrowMark.get(c.target);return z&&z.until>now()&&(c.kind==='ranged'||c.kind==='magic')?z.v:0;}},
  mage:{n:'元素餘波',d:'元素爆發時，全隊 5 秒內該屬性傷害 +10%',on:{burst:(c,m)=>win('eleUp',5,{e:c.e||null,v:.10*m})}},
  dark:{n:'影襲破綻',d:'你背刺時，全隊 3 秒內對該目標爆擊傷害 +15%',on:{back:(c,m)=>{if(c.t)debuffMain(c.t,'critVuln',.15*m,3);}}},
  warrior:{n:'狂怒感染',d:'你狂怒期間，全隊每次攻擊 8% 連打 2 下',chain:(a,m)=>R.raging()?.08*m:0},
  dragon:{n:'收割破口',d:'你收割時，全隊 4 秒內對該目標傷害 +10%',on:{harvest:(c,m)=>{if(c.t)K.addVuln(c.t,'v2breach',.10*m,4);}}},
  illusion:{n:'幻象掩護',d:'分身在場時，全隊受到的單體傷害 −6%',inc:(c,m)=>R.clones()>0&&!c.aoe?.06*m:0},
 };
 const F2={
  knight:{n:'借誓回護',d:'隊友被打也替你 +1 借劍誓（每 2 秒 1 次）；你替隊友擋下傷害時，他回 3% HP',on:{hurt:(c,m)=>{if(ally(c.actor)&&now()-N(V.cnt.bo)>=2){V.cnt.bo=now();R.addBoath(1);}},guardBlock:(c,m)=>{if(c.x)healTo(c.x,mhp(c.x)*.03*m);}}},
  royal:{n:'小旗戰功',d:'隊友打倒被小王旗標記的目標，下一次標記多 2 秒',on:{kill:(c,m)=>{if(ally(c.actor)&&R.isFlag(c.target))V.cnt.flagPlus=2*m;},markNew:(c,m)=>{if(V.cnt.flagPlus){S.markUntil=N(S.markUntil)+V.cnt.flagPlus;V.cnt.flagPlus=0;}}}},
  elf:{n:'精靈同行',d:'隊友每命中 10 次，你的精靈也追加一擊；精靈在場時全隊同伴傷害 +6%',on:{hit:(c,m)=>{if(ally(c.actor)){V.cnt.sp10=N(V.cnt.sp10)+1;if(V.cnt.sp10%10===0)spiritHit(c.target,B()*.25*m);}}},petOut:(c,m)=>.06*m},
  mage:{n:'借元素',d:'隊友打出的屬性也替你疊小元素輪盤（每種屬性每 4 秒 1 層）',on:{hit:(c,m)=>{if(ally(c.actor)&&ELS.includes(c.element)){const k='bw'+c.element;if(now()-N(V.cnt[k])>=4/m){V.cnt[k]=now();R.addWheel(1,c.element);}}}}},
  dark:{n:'借勢背刺',d:'隊友嘲諷目標時，你對它的下一擊算背刺（每 5 秒一次）',on:{hurt:(c,m)=>{if(ally(c.actor)&&now()-N(V.cnt.bt)>=5/m){V.cnt.bt=now();S.stepReady=true;}}}},
  warrior:{n:'同仇',d:'隊友每損失 10% HP 你 +5 怒；你狂怒時全隊吸血 +1%',on:{hurt:(c,m)=>{if(ally(c.actor)){V.cnt.hate=N(V.cnt.hate)+N(c.actualDamage)/mhp(c.actor);while(V.cnt.hate>=.1){V.cnt.hate-=.1;R.addRage(5*m);}}}},tick:m=>{if(R.raging())for(const x of team())buffX(x,'leech2',.01*m,1.2,'v2hate');}},
  dragon:{n:'協力剝鱗',d:'隊友爆擊時 15% 替目標 +1 層剝落',on:{hit:(c,m)=>{if(ally(c.actor)&&c.critical&&Math.random()<.15*m)R.addWeakL(c.target,1);}}},
  illusion:{n:'替身回禮',d:'替身替隊友擋下攻擊後，那名隊友下一擊 +15%',on:{decoyBlock:(c,m)=>{if(c.x&&c.x!==player)buffX(c.x,'nextDamage',.15*m,10,'v2thanks',{charges:1});}}},
 };
 // ── 融合派：【流派】手寫的兩句 ──
 const X=(d,o)=>Object.assign({d},o||{});
 const CL={
  '王庭近衛':[X('誓約斬打中被小王旗標記的目標時，全隊那 4 秒的增傷改成 +12%',{on:{oath:(c,m)=>{if(R.isFlag(c.t)&&inWin('vowUp'))V.win.vowUp.v=Math.max(V.win.vowUp.v,.12*m);}}}),X('你替隊友擋下攻擊時，替攻擊者插上小王旗',{on:{guardBlock:(c,m)=>{if(c.att)R.plant(c.att,6);}}})],
  '風誓劍衛':[X('誓約斬附帶一次精靈追擊（30%）',{on:{oath:(c,m)=>spiritHit(c.t,N(c.dmg)*.3*m)}}),X('精靈每追擊一次，你下一次誓約斬命中 +10',{on:{spiritHit:(c,m)=>{V.cnt.oathHit=Math.min(50,N(V.cnt.oathHit)+10*m);}},oathPre:(c,m)=>{if(V.cnt.oathHit){buffX(player,'nextHit',V.cnt.oathHit,2,'v2oh');V.cnt.oathHit=0;}}})],
  '秘典劍使':[X('誓約斬帶小元素輪盤目前那一種屬性',{oathPre:(c,m)=>{const e=Array.from(S.els).pop();if(e){c.element=e;c.damage*=1+.0*m;}}}),X('小元素輪盤爆發時你 +2 劍誓',{on:{wheelBurst:(c,m)=>R.addOath(2)}})],
  '蝕毒影衛':[X('誓約斬打中中毒的目標時，毒 +2 層',{on:{oath:(c,m)=>{if(poison(c.t)>0)addPoison(c.t,2);}}}),X('你每背刺一次 +1 劍誓',{on:{back:(c,m)=>R.addOath(1)}})],
  '血怒狂戰士':[X('狂怒中誓約斬給全隊的增傷改成 +12%',{on:{oath:(c,m)=>{if(R.raging()&&inWin('vowUp'))V.win.vowUp.v=Math.max(V.win.vowUp.v,.12*m);}}}),X('你每 +20 怒回 2% HP',{tick:m=>{const r=R.rage(),l=N(V.cnt.lastRage);if(r>l)V.cnt.rageAcc=N(V.cnt.rageAcc)+(r-l);V.cnt.lastRage=r;while(N(V.cnt.rageAcc)>=20){V.cnt.rageAcc-=20;healTo(player,mhp(player)*.02*m);}}})],
  '龍語連刃':[X('誓約斬打中有淺剝落的目標時，淺剝落 +1',{on:{oath:(c,m)=>{if(R.weakL(c.t)>0)R.addWeakL(c.t,1);}}}),X('目標每有 3 層淺剝落，你 +1 劍誓',{on:{weakFull:(c,m)=>R.addOath(1)}})],
  '鏡心騎士':[X('誓約斬時替身同時揮一次（30%）',{on:{oath:(c,m)=>{if(live(c.t))dmg(c.t,N(c.dmg)*.3*m,'physical');}}}),X('替身被打破時你 +2 劍誓',{on:{decoyBlock:(c,m)=>R.addOath(2)}})],
  '王盾統帥':[X('王旗下的隊友舉盾時減傷再 +5%',{inc:(c,m)=>R.flagOn()&&K.inFlag(c.actor)&&c.actor&&c.actor.eq&&c.actor.eq.shield?.05*m:0}),X('借劍誓滿 3 層時王旗範圍大一圈〔次元：王旗效果 +10%〕',{out:(c,m)=>R.boath()>=3&&R.flagOn()?.10*.15*m:0,inc:(c,m)=>R.boath()>=3&&R.flagOn()?.10*.2*m:0})],
  '森庭領主':[X('王旗下隊友的遠距攻擊連打機率改成 8%',{chain:(a,m,c)=>R.flagOn()&&K.inFlag(a)&&(!c||c.kind==='ranged')?.08*m:0}),X('精靈的追擊吃守衛的加成',{spiritBonus:m=>guards().length?.15*m:0})],
  '王庭咒師':[X('王旗下隊友的法術另有 5% 免費再放一次',{recast:m=>R.flagOn()?.05*m:0}),X('小元素輪盤爆發時，守衛下一擊帶那一種屬性並 +50%',{on:{wheelBurst:(c,m)=>{V.cnt.guardNext=.5*m;}},petOut:(c,m)=>{if(V.cnt.guardNext&&c.companion&&guards().includes(c.companion)){const v=V.cnt.guardNext;V.cnt.guardNext=0;return v;}return 0;}})],
  '夜冠君主':[X('王旗範圍內，背刺的爆擊傷害另 +10%',{on:{back:(c,m)=>{if(R.flagOn()&&c.t)debuffMain(c.t,'critVuln',.10*m,1);}}}),X('你的守衛打中被嘲諷的目標時，也替你疊 1 層毒',{on:{petHit:(c,m)=>{if(c.companion&&guards().includes(c.companion)&&c.target&&c.target._ironGuardTaunt)addPoison(c.target,1);}}})],
  '戰旗暴君':[X('你狂怒時，王旗下的連打機率加倍',{chainMul:(a,m)=>R.raging()&&R.flagOn()&&K.inFlag(a)?2:1}),X('隊友在王旗下被打，你 +2 怒',{on:{hurt:(c,m)=>{if(ally(c.actor)&&R.flagOn()&&K.inFlag(c.actor))R.addRage(2*m);}}})],
  '龍誓王':[X('王旗下的隊友打有淺剝落的目標，連打機率 +5%',{chain:(a,m,c)=>R.flagOn()&&K.inFlag(a)&&c&&R.weakL(c.target)>0?.05*m:0}),X('守衛打中被標記的目標時 +1 淺剝落',{on:{petHit:(c,m)=>{if(c.companion&&guards().includes(c.companion)&&c.target&&(c.target===P.mark||R.isFlag(c.target)))R.addWeakL(c.target,1);}}})],
  '鏡廷之主':[X('替身也算在王旗下',{tick:m=>{}}),X('替身擋下攻擊時，守衛對攻擊者反擊一次',{on:{decoyBlock:(c,m)=>{if(c.att)for(const g of guards())guardHit(g,c.att);}}})],
  '森林盾衛':[X('被標記的目標打你時，你 +1 借劍誓',{on:{hurt:(c,m)=>{if(c.actor===player&&c.attacker&&(R.isFlag(c.attacker)||c.attacker===P.mark||(V.arrowMark&&V.arrowMark.get(c.attacker))))R.addBoath(1);}}}),X('借劍誓滿 3 層時精靈箭提早射出',{on:{boathFull:(c,m)=>{const t=mainT();if(t)spiritArrow(t);}}})],
  '王庭遊俠':[X('精靈箭命中時插上小王旗',{on:{arrow:(c,m)=>R.plant(c.t,6)}}),X('隊友打倒小王旗目標，你下一支精靈箭 +50%',{on:{kill:(c,m)=>{if(ally(c.actor)&&R.isFlag(c.target))V.cnt.arrowUp=.5*m;}}})],
  '星弦術師':[X('精靈箭帶小元素輪盤目前的屬性',{on:{arrow:(c,m)=>{const e=Array.from(S.els).pop();if(e&&c.t)dmg(c.t,B()*.2*m,'magic');}}}),X('小元素輪盤爆發時精靈箭立刻可以再射',{on:{wheelBurst:(c,m)=>{const t=mainT();if(t)spiritArrow(t);}}})],
  '暗林獵手':[X('精靈箭附 2 層毒',{on:{arrow:(c,m)=>addPoison(c.t,2)}}),X('隱跡中的第一支箭算背刺',{on:{arrowPre:(c,m)=>{if(inWin('hidden')){V.win.hidden.until=0;c.damage*=1+backMult()*m;markBack(c.target);}}}})],
  '荒野戰弓':[X('精靈箭命中時你 +5 怒',{on:{arrow:(c,m)=>R.addRage(5*m)}}),X('狂怒中精靈箭改成每 5 支射一次',{tick:m=>{}})],
  '龍鱗射手':[X('精靈箭 +1 淺剝落',{on:{arrow:(c,m)=>R.addWeakL(c.t,1)}}),X('目標淺剝落滿 3 層時精靈箭提早射出',{on:{weakFull:(c,m)=>{if(c.t)spiritArrow(c.t);}}})],
  '鏡羽幻射':[X('精靈箭射出時替身也射一支（30%）',{on:{arrow:(c,m)=>{if(c.t)dmg(c.t,B()*.3*m,'ranged');}}}),X('替身擋下攻擊後，你下一支箭必定爆擊',{on:{decoyBlock:(c,m)=>{V.cnt.arrowCrit=1;}}})],
  '符甲賢者':[X('元素爆發時你拿到 10% 最大 HP 護盾',{on:{burst:(c,m)=>shieldTo(player,mhp(player)*.10*m,10)}}),X('借劍誓每層讓你受到的魔法傷害 −3%',{inc:(c,m)=>c.actor===player&&c.kind==='magic'?.03*R.boath()*m:0})],
  '星冠導師':[X('元素爆發時對主目標插小王旗',{on:{burst:(c,m)=>{const t=mainT();if(t)R.plant(t,6);}}}),X('隊友打倒小王旗目標，你補上一種缺的元素',{on:{kill:(c,m)=>{if(ally(c.actor)&&R.isFlag(c.target))R.addEle(1);}}})],
  '元素共鳴者':[X('元素爆發時精靈同時噴一次（50%）',{on:{burst:(c,m)=>{for(const t of ens())spiritHit(t,B()*2.5*.5*m);}}}),X('精靈的攻擊也替你疊元素',{on:{spiritHit:(c,m)=>R.addEle(1,c.t)}})],
  '暗蝕咒師':[X('被元素爆發打中的怪各上 2 層毒',{on:{burst:(c,m)=>{for(const t of ens())addPoison(t,2);}}}),X('背刺那一下的法術 +20%',{backPre:(c,m)=>{if(c.skillId||c.kind==='magic')c.damage*=1+.2*m;}})],
  '血焰術士':[X('元素爆發時你 +15 怒',{on:{burst:(c,m)=>R.addRage(15*m)}}),X('狂怒時施法改扣 1% HP，不耗 MP',{costHook:m=>R.raging()})],
  '龍語法師':[X('被元素爆發打中的怪 +1 淺剝落',{on:{burst:(c,m)=>{for(const t of ens())R.addWeakL(t,1);}}}),X('目標淺剝落滿 3 層時，你補上一種缺的元素',{on:{weakFull:(c,m)=>R.addEle(1,c.t)}})],
  '幻夢編織者':[X('元素爆發時替身同時爆一次（30%）',{on:{burst:(c,m)=>{if(R.decoys()>0)for(const t of ens())dmg(t,B()*2.5*.3*m,'magic');}}}),X('替身擋下攻擊時你補上一種缺的元素',{on:{decoyBlock:(c,m)=>R.addEle(1)}})],
  '暗誓衛':[X('你背刺時 +1 借劍誓',{on:{back:(c,m)=>R.addBoath(1)}}),X('借劍誓滿 3 層時，你的下一擊算背刺',{on:{boathFull:(c,m)=>{P.stepReady=true;}}})],
  '夜幕密使':[X('你背刺的目標插上 4 秒小王旗',{on:{back:(c,m)=>R.plant(c.t,4)}}),X('小王旗目標倒下時，護送對象回 5% HP',{on:{kill:(c,m)=>{if(R.isFlag(c.target)){const x=escort();healTo(x,mhp(x)*.05*m);}}}})],
  '月影獵刃':[X('你背刺時精靈補一擊（30%）',{on:{back:(c,m)=>{if(c.t)spiritHit(c.t,N(c.dmg||B())*.3*m);}}}),X('精靈的追擊也算背刺',{spiritBonus:m=>backMult()*m})],
  '秘毒術士':[X('你背刺時小元素輪盤 +1 層',{on:{back:(c,m)=>R.addWheel(1)}}),X('小元素輪盤爆發時全部敵人上 2 層毒',{on:{wheelBurst:(c,m)=>{for(const t of ens())addPoison(t,2);}}})],
  '血爪狂徒':[X('狂怒時，背刺後全隊的爆擊增傷改成 +20%',{on:{back:(c,m)=>{if(R.raging()&&c.t)debuffMain(c.t,'critVuln',.20*m,3);}}}),X('你每背刺一次 +5 怒',{on:{back:(c,m)=>R.addRage(5*m)}})],
  '蝕龍獵手':[X('你背刺時 +1 淺剝落',{on:{back:(c,m)=>R.addWeakL(c.t,1)}}),X('有淺剝落的目標中毒時，毒傷 +20%',{flag:'poisonWeak'})],
  '影鏡殺手':[X('替身打出的攻擊也會開出背刺破綻',{on:{echo:(c,m)=>{if(c.t)debuffMain(c.t,'critVuln',.15*m,3);}}}),X('替身擋下攻擊後，你的下一擊算背刺',{on:{decoyBlock:(c,m)=>{P.stepReady=true;}}})],
  '鐵壁破陣者':[X('你狂怒時舉盾減傷再 +10%',{inc:(c,m)=>c.actor===player&&R.raging()&&player.eq&&player.eq.shield?.10*m:0}),X('借劍誓每層讓你的重擊 +5%',{out:(c,m)=>c.actor===player&&c.heavy?.05*R.boath()*m:0})],
  '戰旗統領':[X('狂怒時連打打中小王旗目標，那一下再 +10%',{out:(c,m)=>c.actor===player&&R.raging()&&c.origin==='class-chain'&&R.isFlag(c.target)?.10*m:0}),X('小王旗目標倒下時你 +10 怒',{on:{kill:(c,m)=>{if(R.isFlag(c.target))R.addRage(10*m);}}})],
  '獸靈鬥士':[X('你狂怒時寵物也會連打',{petChain:m=>R.raging()?.2*m:0}),X('寵物每攻擊 5 次你 +3 怒',{on:{petHit:(c,m)=>{if(c.companion&&pets().includes(c.companion)){V.cnt.pet5=N(V.cnt.pet5)+1;if(V.cnt.pet5%5===0)R.addRage(3*m);}}}})],
  '符文戰狂':[X('狂怒期間的連打，打出的那一下帶你目前的元素',{out:(c,m)=>c.actor===player&&R.raging()&&c.origin==='class-chain'&&S.els.size?.05*S.els.size*m:0}),X('小元素輪盤每滿一次，你 +20 怒',{on:{wheelBurst:(c,m)=>R.addRage(20*m)}})],
  '影爪狂徒':[X('狂怒時的連打算背刺',{out:(c,m)=>{if(c.actor===player&&R.raging()&&c.origin==='class-chain'){markBack(c.target);return backMult()*m;}return 0;}}),X('你每背刺一次 +5 怒',{on:{back:(c,m)=>R.addRage(5*m)}})],
  '龍血破軍':[X('狂怒時的連打 +1 淺剝落',{on:{hit:(c,m)=>{if(c.actor===player&&R.raging()&&c.origin==='class-chain')R.addWeakL(c.target,1);}}}),X('你每收割一次 +20 怒',{on:{harvest:(c,m)=>R.addRage(20*m)}})],
  '幻甲巨人':[X('你狂怒時替身也會連打',{on:{chain:(c,m)=>{if(c.actor===player&&R.decoys()>0&&live(c.target))dmg(c.target,N(c.damage)*.3*m,'physical');}}}),X('替身擋下法術時你 +5 怒',{on:{decoyBlock:(c,m)=>{if(c.kind==='magic')R.addRage(5*m);}}})],
  '龍盾守望':[X('你每收割一次 +2 借劍誓',{on:{harvest:(c,m)=>R.addBoath(2)}}),X('借劍誓每層讓你對有剝落的目標傷害 +4%',{out:(c,m)=>c.actor===player&&R.weak(c.target)>0?.04*R.boath()*m:0})],
  '龍庭旗手':[X('你收割時對那個目標插小王旗',{on:{harvest:(c,m)=>R.plant(c.t,6)}}),X('小王旗目標每 3 秒 +1 剝落',{tick:m=>{if(now()-N(V.cnt.fw)>=3){V.cnt.fw=now();for(const t of ens())if(R.isFlag(t))R.addWeakB(t,1);}}})],
  '翡翠龍使':[X('你收割時精靈補一擊（50%）',{on:{harvest:(c,m)=>{if(c.t)spiritHit(c.t,B()*.5*m);}}}),X('精靈在場時全隊火水風地抗性各 +10',{tick:m=>{if(R.spirit())for(const x of team())buffX(x,'resist',10*m,1.2,'v2jade');}})],
  '古語龍巫':[X('你收割時小元素輪盤 +1 層',{on:{harvest:(c,m)=>R.addWheel(1)}}),X('小元素輪盤爆發時主目標 +2 剝落',{on:{wheelBurst:(c,m)=>{const t=mainT();if(t)R.addWeakB(t,2);}}})],
  '暗鱗獵殺者':[X('被你收割的目標上 3 層毒',{on:{harvest:(c,m)=>addPoison(c.t,3)}}),X('你背刺時 +1 剝落',{on:{back:(c,m)=>R.addWeakB(c.t,1)}})],
  '龍血狂戰':[X('你每收割一次 +20 怒',{on:{harvest:(c,m)=>R.addRage(20*m)}}),X('你扣 HP 時主目標 +1 剝落（每 2 秒最多 1 次）',{on:{pay:(c,m)=>{if(now()-N(V.cnt.pw)>=2){V.cnt.pw=now();const t=mainT();if(t)R.addWeakB(t,1);}}}})],
  '夢鱗行者':[X('你收割時替身補一擊（30%）',{on:{harvest:(c,m)=>{if(c.t)dmg(c.t,B()*.3*m,'physical');}}}),X('替身擋下攻擊時你拿到 5% 護盾',{on:{decoyBlock:(c,m)=>shieldTo(player,mhp(player)*.05*m,10)}})],
  '鏡盾騎士':[X('分身在場時你舉盾減傷再 +10%',{inc:(c,m)=>c.actor===player&&R.clones()>0&&player.eq&&player.eq.shield?.10*m:0}),X('分身被打破時 +1 借劍誓',{on:{cloneGone:(c,m)=>R.addBoath(1)}})],
  '幻廷指揮者':[X('分身在場時小王旗多留 5 秒',{tick:m=>{V.win.cloneFlagExt={until:now()+1.2};}}),X('小王旗目標倒下時多一個分身',{on:{kill:(c,m)=>{if(R.isFlag(c.target))R.addClone();}}})],
  '森夢使':[X('分身在場時精靈傷害 +20%',{spiritBonus:m=>R.clones()>0?.2*m:0}),X('精靈追擊 10% 讓目標睡 1 秒（頭目無效）',{on:{spiritHit:(c,m)=>{if(c.t&&!isBoss(c.t)&&Math.random()<.1*m)status(c.t,'sleep',1);}}})],
  '秘夢賢者':[X('分身的攻擊帶小元素輪盤目前的屬性',{out:(c,m)=>c.actor===player&&c.source==='class-core'&&R.clones()>0&&S.els.size?.05*m:0}),X('小元素輪盤爆發時多一個分身',{on:{wheelBurst:(c,m)=>R.addClone()}})],
  '夜夢刺客':[X('分身的攻擊上 1 層毒',{on:{cloneHit:(c,m)=>addPoison(c.t,1)}}),X('你背刺時多一個分身（10 秒一次）',{on:{back:(c,m)=>{if(now()-N(V.cnt.bc)>=10){V.cnt.bc=now();R.addClone();}}}})],
  '血鏡鬥士':[X('分身被打破時你 +10 怒',{on:{cloneGone:(c,m)=>R.addRage(10*m)}}),X('狂怒時多一個分身',{on:{rageStart:(c,m)=>R.addClone()}})],
  '龍夢塑形師':[X('分身在場時收割傷害 +15%',{harvestBonus:m=>R.clones()>0?.15*m:0}),X('目標淺剝落滿 3 層時多一個分身',{on:{weakFull:(c,m)=>R.addClone()}})],
 };
 // ── 光環：啟用中的是哪幾個 ──
 let ACT=[];   // [{def, m?}]
 function auraKeyOf(s){return s&&s.plan&&s.plan.v2a||null;}
 function refreshAuras(){ACT=[];try{for(const s of CC.activeAuras(player)){const k=auraKeyOf(s);if(!k)continue;for(const d of k.defs.map(x=>AURA_DEF(x)).filter(Boolean))ACT.push(d);}}catch(e){}
  V.auraSpirit=0;V.auraRecast=0;V.hookPoisonWeak=false;const m=AM();for(const d of ACT){if(d.spiritBonus)V.auraSpirit+=d.spiritBonus(m);if(d.recast)V.auraRecast=Math.max(V.auraRecast,d.recast(m));if(d.flag==='poisonWeak')V.hookPoisonWeak=true;}}
 function AURA_DEF(x){if(x[0]==='b')return AUR[x[1]];if(x[0]==='f1')return F1[x[1]];if(x[0]==='f2')return F2[x[1]];if(x[0]==='c'){const l=CL[x[1]];return l&&l[x[2]];}return null;}
 hook('*',()=>{});
 const _onEv=onEv;
 function emit(ev,c){_onEv(ev,c);const m=AM();for(const d of ACT){const f=d.on&&d.on[ev];if(f)try{f(c||{},m);}catch(e){ERR(e);}}}
 const auraOut=c=>{let n=0;const m=AM();for(const d of ACT)if(d.out)try{n+=N(d.out(c,m));}catch(e){}return n;};
 const auraIn=c=>{let n=0;const m=AM();for(const d of ACT)if(d.inc)try{n+=N(d.inc(c,m));}catch(e){}return Math.min(.9,n);};
 const auraPet=c=>{let n=0;const m=AM();for(const d of ACT)if(d.petOut)try{n+=N(d.petOut(c,m));}catch(e){}return n;};
 const auraPre=(k,c)=>{const m=AM();for(const d of ACT){const f=d[k]||(d.on&&d.on[k]);if(f)try{f(c,m);}catch(e){}}};
 // 光環說明與效果寫進招式資料
 const BASE_IDX=t=>{const m=/^v3_[a-z]+_(\d+)$/.exec(t.id);return m?+m[1]:-1;};
 function rewriteAuras(){let n=0;
  for(const t of D.trees){const list=t.skills.filter(s=>s.type==='光環').sort((a,b)=>a.stage-b.stage);if(list.length<2)continue;
   let defs;if(t.requiresFusionTransfer){const cl=CL[t.name];if(!cl||!F1[t.base]||!F2[t.partnerKey])continue;
    defs=[{n:F1[t.base].n,d:F1[t.base].d+'；【'+(TAG[t.name]||t.name)+'】'+cl[0].d,keys:[['f1',t.base],['c',t.name,0]]},{n:F2[t.partnerKey].n,d:F2[t.partnerKey].d+'；【'+(TAG[t.name]||t.name)+'】'+cl[1].d,keys:[['f2',t.partnerKey],['c',t.name,1]]}];}
   else{const i=BASE_IDX(t);if(i<0||!AUR['b'+i+':0'])continue;defs=[0,1].map(j=>({n:AUR['b'+i+':'+j].n,d:AUR['b'+i+':'+j].d,keys:[['b','b'+i+':'+j]]}));}
   list.slice(0,2).forEach((s,j)=>{const d=defs[j];const plan=Object.assign({},s.plan,{ops:[],v2a:{defs:d.keys}});
    const desc=d.d+'。'+(t.requiresFusionTransfer?'雙核共振觸發後 4 秒，這個光環的數字 ×1.5。':'')+SUF;
    const patch={name:t.name+'・'+d.n,description:desc,plan};Object.assign(s,patch);const e=C.skills.get(s.id);if(e)Object.assign(e,patch);n++;});}
  return n;}
 // 融合派的手寫光環句子用短名（流派前兩個字）——設計稿寫的是【近衛】【風誓】這種，照設計稿
 const TAG={'王庭近衛':'近衛','風誓劍衛':'風誓','秘典劍使':'秘典','蝕毒影衛':'蝕毒','血怒狂戰士':'血怒','龍語連刃':'連刃','鏡心騎士':'鏡心','王盾統帥':'王盾','森庭領主':'森庭','王庭咒師':'咒師','夜冠君主':'夜冠','戰旗暴君':'戰旗','龍誓王':'龍誓','鏡廷之主':'鏡廷','森林盾衛':'盾衛','王庭遊俠':'遊俠','星弦術師':'星弦','暗林獵手':'暗林','荒野戰弓':'荒野','龍鱗射手':'龍鱗','鏡羽幻射':'鏡羽','符甲賢者':'符甲','星冠導師':'星冠','元素共鳴者':'共鳴','暗蝕咒師':'暗蝕','血焰術士':'血焰','龍語法師':'龍語','幻夢編織者':'幻夢','暗誓衛':'暗誓','夜幕密使':'密使','月影獵刃':'月影','秘毒術士':'秘毒','血爪狂徒':'血爪','蝕龍獵手':'蝕龍','影鏡殺手':'影鏡','鐵壁破陣者':'破陣','戰旗統領':'統領','獸靈鬥士':'獸靈','符文戰狂':'符文','影爪狂徒':'影爪','龍血破軍':'破軍','幻甲巨人':'幻甲','龍盾守望':'龍盾','龍庭旗手':'旗手','翡翠龍使':'翡翠','古語龍巫':'龍巫','暗鱗獵殺者':'暗鱗','龍血狂戰':'狂戰','夢鱗行者':'夢鱗','鏡盾騎士':'鏡盾','幻廷指揮者':'幻廷','森夢使':'森夢','秘夢賢者':'秘夢','夜夢刺客':'夜夢','血鏡鬥士':'血鏡','龍夢塑形師':'龍夢'};
 // ============================================================================
 // 六、大絕：跟職業底連動；我方攻速、施法速度改成連打、免費再放
 // ============================================================================
 function rewriteUlts(){let n=0;
  for(const t of D.trees)for(const s of t.skills){if(s.type!=='大絕')continue;let ch=false;
   const ops=s.plan.ops.map(o=>{if(o.kind==='buff'&&o.key==='haste'){ch=true;if(o.target==='guards')return Object.assign({},o,{key:'v2chain'});return [Object.assign({},o,{key:'procExtra'}),Object.assign({},o,{key:'v2recast'})];}return o;}).flat();
   if(!ch)continue;let d=String(s.description||'');
   d=d.replace(/全隊 (\d+) 秒攻擊、施法速度 \+30%/g,'全隊 $1 秒內每次攻擊 30% 連打 2 下、每次施法 30% 免費再放一次').replace(/守衛 (\d+) 秒攻擊速度 \+30%/g,'守衛 $1 秒內每次攻擊 30% 連打 2 下');
   const plan=Object.assign({},s.plan,{ops});const patch={plan,description:d};Object.assign(s,patch);const e=C.skills.get(s.id);if(e)Object.assign(e,patch);n++;}
  return n;}
 const ULT_LINK={knight:'施放 +1 劍誓；劍誓滿層時施放，這一招效果 +20% 並消耗劍誓（算一次誓約斬）',royal:'王旗在場時施放，這一招的持續時間 +3 秒；沒有王旗時施放，立刻插一面 3 秒的臨時王旗',elf:'施放算 3 箭（提早出精靈箭）',mage:'依這一招的屬性疊 1 層元素；沒有屬性的招式補你缺的那一種',dark:'這一招的第一段傷害必定算背刺；沒有傷害的招式改成下一擊必定背刺',warrior:'施放 +15 怒；狂怒中施放的這一招冷卻 −20%',dragon:'命中 +2 層剝落；目標已滿層時這一招直接算一次收割',illusion:'分身同時施放一次 30% 效果的版本（每個分身一次）'};
 function ultNotes(){for(const t of D.trees)for(const s of t.skills){if(s.type!=='大絕')continue;const add='【'+(({knight:'騎士',royal:'王族',elf:'妖精',mage:'法師',dark:'黑暗妖精',warrior:'戰士',dragon:'龍騎士',illusion:'幻術士'})[t.base]||'')+'連動】'+ULT_LINK[t.base]+(t.requiresFusionTransfer?'；融合派施放大絕也算觸發一次本職職業底（借來的強項 ×1.5，4 秒）':'')+'。';
   if(!ULT_LINK[t.base]||String(s.description).indexOf('連動】')>=0)continue;const d=String(s.description||'').replace(/。?$/,'。')+add;s.description=d;const e=C.skills.get(s.id);if(e)e.description=d;}}
 function ultCast(args,s,target){
  const b=base(),t0=target||mainT(),hasDmg=s.plan.ops.some(o=>o.kind==='hit'||o.kind==='settle');let bonus=0,oath=false,harv=false;
  let why='';try{why=CC.reason(player,s,t0);}catch(e){}if(why)return oCast.apply(this,args);
  if(b==='knight'){if(R.oath()>=3){bonus+=.2;oath=true;P.stack=0;}else R.addOath(1);}
  if(b==='dark'){if(hasDmg){bonus+=backMult();markBack(t0);}else P.stepReady=true;}
  if(b==='dragon'&&t0&&R.weakB(t0)>=5){bonus+=.6;R.clearWeakB(t0);harv=true;P.harvestAt=now();}
  if(bonus)buffX(player,'nextDamage',bonus,2,'v2ult',{charges:1});
  const rage=R.raging(),r=oCast.apply(this,args);try{delete CC.state(player).buffs['v2:v2ult:nextDamage'];}catch(e){}
  if(!r||!r.ok)return r;
  try{
   if(oath)emit('oath',{t:t0,dmg:N(r.actual)});if(harv)emit('harvest',{t:t0});
   if(b==='royal'){if(R.flagOn()){const st=CC.state(player).buffs;for(const k in st)if(k.indexOf(s.id+':')===0)st[k].until+=3;for(const x of team()){const sx=CC.state(x).buffs;for(const k in sx)if(k.indexOf(s.id+':')===0)sx[k].until+=3;}}else{P.order={type:'focus',mult:1};P.orderUntil=now()+3;P.flag=K.pt(player);}}
   if(b==='elf'){const a0=N(P.arrows);P.arrows=a0+3;if(Math.floor(a0/10)!==Math.floor((a0+3)/10)&&t0)spiritArrow(t0);}
   if(b==='mage'){R.addEle(1,t0);}
   if(b==='warrior'){R.addRage(15);if(rage){const cds=player.classPath.cooldowns||{};const left=N(cds.ult)-Date.now();if(left>0)cds.ult=Date.now()+left*.8;}}
   if(b==='dragon'&&hasDmg){for(const t of (s.plan.ops.some(o=>o.all)?ens():[t0]))R.addWeakB(t,2);}
   if(b==='illusion'&&N(r.actual)>0&&t0){for(let i=0;i<R.clones();i++)dmg(t0,N(r.actual)*.3,s.plan.channel==='magic'?'magic':'physical');}
   const tr=tree();if(tr&&tr.requiresFusionTransfer)S.linkUntil=now()+4;
   emit('ult',{s});
  }catch(e){ERR(e);}
  return r;}
 // ============================================================================
 // 七、事件：窗口效果、光環
 // ============================================================================
 const CTRL=['stun','freeze','stone','sleep','paralyze','paralysis','bind','fear','confuse','silence','magicseal','slow','slowAtk','moveSlow','attackSlow','charm','taunt'];
 function teamIncoming(c){const v=c.actor,att=c.attacker;let m=1;
  if(inWin('magicCut')&&c.kind==='magic'&&CC.shieldAmount(player,true)>0)m*=1-V.win.magicCut.v;
  if(inWin('magicCut2')&&c.kind==='magic')m*=1-V.win.magicCut2.v;
  if(v===player&&inWin('selfMagicCut')&&c.kind==='magic'&&(!V.win.selfMagicCut.shield||CC.shieldAmount(player,true)>0))m*=1-V.win.selfMagicCut.v;
  if(inWin('singleCut')&&!c.aoe)m*=1-V.win.singleCut.v;
  if(inWin('eleCut')&&ELS.includes(c.element))m*=1-V.win.eleCut.v;
  if(inDFlag(v)){if(inWin('dflagMagicCut')&&c.kind==='magic')m*=1-V.win.dflagMagicCut.v;if(inWin('dflagMeleeCut')&&(c.kind==='melee'||c.normalAttack&&c.kind!=='magic'))m*=1-V.win.dflagMeleeCut.v;if(inWin('dflagCritCut')&&(c.critical||c.crit))m*=1-V.win.dflagCritCut.v;if(inWin('dflagHeavyCut')&&c.heavy)m*=1-V.win.dflagHeavyCut.v;}
  if(v===player){if(inWin('boathCut'))m*=1-V.win.boathCut.v*R.boath();if(inWin('hitGuard'))m*=1-Math.min(.1,.01*N(V.win.hitGuard.n));if(inWin('rangedCut')&&c.kind==='ranged'&&CC.shieldAmount(player,true)>0)m*=1-V.win.rangedCut.v;
   const sl=V.seal&&att&&V.seal.get(att);if(sl&&sl>now())m*=.7;
   const es=wv('eleShield');if(es&&c.element===es.e&&CC.shieldAmount(player,true)>0)m*=.5;}
  m*=1-auraIn(c);
  c.damage*=Math.max(0,m);}
 function blockers(c){const v=c.actor,att=c.attacker;
  // 替身／分身擋下（20%）、只打替身
  const lure=V.lure&&att&&V.lure.get(att);
  if((lure&&lure>now())||((inWin('decoyTake')&&(!V.win.decoyTake.shield||CC.shieldAmount(player,true)>0))&&R.doubles()>0&&Math.random()<V.win.decoyTake.v)){c.damage=0;emit('decoyBlock',{att,kind:c.kind,x:v});return true;}
  if(v!==player&&inWin('cloneCover')&&N(V.win.cloneCover.n)>0){V.win.cloneCover.n--;c.damage=0;emit('decoyBlock',{att,kind:c.kind,x:v});return true;}
  if(v===player&&inWin('reflectOnce')&&c.kind==='magic'&&live(att)){V.win.reflectOnce.until=0;dmg(att,N(c.damage),'magic');c.damage=0;return true;}
  if(inWin('cover')&&v!==player&&c.damage>0){const w=V.win.cover;const low=w.low?team().filter(x=>x!==player&&x.cls).sort((a,b)=>hp(a)/mhp(a)-hp(b)/mhp(b))[0]:v;if(v===low){const n=c.damage*w.v;c.damage-=n;try{API().damage(player,n,{actor:att,attacker:att,type:'true',source:'class-v2-cover',redirected:true,origin:'redirect',noProc:true});}catch(e){}emit('guardBlock',{att,x:v});}}
  return false;}
 const oEv=CC.event;
 CC.event=function(name,c){
  if(!on()||!c)return oEv.apply(this,arguments);
  try{sync();}catch(e){}
  if(name==='beforeHurt'&&c.actor&&K.isTeam(c.actor)&&N(c.damage)>0){
   try{const v=c.actor;
    if(v===player&&inWin('martyr'))V.win.martyr.n=Math.min(10,N(V.win.martyr.n)+1);
    if(v===player&&inWin('reflectUp')&&P.reflectNext&&live(c.attacker))dmg(c.attacker,N(c.damage)*(V.win.reflectUp.v+N(V.cnt.share)),'physical');
    if(v===player&&P.reflectNext&&N(V.cnt.share)>0&&!inWin('reflectUp')&&live(c.attacker)){dmg(c.attacker,N(c.damage)*V.cnt.share,'physical');V.cnt.share=0;}
    if(blockers(c))return oEv.apply(this,arguments);
    teamIncoming(c);
    if(v===player&&inWin('hurtRage')){const w=V.win.hurtRage;const cut=c.damage*w.v;c.damage-=cut;R.addRage(Math.max(1,Math.round(cut/mhp(player)*100)));}
    if(v===player&&inWin('poisonWall')&&CC.shieldAmount(player,true)>0&&live(c.attacker))addPoison(c.attacker,1);
    if(v===player&&inWin('hitBackWeak')&&CC.shieldAmount(player,true)>0&&live(c.attacker))R.addWeakL(c.attacker,1);
   }catch(e){ERR(e);}
   const dodgeBefore=N((CC.state(c.actor).resources.dodge||{}).until);
   const r=oEv.apply(this,arguments);
   try{const du=N((CC.state(c.actor).resources.dodge||{}).until);if(du>dodgeBefore&&c.damage===0){const v=c.actor;emit('dodge',{actor:v,att:c.attacker});
     if(v===player){if(inWin('dodgeOath'))R.addOath(1);if(inWin('dodgePoison')&&live(c.attacker))addPoison(c.attacker,1);if(inWin('dodgeBoath')&&CC.shieldAmount(player,true)>0)R.addBoath(1);if(inWin('dodgeRage'))R.addRage(3);}}}catch(e){ERR(e);}
   return r;}
  if(name==='afterHurt'&&c.actor&&K.isTeam(c.actor)){const r=oEv.apply(this,arguments);
   try{if(N(c.actualDamage)>0&&c.origin!=='reflection'){const v=c.actor;emit('hurt',c);
     if(v===player&&inWin('lostRage')){const w=V.win.lostRage;w.acc=N(w.acc)+N(c.actualDamage)/mhp(player);while(w.acc>=w.per){w.acc-=w.per;R.addRage(w.v);}}
     if(v!==player&&inWin('allyHitOath')&&now()-N(V.win.allyHitOath.at)>=1){V.win.allyHitOath.at=now();R.addOath(1);}
     if(!(hp(v)>0)&&v!==player&&v.cls)emit('allyDown',{x:v});}}catch(e){ERR(e);}
   return r;}
  if(name==='beforeStatus'&&c.actor&&K.isTeam(c.actor)){try{const k=c.statusKind||c.kind;const w=wv('immune');
    if(w&&(w.team||c.actor===player)&&w.kinds.includes(k)&&(!w.flag||inDFlag(c.actor))){c.immune=true;c.duration=0;return;}
    if(c.actor===player&&inWin('ctrlOnce')&&CC.shieldAmount(player,true)>0&&CTRL.includes(k)){V.win.ctrlOnce.until=0;c.immune=true;c.duration=0;return;}
    if((inWin('noBreak')||inWin('noBreakMp')&&inDFlag(c.actor))&&['silence','magicseal'].includes(k)){c.immune=true;c.duration=0;return;}}catch(e){ERR(e);}
   return oEv.apply(this,arguments);}
  if((name==='beforeHit'||name==='beforeSkill')&&c.actor&&K.isTeam(c.actor)&&!c.__v2){c.__v2=1;
   const a=c.actor,t=c.target;let add=0;
   try{
    // 精靈箭（妖精本職）、借來的精靈、分身的攻擊：用 class-core 的時間戳辨認
    if(a===player&&c.source==='class-core'){
     if(base()==='elf'&&N(P.spiritAt)===now()){if(V.lastArrow!==P.spiritAt){V.lastArrow=P.spiritAt;emit('arrow',{t});}auraPre('arrowPre',c);if(V.cnt.arrowUp){add+=V.cnt.arrowUp;V.cnt.arrowUp=0;}if(V.cnt.arrowCrit){add+=critX();V.cnt.arrowCrit=0;}}
     else if(ptn()==='elf'&&N(S.spiritAt)===now()){add+=N(V.auraSpirit);const w=wv('spiritVuln');if(w&&w.t===t)add+=w.v;V.spiritSeen.add(t);if(V.lastSp!==S.spiritAt){V.lastSp=S.spiritAt;emit('spiritHit',{t});if(inWin('spiritWheel'))R.addWheel(1);}}
     else if(base()==='illusion'&&N(P.clHitAt)===now()){emit('cloneHit',{t});const w=wv('cloneVuln');if(w&&w.t===t)add+=w.v;}}
    if(a===player){
     if(inWin('allBack')||(inWin('spellBack')&&(c.skillId||c.kind==='magic'))||(inWin('teamBack'))){add+=backMult();markBack(t);}
     if(c.skillId&&ptn()==='dragon'&&R.weakL(t)>=3){const hb=ACT.reduce((n,d)=>n+(d.harvestBonus?d.harvestBonus(AM()):0),0);add+=hb;emit('harvest',{t});}
     if(inWin('noNearCut')&&CC.shieldAmount(player,true)>0&&K.freeMode()&&c.kind==='ranged'){const rr=K.cells(player,t);if(rr&&rr.d<=3)add+=.18;}
    }else if(inWin('teamBack')){add+=.25;}
    if(inDFlag(a)){const f=V.win;
     if(inWin('dflagWeak')&&R.weak(t)>0)add+=f.dflagWeak.v;
     if(inWin('dflagFlag')&&R.isFlag(t))add+=f.dflagFlag.v;
     if(inWin('dflagEle')&&ELS.includes(c.element))add+=f.dflagEle.v;
     if(inWin('dflagPoisoned')&&poison(t)>0)add+=f.dflagPoisoned.v;
     if(inWin('dflagHeavy')&&c.heavy)add+=f.dflagHeavy.v;
     if(inWin('dflagWeakCrit')&&(c.critical||c.crit)&&R.weak(t)>0)add+=f.dflagWeakCrit.v;
     if(inWin('dflagLow')&&t&&hp(t)<mhp(t)*.3)add+=f.dflagLow.v;
     if(inWin('dflagPoisonWeak')&&poison(t)>0&&R.weakL(t)>0)add+=f.dflagPoisonWeak.v;
     if(inWin('dflagPoisonMagic')&&c.kind==='magic'&&poison(t)>0)add+=f.dflagPoisonMagic.v;
     if(inWin('dflagWeakMagic')&&c.kind==='magic'&&R.weakL(t)>0)add+=f.dflagWeakMagic.v;
     if(inWin('dflagFire')&&c.element===f.dflagFire.e)add+=f.dflagFire.v;
     if(inWin('dflagCounter')&&ELS.includes(c.element)&&t&&t.e&&t.e!==c.element)add+=f.dflagCounter.v;
     if(inWin('dflagWheel')&&(S.els.has(c.element)||P.elements&&P.elements.has(c.element)))add+=f.dflagWheel.v;
     if(inWin('dflagBack')&&a===player&&(N(P.lastBack&&P.lastBack.at)===now()||N(S.backAt)===now()))add+=f.dflagBack.v;}
    if(inWin('eleUp')&&(!V.win.eleUp.e||c.element===V.win.eleUp.e))add+=V.win.eleUp.v;
    if(inWin('heavyFlag')&&c.heavy&&t===V.win.heavyFlag.t)add+=V.win.heavyFlag.v;
    if(inWin('martyrUp'))add+=V.win.martyrUp.v;
    add+=auraOut(c);
    // 誓約斬（騎士本職）：前後比對劍誓
    var oathArmed=a===player&&base()==='knight'&&N(P.stack)>=3;if(oathArmed)auraPre('oathPre',c);
    var backPre0=N(P.lastBack&&P.lastBack.at),sb0=N(S.backAt),stepR=!!(P.stepReady||S.stepReady);
    if(a===player&&stepR)auraPre('backPre',c);
   }catch(e){ERR(e);}
   if(add)c.damage*=1+add;
   const r=oEv.apply(this,arguments);
   try{if(oathArmed&&N(P.stack)<3)emit('oath',{t,dmg:c.damage});
    if(a===player&&(N(P.lastBack&&P.lastBack.at)!==backPre0||N(S.backAt)!==sb0))emit('back',{t,crit:!!c.critical,dmg:c.damage});}catch(e){ERR(e);}
   return r;}
  if(name==='directHit'&&c.actor&&K.isTeam(c.actor)&&N(c.actualDamage)>0){const r=oEv.apply(this,arguments);
   try{const a=c.actor,t=c.target;emit('hit',c);
    if(a===player){V.cnt.combo=N(V.cnt.combo)+1;if(inWin('hitGuard'))V.win.hitGuard.n=N(V.win.hitGuard.n)+1;if(inWin('invWeak'))R.addWeakL(t,1);
     if(inWin('windEdge')&&!c.skillId&&live(t))dmg(t,N(c.actualDamage)*.2,'magic',{id:'class-v2-wind',name:'風',plan:{channel:'magic'}});}
    if(inDFlag(a)){if(inWin('dflagFourth')){const w=V.four||(V.four=new WeakMap());const n=N(w.get(a))+1;w.set(a,n);if(n%4===0&&live(t))dmg(t,N(c.actualDamage)*.2,'physical');}
     if(inWin('dflagPoisonHit')&&Math.random()<V.win.dflagPoisonHit.p)addPoison(t,1);}
    if(a!==player&&inWin('flagRage')&&R.isFlag(t))R.addRage(2);
    if(c.origin==='class-chain')emit('chain',c);
   }catch(e){ERR(e);}return r;}
  if(name==='petHit'&&c.companion&&c.actualDamage==null&&!c.__v2p){c.__v2p=1;
   try{const g=c.companion,t=c.target;let add=auraPet(c);
    if(guards().includes(g)){const gb=V.guardBack&&t&&V.guardBack.get(t);if(gb&&gb>now())add+=backMult();if(inWin('guardEle')&&t&&t.e)add+=.1;
     if(inWin('dflagGuards')&&inDFlag(g)&&Math.random()<.3)add+=1;}
    let ch=0;try{ch=CC.value(g,'v2chain');}catch(e){}const pc=ACT.reduce((n,d)=>n+(d.petChain&&pets().includes(g)?d.petChain(AM()):0),0);if(Math.random()<Math.max(ch,pc))add+=1;
    if(add)c.damage*=1+add;emit('petHit',c);}catch(e){ERR(e);}
   return oEv.apply(this,arguments);}
  if(name==='onKill'){const r=oEv.apply(this,arguments);try{emit('kill',c);if(c.target){V.pois.delete(c.target);}}catch(e){ERR(e);}return r;}
  if(name==='shieldBreak'&&c.actor===player&&String(c.shieldSource||'').startsWith('class:')){const r=oEv.apply(this,arguments);
   try{const att=c.attacker||c.target;if(inWin('breakArrow')&&live(att)){V.win.breakArrow.until=0;spiritHit(att,B());}
    if(inWin('breakBack')&&R.flagOn()&&live(att)){V.win.breakBack.until=0;dmg(att,B()*(1+backMult()),'physical');markBack(att);}}catch(e){ERR(e);}return r;}
  if((name==='beforeHeal'||name==='onHeal')){const r=oEv.apply(this,arguments);if(name==='onHeal')try{emit('heal',c);}catch(e){}return r;}
  if(name==='beforeCast'&&c.actor===player){try{if(inWin('freeMp'))c.mpCost=0;if(R.raging()&&ACT.some(d=>d.costHook&&d.costHook(AM()))&&N(c.mpCost)>0){c.mpCost=0;payHp(.01);emit('pay',{});}}catch(e){}return oEv.apply(this,arguments);}
  return oEv.apply(this,arguments);
 };
 // 全隊連打：龍旗 30%、光環
 {const prev=W.__afkTeamChain;W.__afkTeamChain=function(a){let ch=0;try{ch=N(prev&&prev(a));if(!on())return ch;
   if(V.dflag&&V.dflag.until>now()&&inDFlag(a))ch=Math.max(ch,inWin('dflagChain')?V.win.dflagChain.v:.3);
   if(inWin('cryEcho'))ch=Math.max(ch,V.win.cryEcho.v);
   const m=AM();let extra=0,mul=1;for(const d of ACT){if(d.chain)extra=Math.max(extra,N(d.chain(a,m)));if(d.chainMul)mul=Math.max(mul,d.chainMul(a,m));}
   ch=Math.max(ch,extra)*mul;}catch(e){}return Math.min(.9,ch);};}
 // ============================================================================
 // 八、每 0.5 秒
 // ============================================================================
 const SIG={};
 function sig(k,v,f){if(SIG[k]===undefined){SIG[k]=v;return;}if(v!==SIG[k]){const was=SIG[k];SIG[k]=v;try{f(v,was);}catch(e){ERR(e);}}}
 function tick(){if(!on()||player.dead)return;sync();const t=now();
  // 延後的效果（無敵結束、旗倒下…）
  for(let i=LATER.length-1;i>=0;i--)if(LATER[i].at<=t){const x=LATER.splice(i,1)[0];try{x.f();}catch(e){ERR(e);}}
  poisonTick();refreshAuras();
  const m=AM();for(const d of ACT)if(d.tick)try{d.tick(m);}catch(e){ERR(e);}
  // 本職職業底、借來強項的變化 → 事件
  sig('order',N(P.orderAt),()=>emit('order',{}));
  sig('burst',N(P.burstAt),()=>emit('burst',{blood:N(P.bloodBonus)>0||false}));
  sig('wheel',S.els?S.els.size:0,(v,w)=>{if(v===0&&w>=3&&ptn()==='mage'&&!V.selfBurst)emit('wheelBurst',{});V.selfBurst=0;});
  sig('rageOn',R.raging(),(v)=>emit(v?'rageStart':'rageEnd',{}));
  sig('harvest',N(P.harvestAt),()=>emit('harvest',{t:mainT()}));
  sig('cloneN',R.clones(),(v,w)=>{if(v>w)emit('cloneAdd',{});});
  sig('cloneGone',N(P.cloneGoneAt),()=>{emit('cloneGone',{});if(inWin('cloneBomb')){const tg=mainT();const l=K.freeMode()?nearOf(tg,2).concat(tg?[tg]:[]):ens().slice(0,2);for(const x of l)dmg(x,mhp(player)*.05,'physical');}});
  sig('decoy',R.decoys(),(v,w)=>{if(v<w&&!V.decoyMine){emit('decoyBlock',{});
    if(R.flagOn()&&ACT.some(d=>d===CL['鏡廷之主'][0])&&Math.random()<.5)S.decoy=w;}});
  sig('combo',N(S.comboAt),()=>{});
  sig('scale',!!P.reflectNext,(v)=>{if(v)emit('scaleUp',{});});
  sig('markAt',N(S.markAt),()=>emit('markNew',{}));
  sig('comps',comps().length,(v,w)=>{if(v<w)emit('compDown',{});});
  sig('pay',N(V.payN),()=>{});
  // 殉道之誓：無敵結束後 5 秒全隊增傷
  if(V.win.martyr&&V.win.martyr.until<=t&&!V.win.martyr.done){V.win.martyr.done=1;const n=N(V.win.martyr.n);if(n>0)win('martyrUp',5,{v:Math.min(.2,.02*n)});}
  // 近衛盾牆：護盾還在時守衛每打 2 秒替你 +1 劍誓
  if(inWin('guardOath')&&CC.shieldAmount(player,true)>0&&guards().length&&t-N(V.win.guardOath.at)>=2){V.win.guardOath.at=t;R.addOath(1);}
  // 小王旗（第二版多插的）：全隊對它 +15%，跟原本的集火令一樣
  for(const x of ens())if(N(V.flags.get(x))>t)K.addVuln(x,'v2flag',.15,1);
  // 荒野戰弓：狂怒中精靈箭每 5 支射一次
  try{const H=W.__afkCoreHooks||(W.__afkCoreHooks={});if(!H.__v2sp){const o=H.spiritPer;H.spiritPer=function(){const want=on()&&R.raging()&&ACT.some(d=>d===CL['荒野戰弓'][1]);if(want)return 5;return typeof o==='function'?o.apply(this,arguments):(o==null?10:o);};H.__v2sp=1;}}catch(e){}
  // 王族本職的光環（守衛、寵物）倒下：殉守
 }
 setInterval(()=>{try{tick();}catch(e){ERR(e);}},500);
 // 扣 HP（payHp）也是事件：血鱗共振、龍血狂戰
 try{const a=API();if(a&&a.payHp&&!a.payHp.__v2){const o=a.payHp;a.payHp=function(who){const r=o.apply(this,arguments);try{if(who===player&&on()){V.payN=N(V.payN)+1;emit('pay',{});}}catch(e){}return r;};a.payHp.__v2=1;}}catch(e){}
 // 隊友施放大絕（應和、輪替）
 {const oc=CC.cast;CC.cast=function(id,target,selected,p){const r=oc.apply(this,arguments);try{if(p&&p!==player&&r&&r.ok){const s=C.skills.get(id);if(s&&s.type==='大絕')emit('allyUlt',{x:p});}}catch(e){}return r;};}
 // 傷害減免（龍盾龍旗）：加在面板上
 {const oR=W.recomputeStats;if(typeof oR==='function'){W.recomputeStats=function(){const r=oR.apply(this,arguments);try{if(on()&&player.d){const v=N(CC.value(player,'dr'));if(v)player.d.dr=N(player.d.dr)+v;}}catch(e){}return r;};try{(0,eval)('recomputeStats = window.recomputeStats');}catch(e){}}}
 // ============================================================================
 // 九、啟動
 // ============================================================================
 let stats={};
 try{stats.dragons=rewriteDragons();}catch(e){ERR(e);}
 try{stats.auras=rewriteAuras();}catch(e){ERR(e);}
 try{stats.ults=rewriteUlts();ultNotes();}catch(e){ERR(e);}
 CC.__v2={stats,SCH,AUR,F1,F2,CL,R,V:()=>V,emit,poison,ACT:()=>ACT,win,inWin};
})(window);
