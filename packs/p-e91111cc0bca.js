/* 合併檔（發版時自動產生，原始檔在各自的 .js）：merged/arcade-core.js, merged/pachinko-core.js, merged/arcade-runtime.js, merged/pachinko-ui.js, merged/arcade-ui.js */
;try{/*@ merged/arcade-core.js */
/* Deterministic rules shared by the browser and regression tests. No storage or UI. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.LineageArcadeCore=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const copy=x=>JSON.parse(JSON.stringify(x));
 function seeded(seed){let x=seed>>>0;return()=>{x+=0x6D2B79F5;let t=x;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
 function shuffle(a,rng){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
 const TILES=[];
 const civ=[[6,6,'天'],[1,1,'地'],[4,4,'人'],[3,1,'和'],[5,5,'梅'],[3,3,'長三'],[2,2,'板凳'],[6,5,'斧頭'],[6,4,'紅頭十'],[6,1,'高腳七'],[5,1,'大頭六']];
 civ.forEach(([a,b,name],i)=>{for(let n=0;n<2;n++)TILES.push({id:TILES.length,a,b,name,suit:'c',rank:11-i,group:i<4?4-i:0});});
 [[6,3,'雜九',6,4],[5,4,'雜九',6,4],[6,2,'雜八',5,3],[5,3,'雜八',5,3],[5,2,'雜七',4,2],[4,3,'雜七',4,2],[4,1,'雜五',3,1],[3,2,'雜五',3,1],[4,2,'大六',2,0],[2,1,'細三',1,0]].forEach(([a,b,name,rank,group])=>TILES.push({id:TILES.length,a,b,name,suit:'m',rank,group}));
 function combo(ids){
  if(!Array.isArray(ids)||!ids.length||ids.length>4||new Set(ids).size!==ids.length)return null;
  const t=ids.map(i=>TILES[i]);if(t.some(x=>!x))return null;const c=t.filter(x=>x.suit==='c'),m=t.filter(x=>x.suit==='m'),n=t.length;
  if(n===1)return{n,key:t[0].suit,rank:t[0].rank,name:t[0].name};
  if(n===2&&ids.includes(30)&&ids.includes(31))return{n,key:'supreme',rank:1,name:'至尊'};
  if(n===2&&c.length===2&&c[0].rank===c[1].rank)return{n,key:'cc',rank:c[0].rank,name:'雙'+c[0].name};
  if(n===2&&m.length===2&&m[0].rank===m[1].rank)return{n,key:'mm',rank:m[0].rank,name:'雙'+m[0].name};
  if(c.length&&m.length&&t[0].group>0&&t.every(x=>x.group===t[0].group))return{n,key:'mix'+c.length+m.length,rank:t[0].group,name:({2:'文武',3:'三張',4:'四張'})[n]+['','和五','人七','地八','天九'][t[0].group]};
  return null;
 }
 function beats(a,b){return!!a&&!!b&&a.key===b.key&&a.rank>b.rank;}
 function subsets(a,n){const out=[];function go(start,b){if(b.length===n){out.push(b);return;}for(let i=start;i<a.length;i++)go(i+1,b.concat(a[i]));}go(0,[]);return out;}
 function legalLeads(hand){return[1,2,3,4].flatMap(n=>subsets(hand,n)).filter(x=>combo(x));}
 function tianNew(rng,banker=0){const deck=shuffle(TILES.map(t=>t.id),rng);return{hands:[0,1,2,3].map(i=>deck.slice(i*8,i*8+8)),banker,turn:banker,leader:banker,columns:[0,0,0,0],scores:[0,0,0,0],seen:[],trick:[],best:null,winner:banker,history:[],phase:'playing',plays:0};}
 function transfer(g,w,l,n){const v=n*((w===g.banker||l===g.banker)?2:1);g.scores[w]+=v;g.scores[l]-=v;}
 function tianPlay(g,seat,ids,up=true){
  if(g.phase!=='playing'||seat!==g.turn)throw Error('尚未輪到這個座位');
  const hand=g.hands[seat];if(!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length||ids.some(id=>!hand.includes(id)))throw Error('手牌不符');
  const c=combo(ids),lead=!g.trick.length,n=lead?ids.length:g.best.n;
  if(ids.length!==n)throw Error('須跟出相同張數');
  const early=!lead&&hand.length===1&&g.columns[seat]===0;
  if(lead&&(!up||!c))throw Error('請選擇合法的領出牌組');
  if(!lead&&up&&(early||!beats(c,g.best)))throw Error(early?'前七張未取棟，最後單張須墊牌':'牌型不同或不大於目前牌組，請墊牌');
  g.hands[seat]=hand.filter(id=>!ids.includes(id));g.plays++;
  if(up){g.best=c;g.winner=seat;g.seen.push(...ids);}
  g.trick.push({seat,ids:up?ids.slice():null,n,up});
  if(g.trick.length<4){g.turn=(seat+1)%4;return g;}
  const w=g.winner,best=g.best;g.columns[w]+=n;
  if(best.key==='supreme'||n===4)for(let l=0;l<4;l++)if(l!==w)transfer(g,w,l,best.key==='supreme'?2:4);
  g.history.push({winner:w,n,name:best.name,plays:copy(g.trick)});
  if(!g.hands[0].length){
   let factor=(n===4||best.key==='supreme'||best.key==='m'&&best.rank===1)?2:1;
   if(g.columns[w]===8)factor*=2;
   const last=g.trick.find(x=>x.seat===g.leader),smallLed=n===1&&last.up&&last.ids[0]===31;
   for(let l=0;l<4;l++)if(l!==w){const amount=g.columns[l]===0?5:4-g.columns[l];
    // Big-six captures a led little-three: little-three covers the other losers' positive payments.
    if(smallLed&&best.key==='m'&&best.rank===2&&l!==g.leader&&amount>0){const v=amount*factor*((l===g.banker||w===g.banker)?2:1);g.scores[w]+=v;g.scores[g.leader]-=v;}
    else transfer(g,w,l,amount*factor);
   }
   g.phase='done';g.lastWinner=w;g.lastFactor=factor;
  }else{g.turn=w;g.leader=w;g.trick=[];g.best=null;}
  return g;
 }
 const tileCost=id=>{const t=TILES[id];return t.rank+(t.group?2:0)+(id===31?1:0);};
 function tianActions(g,seat){const h=g.hands[seat],lead=!g.trick.length;
  if(lead)return legalLeads(h).map(ids=>({ids,up:true}));
  const groups=subsets(h,g.best.n),canWin=!(h.length===1&&!g.columns[seat]);
  const wins=canWin?groups.filter(ids=>beats(combo(ids),g.best)).map(ids=>({ids,up:true})):[];
  const burns=groups.sort((a,b)=>a.reduce((s,id)=>s+tileCost(id),0)-b.reduce((s,id)=>s+tileCost(id),0)).slice(0,3).map(ids=>({ids,up:false}));
  return wins.concat(burns);
 }
 function quickScore(g,seat,a){const h=g.hands[seat],cost=a.ids.reduce((s,id)=>s+tileCost(id),0),last=h.length===a.ids.length,c=combo(a.ids);
  return (a.up?last?100:!g.columns[seat]?25:7:0)+(a.up&&a.ids.length>1?8*a.ids.length:0)+(c&&c.key==='supreme'&&a.up?22:0)-cost*(last?.05:.7);
 }
 function greedy(g,seat,rng){const actions=tianActions(g,seat);actions.sort((a,b)=>quickScore(g,seat,b)-quickScore(g,seat,a));return actions[0];}
 // Information boundary: opponent hands, shoe order and face-down discards are never passed to AI.
 function tianView(g,seat){const v=copy(g);v.hands=g.hands.map((h,i)=>i===seat?h.slice():h.map(()=>null));v.seat=seat;return v;}
 function aiSearch(view,rng=seeded(1)){
  const seat=view.seat,choices=tianActions(view,seat).sort((a,b)=>quickScore(view,seat,b)-quickScore(view,seat,a)).slice(0,view.legend?32:16),sums=choices.map(()=>0),counts=choices.map(()=>0);let iteration=0;
  const known=new Set(view.hands[seat].concat(view.seen)),unknown=TILES.map(t=>t.id).filter(id=>!known.has(id));
  return{step(samples=1){for(let z=0;z<samples;z++){
    const ci=iteration++%choices.length,sim=copy(view),pool=shuffle(unknown,rng);let at=0;
    sim.hands=sim.hands.map((h,i)=>i===seat?h:pool.slice(at,(at+=h.length)));
    try{tianPlay(sim,seat,choices[ci].ids,choices[ci].up);let guard=0;while(sim.phase!=='done'&&guard++<32){const a=greedy(sim,sim.turn,rng);tianPlay(sim,sim.turn,a.ids,a.up);}sums[ci]+=sim.scores[seat];counts[ci]++;}catch{counts[ci]++;sums[ci]-=256;}
   }return iteration;},best(){let best=0;for(let i=1;i<choices.length;i++)if(counts[i]&&(sums[i]/counts[i]>sums[best]/Math.max(1,counts[best])))best=i;return choices[best];},choices:choices.length};
 }
 function normalTian(view){return greedy(view,view.seat);}

 const rank=c=>Math.floor(c/4)+1, val=c=>Math.min(10,rank(c));
 function bjValue(cards){let total=cards.reduce((n,c)=>n+val(c),0),soft=cards.some(c=>rank(c)===1)&&total+10<=21;if(soft)total+=10;return{total,soft,bust:total>21,natural:cards.length===2&&total===21};}
 function bjShoe(rng){return{cards:shuffle(Array.from({length:312},(_,i)=>i%52),rng),pos:0,seen:[]};}
 function draw(shoe,publicCard=true){if(shoe.pos>=shoe.cards.length)throw Error('牌靴已空');const c=shoe.cards[shoe.pos++];if(publicCard)shoe.seen.push(c);return c;}
 function hiLoTrue(shoe){let rc=0;for(const c of shoe.seen){const v=val(c);if(v>=2&&v<=6)rc++;else if(v===1||v===10)rc--;}const left=Math.max(52,shoe.cards.length-shoe.pos);return rc/(left/52);}
 function bjNew(shoe,mode){const g={player:[],npc:[],dealer:[],mode,pMult:1,nMult:1,nBase:mode==='legend'?Math.max(1,Math.min(4,Math.floor(1+hiLoTrue(shoe)))):1,phase:'player',npcLog:[]};g.player.push(draw(shoe));g.npc.push(draw(shoe));g.dealer.push(draw(shoe));g.player.push(draw(shoe));g.npc.push(draw(shoe));g.dealer.push(draw(shoe,false));g.dealerNatural=bjValue(g.dealer).natural;return g;}
 function bjReturn(cards,dealer){const a=bjValue(cards),b=bjValue(dealer);if(a.bust)return 0;if(b.natural)return a.natural?1:0;if(a.natural)return 2.5;return b.bust||a.total>b.total?2:a.total===b.total?1:0;}
 function unseen(shoe){const n=Array(11).fill(24);n[0]=0;n[10]=96;for(const c of shoe.seen)n[val(c)]--;return n;}
 function bjAdvice(cards,up,counts,canDouble){
  const all=counts.slice(),total=all.reduce((a,b)=>a+b,0)||312,p=all.map(n=>n/total),memoD=new Map(),memoP=new Map();
  function add(v,s,n){let t=v+n,soft=s;if(n===1&&t+10<=21){t+=10;soft=true;}if(t>21&&soft){t-=10;soft=false;}return[t,soft];}
  function dealer(t,s){const key=t+':'+s;if(memoD.has(key))return memoD.get(key);const result=Array(23).fill(0);if(t>=17){result[t>21?22:t]=1;return result;}for(let n=1;n<=10;n++)if(p[n]){const[v,b]=add(t,s,n),next=dealer(v,b);for(let k=17;k<=22;k++)result[k]+=p[n]*next[k];}memoD.set(key,result);return result;}
  const dist=Array(23).fill(0);let denom=0;const uv=val(up),ut=uv===1?11:uv;
  for(let n=1;n<=10;n++){if(uv===1&&n===10||uv===10&&n===1)continue;denom+=p[n];const[t,s]=add(ut,uv===1,n),d=dealer(t,s);for(let k=17;k<=22;k++)dist[k]+=p[n]*d[k];}
  for(let k=17;k<=22;k++)dist[k]/=denom||1;
  const stand=t=>t>21?-1:dist[22]+dist.slice(17,22).reduce((s,n,i)=>s+n*(t>i+17?1:t<i+17?-1:0),0);
  function best(t,s){if(t>21)return-1;const key=t+':'+s;if(memoP.has(key))return memoP.get(key);let hit=0;for(let n=1;n<=10;n++)if(p[n]){const[v,b]=add(t,s,n);hit+=p[n]*best(v,b);}const v=Math.max(stand(t),hit);memoP.set(key,v);return v;}
  const v=bjValue(cards);if(v.total>=21)return{action:'stand',stand:stand(v.total),hit:-1,double:-2};
  let hit=0,dbl=0;for(let n=1;n<=10;n++)if(p[n]){const[t,s]=add(v.total,v.soft,n);hit+=p[n]*best(t,s);dbl+=p[n]*stand(t)*2;}
  const choices=[['stand',stand(v.total)],['hit',hit]];if(canDouble)choices.push(['double',dbl]);choices.sort((a,b)=>b[1]-a[1]);return{action:choices[0][0],stand:stand(v.total),hit,double:dbl};
 }
 function bjFinish(g,shoe){if(g.phase==='done')return;
  if(!g.dealerNatural&&!bjValue(g.npc).natural){let n=0;while(!bjValue(g.npc).bust&&n++<18){const v=bjValue(g.npc),a=g.mode!=='normal'?bjAdvice(g.npc,g.dealer[0],unseen(shoe),g.npc.length===2).action:(v.total<17?'hit':'stand');g.npcLog.push(a);if(a==='stand')break;g.npc.push(draw(shoe));if(a==='double'){g.nMult=2;break;}}}
  shoe.seen.push(g.dealer[1]);if(!g.dealerNatural)while(bjValue(g.dealer).total<17)g.dealer.push(draw(shoe));
  g.pReturn=bjReturn(g.player,g.dealer);g.nReturn=bjReturn(g.npc,g.dealer);g.pNet=(g.pReturn-1)*g.pMult;g.nNet=(g.nReturn-1)*g.nMult*(g.nBase||1);g.phase='done';
 }
 function bjAct(g,shoe,action){if(g.phase!=='player')throw Error('牌局已結束');if(!['hit','stand','double'].includes(action))throw Error('未知操作');if(action==='double'&&g.player.length!==2)throw Error('只有起手兩張可以加倍');
  if(action!=='stand')g.player.push(draw(shoe));if(action==='double')g.pMult=2;
  if(action!=='hit'||bjValue(g.player).total>=21)bjFinish(g,shoe);return g;
 }

 const PIN_W=400,PIN_H=500,PINS=[];
 for(let row=0;row<11;row++)for(let col=0;col<9;col++){const x=30+col*42+(row%2?21:0);if(x<377)PINS.push({x,y:80+row*31});}
 const POCKETS=[0,0,.5,1,3,1,.5,0,0];
 function ball(seed,power,trace=false){const rng=seeded(seed);power=Math.max(0,Math.min(100,Number(power)||0));let x=389,y=455,vx=0,vy=-920-power*1.5,steps=0,path=[],launched=false;
  const dt=1/120;for(;steps<2400&&y<480;steps++){
   vy+=840*dt;x+=vx*dt;y+=vy*dt;
   if(x<8){x=8;vx=Math.abs(vx)*.7;}if(x>392){x=392;vx=-Math.abs(vx)*.7;}if(y<10){y=10;vy=Math.abs(vy)*.65;}
   if(!launched&&y<55){launched=true;vx=-90-power*1.8+(rng()-.5)*24;}
   if(launched)for(const pin of PINS){if(Math.abs(y-pin.y)>10||Math.abs(x-pin.x)>10)continue;let dx=x-pin.x,dy=y-pin.y,d=Math.hypot(dx,dy);if(d<9){if(d<.01){dx=1;dy=-1;d=Math.SQRT2;}const nx=dx/d,ny=dy/d,dot=vx*nx+vy*ny;x=pin.x+nx*9.1;y=pin.y+ny*9.1;if(dot<0){vx-=1.65*dot*nx;vy-=1.65*dot*ny;}vx+=(rng()-.5)*9;}}
   if(steps%4===0&&trace)path.push([+x.toFixed(2),+y.toFixed(2)]);
  }
  // Bounded physical simulation: a stalled ball is returned, never assigned a fabricated pocket.
  const stalled=y<480,index=stalled?-1:Math.min(8,Math.max(0,Math.floor(x/(400/9)))),jackpot=!stalled&&index===4&&rng()<.02,mult=stalled?1:POCKETS[index]+(jackpot?20:0);
  if(trace)path.push([x,Math.min(y,480)]);return{index,jackpot,mult,stalled,path,steps};
 }
 function pachinko(seed,power,trace=false){const rng=seeded(seed),balls=Array.from({length:10},()=>ball(Math.floor(rng()*4294967296),power,trace));return{balls,mult:balls.reduce((s,b)=>s+b.mult,0)/10};}
 return{copy,seeded,shuffle,TILES,combo,beats,legalLeads,tianNew,tianPlay,tianActions,tianView,aiSearch,normalTian,bjValue,bjShoe,bjNew,bjAct,bjFinish,bjReturn,bjAdvice,unseen,rank,val,PINS,POCKETS,PIN_W,PIN_H,ball,pachinko};
});

}catch(e){try{console.error("[pack] merged/arcade-core.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ merged/pachinko-core.js */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.LineagePachinkoCore=factory();})(typeof window==='object'?window:globalThis,function(){'use strict';
 const MACHINES={
  p99:{name:'翠玉物語',den:99,stDen:39,st:30,chance:20,enter:.5,first:4,later:8,prize:8,color:'#6ec49c'},
  p199:{name:'黃金騎士',den:199,stDen:59,st:45,chance:30,enter:.55,first:4,later:10,prize:10,color:'#e5c779'},
  p319:{name:'赤龍降臨',den:319,stDen:89,st:70,chance:50,enter:.6,first:4,later:10,prize:15,color:'#ed8a79'}
 };
 const copy=x=>JSON.parse(JSON.stringify(x));
 function random(s){s.rng=(s.rng+0x6d2b79f5)>>>0;let t=s.rng;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;}
 function create(machine,seed){if(!MACHINES[machine])throw Error('未知柏青哥機台');return{v:2,machine,rng:seed>>>0,clock:0,balls:100,bought:100,spent:0,earned:0,mode:'normal',remaining:0,queue:[],spin:null,bonus:null,flight:[],reels:[1,2,3],last:'調整旋鈕至左打區，始動口入賞後才抽選。',hits:0,chain:0,maxChain:0,rotations:0,seq:0};}
 function add(s,n){if(n!==100)throw Error('每次借球 100 顆');s.balls+=n;s.bought+=n;}
 const PINS=[];for(let row=0;row<9;row++)for(let col=0;col<8;col++){const x=45+col*44+(row%2)*15,y=110+row*38;if(x<115||x>285||y>350)PINS.push({x,y});}
 function award(s,n){s.balls+=n;s.earned+=n;}
 function ticket(s){if(s.queue.length>=4)return;const m=MACHINES[s.machine],den=s.mode==='st'?m.stDen:m.den;
  const hit=random(s)<1/den,digit=1+Math.floor(random(s)*9);s.queue.push({hit,high:s.mode==='st',reels:hit?[digit,digit,digit]:[digit,random(s)<.24?digit:digit%9+1,(digit+1)%9+1]});
 }
 function launch(s,power){if(!s.balls)return;const right=power>=78,aim=Math.max(0,1-Math.abs(power-56)/42),r=random(s);let target='out';
  if(right&&s.bonus)target=r<.83?'attacker':'out';
  else if(right&&['st','chance'].includes(s.mode))target=r<.7?'electric':'out';
  else if(!right&&power>=18&&!s.bonus)target=r<.105*aim?'start':r<.105*aim+.045?'side':'out';
  const x=target==='start'?200:target==='electric'?327:target==='attacker'?331:target==='side'?(right?360:43):55+random(s)*290;
  s.balls--;s.spent++;s.flight.push({id:++s.seq,start:s.clock,end:s.clock+1350+Math.floor(random(s)*250),right,target,x,wiggle:random(s)*Math.PI*2});
 }
 function finishBonus(s){const m=MACHINES[s.machine],high=s.bonus.high;s.bonus=null;
  if(high||random(s)<m.enter){s.mode='st';s.remaining=m.st;s.last='確變 ST！請右打・剩餘 '+m.st+' 回轉';}
  else{s.mode='chance';s.remaining=m.chance;s.last='時短！請右打・剩餘 '+m.chance+' 回轉';}
 }
 function nextRound(s){const b=s.bonus;if(++b.round>b.rounds){finishBonus(s);return;}b.accepted=0;b.until=s.clock+10000;s.last='大當 '+b.round+' / '+b.rounds+' R・右打大入賞口';}
 function arrive(s,b){
  if(b.target==='attacker'&&s.bonus){award(s,MACHINES[s.machine].prize);if(++s.bonus.accepted>=10)nextRound(s);}
  else if(b.target==='start'&&!s.bonus){award(s,3);ticket(s);}
  else if(b.target==='electric'&&!s.bonus&&['st','chance'].includes(s.mode)){award(s,1);ticket(s);}
  else if(b.target==='side')award(s,5);
 }
 function tick(s,ms){
  s.clock+=ms;
  const landed=s.flight.filter(b=>b.end<=s.clock);s.flight=s.flight.filter(b=>b.end>s.clock);landed.forEach(b=>arrive(s,b));
  if(s.bonus&&s.clock>=s.bonus.until)nextRound(s);
  if(s.spin&&s.clock>=s.spin.until){const t=s.spin.ticket;s.reels=t.reels;s.spin=null;s.rotations++;
    if(t.hit){const m=MACHINES[s.machine];s.hits++;s.chain++;s.maxChain=Math.max(s.chain,s.maxChain);s.mode='bonus';s.bonus={round:1,rounds:t.high?m.later:m.first,accepted:0,until:s.clock+10000,high:t.high};s.last='大當！'+s.chain+' 連莊・請右打';}
    else {s.last='未中獎';if(['st','chance'].includes(s.mode)&&s.remaining<=0){s.mode='normal';s.chain=0;s.last='回到通常・請左打';}}
  }
  if(!s.spin&&!s.bonus&&s.queue.length){const t=s.queue.shift();s.spin={ticket:t,start:s.clock,until:s.clock+(s.mode==='normal'?2300:1100)};if(['st','chance'].includes(s.mode))s.remaining=Math.max(0,s.remaining-1);s.last=t.reels[0]===t.reels[1]?'REACH・聽牌演出':'圖柄變動中';}
 }
 // Replay old saved batches with their original timing. New batches carry balls
 // still in flight into the next checkpoint, maintaining one launch every 600 ms.
 function batch(before,power,shoot=true,trace=false,continuous=false){
  const s=copy(before);if(s.v!==2||!MACHINES[s.machine])throw Error('機台存檔版本不符');
  power=Math.max(0,Math.min(100,Number(power)||0));const frames=[];
  const steps=continuous?60:96;
  const gap=continuous===2?4:12;   // 玩家 11-11：盤面球太少 → 新的一批每 0.2 秒發一顆（舊紀錄照原本 0.6 秒重播）
  for(let i=0;i<steps;i++){if(shoot&&i%gap===0&&i<60)launch(s,power);tick(s,50);if(trace&&i%2===0)frames.push(copy(s));}
  return{state:s,frames,duration:steps*50};
 }
 function streamBatch(before,power,shoot=true,trace=false){return batch(before,power,shoot,trace,true);}
 function fastBatch(before,power,shoot=true,trace=false){return batch(before,power,shoot,trace,2);}
 function position(b,clock){const t=Math.max(0,Math.min(1,(clock-b.start)/(b.end-b.start))),side=b.right?345:55;
  if(t<.35){const u=t/.35;return{x:375+(side-375)*u,y:485-435*Math.sin(u*Math.PI/2)};}
  const u=(t-.35)/.65,edge=b.right?335:65,endY={start:450,electric:370,attacker:452,side:438,out:510}[b.target]||510,y=50+(endY-50)*u;
  const spread=u<.7?edge:edge+(b.x-edge)*(u-.7)/.3;
  return{x:spread+Math.sin(u*35+b.wiggle)*9*Math.sin(Math.PI*u),y};
 }
 function busy(s){return !!(s.spin||s.queue.length||s.flight.length||s.bonus);}
 return{MACHINES,PINS,create,add,batch,streamBatch,fastBatch,position,busy,copy};
});

}catch(e){try{console.error("[pack] merged/pachinko-core.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ merged/arcade-runtime.js */
(function(W){'use strict';
 const C=W.LineageArcadeCore,H=W.__afkGameHall,G=W.LineageGrowth;
 const NAMES={tian:'四人打天九',bj:'21 點',pin:'柏青哥機台'};
 const STAKES={tian:{gold:[10000,50000,100000,500000,1000000],dia:[20,100,200,1000,2000],blood:[2,10,20,100,200]},bj:{gold:[10000,50000,100000,500000,1000000],dia:[20,100,200,1000,2000],blood:[2,10,20,100,200]},pin:{gold:[50000],dia:[100],blood:[10]}};
 const P=()=>typeof player!=='undefined'&&player&&player.cls?player:null;
 let busy=false,blocked=false;
 function data(){const p=P();if(!p)throw Error('請先進入角色');if(p.afkArcade===undefined)p.afkArcade={v:1,seq:0,round:null,frac:{gold:0,dia:0,blood:0},history:[],stats:{},banker:{normal:0,expert:0,legend:0},shoes:{}};
  const d=p.afkArcade;if(!d||d.v!==1||!d.frac||!d.history||!d.stats||!d.banker||!d.shoes)throw Error('小遊戲資料版本異常，請保留存檔並使用存檔修復');return d;
 }
 function seed(){const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0];}
 function active(){const r=data().round;return r&&!r.settled?r:null;}
 function check(){if(blocked)throw Error('交易回復尚未完成，請先下載交易備份');const p=P();if(!p||p.dead||p.classicMode)throw Error('請使用存活的非經典角色');if(busy)throw Error('正在保存上一個操作');return p;}
 function transact(label,fn){check();
  const disk=_saveUnwrap(_lzGet('lineage_idle_save_'+currentSlot));
  if(disk.signed&&!disk.ok)throw Error('存檔完整性檢查失敗，未進行交易');
  if(disk.payload){const stored=JSON.parse(disk.payload).p.afkArcade,live=data();if(JSON.stringify(stored)!==JSON.stringify(live)&&!(stored===undefined&&live.seq===0&&!live.round))throw Error('角色的小遊戲資料已被其他分頁更新，請重新讀取角色');}
  busy=true;const log=W.logSys;
  // A saved action for every NPC move should not cover the phone header with success toasts.
  if(typeof log==='function')W.logSys=function(message){if(message==='遊戲進度已儲存。')return;return log.apply(this,arguments);};
  try{return G.transaction(label,fn,(disk,p)=>JSON.stringify(disk.p.afkArcade)===JSON.stringify(p.afkArcade)&&disk.p.gold===p.gold&&JSON.stringify(disk.p.inv)===JSON.stringify(p.inv));}
  catch(e){if(/回復失敗/.test(e.message))blocked=true;throw e;}
  finally{if(typeof log==='function')W.logSys=log;busy=false;}
 }
 function settle(d,r){if(r.settled)return;let raw=r.game==='tian'?r.reserve+r.g.scores[0]*r.stake:r.game==='bj'?r.reserve+r.g.pNet*r.stake:r.g.v===2?r.g.s.balls*r.stake/100:r.stake*r.g.mult;
  if(!Number.isFinite(raw)||raw<0||raw>Number.MAX_SAFE_INTEGER/100)throw Error('派彩金額超出安全範圍');
  if(r.mode==='legend'&&raw>r.reserve){const bn=(raw-r.reserve)*0.05;raw+=bn;r.legendBonus=bn;d.legendWins=(d.legendWins||0)+1;}
  const cents=Math.round(raw*100)+(d.frac[r.cur]||0),pay=Math.floor(cents/100);d.frac[r.cur]=cents%100;
  if(r.cur!=='gold'&&W.__afkGam){if(W.__afkGam.isDone(r.id)){r.settled=true;r.returned=0;r.finished=Date.now();return;}W.__afkGam.done(r.id);}   /* 11-23：龍鑽、血龍鑽的牌局結算過就不能再結算（讀回舊存檔帶回來的） */
  if(pay&&!H.credit(r.cur,pay))throw Error('派彩入帳失敗');r.settled=true;r.returned=pay;r.finished=Date.now();
  const key=r.game+':'+r.mode+':'+r.cur,s=d.stats[key]||(d.stats[key]={rounds:0,net:0,win:0,playerPoints:0,aiPoints:0});s.rounds++;s.net+=raw-r.reserve;if(raw>r.reserve)s.win++;
  if(r.game==='bj'){s.playerPoints+=r.g.pNet;s.aiPoints+=r.g.nNet;}if(r.game==='tian')d.banker[r.mode]=r.g.lastWinner;
  const bet=r.game==='bj'?r.stake*r.g.pMult:r.reserve,won=r.game==='bj'?r.g.pReturn*bet:raw;
  H.statAdd('arcade-'+r.game+'-'+r.mode,r.cur,bet,won,bet?won/bet:0,true);
  d.history.unshift({id:r.id,game:r.game,mode:r.mode,cur:r.cur,net:raw-r.reserve,at:r.finished});d.history=d.history.slice(0,30);
 }
 function start(game,mode,cur,stake,power=55,machine='p99'){check();if(active())throw Error('請先完成目前已付款的牌局');if(!NAMES[game]||!(game==='pin'?!!W.LineagePachinkoCore.MACHINES[machine]:['normal','expert','legend'].includes(mode))||!STAKES[game][cur]?.includes(stake))throw Error('下注選項不符');if(game==='pin')mode=machine;
  const reserve=stake*(game==='tian'?256:game==='bj'?2:1);if(!H.curReady(cur)||H.balance(cur)<reserve)throw Error('餘額不足，本局需預留 '+reserve.toLocaleString()+' '+H.CURS[cur]);
  const d=C.copy(data()),randomSeed=seed(),rng=C.seeded(randomSeed),r={id:Date.now().toString(36)+'-'+(++d.seq)+'-'+randomSeed,game,mode,cur,stake,reserve,created:Date.now(),settled:false};
  if(game==='tian')r.g=C.tianNew(rng,d.banker[mode]||0);
  if(game==='bj'){let shoe=d.shoes[mode];if(!shoe||shoe.cards.length-shoe.pos<60)shoe=d.shoes[mode]=C.bjShoe(rng);r.g=C.bjNew(shoe,mode);if(r.g.dealerNatural||C.bjValue(r.g.player).natural)C.bjFinish(r.g,shoe);}
  if(game==='pin')r.g={v:2,phase:'playing',s:W.LineagePachinkoCore.create(machine,randomSeed),batch:null};
  d.round=r;
  return transact('開始'+NAMES[game],()=>{if(!H.debit(cur,reserve))throw Error('扣款失敗');P().afkArcade=d;if(r.g.phase==='done')settle(d,r);return r;});
 }
 function act(id,action,extra){check();const d=C.copy(data()),r=d.round;if(!r||r.id!==id||r.settled)throw Error('這局已結算或不屬於目前角色');
  if(r.game==='tian'){if(action!=='play')throw Error('未知操作');C.tianPlay(r.g,extra.seat,extra.ids,extra.up);}
  if(r.game==='bj')C.bjAct(r.g,d.shoes[r.mode],action);
  let debit=0;
  if(r.game==='pin'){
    if(r.g.v!==2){if(action!=='finish')throw Error('請先結算舊版落球紀錄');r.g.phase='done';}
    else if(action==='batch'){
      if(r.g.batch)throw Error('上一批演出尚未完成');
      const before=C.copy(r.g.s),power=Math.max(0,Math.min(100,Number(extra?.power)||0)),shoot=!!extra?.shoot;
      r.g.s=W.LineagePachinkoCore.fastBatch(before,power,shoot).state;r.g.batch={before,power,shoot,flow:2};
    }else if(action==='ack-batch'){if(!r.g.batch)throw Error('這批已完成');r.g.batch=null;}
    else if(action==='lend'){if(r.g.batch)throw Error('請先停止發射');if(r.stake!==STAKES.pin[r.cur]?.[0])throw Error('這局沿用舊球價，請先結束兌回持球，再以新球價入座');debit=STAKES.pin[r.cur][0];if(!H.curReady(r.cur)||H.balance(r.cur)<debit)throw Error('借球餘額不足');W.LineagePachinkoCore.add(r.g.s,100);r.reserve+=debit;}
    else if(action==='finish'){if(r.g.batch)throw Error('請等這批球完成');if((W.LineagePachinkoCore.busy(r.g.s)||r.g.s.mode!=='normal')&&!extra?.forfeit)throw Error('尚有抽選或連莊機會，請確認結束');r.g.phase='done';}
    else throw Error('未知操作');
  }
  return transact('保存'+NAMES[r.game]+'牌局',()=>{if(debit&&!H.debit(r.cur,debit))throw Error('借球扣款失敗');P().afkArcade=d;if(r.g.phase==='done')settle(d,r);return r;});
 }
 W.LineageArcadeRuntime={NAMES,STAKES,data,active,start,act,transact,balance:H.balance,currencies:H.CURS,seed,backup:G.downloadBackup};
})(window);

}catch(e){try{console.error("[pack] merged/arcade-runtime.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ merged/pachinko-ui.js */
(function(W){'use strict';
 const C=W.LineagePachinkoCore,R=W.LineageArcadeRuntime;
 let machine='p99',power=56,running=false,frame=0,timer=0,token=0,ctx=null,wantExit=false;
 const fmt=n=>Number(n).toLocaleString(),btn=(a,t,disabled=false)=>'<button type="button" class="arc-btn" data-pachi="'+a+'"'+(disabled?' disabled':'')+'>'+t+'</button>';
 const rules='每 100 顆球固定為 50,000 金幣／100 龍鑽／10 血龍鑽，三種幣別擇一支付，三台機器價格相同。按一次「開始連續發射」就會持續射出持球，直到用完或按下停止；入賞獲得的賞球也會接著發射，不會自動花錢借球。結束時依本局球價兌回剩餘持球，零頭累積。一般狀態左打，始動口入賞退 3 球並抽一次；變動中最多保留 4 球，滿保留後入賞只退賞球、不追加抽選。側入賞退 5 球。大當請右打：大入賞口每 R 最多接 10 球，10 秒未滿也關閉該 R。ST／時短右打電動始動口，入賞退 1 球；ST 使用各機台高機率，時短沿用通常機率。每次抽選獨立，連輸不提高下次機率；演出不改變結果。這是原創柏青哥規格與入賞模型，不宣稱任何商用實機的精確還原。關窗會保存進度並暫停發射，回來後可繼續。';
 function spec(id){const m=C.MACHINES[id];return '通常 1/'+m.den+' · ST 1/'+m.stDen+'（'+m.st+' 回）\n初當 '+m.first+'R／ST 大當 '+m.later+'R · 每入賞 '+m.prize+' 球\n初當 '+Math.round(m.enter*100)+'% 進 ST；否則時短 '+m.chance+' 回';}
 function html(r,options){
  ctx={...ctx,...options};
  if(r&&!r.settled&&r.g.v!==2)return '<div class="arc-status">這是前版已付款的落球紀錄，先依原結果結清後即可選擇新機台。</div>'+btn('legacy','結算舊紀錄');
  const active=r&&!r.settled,s=active?r.g.s:null,oldPrice=active&&r.stake!==R.STAKES.pin[r.cur][0];if(s)machine=s.machine;
  const picker=active?'':'<div class="pachi-machines">'+Object.entries(C.MACHINES).map(([id,m])=>'<button type="button" data-pachi="machine:'+id+'" class="pachi-machine '+(machine===id?'on':'')+'"><strong>'+m.name+'</strong><b>1 / '+m.den+'</b><small>'+(id==='p99'?'甘デジ':id==='p199'?'輕中量':'重型')+'</small></button>').join('')+'</div>';
  return picker+'<div class="pachi-spec">'+spec(machine).replaceAll('\n','<br>')+'</div><div class="pachi-layout"><div class="pachi-cabinet"><canvas id="pachi-board" width="420" height="560" aria-label="柏青哥盤面、中央抽選螢幕、四格保留與右側大入賞口"></canvas><div class="pachi-tray"><span>持球 <b id="pachi-balls">'+fmt(s?.balls||0)+'</b></span><span>大當 <b id="pachi-hits">'+(s?.hits||0)+'</b></span><span>回轉 <b id="pachi-spins">'+(s?.rotations||0)+'</b></span></div></div><div class="pachi-operation"><p id="pachi-state" role="status">'+(s?.last||'選擇機台與幣別，借球後開始遊玩。')+'</p><label class="pachi-handle">發射旋鈕 <b id="pachi-power">'+power+'%</b><input id="pachi-handle" type="range" min="0" max="100" value="'+power+'" aria-label="柏青哥發射力度"></label><div class="pachi-aim">'+btn('left','↖ 左打')+btn('right','右打 ↗')+'</div><div class="arc-controls pachi-controls">'+(active?btn('fire',running?'停止連續發射':'開始連續發射',!running&&!s.balls&&!C.busy(s))+btn('lend','借球 +100',!!r.g.batch||running||oldPrice)+btn('exit','結束並兌回持球'):btn('enter','借 100 球・入座',options.blocked))+'</div><p class="arc-note">按一次持續發射至持球用完，可中途停止。一般左打；大當／ST／時短請右打。用完不自動借球，關窗暫停並保存。</p>'+(oldPrice?'<p class="arc-note">這局保留舊球價：每 100 顆 '+fmt(r.stake)+' '+R.currencies[r.cur]+'。請先結束兌回，再以新球價借球。</p>':'')+(r?.settled?'<div class="arc-result">上一場已兌回 '+fmt(r.returned)+' '+R.currencies[r.cur]+'</div>':'')+'</div></div>';
 }
 function suspend(){token++;running=false;wantExit=false;cancelAnimationFrame(frame);clearTimeout(timer);frame=0;timer=0;}
 function valid(){return !!ctx?.valid?.()&&!document.hidden;}
 function round(){const r=R.data().round;return r?.game==='pin'&&!r.settled?r:null;}
 function fail(e){running=false;ctx?.error(e);}
 function invoke(action,extra){const r=round();if(!r)throw Error('請先入座');return R.act(r.id,action,extra);}
 function exit(){
  const r=round();if(!r)return;running=false;wantExit=true;clearTimeout(timer);
  if(r.g.batch)return;
  wantExit=false;
  const finish=()=>{if(!valid()||round()?.id!==r.id)return;try{invoke('finish',{forfeit:true});ctx.render();}catch(e){fail(e);}};
  if(C.busy(r.g.s)||r.g.s.mode!=='normal'){
    W.AFK_UI.confirm({title:'結束柏青哥',message:'持球會兌回。尚未完成的抽選、大當或 ST／時短機會將結束，確定離席？',onOk:finish});
  }else finish();
 }
 function draw(canvas,s,clock){
  const x=canvas.getContext('2d'),m=C.MACHINES[s.machine];x.clearRect(0,0,420,560);
  const bg=x.createRadialGradient(210,230,20,210,250,300);bg.addColorStop(0,'#23463c');bg.addColorStop(1,'#080f12');x.fillStyle=bg;x.fillRect(0,0,420,560);
  x.lineWidth=7;x.strokeStyle='#847346';x.beginPath();x.ellipse(210,275,199,259,0,0,Math.PI*2);x.stroke();x.lineWidth=2;x.strokeStyle='#d3c7a4';x.stroke();
  x.textAlign='center';x.font='bold 25px Georgia,serif';x.fillStyle=m.color;x.fillText(m.name,210,62);x.font='11px Arial';x.fillStyle='#bfb895';x.fillText('P A C H I N K O  ・  '+m.den,210,83);
  for(const p of C.PINS){x.fillStyle='#e1d8ab';x.beginPath();x.arc(p.x,p.y,2.4,0,Math.PI*2);x.fill();}
  x.fillStyle='#b39c60';x.fillRect(102,130,216,209);x.fillStyle='#071415';x.fillRect(107,135,206,199);
  const bonus=!!s.bonus,reach=s.spin&&s.spin.ticket.reels[0]===s.spin.ticket.reels[1];
  x.fillStyle=bonus?'#623a16':s.mode==='st'?'#331a39':'#11332b';x.fillRect(112,140,196,188);
  x.font='bold 15px serif';x.fillStyle=bonus?'#ffe5a1':m.color;x.fillText(bonus?'大 當 ・ '+s.chain+' 連莊':s.mode==='st'?'確 變 S T':s.mode==='chance'?'時 短':'通 常',210,165);
  const reels=s.spin?s.spin.ticket.reels:s.reels,elapsed=s.spin?clock-s.spin.start:Infinity;
  for(let i=0;i<3;i++){const changing=!!s.spin&&elapsed<650+i*650,v=changing?1+(Math.floor(clock/90)+i*3)%9:reels[i];x.fillStyle='#0b1010';x.fillRect(121+i*61,189,55,78);x.strokeStyle=reach?'#d9b362':'#668779';x.strokeRect(121+i*61,189,55,78);x.font='bold 50px Georgia';x.fillStyle=v===7?'#f3d775':i===1?'#eec6a6':'#cce9dc';x.fillText(v,148+i*61,246);}
  x.font='bold 15px serif';x.fillStyle='#f2d798';x.fillText(bonus?s.bonus.round+' / '+s.bonus.rounds+' R　'+s.bonus.accepted+'/10':reach?'REACH ・ 聽牌':s.mode==='normal'?'始動口入賞 → 抽選':'剩餘 '+s.remaining+' 回',210,294);
  for(let i=0;i<4;i++){x.beginPath();x.arc(172+i*25,317,6,0,Math.PI*2);x.fillStyle=i<s.queue.length?m.color:'#283c37';x.fill();x.strokeStyle='#b8ae83';x.lineWidth=1;x.stroke();}
  const mouth=(xx,yy,w,label,on)=>{x.fillStyle=on?'#7b511f':'#172521';x.fillRect(xx-w/2,yy,w,17);x.strokeStyle=on?'#ffe4a2':'#8f967d';x.strokeRect(xx-w/2,yy,w,17);x.fillStyle='#e8dfb5';x.font='11px Arial';x.fillText(label,xx,yy-7);};
  mouth(200,442,32,'始動口',!s.bonus);mouth(327,362,30,'電動始動口',s.mode==='st'||s.mode==='chance');mouth(331,444,62,'大入賞口',bonus);mouth(43,430,18,'入賞',true);
  x.fillStyle='#020606';x.fillRect(176,503,68,15);x.font='11px Arial';x.fillStyle='#73877e';x.fillText('OUT',210,516);
  x.font='bold 18px serif';x.fillStyle=bonus||s.mode!=='normal'?'#ffd97c':'#a2d2b4';x.fillText(bonus||s.mode!=='normal'?'右打 ▶':'◀ 左打',210,381);
  if(bonus){x.font='12px Arial';x.fillText('剩餘 '+Math.max(0,(s.bonus.until-clock)/1000).toFixed(1)+' 秒',210,405);}
  for(const b of s.flight){const p=C.position(b,clock),g=x.createRadialGradient(p.x-1,p.y-1,.1,p.x,p.y,4);g.addColorStop(0,'#fff');g.addColorStop(.35,'#d9e9eb');g.addColorStop(1,'#566975');x.fillStyle=g;x.beginPath();x.arc(p.x,p.y,4,0,Math.PI*2);x.fill();}
 }
 function mount(r,options){
  ctx={...ctx,...options};cancelAnimationFrame(frame);clearTimeout(timer);frame=0;timer=0;
  const canvas=document.getElementById('pachi-board');if(!canvas)return;
  const scale=Math.min(2,W.devicePixelRatio||1);canvas.width=420*scale;canvas.height=560*scale;canvas.getContext('2d').setTransform(scale,0,0,scale,0,0);
  const active=r&&!r.settled&&r.g.v===2,s=active?r.g.s:C.create(machine,1),b=active?r.g.batch:null;
  draw(canvas,b?b.before:s,(b?b.before:s).clock);
  if(!valid()||!active)return;
  if(!b&&running&&!s.balls&&!C.busy(s)){running=false;document.getElementById('pachi-state').textContent='持球已用完，已停止發射。可借球繼續或結束離席。';const fire=document.querySelector('[data-pachi="fire"]');if(fire){fire.textContent='持球已用完';fire.disabled=true;}const lend=document.querySelector('[data-pachi="lend"]');if(lend)lend.disabled=r.stake!==R.STAKES.pin[r.cur][0];}
  if(b){const replay=(b.flow===2?C.fastBatch:b.flow===1?C.streamBatch:C.batch)(b.before,b.power,b.shoot,true),start=performance.now(),epoch=token,id=r.id;let last=0;
    const animate=now=>{if(!valid()||epoch!==token)return;const elapsed=Math.max(0,now-start),view=replay.frames[Math.min(replay.frames.length-1,Math.floor(elapsed/100))];
      if(now-last>=30){draw(canvas,view,view.clock+elapsed%100);last=now;for(const [key,value] of [['balls',view.balls],['hits',view.hits],['spins',view.rotations]])document.getElementById('pachi-'+key).textContent=fmt(value);document.getElementById('pachi-state').textContent=view.last;}
      if(elapsed<replay.duration)frame=requestAnimationFrame(animate);else{frame=0;try{if(round()?.id!==id)return;invoke('ack-batch');if(wantExit){ctx.render();clearTimeout(timer);exit();}else ctx.render();}catch(e){fail(e);}}
    };frame=requestAnimationFrame(animate);
  }else if(!wantExit&&(running&&s.balls>0||C.busy(s))){timer=setTimeout(()=>{timer=0;if(!valid())return;try{invoke('batch',{power,shoot:running&&s.balls>0});ctx.render();}catch(e){fail(e);}},0);}
 }
 document.addEventListener('click',e=>{const b=e.target.closest('#afk-gh-win [data-pachi]');if(!b||b.disabled||!valid())return;const a=b.dataset.pachi;
  try{
    if(a.startsWith('machine:')){if(R.active())return;machine=a.split(':')[1];ctx.render();}
    else if(a==='enter'){R.start('pin','normal',ctx.cur,ctx.stake,0,machine);running=false;ctx.render();}
    else if(a==='legacy'){invoke('finish');ctx.render();}
    else if(a==='left'||a==='right'){power=a==='left'?56:94;document.getElementById('pachi-handle').value=power;document.getElementById('pachi-power').textContent=power+'%';}
    else if(a==='fire'){running=!running;wantExit=false;b.textContent=running?'停止連續發射':round()?.g.batch?'正在停止…':'開始連續發射';if(!round()?.g.batch)ctx.render();}
    else if(a==='lend'){invoke('lend');ctx.render();}
    else if(a==='exit')exit();
  }catch(err){fail(err);}
 });
 document.addEventListener('input',e=>{if(e.target.id==='pachi-handle'){power=Number(e.target.value);document.getElementById('pachi-power').textContent=power+'%';}});
 W.LineagePachinkoUI={html,mount,suspend,rules,debug:()=>({running,animation:!!frame,machine,power})};
})(window);

}catch(e){try{console.error("[pack] merged/pachinko-ui.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ merged/arcade-ui.js */
(function(W){'use strict';
 const C=W.LineageArcadeCore,R=W.LineageArcadeRuntime,H=W.__afkGameHall,$=id=>document.getElementById(id),esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let game='tian',mode='normal',cur='gold',stake=100,selected=[],owner=null,openNow=false,epoch=0,aiBusy=false,frame=0,timer=0,message='',error=false,power=55,held=false,pinPaused=false;
 const seats=['你','左席・夜鴉','對席・白塔','右席・萊因'];
 const fmt=n=>Number(n).toLocaleString(undefined,{maximumFractionDigits:2}),net=n=>'<span class="'+(n>=0?'arc-win':'arc-loss')+'">'+(n>0?'+':'')+fmt(n)+'</span>';
 function valid(){return openNow&&owner===player&&!player.dead&&$('afk-gh-win')?.style.display!=='none';}
 function suspend(){W.LineagePachinkoUI.suspend();openNow=false;epoch++;aiBusy=false;held=false;cancelAnimationFrame(frame);clearTimeout(timer);frame=0;timer=0;}
 function activeRound(){const r=R.data().round;return r&&r.game===game&&(!r.settled||r.mode===mode&&r.cur===cur)?r:null;}
 function showError(e){message=e.message||String(e);error=true;held=false;render();}
 function button(action,label,disabled=false,cls=''){return'<button type="button" class="arc-btn '+cls+'" data-arcade="'+action+'"'+(disabled?' disabled':'')+'>'+label+'</button>';}
 function dotHalf(n,y){const positions={1:[[16,16]],2:[[9,9],[23,23]],3:[[9,9],[16,16],[23,23]],4:[[9,9],[23,9],[9,23],[23,23]],5:[[9,9],[23,9],[16,16],[9,23],[23,23]],6:[[9,8],[23,8],[9,16],[23,16],[9,24],[23,24]]};return positions[n].map(([x,z])=>'<circle cx="'+x+'" cy="'+(z+y)+'" r="3" fill="'+([1,4].includes(n)?'#a7332c':'#183f3d')+'"/>').join('');}
 function tile(id,clickable=false){const t=C.TILES[id];return'<'+(clickable?'button type="button"':'span')+' class="arc-tile'+(clickable&&selected.includes(id)?' selected':'')+'"'+(clickable?' data-tile="'+id+'" aria-pressed="'+selected.includes(id)+'"':'')+' aria-label="'+t.name+' '+t.a+'比'+t.b+'"><svg viewBox="0 0 32 65" aria-hidden="true">'+dotHalf(t.a,0)+'<path d="M4 32h24" stroke="#a89b79"/>'+dotHalf(t.b,33)+'</svg><span class="arc-tile-name">'+t.name+'</span></'+(clickable?'button':'span')+'>';}
 function card(id,back=false){if(back)return'<span class="arc-card back" aria-label="莊家暗牌">♜</span>';const r=C.rank(id),s=id%4,mark=['♠','♥','♦','♣'][s];return'<span class="arc-card '+(s===1||s===2?'red':'')+'" aria-label="'+mark+({1:'A',11:'J',12:'Q',13:'K'}[r]||r)+'"><b>'+({1:'A',11:'J',12:'Q',13:'K'}[r]||r)+'</b><i>'+mark+'</i></span>';}
 function wallet(r){const pending=R.active(),locked=!!pending;
  if(pending&&pending.game===game)return'<div class="arc-playing-summary"><b>'+esc(R.currencies[cur])+' '+fmt(R.balance(cur))+'</b><span class="arc-badge">'+(mode==='legend'?'傳奇桌':mode==='expert'?'超強 AI 桌':game==='pin'?'柏青哥持球':'一般桌')+'</span><span class="arc-note">'+(game==='tian'?'每點':game==='pin'?'每百球':'每注')+' '+fmt(stake)+'　已預留 '+fmt(pending.reserve)+'</span></div>';
  const price=game==='pin'?'<span class="arc-badge">100 顆球 · '+fmt(R.STAKES.pin[cur][0])+' '+esc(R.currencies[cur])+'</span>':'<label>'+(game==='tian'?'每點':'每注')+' <select id="arc-stake" aria-label="下注額度"'+(locked?' disabled':'')+'>'+R.STAKES[game][cur].map(n=>'<option value="'+n+'"'+(n===stake?' selected':'')+'>'+fmt(n)+'</option>').join('')+'</select></label>';
  const note=game==='tian'?'最低每點 10,000 金幣／20 龍鑽／2 血龍鑽。預留 256 點作本局押金（目前 '+fmt(stake*256)+' '+esc(R.currencies[cur])+'），結算後退回未使用額度。':game==='bj'?'最低每注 10,000 金幣／20 龍鑽／2 血龍鑽。預留 2 注，可加倍一次；本局結束退回未使用額度。':'每 100 顆球：50,000 金幣／100 龍鑽／10 血龍鑽，選一種幣別支付。借球後按開始就會持續發射；大當與 ST 請右打。';
  return'<div class="arc-wallet">'+Object.entries(R.currencies).map(([k,n])=>button('currency:'+k,esc(n)+'<br><b>'+fmt(R.balance(k))+'</b>',locked,cur===k?'on':'')).join('')+'</div><div class="arc-toolbar">'+(game!=='pin'?button('mode:normal','一般桌',locked,mode==='normal'?'on':'')+button('mode:expert','超強 AI 桌',locked,mode==='expert'?'on':'')+button('mode:legend','傳奇桌',locked,mode==='legend'?'on':''):'<span class="arc-badge">柏青哥・入賞抽選</span>')+price+'</div><div class="arc-note">'+note+(pending?' 已預留 '+fmt(pending.reserve)+' '+esc(R.currencies[pending.cur])+'。':'')+'</div>';
 }
 const rules={tian:'32 張牌、四人各 8 張。領出單張、文對／武對、文武組合、合法三／四張或至尊；跟牌須同張數，同型且更大才能明出，否則覆牌墊牌。同牌先出者勝。末棟勝者結算：其餘各家低於 4 棟支付差額、高於 4 棟收取差額，零棟付 5 點。涉及本局莊家的收付加倍。至尊另收每家 2 點、四張組合另收每家 4 點；末棟至尊／四張／細三及全取 8 棟各加倍。最後單張時前七張零棟者必須墊牌。大六捉領出的細三時，細三代付其他輸家的正額。本桌不採一點紅、四對重發、連莊倍增與首手必勝取消全勝等地方變體。超強 AI 從公開資訊抽樣未知牌並模擬終局，無法讀取其他手牌或覆牌。',bj:'6 副牌；A 自動算 1 或 11，J／Q／K 為 10。莊家軟 17 及以上停牌；起手檢查莊家自然 21 點。一般勝利贏 1 注、自然 21 點贏 1.5 注，同點退本金；爆牌輸本注。起手兩張可加倍，補一張即停；本桌不提供分牌、保險或投降。你與 NPC 各自對莊家，另比較累積淨勝分。超強 NPC 以公開牌估算要牌／停牌／加倍的期望值，莊家規則不變。小數派彩累積至滿 1 單位入帳。',pin:W.LineagePachinkoUI.rules};
 function ruleBox(){return'<details class="arc-rules"><summary>玩法、派彩與保存規則</summary><p>'+rules[game]+'</p><p>關窗保留本局；回到本桌即可繼續。只有成功保存的動作會生效，每局只結算一次。換角色會關閉牌桌。鎖定的血龍鑽不會被使用。</p>'+button('backup','下載最近交易備份')+'</details>';}
 function summary(r){if(!r||!r.settled)return'';return'<div class="arc-result"><b>本局完成</b>　淨變動 '+net(r.returned-r.reserve)+' '+esc(R.currencies[r.cur])+'<br><span class="arc-note">返還（含未用押金）'+fmt(r.returned)+'；未滿 1 單位的零頭保留到下次派彩。</span></div>';}
 function tian(r){if(!r)return'<div class="arc-table"><div class="arc-felt-mark">天 ・ 地 ・ 人 ・ 和</div><div class="arc-note" style="text-align:center">'+(mode==='legend'?'三位傳奇牌手完整記牌、推演到最後一棟；贏的時候派彩另加 5%。':mode==='expert'?'三位高手會估算終局得分，爭奪最後一棟。':'四人傳統牌桌，先從熟悉文武牌與墊牌開始。')+'</div></div>'+button('start','入座・發牌',!!R.active(),'primary');
  const g=r.g,ended=g.phase==='done',plays=g.trick.length?g.trick:g.history.at(-1)?.plays||[];
  function seat(i){const play=plays.find(p=>p.seat===i);return'<div class="arc-seat '+(!ended&&g.turn===i?'active':'')+'"><strong>'+seats[i]+(g.banker===i?' ・莊':'')+'</strong><small>'+g.hands[i].length+' 張手牌　'+g.columns[i]+' 棟　'+fmt(g.scores[i])+' 點</small><div class="arc-trick'+(!play?' empty':'')+'">'+(play?(play.up?play.ids.map(id=>tile(id)).join(''):Array.from({length:play.n},()=>'<span class="arc-back" aria-label="覆牌">◆</span>').join('')):'<span class="arc-note">等待出牌</span>')+'</div></div>';}
  const mine=!ended&&g.turn===0&&!aiBusy;return'<div class="arc-table"><div class="arc-north">'+seat(2)+'</div><div class="arc-sides">'+seat(1)+seat(3)+'</div><div class="arc-table-caption">'+(ended?'末棟勝者：'+seats[g.lastWinner]:seats[g.turn]+' 出牌'+(g.best?' ・跟 '+g.best.n+' 張':' ・自由領出'))+'</div><div class="arc-self">'+seat(0)+'</div></div><div class="arc-hand" aria-label="你的天九手牌">'+g.hands[0].map(id=>tile(id,mine)).join('')+'</div>'+summary(r)+'<div class="arc-controls">'+(ended?button('start','再開一局',false,'primary'):button('play','明出',!mine||!selected.length,'primary')+button('discard','墊牌',!mine||!g.trick.length||selected.length!==g.best.n)+button('hint','提示',!mine)+button('auto','代打此手',!mine))+'</div>';
 }
 function blackjack(r){if(!r)return'<div class="arc-table"><div class="arc-felt-mark">BLACKJACK</div><div class="arc-note" style="text-align:center">'+(mode==='legend'?'傳奇擂台：和賭神同桌。賭神照剩下的牌精算每一手，牌對他有利時還會加大注碼；贏的時候派彩另加 5%。':mode==='expert'?'超強 AI 擂台：和機率師同桌，挑戰累積淨勝分。':'莊家軟 17 停牌・自然 21 點 3:2')+'</div></div>'+button('start','入座・發牌',!!R.active(),'primary');
  const g=r.g,done=g.phase==='done',ps=C.bjValue(g.player),ns=C.bjValue(g.npc),stat=R.data().stats['bj:'+mode+':'+cur]||{},score='<div class="arc-status">累積淨勝分　你 '+fmt(stat.playerPoints||0)+' ／ '+(mode==='legend'?'賭神':mode==='expert'?'機率師':'見習牌手')+' '+fmt(stat.aiPoints||0)+'</div>';
  return'<div class="arc-table"><div class="arc-north arc-seat"><strong>荷官・軟 17 停牌</strong><div class="arc-cards">'+g.dealer.map((c,i)=>card(c,!done&&i>0)).join('')+'</div><span class="arc-points">'+(done?C.bjValue(g.dealer).total+' 點':'暗牌未公開')+'</span></div><div class="arc-bj-sides"><div class="arc-seat active"><strong>你的手牌</strong><div class="arc-cards">'+g.player.map(c=>card(c)).join('')+'</div><span class="arc-points">'+ps.total+' 點'+(ps.soft?'・軟牌':'')+(ps.bust?'・爆牌':'')+'</span><small>　'+g.pMult+' 注</small></div><div class="arc-seat"><strong>'+(mode==='legend'?'賭神・傳奇':mode==='expert'?'機率師・超強 AI':'見習牌手')+'</strong><div class="arc-cards">'+g.npc.map(c=>card(c)).join('')+'</div><span class="arc-points">'+ns.total+' 點'+(ns.bust?'・爆牌':'')+'</span><small>　'+(g.nMult*(g.nBase||1))+' 注</small></div></div></div>'+score+summary(r)+(done?'<div class="arc-note">本局淨勝分：你 '+fmt(g.pNet)+' ／ NPC '+fmt(g.nNet)+'；NPC 操作：'+(g.npcLog.map(a=>({hit:'要牌',stand:'停牌',double:'加倍'})[a]).join(' → ')||'自然牌直接結算')+'</div>':'')+'<div class="arc-controls">'+(done?button('start','再開一局',false,'primary'):button('hit','要牌',false,'primary')+button('stand','停牌')+button('double','加倍',g.player.length!==2))+'</div>';
 }
 function pin(r){return W.LineagePachinkoUI.html(r,{cur,stake,blocked:!!R.active()});}
 function history(){const rows=R.data().history.filter(r=>r.game===game).slice(0,8);return'<details class="arc-rules"><summary>最近牌局與戰績（'+rows.length+'）</summary><table class="arc-history"><thead><tr><th>桌別</th><th>幣別</th><th>淨變動</th></tr></thead><tbody>'+rows.map(r=>'<tr><td>'+(C.MACHINES?.[r.mode]?.name||W.LineagePachinkoCore.MACHINES[r.mode]?.name||(r.mode==='legend'?'傳奇':r.mode==='expert'?'超強 AI':'一般'))+'</td><td>'+esc(R.currencies[r.cur])+'</td><td>'+net(r.net)+'</td></tr>').join('')+'</tbody></table></details>';}
 function render(){if(!valid())return;const w=$('afk-gh-win'),r=activeRound(),pending=R.active(),focus=w.contains(document.activeElement)?document.activeElement:null,focusAction=focus?.getAttribute('data-arcade'),focusTile=focus?.getAttribute('data-tile'),expanded=[...w.querySelectorAll('.arc-rules')].map(x=>x.open);if(pending){cur=pending.cur;if(pending.game===game){mode=pending.mode;stake=pending.stake;}}
  if(pending?.game!==game&&!R.STAKES[game][cur].includes(stake))stake=R.STAKES[game][cur][0];
  w.classList.add('arcade');w.innerHTML='<div class="gh-head">'+button('home','‹ 遊戲廳')+'<div class="gh-title">'+R.NAMES[game]+'<small>'+(game==='pin'?'CASTLE PACHINKO':mode==='legend'?'LEGEND TABLE · 傳奇':mode==='expert'?'MASTER TABLE · 超強 AI':'CLASSIC TABLE · 一般桌')+'</small></div>'+button('close','✕')+'</div><div class="arc-body">'+wallet(r)+(pending&&pending.game!==game?'<div class="arc-status">尚有已付款的'+R.NAMES[pending.game]+'待完成。'+button('resume','繼續該局')+'</div>':'')+'<div class="arc-status '+(error?'error':'')+'" role="status" aria-live="polite">'+esc(message||(aiBusy?'NPC 正在評估牌組與末棟…':'牌局會保存；可隨時關閉，稍後回來繼續。'))+'</div>'+(game==='tian'?tian(r):game==='bj'?blackjack(r):pin(r))+ruleBox()+history()+'</div>';
  [...w.querySelectorAll('.arc-rules')].forEach((x,i)=>{x.open=!!expanded[i];});
  const target=focusAction?w.querySelector('[data-arcade="'+CSS.escape(focusAction)+'"]'):focusTile?w.querySelector('[data-tile="'+CSS.escape(focusTile)+'"]'):null;if(target&&!target.disabled)target.focus({preventScroll:true});
  if(game==='pin')W.LineagePachinkoUI.mount(r,{valid:()=>valid()&&game==='pin',render,error:showError,cur,stake});
 }
 function afterAction(){selected=[];message='';error=false;render();schedule();}
 function open(which){if(!R.NAMES[which])return;H.open('home');owner=player;openNow=true;game=which;selected=[];message='';error=false;pinPaused=false;const r=R.data().round;if(r&&r.game===game){cur=r.cur;mode=r.mode;stake=r.stake;power=r.g.power??power;}else{stake=R.STAKES[game][cur][0];}if(game!=='pin'&&!['normal','expert','legend'].includes(mode))mode='normal';render();schedule();}
 function start(){const r=R.start(game,mode,cur,stake,power);afterAction();return r;}
 function action(a,extra){const r=activeRound();if(!r)throw Error('沒有牌局');R.act(r.id,a,extra);afterAction();}
 async function choose(r,seat){const view=C.tianView(r.g,seat);if(r.mode==='normal')return C.normalTian(view);if(r.mode==='legend')view.legend=true;const search=C.aiSearch(view,C.seeded(R.seed())),limit=search.choices*(r.mode==='legend'?96:24),token=epoch;let n=0;
  while(n<limit){if(token!==epoch||!valid())return null;n=search.step(8);if(n<limit)await new Promise(resolve=>setTimeout(resolve,0));}return search.best();
 }
 function schedule(){if(!valid()||document.hidden)return;const r=activeRound();if(game!=='tian'||!r||r.settled||r.g.turn===0||aiBusy)return;const token=epoch,id=r.id,seat=r.g.turn;aiBusy=true;render();
  timer=setTimeout(async()=>{try{const a=await choose(r,seat);if(!a||!valid()||token!==epoch||R.active()?.id!==id)return;aiBusy=false;R.act(id,'play',{seat,...a});afterAction();}catch(e){aiBusy=false;showError(e);}},180);
 }
 async function click(e){const b=e.target.closest('[data-arcade]');if(!b||b.disabled||!valid())return;const a=b.dataset.arcade;try{
  if(a==='close'){H.close();return;}if(a==='home'){suspend();H.open('home');return;}if(a==='backup'){R.backup();return;}if(a==='resume'){open(R.active().game);return;}
  if(a.startsWith('currency:')){if(R.active())return;cur=a.split(':')[1];stake=R.STAKES[game][cur][0];render();return;}
  if(a.startsWith('mode:')){if(R.active())return;mode=a.split(':')[1];render();return;}
  if(a==='start'||a==='fire'){start();return;}
  if(a==='play'||a==='discard'){action('play',{seat:0,ids:selected.slice(),up:a==='play'});return;}
  if(a==='hint'||a==='auto'){const r=activeRound();if(r?.g.turn!==0||aiBusy)return;const token=epoch;aiBusy=true;render();const choice=await choose({...r,mode:'expert'},0);if(token!==epoch||!valid())return;aiBusy=false;if(!choice)return;if(a==='auto')action('play',{seat:0,...choice});else{selected=choice.ids;message=choice.up?'提示：已選取適合明出的牌組。':'提示：已選取適合墊出的牌。';error=false;render();}return;}
  if(['hit','stand','double','finish'].includes(a)){held=false;action(a);return;}
  if(a==='pause-pin'){pinPaused=!pinPaused;held=false;render();}
 }catch(err){showError(err);}}
 document.addEventListener('click',e=>{if(!e.target.closest('#afk-gh-win.arcade'))return;const t=e.target.closest('[data-tile]');if(t&&valid()&&!aiBusy&&activeRound()?.g.turn===0){const id=Number(t.dataset.tile);selected=selected.includes(id)?selected.filter(i=>i!==id):selected.length<4?selected.concat(id):selected;render();return;}click(e);});
 document.addEventListener('change',e=>{if(!valid())return;if(e.target.id==='arc-stake')stake=Number(e.target.value);});
 document.addEventListener('input',e=>{if(valid()&&e.target.id==='arc-power'){power=Number(e.target.value);$('arc-power-text').textContent=power;}});
 document.addEventListener('pointerdown',e=>{const b=e.target.closest('#afk-gh-win.arcade [data-arcade="fire"]');if(!b||b.disabled||!valid()||e.button!==0)return;e.preventDefault();held=true;try{start();}catch(err){showError(err);}});
 for(const ev of ['pointerup','pointercancel','blur'])W.addEventListener(ev,()=>{held=false;});
 document.addEventListener('visibilitychange',()=>{held=false;if(document.hidden){W.LineagePachinkoUI.suspend();epoch++;cancelAnimationFrame(frame);clearTimeout(timer);aiBusy=false;}else if(valid()){render();schedule();}});
 const oldUpdate=W.updateUI;W.updateUI=function(){const ret=oldUpdate.apply(this,arguments);if(openNow&&owner!==player)suspend();return ret;};
 W.LineageArcade={open,suspend,render,debug(){return{game,mode,cur,stake,open:openNow,aiBusy,animation:!!frame||W.LineagePachinkoUI.debug().animation,held};}};
})(window);

}catch(e){try{console.error("[pack] merged/arcade-ui.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
