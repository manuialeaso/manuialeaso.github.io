var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());'use strict';
// 11-30 Ping：核心機制（測試版，只開給測試裝置）
// 12-02 第四版（Ping 02:30 修訂）：職業底加上劍痕、王旗 8×8、精靈箭、影步；不用攻速、爆擊率，改成「連打 2 下」與爆擊傷害；
//   元素輪盤連武器特效的屬性也算；剝落跟鎖鏈劍弱點曝光疊加；分身帶著你的幻覺效果；32 個本職流派的招牌效果；血脈連動。
//   做法：包住 LineageClassCombat.event，在「打出去／被打／治療」時套用加成；不改存檔、不改招式資料。
(function(W){var __pi=__P.e(18163);try{
 const ERR=e=>{var __pi=__P.e(18108);try{try{const l=W.__afkCoreErr||(W.__afkCoreErr=[]);if(l.length<50)l.push('class-cores.js: '+String(e&&e.stack||e).slice(0,300));}catch(x){}}finally{__P.x(__pi)}};
 const CC=W.LineageClassCombat,C=W.LineageClassCore;if(!CC||!C||CC.__cores)return;
 const N=v=>Number(v)||0,T=()=>N(typeof state!=='undefined'&&state.ticks)/10;
 const hp=x=>N(x===player?x.hp:x.curHp==null?x.hp:x.curHp),mhp=x=>N(x.mhp||x.maxHp)||1;
 const live=x=>!!(x&&!x.dead&&!x._dead&&!x._downed&&hp(x)>0);
 const API=()=>W.AFK_RELIC_RUNTIME&&AFK_RELIC_RUNTIME.api;
 const mobs=()=>(typeof mapState!=='undefined'&&mapState.mobs||[]).filter(live);
 const team=()=>{var __pi=__P.e(18109);try{try{return CC.team();}catch(e){return [player];}}finally{__P.x(__pi)}};
 const isTeam=x=>!!x&&(x===player||(player.allies||[]).includes(x));
 const typeOf=k=>k==='magic'?'magic':k==='melee'||k==='ranged'||k==='physical'?'phys':'';
 let on=false;
 // 測試用計數（W.__afkCoreTrace 存在時才記）
 const TRC=(k,v)=>{var __pi=__P.e(18110);try{const t=W.__afkCoreTrace;if(!t)return;const e=t[k]||(t[k]={n:0,max:-Infinity,min:Infinity});e.n++;if(v!=null){if(v>e.max)e.max=v;if(v<e.min)e.min=v;}}finally{__P.x(__pi)}};
 // ---------- 每個目標的狀態 ----------
 const MS=new WeakMap();const ms=t=>{var __pi=__P.e(18111);try{let s=MS.get(t);if(!s){s={phys:-99,magic:-99,vuln:{},weak:0,weakAt:0,poison:0,poisonUntil:0,exSeen:0,conf:0};MS.set(t,s);}return s;}finally{__P.x(__pi)}};
 function addVuln(t,key,value,sec){var __pi=__P.e(18112);try{if(!t)return;TRC('vuln:'+key,value);ms(t).vuln[key]={value,until:T()+sec};}finally{__P.x(__pi)}}
 function vulnOf(t){var __pi=__P.e(18113);try{const v=ms(t).vuln,now=T();let n=0;for(const k in v){if(v[k].until>now)n+=v[k].value;else delete v[k];}return Math.min(.5+N(hv('vulnCap',0)),n);}finally{__P.x(__pi)}}
 // ---------- 混傷共鳴 ----------
 const mix={phys:0,magic:0,at:0};
 function teamMixed(){var __pi=__P.e(18114);try{const now=T();const d=Math.exp(-(now-mix.at)/30);mix.phys*=d;mix.magic*=d;mix.at=now;const s=mix.phys+mix.magic;return s>0&&mix.phys/s>=.25&&mix.magic/s>=.25;}finally{__P.x(__pi)}}
 const mixB=(team)=>(team?.15:.10)+N(hv('mixAdd',0));
 function isMixed(t){var __pi=__P.e(18115);try{const s=ms(t),now=T();return now-s.phys<=4&&now-s.magic<=4;}finally{__P.x(__pi)}}
 // ---------- 玩家核心狀態 ----------
 const FRESH=()=>({stack:0,rage:0,rageUntil:0,raging:false,burstUntil:0,halfNext:false,lastBack:null,order:null,orderUntil:0,orderAt:0,flag:null,mark:null,markExt:false,
  season:0,seasonAt:0,prevSeason:-1,prevUntil:0,stars:0,barrierUntil:0,shadow:0,guardFlag:false,phrase:0,phraseAt:0,phraseCnt:0,soulUntil:0,hits:0,gale:0,galeAt:0,pierceUntil:0,
  seq:0,scars:[],shieldUntil:0,invUntil:0,lightPool:0,arrows:0,residue:null,stepReady:false,stepAt:0,decoyUntil:0,killBack:false,warRise:false,reflectNext:false,
  bloodPaid:0,bloodBurstAt:0,bloodBonus:0,segN:0,seg:0,clHitAt:0,lastT:null,lastDmg:0,taken:[]});
 const P=Object.assign({stackAt:0,elements:new Set(),clones:0,cl:[],cloneAt:0,bloodAt:0,lastNear:0,once:{}},FRESH());
 const route=()=>player&&player.classPath&&player.classPath.route||'';
 const tree=()=>{var __pi=__P.e(18116);try{try{return C.tree(player);}catch(e){return null;}}finally{__P.x(__pi)}};
 const cls=()=>{const t=tree();return t?t.base:'';};
 const sch=()=>{var __pi=__P.e(18117);try{const m=/^v3_[a-z]+_(\d+)$/.exec(route());return m?+m[1]:-1;}finally{__P.x(__pi)}};   // 本職派編號 0..31；融合派 -1
 const G=()=>W.GiranCombat;
 function freeMode(){var __pi=__P.e(18118);try{try{return !!(G()&&G().inWorld()&&G().field&&G().field.ready());}catch(e){return false;}}finally{__P.x(__pi)}}
 function cells(a,b){var __pi=__P.e(18119);try{const g=G();const p=g&&g.point(a),q=g&&g.point(b);if(!p||!q)return null;return {d:Math.max(Math.abs(p.x-q.x),Math.abs(p.y-q.y)),p,q};}finally{__P.x(__pi)}}
 const B=()=>{var __pi=__P.e(18120);try{try{return CC.baseline(player);}catch(e){return 100;}}finally{__P.x(__pi)}};
 const SK={id:'class-core',name:'核心',plan:{channel:'magic'}};
 function log(msg){var __pi=__P.e(18121);try{TRC('log:'+String(msg).split(/[：:！]/)[0]);try{if(!state.ff&&typeof logSys==='function')logSys('<span class="text-cyan-300">'+msg+'</span>');}catch(e){}}finally{__P.x(__pi)}}
 const ORDER={4:'focus',5:'guard',6:'focus',7:'focus'};
 const DIRS=[[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1]];
 // ---------- 12-02 第四版工具 ----------
 // 巔峰、命脈、星脈（afk-paragon10k）掛進來的數值
 const HK=()=>W.__afkCoreHooks||{},hv=(k,d,...a)=>{var __pi=__P.e(18122);try{const f=HK()[k];if(f==null)return d;try{const v=typeof f==='function'?f(...a):f;return v==null?d:v;}catch(e){return d;}}finally{__P.x(__pi)}};
 const blood=k=>{var __pi=__P.e(18123);try{try{const b=W.LineageBloodline;return !!(b&&b.has&&b.has(player,k));}catch(e){return false;}}finally{__P.x(__pi)}};
 const isFour=m=>{var __pi=__P.e(18124);try{try{const b=W.LineageBloodline;return !!(b&&b.isFour&&b.isFour(m));}catch(e){return false;}}finally{__P.x(__pi)}};
 const isBoss=m=>!!(m&&(m.boss||m.isBoss||m.rank==='boss'));
 const curTarget=()=>{var __pi=__P.e(18125);try{try{const t=mapState.mobs[mapState.targetIdx];return live(t)?t:null;}catch(e){return null;}}finally{__P.x(__pi)}};
 const pt=x=>{var __pi=__P.e(18126);try{try{const g=G();return g&&g.point(x)||null;}catch(e){return null;}}finally{__P.x(__pi)}};
 const near=(a,b,r)=>{var __pi=__P.e(18127);try{if(!freeMode())return true;const d=cells(a,b);return !d||d.d<=r;}finally{__P.x(__pi)}};
 function others(t,n){var __pi=__P.e(18129);try{const list=mobs().filter(m=>m!==t);if(freeMode()&&t)list.sort((a,b)=>{var __pi=__P.e(18128);try{const x=cells(t,a),y=cells(t,b);return (x?x.d:99)-(y?y.d:99);}finally{__P.x(__pi)}});return list.slice(0,n);}finally{__P.x(__pi)}}
 function rows(t){var __pi=__P.e(18130);try{const l=mobs().filter(m=>m!==t);return l.length?[l[0],l[l.length-1]].filter((m,i,a)=>a.indexOf(m)===i):[];}finally{__P.x(__pi)}}   // 次元：前、後兩排各 1 隻
 function comps(){var __pi=__P.e(18131);try{const a=API();if(!a)return [];let g=[];try{g=typeof guardAliveList==='function'?guardAliveList():(player.guards||[]);}catch(e){}
  try{return [...new Set([].concat(a.pets(player)||[],a.summons(player)||[],g||[]))].filter(live);}catch(e){return [];}}finally{__P.x(__pi)}}
 // 暈眩：對頭目改成 0.3 秒硬直，同一頭目 10 秒最多一次
 const stunAt=new WeakMap();
 function stun(m,sec){var __pi=__P.e(18132);try{TRC('stun');const a=API();if(!a||!live(m))return;if(isBoss(m)){const l=stunAt.get(m);if(l!=null&&T()-l<10)return;stunAt.set(m,T());sec=.3;}try{a.status(m,'stun',sec);}catch(e){}}finally{__P.x(__pi)}}
 // 爆擊傷害 +X：只在這一下真的爆擊時算
 function critBoost(c,pts){var __pi=__P.e(18133);try{if(!c||!c.critical)return 1;const k=c.kind==='magic'?'magicCritDmg':c.kind==='ranged'?'rangedCritDmg':'meleeCritDmg';const cd=N(player.d&&player.d[k]);return (1+(cd+pts)/100)/(1+cd/100);}finally{__P.x(__pi)}}
 function hit(t,amount,type,who){var __pi=__P.e(18134);try{const a=API();if(!a||!live(t)||!(amount>0))return 0;amount*=1+N(hv('core',0));TRC('hit');try{return N(a.damage(t,amount,{actor:who||player,type:type||'physical',source:'class-core'}));}catch(e){return 0;}}finally{__P.x(__pi)}}
 function heal(x,amount){var __pi=__P.e(18135);try{amount*=1+N(hv('core',0));TRC('heal');const a=API();if(a&&live(x)&&amount>0)try{a.heal(x,amount,{owner:player,source:'class-core'});}catch(e){}}finally{__P.x(__pi)}}
 function pay(f){var __pi=__P.e(18136);try{TRC('pay');const a=API();return a?N(a.payHp(player,mhp(player)*f)):0;}finally{__P.x(__pi)}}
 const lowestN=n=>team().filter(live).sort((a,b)=>hp(a)/mhp(a)-hp(b)/mhp(b)).slice(0,n);
 // 連打 2 下：照一般攻擊再打一下（可觸發武器特效），連打出來的那一下不會再連打
 let chainDepth=0;
 function chain(a,t,dmg){var __pi=__P.e(18138);try{if(chainDepth>0||!live(t))return;TRC(a===player?'chain:me':'chain:ally');setTimeout(()=>{var __pi=__P.e(18137);try{if(!on||!live(t)||!a||(a!==player&&!live(a))||(a===player&&player.dead))return;chainDepth++;try{const ap=API();let d=0;
   try{if(ap&&ap.attack&&a.eq&&a.eq.wpn)d=N(ap.attack(a,t,{origin:'class-chain'}));}catch(e){}
   if(!(d>0)&&dmg>0)hit(t,dmg,'physical',a);}catch(e){}finally{chainDepth--;}}finally{__P.x(__pi)}},140);}finally{__P.x(__pi)}}
 const seasonW=s=>P.season===s?1:(P.prevSeason===s&&T()<P.prevUntil?.5:0);
 const phraseOn=i=>(P.phrase===i&&T()-P.phraseAt<12)||T()<P.soulUntil;
 const otype=x=>!!P.order&&(P.order.type===x||!!P.order.all);
 const flagOn=()=>cls()==='royal'&&!!P.order&&T()<P.orderUntil;
 function inFlag(x){var __pi=__P.e(18139);try{if(!freeMode()||!P.flag)return true;const q=pt(x);if(!q)return true;return Math.max(Math.abs(q.x-P.flag.x),Math.abs(q.y-P.flag.y))<=4;}finally{__P.x(__pi)}}   // 8×8
 // 幻覺：歐吉／巫妖／鑽石高崙
 let ILL=null;
 function ill(){var __pi=__P.e(18140);try{if(!ILL||!Object.keys(ILL).length){ILL={};try{for(const k in DB.skills){const s=String(DB.skills[k].n||'');if(/幻覺：歐吉/.test(s))ILL.ogre=k;else if(/幻覺：巫妖/.test(s))ILL.lich=k;else if(/幻覺：鑽石高崙/.test(s))ILL.golem=k;}}catch(e){}}
  const b=player.buffs||{},r={};for(const x in ILL)r[x]=N(b[ILL[x]])>0;return r;}finally{__P.x(__pi)}}
 // 王族血脈：站在王旗範圍內的人，被鮮血皇帝吸的量減半
 W.__afkFlagDrain=e=>{var __pi=__P.e(18141);try{try{return on&&blood('royal')&&flagOn()&&inFlag(e)?.5:1;}catch(x){return 1;}}finally{__P.x(__pi)}};
 // ---------- 分身（12-01）----------
 function cloneAdd(){var __pi=__P.e(18142);try{TRC('clone');const now=T();P.cl.push({until:now+10,hits:freeMode()?3:1,id:Math.random()});P.clones=P.cl.length;}finally{__P.x(__pi)}}
 function cloneGone(x,why,att){var __pi=__P.e(18143);try{const i=P.cl.indexOf(x);if(i<0)return;P.cl.splice(i,1);P.clones=P.cl.length;
  P.cloneGoneAt=T();P.cloneGoneBy=att||null;
  if(sch()===28&&live(P.lastT)){const ap=API();try{if(ap)ap.damage(P.lastT,P.lastDmg*.3*N(hv('cloneFinal',3)),{actor:player,type:'physical',source:'class-core'});}catch(e){}}
  if(sch()===31){const ap0=API();for(const m of (live(att)?[att]:mobs().slice(0,3)))ms(m).conf=T()+5;}
  if(sch()===31){const ap=API();const tg=live(att)?[att]:mobs().slice(0,3);for(const m of tg){try{if(ap)ap.damage(m,B()*1.2,{actor:player,type:'magic',source:'class-core'});}catch(e){}}}}finally{__P.x(__pi)}}
 const CLN=[];let clRaf=0;
 // 融合版角色是 GPU 畫布畫的（dimension-map/gpu-sprites.js 讀 .dm-placed 節點）：
 // 走路幀放在 .dm-stride 子元素的 dmImage 屬性（cloneNode 不會複製），每幀從本尊同步過去，分身才畫得出來。
 function cloneSync(n,s2){var __pi=__P.e(18145);try{
  const keep=' afk-core-clone';if(n.className!==s2.className+keep)n.className=s2.className+keep;
  n.querySelectorAll('.afk-cfx').forEach(e=>e.remove());
  const a=s2.querySelector(':scope > .dm-stride');let b=n.querySelector(':scope > .dm-stride');
  if(a){if(!b||b.childElementCount!==a.childElementCount){const c=a.cloneNode(true);if(b)b.replaceWith(c);else n.appendChild(c);b=c;}
   for(let i=0;i<a.children.length;i++){const x=a.children[i],y=b.children[i];y.dmImage=x.dmImage;y.hidden=x.hidden;if(y.getAttribute('style')!==x.getAttribute('style'))y.setAttribute('style',x.getAttribute('style')||'');if(y.className!==x.className)y.className=x.className;}}
  else if(b)b.remove();
  const SEL=':scope > img';const ia=s2.querySelectorAll(SEL),ib=n.querySelectorAll(SEL);
  if(ia.length!==ib.length){ib.forEach(e=>e.remove());ia.forEach(e=>n.appendChild(e.cloneNode(false)));}
  else ia.forEach((x,i)=>{var __pi=__P.e(18144);try{const y=ib[i];if(y.src!==x.src)y.src=x.src;if(y.className!==x.className)y.className=x.className;if(y.getAttribute('style')!==x.getAttribute('style'))y.setAttribute('style',x.getAttribute('style')||'');}finally{__P.x(__pi)}});
 }finally{__P.x(__pi)}}
 function cloneDraw(){var __pi=__P.e(18148);try{
  try{let b=document.getElementById('afk-clone-badge');if(P.cl.length&&!state.ff){if(!b){b=document.createElement('div');b.id='afk-clone-badge';b.style.cssText='position:fixed;left:8px;top:46px;z-index:60;padding:2px 8px;border:1px solid #a78bfa;border-radius:6px;color:#ede9fe;background:rgba(46,16,101,.82);font-size:13px;font-weight:700;pointer-events:none;box-shadow:0 0 8px rgba(167,139,250,.6)';document.body.appendChild(b);}const hits=P.cl.reduce((n,x)=>n+Math.max(0,x.hits),0);b.textContent='👥 幻象分身 ×'+P.cl.length+'（可再擋 '+hits+' 下）';b.style.display='';}else if(b)b.style.display='none';}catch(e){}
  try{for(let i=CLN.length-1;i>=0;i--)if(!CLN[i].isConnected)CLN.splice(i,1);const src=document.getElementById('player-morph-sprite');const want=src&&!state.ff?P.cl.length:0;
   while(CLN.length>want){const n=CLN.pop();n.remove();}
   while(CLN.length<want){const n=src.cloneNode(true);n.removeAttribute('id');n.classList.add('afk-core-clone');n.setAttribute('aria-hidden','true');n.style.pointerEvents='none';n.style.opacity='.55';n.style.filter='hue-rotate(200deg) saturate(1.6) drop-shadow(0 0 6px #a78bfa)';src.parentNode.insertBefore(n,src);CLN.push(n);}
   if(CLN.length&&!clRaf){const step=()=>{var __pi=__P.e(18147);try{clRaf=0;if(!CLN.length)return;const s2=document.getElementById('player-morph-sprite');if(!s2){return;}const tr=s2.style.translate||'';const z=s2.style.zIndex;
     const cs=getComputedStyle(s2);CLN.forEach((n,i)=>{var __pi=__P.e(18146);try{const dx=(i===0?-38:38),t=T(),bob=Math.sin(t*3+i)*3;n.style.position=cs.position;n.style.left=cs.left;n.style.top=cs.top;n.style.bottom=cs.bottom;n.style.width=cs.width;n.style.height=cs.height;const sp=tr.lastIndexOf(' ');n.style.translate=tr&&sp>0?('calc('+tr.slice(0,sp)+' + '+dx+'px) calc('+tr.slice(sp+1)+' + '+bob+'px)'):(dx+'px '+bob+'px');n.style.zIndex=z;cloneSync(n,s2);
      if(n.parentNode!==s2.parentNode)s2.parentNode.insertBefore(n,s2);}finally{__P.x(__pi)}});
     clRaf=requestAnimationFrame(step);}finally{__P.x(__pi)}};clRaf=requestAnimationFrame(step);}
  }catch(e){}}finally{__P.x(__pi)}}
 // ---------- 冷卻重置（12-01）----------
 function cdReset(names){var __pi=__P.e(18149);try{try{const cds=player.classPath&&player.classPath.cooldowns,M=CC.__mobility&&CC.__mobility.MOB,now=Date.now();if(!cds||!M)return 0;let n=0;
  for(const [id,m] of M){if(!id.startsWith(route()+'_'))continue;const nm=m.def&&m.def.name||'';if(names&&names.indexOf(nm)<0)continue;if(N(cds[id])>now){cds[id]=now;n++;}}return n;}catch(e){return 0;}}finally{__P.x(__pi)}}
 // ---------- 每 0.5 秒的節拍 ----------
 function tick(){var __pi=__P.e(18150);try{
  if(!on||typeof player==='undefined'||!player||!player.classPath||player.dead)return;const now=T(),c=cls(),n=sch(),ML=mobs();
  // 換流派時，上一個流派留下的層數、怒氣、季節、號令…全部歸零
  {const r=route();if(P.lastRoute!==r){const was=P.lastRoute;P.lastRoute=r;if(was!=null){Object.assign(P,FRESH());P.elements.clear();P.cl.length=0;P.clones=0;}}}
  if(!ML.length)P.once={};   // 「每場一次」：場上沒有怪就算下一場
  // 收割後下一招冷卻減半（自動施放也算）
  {const cds=player.classPath.cooldowns||{},snap=P.cdSnap||{},dn=Date.now();if(P.halfNext){for(const k in cds){if(k==='ult'||k.startsWith('dragon'))continue;if(N(cds[k])>dn&&cds[k]!==snap[k]){cds[k]=dn+(cds[k]-dn)/2;P.halfNext=false;log('收割：這招冷卻減半');break;}}}P.cdSnap=Object.assign({},cds);}
  P.taken=P.taken.filter(x=>now-x.at<=3);
  // ── 騎士 劍痕（自由走動）──
  if(P.scars.length){P.scars=P.scars.filter(s=>now<s.until);for(const s of P.scars){
    for(const m of ML){const q=pt(m);if(q&&Math.max(Math.abs(q.x-s.x),Math.abs(q.y-s.y))<=1)hit(m,B()*.2*.5,'physical');}
    if(s.holy)for(const x of team()){const q=pt(x);if(live(x)&&q&&Math.max(Math.abs(q.x-s.x),Math.abs(q.y-s.y))<=2)heal(x,mhp(x)*.01);}}}
  if(n===3&&P.stack<3&&now-P.bloodAt>=3&&hp(player)>mhp(player)*.5){P.bloodAt=now;pay(.02);P.stack++;}
  // ── 王族 王旗 ──
  if(c==='royal'&&now-P.orderAt>=15-N(P.flagCut)){P.orderAt=now;P.flagCut=0;const type=n<0?'haste':(ORDER[n]||'focus');let mult=1,dur=6;
   if(n===7){pay(.05);mult=1.5;dur=9;}
   P.order={type,mult:mult*N(hv('orderMult',1)),all:!!hv('orderAll',false)};P.orderUntil=now+dur;P.flag=pt(player);P.mark=null;P.markExt=false;
   if(n===6)for(const x of team())if(live(x)&&inFlag(x))heal(x,mhp(x)*.03);
   if(blood('royal')&&N(W.__afkRoyalLast)>0){const d=N(W.__afkRoyalLast)*.5,g=W.LineageGrowth;if(g&&g.secondaryHit)for(const m of ML){try{g.secondaryHit(player,m,d,'phys');g.secondaryHit(player,m,d,'magic');}catch(e){}}log('鮮血皇帝：插旗再降一次血雨');}
   log('王旗：'+({focus:'集火',guard:'固守',haste:'疾行'})[type]+(freeMode()?'（旗子周圍 8×8）':''));}
  const fo=flagOn();
  if(!fo&&P.flagWas&&n===6&&P.lightPool>0){const L=team().filter(live);for(const x of L)heal(x,P.lightPool/L.length);P.lightPool=0;log('光輝之旗：護盾爆開，治療全隊');}
  P.flagWas=fo;
  if(fo&&otype('focus')){
   if(!live(P.mark)){if(P.mark&&n===4&&!P.markExt){const big=ML.slice().sort((a,b)=>mhp(b)-mhp(a))[0];P.markExt=true;if(big){P.mark=big;P.orderUntil+=3;log('征服之旗：轉插到 '+(big.n||'最強的怪')+'，延長 3 秒');}}else P.mark=curTarget();}
   const t=P.mark;if(live(t)){const base=n===4?.2:.15;addVuln(t,'royal',(base+(n===4&&isMixed(t)?.1:0))*P.order.mult,1);}}
  if(n===5){const k=comps().length;if(fo&&P.compN!=null&&k<P.compN&&!P.once.royalInv){P.once.royalInv=1;P.invUntil=now+3;log('守誓之牆：護衛倒下，全隊 3 秒無敵');}P.compN=k;}
  // ── 妖精 ──
  if(n===8){const t=curTarget();const r=freeMode()&&t?cells(player,t):null;const nr=r&&r.d<=2;
   if(nr){P.lastNear=now;P.gale=0;}else if(now-P.galeAt>=3&&now>=P.pierceUntil){P.galeAt=now;P.gale=Math.min(3,P.gale+1);if(P.gale>=3){P.pierceUntil=now+5;log('風之軌跡：5 秒內每一箭穿透');}}
   if(P.pierceUntil&&now>=P.pierceUntil&&P.gale>=3)P.gale=0;}
  if(n===9&&now-P.seasonAt>=10){P.prevSeason=P.season;P.prevUntil=now+5;P.seasonAt=now;P.season=(P.season+1)%4;log('四季：'+['春','夏','秋','冬'][P.season]);}
  if(n===9&&seasonW(1))for(const m of ML)addVuln(m,'summer',.08*seasonW(1),1);
  if(n===9&&seasonW(3)&&Math.floor(now*2)%4===0){const a=API();if(a)for(const m of ML)try{a.status(m,'slow',2,20*seasonW(3));}catch(e){}}
  // ── 黑暗妖精 影步 ──
  if(c==='dark'&&!P.stepReady&&now-P.stepAt>=N(hv('stepCd',8))){P.stepReady=true;}
  // ── 戰士 狂怒 ──
  if(c==='warrior'&&P.rage>=100&&now>=P.rageUntil){P.rageUntil=now+8+N(hv('rageAdd',0));P.rage=0;P.raging=true;P.rageAt=now;log('狂怒！');
   if(n===22){const a=API();for(const x of team())if(live(x)&&a)try{a.mp(x,N(x.mmp)*.1);}catch(e){}log('震地戰吼：全隊回魔');}}
  if(c==='warrior'&&P.raging&&now>=P.rageUntil){P.raging=false;
   if(n===20){for(const m of ML){if(!near(player,m,3))continue;hit(m,B()*1.5,'physical');stun(m,.5);}log('泰坦踏地');}
   if(n===21&&P.warRise){P.warRise=false;heal(player,mhp(player)*.2);log('不倒：狂怒結束，回復 20% HP');}}
  if(n===22&&now<P.rageUntil)for(const m of ML)if(near(player,m,3))addVuln(m,'warcry',.12,1);
  // ── 龍語祭司 ──
  if(n===26&&now-P.phraseAt>=12){P.phraseAt=now;P.phrase=(P.phrase+1)%4;P.phraseCnt++;log('龍語：'+['抗性','回復','迅擊','破鱗'][P.phrase]);
   if(P.phraseCnt>=4){P.phraseCnt=0;P.soulUntil=now+6;log('龍魂降臨：四句同時生效 6 秒');}
   if(phraseOn(1))for(const x of team())if(live(x))heal(x,mhp(x)*.03);}
  if(n===26&&phraseOn(3))for(const m of ML)addVuln(m,'dragonword',.12,1);
  // ── 幻術士 分身 ──
  if(c==='illusion'){for(const x of P.cl.slice())if(now>=x.until)cloneGone(x,'time');
   if(now-P.cloneAt>=20&&P.cl.length<N(hv('cloneCap',2))){P.cloneAt=now;cloneAdd();}
   if(n===31&&P.cl.length<N(hv('cloneCap',2))&&now-P.bloodAt>=10&&hp(player)>mhp(player)*.5){P.bloodAt=now;pay(.03);cloneAdd();}
   // 分身帶著你的幻覺效果，照你的數值打（自由走動；幻刃術士改成跟著你出手）
   if(P.cl.length&&n!==28&&freeMode()&&now-P.clHitAt>=2){P.clHitAt=now;const t=curTarget();if(t){const ib=ill();const mult=.15*(1+(ib.ogre?.2:0)+(ib.lich?.2:0))*(blood('illusion')?1.15:1)*N(hv('cloneMult',1));for(let i=0;i<P.cl.length;i++)hit(t,B()*mult,ib.lich&&!ib.ogre?'magic':'physical');}}}
  else if(P.cl.length){P.cl.length=0;}
  P.clones=P.cl.length;cloneDraw();
  if(n===29&&P.clones>0)for(const m of ML)if(near(player,m,1)||!freeMode())addVuln(m,'mirror',.10,1);
 }finally{__P.x(__pi)}}
 setInterval(()=>{try{tick();}catch(e){ERR(e);}},500);
 // ---------- 出手加成 ----------
 function outgoing(c){var __pi=__P.e(18151);try{
  const a=c.actor,t=c.target;if(!isTeam(a)||!t||!(c.damage>0))return;
  const now=T(),pk=player.classPath?cls():'',pn=player.classPath?sch():-99;let m=1,ch=0;
  if(isMixed(t))m*=1+mixB(teamMixed());   // 混傷共鳴（全隊）
  m*=1+vulnOf(t);                            // 易傷（全隊）
  // 全隊連打：王旗疾行、戰吼、龍語迅擊、夢醒（寵物流派）
  if(pk==='royal'&&P.order&&now<P.orderUntil&&otype('haste')&&inFlag(a))ch=Math.max(ch,.10*P.order.mult);
  if(pn===22&&now<P.rageUntil)ch=Math.max(ch,.15);
  if(pn===26&&phraseOn(2))ch=Math.max(ch,.10);
  if(typeof W.__afkTeamChain==='function')ch=Math.max(ch,N(W.__afkTeamChain(a)));
  if(ch>0)ch+=N(hv('chainAdd',0));
  if(a!==player||!player.classPath){c.damage*=m;if(ch>0&&!chainDepth&&Math.random()<ch)chain(a,t,c.damage);return;}
  const k=pk,n=pn,skill=!!c.skillId,free=freeMode();let flat=0,dimHolyHeal=false;const m0=m;
  // 騎士 誓約斬
  if(k==='knight'&&n!==1&&P.stack>=3){let x=1.6;
   if(n===3)x+=Math.min(.6,Math.floor((1-hp(player)/mhp(player))*10)*.1);
   if(n===0){if(P.seq>=4){P.seq=0;for(const mm of mobs()){hit(mm,B()*2,'magic');addVuln(mm,'cross',.10,5);}log('元素十字斬');}else{x*=1.3;log('劍印附魔：'+['火','水','風','地'][P.seq]);P.seq++;}}
   if(blood('knight'))flat+=P.taken.reduce((s,y)=>s+y.v,0)*.3*.2;
   P.stack=Math.min(3,N(hv('oathKeep',0)));P.oathT=t;P.oathAt=now;if(isBoss(t))x*=1+N(hv('oathBoss',0));
   if(free){const q=pt(t);if(q)P.scars.push({x:q.x,y:q.y,until:now+3,holy:n===2});}else{addVuln(t,'scar',.10,3);if(n===2)dimHolyHeal=true;}
   m*=x;}
  if(k==='royal'&&P.order&&now<P.orderUntil&&otype('focus')&&n===4)m*=1.15;
  if(k==='elf'){let r=free?cells(player,t):null;let bonus=r?Math.min((n===8?.4:.3)+N(hv('distAdd',0)),r.d*.03)-(r.d<=3?.15:0):.15;if(n===11)bonus*=1.5;m*=1+bonus;
   if(n===11&&!skill&&c.kind==='ranged')pay(.005);
   if(n===8&&!skill&&P.gale>0)ch=Math.max(ch,.1*P.gale);}
  if(k==='mage'){if(now<P.burstUntil&&n===12)m*=1.2;if(n===12&&skill&&P.residue&&c.element===P.residue){m*=1.5;P.residue=null;}}
  if(k==='dark'){let back=false;
   if(P.stepReady){back=true;P.stepReady=false;P.stepAt=now;}
   else if(n===16&&P.killBack){P.killBack=false;back=true;}
   else if(free){const r=cells(player,t);if(r&&r.d<=2){const h=N(r.q.heading),[bx,by]=DIRS[h]||[0,1];back=(r.p.x-r.q.x)*bx+(r.p.y-r.q.y)*by<0;}}
   else{P.hits++;back=P.hits%3===0;}
   if(back){P.lastBack={t,at:now,crit:!!c.critical};const b=(n===19?.7:.4)+N(hv('backAdd',0,t));if(n===19)pay(.01);m*=(1+b)*critBoost(c,50);if(n===19&&c.critical)P.vamp=true;}
   else if(blood('dark')&&c.main===false&&P.lastBack&&P.lastBack.t===t&&P.lastBack.crit&&now-P.lastBack.at<=1)m*=1.4*critBoost(c,50);}
  if(k==='warrior'){if(now<P.rageUntil){ch=Math.max(ch,blood('warrior')&&isFour(t)?.5:.3);if(n===20&&(c.heavy||skill))m*=1.3;}
   if(n===23)m*=1+Math.min(.27,Math.floor((1-hp(player)/mhp(player))*10)*.03);}
  if(k==='dragon'&&skill&&n!==25){const s=ms(t);if(s.weak>=5){m*=1.6;s.weak=0;P.harvestAt=now;
    if(n===24){P.halfNext=true;const o=others(t,1)[0];if(o){const so=ms(o);so.weak=Math.min(5,so.weak+2);}}
    if(n===27&&P.bloodPaid>0){heal(player,P.bloodPaid*.5);P.bloodPaid=0;}
    if(blood('dragon'))for(const mm of mobs())if(mm!==t){const so=ms(mm);so.weak=Math.min(5,so.weak+1);}}}
  if(k==='illusion'&&!free&&P.clones>0){const ib=ill();if(ib.ogre&&c.kind!=='magic')m*=1.04;if(ib.lich&&c.kind==='magic')m*=1.04;}
  {const mp=m/m0;if(mp>1)m=m0*(1+(mp-1)*(1+N(hv('base',0))));}
  TRC('out:'+k,m/m0);TRC('outAll',m);
  c.damage=c.damage*m+flat;
  if(dimHolyHeal){const L=lowestN(3);for(const x of L)heal(x,c.damage*.2/L.length);}
  if(ch>0&&!chainDepth&&Math.random()<ch+N(hv('chainAdd',0)))chain(player,t,c.damage);
 }finally{__P.x(__pi)}}
 // ---------- 被打 ----------
 function incoming(c){var __pi=__P.e(18152);try{
  const v=c.actor;if(!isTeam(v)||!(c.damage>0))return;const now=T(),k=cls(),n=sch();if(!player.classPath)return;let m=1;const att=c.attacker;
  if(now<P.invUntil){c.damage=0;return;}
  if(att&&ms(att).conf>now&&Math.random()<.3){c.damage=0;return;}   // 碎鏡：怪打到自己人
  if(k==='royal'&&P.order&&now<P.orderUntil&&otype('guard')&&v!==player&&inFlag(v))m*=1-.2*P.order.mult;
  if(n===9&&seasonW(2))m*=1-.1*seasonW(2);
  if(n===13){m*=1-.02*P.stars;if(now<P.barrierUntil)m*=.7;}
  if(n===26&&phraseOn(0))m*=.92;
  if(n===29&&P.clones>0){m*=.9;if(c.kind==='magic'&&live(att)&&Math.random()<.2){hit(att,c.damage,'magic');c.damage=0;return;}}
  if(n===18&&P.guardFlag&&v!==player){const low=lowestN(1)[0];if(v===low){P.guardFlag=false;c.damage=0;if(live(att))hit(att,B(),'physical');log('夜幕披風：替隊友擋下並反擊');return;}}
  if(v===player){
   if(k==='knight'&&n===1)m*=1-.04*P.stack;
   if(k==='warrior'&&now<P.rageUntil)m*=n===21?.7:.85;
   if(k==='dragon'&&n===25){const t=curTarget();m*=1-.03*(t?ms(t).weak:0);if(P.reflectNext){P.reflectNext=false;if(live(att))hit(att,c.damage,'physical');c.damage=0;log('逆鱗：整擊反彈');return;}}
   if(n===18)m*=1-.03*P.shadow;
   if(n===16&&now<P.decoyUntil){P.decoyUntil=0;c.damage=0;return;}
   if(k==='illusion'&&P.cl.length&&n!==29){const x=P.cl[0];x.hits--;
    if(blood('illusion')&&/織命/.test(String((tree()||{}).name||''))){const L=team().filter(live);for(const y of L)heal(y,c.damage*.5/L.length);}
    c.damage=0;if(x.hits<=0)cloneGone(x,'hit',att);P.clones=P.cl.length;return;}
   if(k==='illusion'&&!freeMode()&&P.clones>0&&ill().golem)m*=.96;
  }
  TRC('in',m);
  c.damage*=m;
  // 保命：星座結界裡倒下會站起來、不屈狂怒中不會倒（每場一次，全隊同時只算一個）
  if(c.damage>=hp(v)){
   if(n===13&&now<P.barrierUntil&&!P.once.rise){P.once.rise=1;c.damage=Math.max(0,hp(v)-1);setTimeout(()=>heal(v,mhp(v)*.2),3000);log('星座結界：倒下後站起來');}
   else if(v===player&&n===21&&now<P.rageUntil&&!P.once.rise){P.once.rise=1;c.damage=Math.max(0,hp(v)-1);P.rageUntil+=3;P.warRise=true;log('不倒：狂怒延長 3 秒');}}
  if(v===player&&n===1&&now<P.shieldUntil&&c.damage>0)setTimeout(()=>heal(player,c.damage*.3),0);
 }finally{__P.x(__pi)}}
 // ---------- 命中後 ----------
 const ELS=['fire','water','wind','earth'];
 function burst(t,why){var __pi=__P.e(18153);try{
  const keep=CC.__pets&&CC.__pets.keepBurst&&CC.__pets.keepBurst()||!!hv('burstKeep',false);if(!keep)P.elements.clear();
  const n=sch(),mult=(1+.2*P.bloodBonus)*N(hv('burstMult',1));P.bloodBonus=0;const d=B()*2.5*mult;P.burstAt=T();P.burstN=(P.burstN||0)+1;TRC('burst');
  for(const m of mobs()){try{CC.damage(player,m,d,SK,{kind:'magic'});}catch(e){}if(blood('mage'))hit(m,d*.1,'true');}
  P.burstUntil=T()+5;if(n===12)P.residue=why;log('元素爆發！'+(keep?'（精靈：不消耗層數）':''));
 }finally{__P.x(__pi)}}
 function addEle(e,t){var __pi=__P.e(18154);try{
  if(ELS.indexOf(e)<0)return;P.elements.add(e);const n=sch(),now=T();
  if(n===15&&P.elements.size>=2&&P.elements.size<4&&hp(player)>mhp(player)*.5&&now-P.bloodBurstAt>=4){P.bloodBurstAt=now;const miss=ELS.filter(x=>!P.elements.has(x));pay(.03*miss.length);P.bloodBonus=miss.length;miss.forEach(x=>P.elements.add(x));log('血之元素：用血補上 '+miss.length+' 種');}
  if(P.elements.size>=4)burst(t,e);
 }finally{__P.x(__pi)}}
 function spiritArrow(t,dmg){var __pi=__P.e(18155);try{
  TRC('spirit');P.spiritAt=T();P.spiritT=t;let d=dmg;if(hv('spiritCrit',false,t))d*=critBoost({critical:true,kind:'ranged'},50);if(blood('elf'))d*=critBoost({critical:true,kind:'ranged'},50);
  const ts=[t].concat(freeMode()?others(t,2):rows(t));
  for(const m of ts){let x=d;try{if(blood('elf')&&W.LineageBloodline.hasWeak(m))x*=1.5;}catch(e){}hit(m,x,'physical');}
 }finally{__P.x(__pi)}}
 function afterHit(c){var __pi=__P.e(18156);try{
  const a=c.actor,t=c.target;if(!isTeam(a)||!t||!(c.actualDamage>0))return;
  const ty=typeOf(c.kind);const now=T();if(ty){ms(t)[ty]=now;mix[ty]+=c.actualDamage;}
  if(!player.classPath)return;const k=cls(),n=sch(),skill=!!c.skillId,mine=c.source==='class-core';
  if(n===7&&flagOn()&&inFlag(a)&&!mine)heal(a,c.actualDamage*(a===player?.06:.03));   // 血旗吸血
  if(a!==player)return;
  const dead=!(hp(t)>0);
  if(n===16&&P.lastBack&&P.lastBack.t===t&&now-P.lastBack.at<=1&&dead){P.lastBack=null;P.stepReady=true;if(freeMode())P.decoyUntil=now+3;else P.killBack=true;log('影殺：影步冷卻歸零');}
  if(n===17&&dead&&ms(t).poison>=10){for(const o of others(t,3)){const s=ms(o);s.poison=Math.max(s.poison,5);s.poisonUntil=now+6;addVuln(o,'poison',.02*s.poison,6);}log('毒霧擴散');}
  if(n===19&&P.vamp){P.vamp=false;heal(player,c.actualDamage*.1);}
  if(mine)return;
  if(k==='elf'&&c.kind==='ranged'&&!skill){P.arrows++;const per=n===11&&hp(player)<mhp(player)*.5?5:N(hv('spiritPer',10,t));if(P.arrows%per===0)spiritArrow(t,c.actualDamage);
   if(n===11&&hp(player)<mhp(player)*.5)heal(player,c.actualDamage*.05);
   if(n===8&&now<P.pierceUntil)for(const o of freeMode()?others(t,2):rows(t))hit(o,c.actualDamage,'physical');}
  if(k==='warrior'){const g=(skill?3:2)*(n===23&&hp(player)<mhp(player)*.5?2:1)*(blood('warrior')&&isFour(t)?2:1);const before=P.rage;P.rage=Math.min(100,P.rage+g);
   if(n===21&&Math.floor(P.rage/10)>Math.floor(before/10))try{API().shield(player,mhp(player)*.02,{source:'class-core',owner:player});}catch(e){}}
  if(k==='dragon'){const s=ms(t);let add=1+(n===27&&skill?1:0);const ex=N(t.st&&t.st.expose);if(ex>s.exSeen){add++;if(blood('dragon'))for(const o of mobs())if(o!==t){const so=ms(o);so.weak=Math.min(5,so.weak+1);}}s.exSeen=ex;
   s.weak=Math.min(5,s.weak+add);if(n===27&&skill)P.bloodPaid+=pay(.01);
   if(n===25&&s.weak>=5&&!P.reflectNext){s.weak=0;P.reflectNext=true;log('逆鱗翻起：下一次受到的攻擊整擊反彈');}}
  if(k==='mage')addEle(c.element||'',t);
  if(k==='illusion'&&n===28){P.lastT=t;P.lastDmg=c.actualDamage;
   if(freeMode()){for(let i=0;i<P.cl.length;i++)hit(t,c.actualDamage*.3*N(hv('cloneMult',1)),'physical');}
   else if(++P.segN%3===0){P.seg++;hit(t,c.actualDamage*.3*(P.seg%10===0?3:1),'physical');}}
 }finally{__P.x(__pi)}}
 function hurtAfter(c,before){var __pi=__P.e(18157);try{
  const v=c.actor;if(v!==player||!player.classPath)return;const n=sch();
  if(n===18&&before>0&&c.damage===0){P.shadow=Math.min(5,P.shadow+1);if(P.shadow>=5){P.shadow=0;P.guardFlag=true;log('夜幕披風：準備替隊友擋一次');}}
 }finally{__P.x(__pi)}}
 // 劍誓、怒氣要「真的受到傷害」（實際扣到生命）才算
 function realHurt(c){var __pi=__P.e(18158);try{
  const v=c.actor;if(v!==player||!player.classPath||!(N(c.actualDamage)>0)||c.origin==='reflection')return;const k=cls(),n=sch(),now=T();
  P.taken.push({at:now,v:N(c.actualDamage)});
  if(k==='knight'&&(c.kind==='melee'||c.normalAttack||blood('knight'))&&now-P.stackAt>=1){P.stackAt=now;const cap=n===1?5:3;P.stack=Math.min(cap,P.stack+1);
   if(n===1&&P.stack>=5){P.stack=0;P.shieldUntil=now+3;try{for(const m of mobs()){if(!near(player,m,2)||isBoss(m)||typeof ironGuardTaunt!=='function')continue;ironGuardTaunt(m,player);if(m._ironGuardTaunt)m._ironGuardTaunt.until=state.ticks+30;}}catch(e){}log('不動誓約：舉盾 3 秒');}}
  if(k==='warrior')P.rage=Math.min(100,P.rage+(blood('warrior')&&isFour(c.attacker)?2:1));
 }finally{__P.x(__pi)}}
 function heals(name,c){var __pi=__P.e(18159);try{
  if(!player.classPath)return;const n=sch(),now=T();const mine=c.healer===player||c.owner===player||c.actor===player;
  if(name==='beforeHeal'){let m=1;if(n===9&&seasonW(0))m*=1+.2*seasonW(0);if(n===6&&flagOn())m*=1.2;if(n===2&&mine)m*=1+.1*P.stack;c.amount*=m;}
  if(name==='onHeal'&&mine){
   if(n===6&&flagOn()&&N(c.overheal)>0){const amt=N(c.overheal)*.5;try{API().shield(c.recipient||c.actor,amt,{source:'class-core',owner:player});}catch(e){}P.lightPool+=amt;}
   if(c.actualHeal>0&&c.source!=='class-core'&&n===13){P.stars=Math.min(5,P.stars+1);if(P.stars>=5){P.stars=0;P.barrierUntil=now+4;log('星座結界 4 秒');}}}
 }finally{__P.x(__pi)}}
 // ---------- 毒影行者：每層毒易傷 +2% ----------
 function poison(c){var __pi=__P.e(18160);try{if(sch()!==17||c.actor!==player||!c.target)return;const s=ms(c.target),now=T();if(now>s.poisonUntil)s.poison=0;s.poison=Math.min(10,s.poison+1);s.poisonUntil=now+6;addVuln(c.target,'poison',.02*s.poison,6);}finally{__P.x(__pi)}}
 // ---------- 包住事件 ----------
 const oCast=CC.cast;
 CC.cast=function(id,target,selected,p){var __pi=__P.e(18161);try{const cds=on&&P.halfNext&&(!p||p===player)&&player.classPath?(player.classPath.cooldowns||(player.classPath.cooldowns={})):null;const before=cds?Object.assign({},cds):null;const r=oCast.apply(this,arguments);
  try{if(cds){const now=Date.now();for(const k in cds){if(k==='ult'||k.startsWith('dragon'))continue;if(N(cds[k])>now&&cds[k]!==before[k]){cds[k]=now+(cds[k]-now)/2;P.halfNext=false;log('收割：這招冷卻減半');break;}}}}catch(e){}return r;}finally{__P.x(__pi)}};
 const orig=CC.event;
 CC.event=function(name,c){var __pi=__P.e(18162);try{
  if(!on)return orig.apply(this,arguments);
  if(name==='beforeHurt'){const before=N(c&&c.damage);const r=orig.apply(this,arguments);try{if(c&&!c.__core){c.__core=1;incoming(c);}hurtAfter(c,before);}catch(e){ERR(e);}return r;}
  if(name==='afterHurt'){const r=orig.apply(this,arguments);try{if(c&&!c.__coreAfter){c.__coreAfter=1;realHurt(c);}}catch(e){ERR(e);}return r;}
  const r=orig.apply(this,arguments);
  try{
   if((name==='beforeHit'||name==='beforeSkill')&&c&&!c.__core){c.__core=1;outgoing(c);}
   else if(name==='petHit'&&c&&c.target){
    if(c.actualDamage==null&&!c.__core){c.__core=1;let m=1+vulnOf(c.target);if(isMixed(c.target))m*=1+mixB(teamMixed());c.damage*=m;}
    else if(c.actualDamage>0&&!c.__coreA){c.__coreA=1;if(cls()==='mage'&&blood('mage')&&c.element)addEle(c.element,c.target);}}
   else if(name==='beforeDot'&&c&&c.target&&isTeam(c.actor)){c.damage*=1+vulnOf(c.target);if(c.dotKind==='poison')poison(c);}
   else if(name==='directHit')afterHit(c);
   else if(name==='beforeHeal'||name==='onHeal')heals(name,c);
  }catch(e){ERR(e);}
  return r;
 }finally{__P.x(__pi)}};
 CC.__cores={state:P,vulnOf,isMixed,teamMixed,mix,addVuln,ms,cls,sch,tree,route,freeMode,cells,B,API,team,mobs,live,hp,mhp,T,log,isTeam,typeOf,cdReset,cloneAdd,
  chain,stun,critBoost,comps,pt,others,rows,blood,hit,heal,curTarget,addEle,burst,inFlag,phraseOn,get chaining(){return chainDepth>0;},get on(){return on;}};
 on=true;   // 12-02 Ping：正式推出給所有玩家
}finally{__P.x(__pi)}})(window);
