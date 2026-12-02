var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());'use strict';
// 11-30 Ping：位移技能（測試版）。只有玩家本人；替換各流派的一招。
// 自由走動：有位移效果；舊版次元（固定站位）：用換算效果。傷害沿用被替換那一招。
(function(W){var __pi=__P.e(18107);try{
 const C=W.LineageClassCore,CC=W.LineageClassCombat;if(!C||!CC||CC.__mobility)return;
 const N=v=>Number(v)||0,now=()=>performance.now()/1000;
 const DIRS=[[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1]];
 const dist=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
 const hd=(dx,dy)=>DIRS.findIndex(([x,y])=>x===Math.sign(dx)&&y===Math.sign(dy));
 const hit=(S,extra)=>Object.assign({kind:'hit',scale:S,targets:1,secondaryCount:0,secondaryScale:0,low:null},extra||{});
 const buff=(key,value,seconds,target)=>({kind:'buff',target:target||'self',count:target==='team'?99:1,key,value,seconds});
 const status=(st,seconds,targets,normalOnly)=>({kind:'status',status:st,seconds,targets:targets||1,normalOnly:!!normalOnly});
 // 每職業兩招：a＝換一階那招，b＝換後段那招。free／stand＝自由走動／固定站位的原生效果，act＝自由走動的位移
 const DEF={
  knight:{a:{name:'衝鋒',cd:8,act:'dash',range:6,
    free:S=>[hit(S)],stand:S=>[hit(S)],
    text:'自由走動：衝到目標身邊（最遠 6 格）並攻擊。舊版次元：直接攻擊。'},
   b:{name:'盾擊',cd:12,act:'push',push:3,
    free:S=>[hit(S),status('stun',1,1,true)],stand:S=>[hit(S),status('stun',1,1,true)],
    text:'攻擊並打斷目標 1 秒（頭目不受打斷）。自由走動另外把目標推開 3 格（頭目不會被推）。'}},
  royal:{a:{name:'號令衝鋒',cd:15,act:'sprint',sprint:50,sprintSec:3,
    free:S=>[hit(S),buff('nextDamage',.3,6,'team')],stand:S=>[hit(S),buff('nextDamage',.3,6,'team')],
    text:'攻擊目標，全隊下一擊傷害 +30%。自由走動另外讓全隊移動速度 +50%，持續 3 秒。'},
   b:{name:'王權震懾',cd:15,act:'aura',radius:2,slow:.4,slowSec:4,
    free:S=>[hit(S),status('slow',4,9)],stand:S=>[hit(S),status('slow',4,9)],
    text:'攻擊目標，並讓周圍的怪物緩速 4 秒。自由走動另外讓身邊 2 格內的怪移動速度 −40%。'}},
  elf:{a:{name:'後躍射擊',cd:10,act:'leap',leap:3,
    free:S=>[hit(S),buff('dodge',20,2)],stand:S=>[hit(S),buff('dodge',20,2)],
    text:'射出一箭，2 秒內迴避 +20。自由走動另外先往後跳 3 格。'},
   b:{name:'纏足箭',cd:12,act:'snare',slow:.4,slowSec:5,
    free:S=>[hit(S),status('slow',5)],stand:S=>[hit(S),status('slow',5)],
    text:'射出一箭並讓目標緩速 5 秒。自由走動另外讓目標移動速度 −40%。'}},
  mage:{a:{name:'閃現',cd:12,act:'leap',leap:5,
    free:S=>[hit(S),buff('reduction',.3,2)],stand:S=>[hit(S),buff('reduction',.3,2)],
    text:'施放一記攻擊魔法，2 秒內受到的傷害 −30%。自由走動另外先瞬移到 5 格外。'},
   b:{name:'冰霜領域',cd:18,act:'zone',slow:.4,zoneSec:6,
    free:S=>[hit(S),status('slow',6,9)],stand:S=>[hit(S),status('slow',6,9)],
    text:'攻擊目標，並讓周圍的怪物緩速 6 秒。自由走動另外在目標周圍 3×3 格留下冰霜，踩進去的怪移動速度 −40%，持續 6 秒。'}},
  dark:{a:{name:'影步',cd:10,act:'behind',range:6,
    free:S=>[buff('damage',.4,3),buff('critDamage',15,3),hit(S)],stand:S=>[buff('damage',.4,3),buff('critDamage',15,3),hit(S)],
    text:'接下來 3 秒傷害 +40%、爆擊傷害 +15%，並攻擊目標。自由走動另外先閃到目標背後（最遠 6 格）。'},
   b:{name:'蝕足毒',cd:12,act:'snare',slow:.4,slowSec:6,
    free:S=>[hit(S),{kind:'dot',scale:1.2,seconds:6,targets:1,poison:true,perSecond:false}],stand:S=>[hit(S),{kind:'dot',scale:1.2,seconds:6,targets:1,poison:true,perSecond:false}],
    text:'攻擊目標並讓它中毒 6 秒。自由走動另外讓目標移動速度 −40%。'}},
  warrior:{a:{name:'衝撞',cd:10,act:'dash',range:6,push:2,
    free:S=>[hit(S)],stand:S=>[hit(S)],
    text:'攻擊目標。自由走動另外先衝到目標身邊（最遠 6 格），再把它撞開 2 格（頭目不會被推）。'},
   b:{name:'躍斬',cd:14,act:'dash',range:5,
    free:S=>[hit(S,{secondaryCount:3,secondaryScale:S*.5})],stand:S=>[hit(S,{secondaryCount:1,secondaryScale:S*.5})],
    text:'攻擊目標，旁邊 1 隻受到一半傷害。自由走動改成跳到目標身邊（最遠 5 格），旁邊最多 3 隻受到一半傷害。'}},
  dragon:{a:{name:'龍爪鉤鎖',cd:10,act:'pull',range:6,
    free:S=>[hit(S),buff('nextDamage',.3,6)],stand:S=>[hit(S),buff('nextDamage',.3,6)],
    text:'攻擊目標，下一擊傷害 +30%。自由走動另外把 6 格內的目標拉到身邊（頭目不會被拉）。'},
   b:{name:'龍翼突進',cd:14,act:'dash',range:6,
    free:S=>[hit(S,{secondaryCount:2,secondaryScale:S*.5})],stand:S=>[hit(S,{secondaryCount:1,secondaryScale:S*.5})],
    text:'攻擊目標，旁邊 1 隻受到一半傷害。自由走動改成衝到目標身邊（最遠 6 格），旁邊最多 2 隻受到一半傷害。'}},
  illusion:{a:{name:'鏡像換位',cd:10,act:'flank',range:6,
    free:S=>[buff('damage',.3,3),hit(S)],stand:S=>[buff('damage',.3,3),hit(S)],
    text:'接下來 3 秒傷害 +30%，並攻擊目標。自由走動另外先換位到目標的另一側（最遠 6 格）。'},
   b:{name:'迷幻泥沼',cd:16,act:'zone',slow:.5,zoneSec:6,
    free:S=>[hit(S),status('blind',6,9,true)],stand:S=>[hit(S),status('blind',6,9,true)],
    text:'攻擊目標，並讓周圍的怪物致盲 6 秒（頭目不受影響）。自由走動另外在目標周圍 3×3 格留下泥沼，踩進去的怪移動速度 −50%，持續 6 秒。'}}
 };
 const CLS={'騎士':'knight','王族':'royal','妖精':'elf','法師':'mage','黑暗妖精':'dark','戰士':'warrior','龍騎士':'dragon','幻術士':'illusion'};
 const pureHit=s=>s.type==='法術'&&s.plan.ops.length&&s.plan.ops.every(o=>o.kind==='hit'||o.kind==='require')&&s.plan.ops.some(o=>o.kind==='hit');
 // 挑要替換的兩招
 function pick(t){var __pi=__P.e(18086);try{
  const list=t.skills;if(t.requiresFusionTransfer){
   const a=list.find(s=>s.stage===1&&s.type==='法術'&&/擊$/.test(s.name)&&pureHit(s)&&!s.plan.ops.some(o=>o.kind==='require'));
   const b=list.find(s=>/合源突襲$/.test(s.name));return [a,b];}
  const free=list.filter(s=>pureHit(s)&&!s.plan.ops.some(o=>o.kind==='require'));
  const a=free.find(s=>s.stage===1)||free[0]||null;
  const b=free.filter(s=>s!==a).sort((x,y)=>y.stage-x.stage)[0]||null;return [a,b];
 }finally{__P.x(__pi)}}
 const MOB=new Map(),report=[];
 // 11-30 Ping：先只開給測試裝置（帶測試口令），一般玩家看到的還是原本的招
 function apply(){var __pi=__P.e(18087);try{if(MOB.size)return;
 for(const t of C.D.trees){
  const key=t.base||CLS[t.cls];const d=DEF[key];if(!d)continue;
  const [sa,sb]=pick(t);
  for(const [s,def,slot] of [[sa,d.a,'a'],[sb,d.b,'b']]){
   if(!s)continue;
   const h=s.plan.ops.find(o=>o.kind==='hit');let S=N(h.scale)||1;if(s.plan.ops.some(o=>o.kind==='require'))S=+(S*.7).toFixed(2);
   const base={mp:s.plan.mp||.03,hp:s.plan.hp||0,cd:def.cd,duration:s.plan.duration||6,channel:s.plan.channel||t.channel||'melee',allowControl:false};
   const stand={...base,ops:def.stand(S)},free={...base,ops:def.free(S)};
   const old=s.name,name=t.requiresFusionTransfer?t.name+'・'+def.name:def.name;
   const text='【位移技能】'+def.text+' 傷害 '+S+'P，冷卻 '+def.cd+' 秒。';
   const live=C.skills.get(s.id);
   for(const o of [s,live]){if(!o)continue;o.name=name;o.description=text;o.plan=stand;o.mobility=key+'.'+slot;o.replaced=old;o.cost=Math.round(stand.mp*100)+'% M；冷卻'+def.cd+'秒';}
   MOB.set(s.id,{def,stand,free,tree:t.id});report.push([t.id,t.name,old,name]);
  }
 }
 requestAnimationFrame(tick);
 try{W.LineageClassUI?.refresh?.();}catch(e){}
 }finally{__P.x(__pi)}}
 apply();   // 12-02 Ping：正式推出給所有玩家
 // ---------- 自由走動位置工具 ----------
 const G=()=>W.GiranCombat,F=()=>G()?.field;
 function freeMode(){var __pi=__P.e(18088);try{try{const g=G();return !!(g&&g.inWorld()&&g.field?.ready?.());}catch(e){return false;}}finally{__P.x(__pi)}}
 let floorRef=null,floorSet=null;
 function floor(f){var __pi=__P.e(18089);try{if(floorRef!==f.board.floor){floorRef=f.board.floor;floorSet=new Set(floorRef.map(([x,y])=>x*131072+y));}return floorSet;}finally{__P.x(__pi)}}
 function standable(f,actor,x,y){var __pi=__P.e(18090);try{return floor(f).has(x*131072+y)&&!f.board.occupied(actor,x,y);}finally{__P.x(__pi)}}
 function stepOk(f,actor,x,y,h){var __pi=__P.e(18091);try{const w=f.terrain.world,[dx,dy]=DIRS[h],nx=x+dx,ny=y+dy;return w.canStep(x,y,h)&&w.canStep(nx,ny,(h+4)%8)&&!f.board.occupied(actor,nx,ny);}finally{__P.x(__pi)}}
 function place(f,actor,x,y,face){var __pi=__P.e(18092);try{actor.x=actor.fx=x;actor.y=actor.fy=y;actor.step=null;actor.path=[];actor.progress=0;actor.goalX=actor.goalY=undefined;if(face>=0)actor.heading=face;}finally{__P.x(__pi)}}
 function seeable(f,a,b){var __pi=__P.e(18093);try{try{return W.GiranGeometry?W.GiranGeometry.visible(f.terrain.world,a,b,false):true;}catch(e){return true;}}finally{__P.x(__pi)}}
 // 從 actor 朝 (tx,ty) 一格一格走，最多 n 格，停在距離 stop 的地方
 function slide(f,actor,tx,ty,n,stop){var __pi=__P.e(18094);try{let x=actor.x,y=actor.y,k=0;while(k<n&&Math.max(Math.abs(tx-x),Math.abs(ty-y))>stop){const h=hd(tx-x,ty-y);if(h<0||!stepOk(f,actor,x,y,h))break;x+=DIRS[h][0];y+=DIRS[h][1];k++;}return [x,y,k];}finally{__P.x(__pi)}}
 function leaderMove(f,x,y,face){var __pi=__P.e(18095);try{const L=f.leader;if(!L)return false;try{f.cancel?.();}catch(e){}place(f,L,x,y,face);try{player._faceD=face;}catch(e){}return true;}finally{__P.x(__pi)}}
 function bestCell(f,actor,from,n,score){var __pi=__P.e(18096);try{let best=null,bs=-1e9;for(const [x,y] of f.board.floor){if(Math.max(Math.abs(x-from.x),Math.abs(y-from.y))>n)continue;if(!standable(f,actor,x,y))continue;const s=score(x,y);if(s>bs){bs=s;best=[x,y];}}return best;}finally{__P.x(__pi)}}
 const tip=m=>{var __pi=__P.e(18097);try{try{if(typeof logSys==='function')logSys('<span class="text-amber-300">'+m+'</span>');}catch(e){}}finally{__P.x(__pi)}};
 // ---------- 減速（只影響自由走動的移動） ----------
 const slowed=new Map();   // actor -> {until,ratio,prog,step}
 const zones=[];
 function slowActor(a,ratio,sec){var __pi=__P.e(18098);try{if(!a)return;const z=slowed.get(a);slowed.set(a,{until:Math.max(z?.until||0,now()+sec),ratio:Math.max(z&&z.until>now()?z.ratio:0,ratio),prog:a.progress,step:a.step});}finally{__P.x(__pi)}}
 function tick(){var __pi=__P.e(18099);try{
  const t=now();
  for(const z of zones.slice()){if(t>z.until){zones.splice(zones.indexOf(z),1);continue;}const f=F();if(!f||f!==z.field)continue;for(const m of mapState.mobs||[]){if(!m||m.curHp<=0||m._dead)continue;const a=G().point(m);if(a&&Math.max(Math.abs(a.x-z.x),Math.abs(a.y-z.y))<=1)slowActor(a,z.ratio,.6);}}
  for(const [a,z] of slowed){if(t>z.until){slowed.delete(a);continue;}
   if(a.step&&a.step===z.step&&a.progress>z.prog&&a.progress<1){const d=a.progress-z.prog;a.progress-=d*z.ratio;const tr=a.progress-.035*Math.sin(4*Math.PI*a.progress);a.fx=a.x+(a.step[0]-a.x)*tr;a.fy=a.y+(a.step[1]-a.y)*tr;}
   z.prog=a.progress;z.step=a.step;}
  requestAnimationFrame(tick);
 }finally{__P.x(__pi)}}
 // 衝刺（號令衝鋒）：自由走動的移動速度暫時加成
 let sprintUntil=0,sprintPct=0;
 // 自由走動的移動速度函式在本檔之後才載入，所以第一次用到時才包
 function wrapSpeed(){var __pi=__P.e(18101);try{const base=W.GiranMoveSpeed;if(typeof base!=='function'||base.__sprint)return;const w=function(who){var __pi=__P.e(18100);try{const v=base.apply(this,arguments);if(now()<sprintUntil&&who&&(who===player||player?.allies?.includes(who)))return Math.min(150,v+sprintPct);return v;}finally{__P.x(__pi)}};w.__sprint=true;W.GiranMoveSpeed=w;}finally{__P.x(__pi)}}
 W.addEventListener('load',()=>setTimeout(wrapSpeed,0));
 // ---------- 位移動作（在施放之前做，讓近戰距離成立） ----------
 function before(def,t){var __pi=__P.e(18102);try{
  const f=F(),L=f?.leader;if(!L||!t)return '';const tp=G().point(t);if(!tp)return '';
  const d=dist(L,tp);
  if(def.act==='dash'){if(d>def.range)return '目標超出 '+def.range+' 格';if(d>1){let [x,y]=slide(f,L,tp.x,tp.y,def.range,1);if(Math.max(Math.abs(tp.x-x),Math.abs(tp.y-y))>1){const c=bestCell(f,L,tp,1,(cx,cy)=>-dist({x:cx,y:cy},L)+(seeable(f,{x:cx,y:cy},tp)?0:-50));if(c)[x,y]=c;}leaderMove(f,x,y,hd(tp.x-x,tp.y-y));}}
  if(def.act==='behind'||def.act==='flank'){if(d>def.range)return '目標超出 '+def.range+' 格';
   const face=N(tp.heading),bx=def.act==='behind'?-DIRS[face][0]:Math.sign(tp.x-L.x)||1,by=def.act==='behind'?-DIRS[face][1]:Math.sign(tp.y-L.y)||0;
   const c=bestCell(f,L,tp,1,(x,y)=>(x-tp.x)*bx+(y-tp.y)*by-(x===tp.x&&y===tp.y?99:0)+(seeable(f,{x,y},tp)?0:-50));
   if(c)leaderMove(f,c[0],c[1],hd(tp.x-c[0],tp.y-c[1]));}
  if(def.act==='pull'&&!t.boss&&d>1){if(d>def.range)return '目標超出 '+def.range+' 格';const [x,y]=slide(f,tp,L.x,L.y,def.range,1);place(f,tp,x,y,hd(L.x-x,L.y-y));}
  return '';
 }finally{__P.x(__pi)}}
 function after(def,t){var __pi=__P.e(18103);try{
  const f=F(),L=f?.leader;if(!L)return;const tp=t&&G().point(t);
  if(def.act==='push'||def.push){if(tp&&!t.boss&&t.curHp>0){const h=hd(tp.x-L.x,tp.y-L.y);if(h>=0){let x=tp.x,y=tp.y;for(let k=0;k<(def.push||3);k++){if(!stepOk(f,tp,x,y,h))break;x+=DIRS[h][0];y+=DIRS[h][1];}place(f,tp,x,y,(h+4)%8);}}}
  if(def.act==='leap'){const from=tp||L;const c=bestCell(f,L,L,def.leap,(x,y)=>dist({x,y},from)*10-Math.abs(dist({x,y},L)-def.leap)*3);if(c)leaderMove(f,c[0],c[1],tp?hd(tp.x-c[0],tp.y-c[1]):-1);}
  if(def.act==='sprint'){wrapSpeed();sprintUntil=now()+def.sprintSec;sprintPct=def.sprint;}
  if(def.act==='aura'){for(const m of mapState.mobs||[]){if(!m||m.curHp<=0||m._dead)continue;const a=G().point(m);if(a&&dist(a,L)<=def.radius)slowActor(a,def.slow,def.slowSec);}}
  if(def.act==='snare'&&tp&&t.curHp>0)slowActor(tp,def.slow,def.slowSec);
  if(def.act==='zone'&&tp)zones.push({field:f,x:tp.x,y:tp.y,ratio:def.slow,until:now()+def.zoneSec});
 }finally{__P.x(__pi)}}
 function current(){var __pi=__P.e(18104);try{try{const g=G();if(W.GiranRoam?.manual?.())return GiranRoam.locked();const m=mapState.mobs[mapState.targetIdx];return m&&m.curHp>0&&!m._dead?m:null;}catch(e){return null;}}finally{__P.x(__pi)}}
 const orig=CC.cast;
 CC.cast=function(id,target,selected,p){var __pi=__P.e(18105);try{
  const m=MOB.get(id);if(!m||p&&p!==player)return orig.apply(this,arguments);
  const s=C.skills.get(id);
  if(!freeMode()){s.plan=m.stand;return orig.call(this,id,target,selected);}
  const t=target||current();
  // 先只檢查冷卻、魔力等條件（不含距離），通過才位移
  s.plan={...m.free,ops:[]};const why=CC.reason(player,s,t);
  if(why){s.plan=m.stand;return {ok:false,reason:why};}
  if(!t){s.plan=m.stand;return {ok:false,reason:'目前沒有目標'};}
  const far=before(m.def,t);if(far){s.plan=m.stand;return {ok:false,reason:far};}
  s.plan=m.free;let r;
  try{r=orig.call(this,id,t,selected);}finally{s.plan=m.stand;}
  if(r&&r.ok)try{after(m.def,t);}catch(e){console.warn(e);}
  return r;
 }finally{__P.x(__pi)}};
 const oldCast=W.castSkill;W.castSkill=function(id){var __pi=__P.e(18106);try{if(MOB.has(id))return CC.cast(id).ok;return oldCast.apply(this,arguments);}finally{__P.x(__pi)}};
 CC.__mobility={report,MOB,freeMode};
}finally{__P.x(__pi)}})(window);
