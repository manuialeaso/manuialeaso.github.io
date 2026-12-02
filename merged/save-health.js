var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* Read-only, incremental diagnostics. Repairs remain in the verified-backup recovery flow. */
(function(root,factory){
 'use strict';var __pi=__P.e(18570);try{
 if(typeof module==='object'&&module.exports){module.exports=factory;return;}
 if(!root.LineageRecovery)return;
 const idle=()=>new Promise(resolve=>root.requestIdleCallback?root.requestIdleCallback(resolve,{timeout:3000}):setTimeout(resolve,32));
 const checker=factory(root.LineageRecovery,localStorage,idle);
 let timer=0;
 function display(result){var __pi=__P.e(18566);try{
  const bad=result.issues.some(x=>['critical','warning','repairable'].includes(x.severity));
  const title=bad?'自動檢查發現資料或顯示設定問題，請開啟存檔與修復查看。':'自動檢查完成；可開啟存檔與修復進行完整檢查。';
  ['merge-recovery-entry','merge-recovery-game-entry','lm-recovery'].forEach(id=>{var __pi=__P.e(18565);try{
   const a=document.getElementById(id);if(!a)return;
   a.title=title;a.dataset.saveHealth=bad?'attention':'ok';
   if(id==='lm-recovery'){const label=a.querySelector('span');if(label)label.textContent=bad?'檢查':'存檔';}
   else a.textContent=bad?'存檔與修復 · 待檢查':'存檔與修復';
  }finally{__P.x(__pi)}});
 }finally{__P.x(__pi)}}
 async function checkNow(){
  const result=await checker.check();
  if(root.LineageBoot&&root.LineageBoot.events.some(e=>e.type==='resource'))result.issues.push({code:'PROGRAM_RESOURCE',severity:'warning',automatic:false,message:'有程式資源載入失敗，請到修復頁檢查網路與程式版本。'});
  display(result);return result;
 }
 function schedule(delay=60000){var __pi=__P.e(18567);try{if(timer)return;timer=setTimeout(()=>{timer=0;checkNow().catch(()=>{});},delay);}finally{__P.x(__pi)}}
 const save=root.saveGame;
 if(typeof save==='function')root.saveGame=function(){var __pi=__P.e(18568);try{const result=save.apply(this,arguments);if(result===true)schedule();return result;}finally{__P.x(__pi)}};
 root.addEventListener('storage',e=>{var __pi=__P.e(18569);try{if(!e.key||checker.accepts(e.key))schedule(3000);}finally{__P.x(__pi)}});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule(3000);});
 root.LineageSaveHealth=Object.freeze({checkNow,status:checker.status});
 schedule(4000);
}finally{__P.x(__pi)}})(typeof globalThis!=='undefined'?globalThis:this,function(recovery,store,yieldTask){
 'use strict';var __pi=__P.e(18572);try{
 yieldTask=yieldTask||(()=>Promise.resolve());
 const accepts=key=>/^lineage_idle_save(?:_\d+)?$/.test(key)||['afk_ui_scale','afk_ui_lite','afk_uiscale_v1'].includes(key);
 const cache=new Map();let pending=null,last={checkedAt:null,roles:0,issues:[],readOnly:true};
 async function run(){
  const issues=[];let roles=0,decoded=0,reused=0;
  try{
   const keys=[];for(let i=0;i<store.length;i++){const key=store.key(i);if(key&&accepts(key))keys.push(key);}
   const live=new Set(keys);for(const key of cache.keys())if(!live.has(key))cache.delete(key);
   for(const key of keys){
    await yieldTask();const raw=store.getItem(key);if(raw===null)continue;
    let entry=cache.get(key);
    if(!entry||entry.raw!==raw){
     const scan=recovery.scan({[key]:raw});entry={raw,roles:scan.roles,issues:scan.issues};
     // A changed record will be revisited on the next save/storage event.
     if(store.getItem(key)!==raw){issues.push({code:'CHANGED_DURING_CHECK',severity:'notice',automatic:false});continue;}
     cache.set(key,entry);decoded++;
    }else reused++;
    roles+=entry.roles;issues.push(...entry.issues.map(({code,severity,automatic,key})=>({code,severity,automatic,key})));
   }
  }catch{issues.push({code:'STORAGE_READ',severity:'critical',automatic:false});}
  // Only codes and slot keys are public. Never expose names, item lists or signed payloads.
  last={checkedAt:new Date().toISOString(),roles,issues,decoded,reused,readOnly:true};return structuredClone(last);
 }
 function check(){var __pi=__P.e(18571);try{if(!pending)pending=run().finally(()=>{pending=null;});return pending;}finally{__P.x(__pi)}}
 return Object.freeze({check,accepts,status:()=>structuredClone(last)});
}finally{__P.x(__pi)}});
