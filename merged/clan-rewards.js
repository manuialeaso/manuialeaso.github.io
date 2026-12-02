var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* Shared castle payouts: serialize tabs, then save rewards and claim cursor together. */
(function(W){'use strict';var __pi=__P.e(17024);try{
 const G=W.LineageGrowth;let pending=0,blocked=false;
 const P=()=>typeof player!=='undefined'?player:null;
 function count(id){var __pi=__P.e(17016);try{return(P().inv||[]).filter(x=>x.id===id).reduce((n,x)=>n+(x.cnt==null?1:Number(x.cnt)||0),0);}finally{__P.x(__pi)}}
 function give(id,n){var __pi=__P.e(17017);try{if(!DB.items[id])throw Error('獎勵物品不存在：'+id);const before=count(id);gainItem(id,n,true,true);if(count(id)!==before+n)throw Error('獎勵物品未完整入帳');}finally{__P.x(__pi)}}
 function diamonds(n){var __pi=__P.e(17018);try{const r=W.pandoraAdjustSharedDiamonds(n);if(!r||!r.ok)throw Error('龍鑽入帳失敗');}finally{__P.x(__pi)}}
 async function settle(label,prepare){
  const owner=P(),slot=currentSlot;if(blocked||!owner||owner.dead)return{ok:false,busy:true};
  pending++;
  try{
   return await W.LineageLocalActionLock('lineage-clan-rewards',()=>{var __pi=__P.e(17019);try{
    if(blocked||P()!==owner||currentSlot!==slot||owner.dead) return{ok:false,cancelled:true};
    const job=prepare();if(!job)return{ok:true,skipped:true};
    const log=W.logSys,lines=[];let value;
    W.logSys=function(){lines.push(Array.from(arguments));};
    try{value=G.transaction(label,job,(disk,p)=>disk.p.gold===p.gold&&JSON.stringify(disk.p.inv)===JSON.stringify(p.inv));}
    finally{W.logSys=log;}
    lines.forEach(args=>log.apply(W,args));
    return{ok:true,value};
   }finally{__P.x(__pi)}});
  }catch(e){if(/回復失敗/.test(e.message))blocked=true;logSys('<span class="text-red-300">'+clanEsc(label+'未完成：'+e.message)+(/quota/i.test(e.message)?'。瀏覽器的存檔空間滿了，請到「統計／存檔」刪掉不用的存檔格或匯出後清理，再試一次。':'。')+'</span>');return{ok:false,error:e.message};}
  finally{pending--;}
 }
 function income(){var __pi=__P.e(17023);try{return settle('城堡收成',()=>{var __pi=__P.e(17021);try{
  const CW=W.__afkCastleWar,n=CW.held().length,d=CW.data(),now=Date.now(),hour=3600000;
  if(n<3||!d.lastPay){d.lastPay=now;CW.save(d);return null;}
  const elapsed=Math.floor((now-d.lastPay)/hour);if(elapsed<=0)return null;
  const hours=Math.min(elapsed,168),gold=(n>=7?10000000:5000000)*hours,dia=n>=5?100*hours:0,cry=n>=7?100*hours:0;
  return()=>{var __pi=__P.e(17020);try{P().gold+=gold;if(dia)diamonds(dia);if(cry)give('sherine_crystal',cry);
   // Discard time beyond the seven-day cap, not another claimable backlog.
   d.lastPay+=elapsed*hour;CW.save(d);if(CW.data().lastPay!==d.lastPay)throw Error('收成時間保存失敗');return{hours,gold,dia,cry};}finally{__P.x(__pi)}};
 }finally{__P.x(__pi)}}).then(r=>{var __pi=__P.e(17022);try{if(r.ok&&r.value)logSys('<span class="text-yellow-300">城堡收成已入帳並保存（'+r.value.hours+' 小時）。</span>');return r;}finally{__P.x(__pi)}});}finally{__P.x(__pi)}}
 W.LineageClanRewards={settle,income,give,diamonds,status:()=>({busy:pending>0,blocked})};
}finally{__P.x(__pi)}})(window);
