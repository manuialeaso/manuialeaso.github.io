var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());(function(W){'use strict';var __pi=__P.e(16827);try{
 const C=W.LineageIntegrityCore,S=W.LineageIntegrityStore,R=W.LineageRecovery;let busy=false;
 async function observe(){return S.edit(s=>{var __pi=__P.e(16822);try{if(s.pending)throw Error('上次保存尚未結束，請到「存檔與修復」完成保護交易');s.ledger=C.absorb(s.ledger,R.capture(localStorage),{tolerateInvalid:true,allowDup:true});/* 11-13：已經重複的角色也要能進「刪除」流程 */s.ledger.revision++;return s;}finally{__P.x(__pi)}});}
 async function transact(store,changes,backup,options={}){
  if(store!==localStorage)throw Error('保護交易必須使用本機正式儲存區');if(busy)throw Error('已有保存操作進行中');busy=true;let token=null,applied=false;
  try{
   const current=await observe(),before=R.capture(store),kind=options.integrity||((changes.some(c=>/RESTORE|UNDO/.test(c.reason)))?'restore':'repair'),next=C.plan(current.ledger,before,changes,kind);
   const result=await R.transact(store,changes,async snapshot=>{const receipt=await backup(snapshot);if(!receipt?.verified||!receipt.id)throw Error('備份未驗證');token=await S.reserve(current.ledger.revision,next,changes,receipt.id);return receipt;},options);
   applied=true;if(token)await S.finish(token,true);return result;
  }catch(e){if(token&&!applied){const p=(await S.read()).pending;if(p?.token===token&&p.changes.every(c=>store.getItem(c.key)===c.before))await S.finish(token,false);}if(applied)e.message='資料已寫入，保護帳本尚待確認。請到「存檔與修復」完成保護交易。';throw e;
  }finally{busy=false;}
 }
 async function recover(){
  if(busy)throw Error('正在保存');if(!R.scan(R.capture(localStorage)).canRepair)throw Error('請先關閉遊戲分頁');busy=true;
  try{const r=await S.read(),p=r.pending;if(!p)return {status:'clean'};
   const is=(side)=>p.changes.every(c=>localStorage.getItem(c.key)===c[side]);
   if(is('after')){await S.finish(p.token,true);return {status:'committed'};}
   if(is('before')){await S.finish(p.token,false);return {status:'rolled-back'};}
   // 11-11 21:39：只改角色存檔的交易（例如職業進化），中斷後遊戲又自動存檔過 → 用職業傳承資料判斷那筆變更有沒有生效
   const roleOnly=p.changes.every(c=>/^lineage_idle_save_\d+$/.test(c.key));
   if(roleOnly&&p.changes.some(c=>{var __pi=__P.e(16823);try{const v=localStorage.getItem(c.key);return v!==c.before&&v!==c.after;}finally{__P.x(__pi)}})){
    const cp=raw=>{var __pi=__P.e(16824);try{try{if(raw==null)return 'null';const d=W.LineageSaveBridge.decode(raw).value;return JSON.stringify((d&&d.p&&d.p.classPath)||null);}catch(e){return '?';}}finally{__P.x(__pi)}};
    const side=p.changes.map(c=>{var __pi=__P.e(16825);try{const v=cp(localStorage.getItem(c.key)),a=cp(c.after),b=cp(c.before);return v==='?'?'?':v===a&&a!==b?'after':v===b?'before':'?';}finally{__P.x(__pi)}});
    if(side.every(x=>x==='after')){await S.finish(p.token,true);return {status:'committed'};}
    if(side.every(x=>x==='before')){await S.finish(p.token,false);return {status:'rolled-back'};}
   }
   // 11-25 Ping（手機卡在「中斷後資料又有變更，不能自動覆蓋」）：中斷之後遊戲已經用目前的資料繼續存檔，這份就是玩家正在玩的進度 → 不覆蓋、保留目前資料，只把這筆中斷紀錄結案（交易前的備份仍在，ID 照列），之後的保存、轉職、刪角不再被擋。
   if(p.changes.some(c=>{var __pi=__P.e(16826);try{const v=localStorage.getItem(c.key);return v!==c.before&&v!==c.after;}finally{__P.x(__pi)}})){await S.finish(p.token,false);return {status:'kept-current',backupId:p.backupId};}
   const changes=p.changes.filter(c=>localStorage.getItem(c.key)!==c.before).map(c=>({key:c.key,before:localStorage.getItem(c.key),after:c.before,reason:'INTERRUPTED_ROLLBACK'}));
   await R.transact(localStorage,changes,s=>W.LineageBackups.save(s,'integrity-recovery'),{canWrite:()=>R.scan(R.capture(localStorage)).canRepair});await S.finish(p.token,false);return {status:'rolled-back'};
  }finally{busy=false;}
 }
 W.LineageRecovery=Object.freeze({...R,transact});W.LineageIntegrity=Object.freeze({observe,recover,status:S.read,isBusy:()=>busy});
}finally{__P.x(__pi)}})(window);
