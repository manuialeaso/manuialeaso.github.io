/* 合併檔（發版時自動產生，原始檔在各自的 .js）：merged/attribute-help.js, merged/save-health.js */
;try{/*@ merged/attribute-help.js */
(function(W){
 'use strict';
 const names={str:'力量',dex:'敏捷',con:'體質',int:'智力',wis:'精神',cha:'魅力'};
 // Evaluate the live game lookup functions, including rebirth extensions.
 // No allocation, recomputation, save write or mutation of the active actor.
 const specs={
  str:[['getStrMeleeDmg','近距離傷害','',true],['getStrMeleeHit','近距離命中','',true],['getStrMeleeCrit','近距離爆擊率','%',true]],
  dex:[['getDexRangedDmg','遠距離傷害','',true],['getDexRangedHit','遠距離命中','',true],['getDexRangedCrit','遠距離爆擊率','%',true],['getDexAC','防禦 AC',''],['getDexER','迴避 ER','']],
  int:[['getIntMagicDmg','魔法傷害','',true],['getIntExtraMp','額外魔法點數','',true],['getIntMagicHit','魔法命中','',true],['getIntMagicCrit','魔法爆擊率','%',true],['getIntMpReduce','MP 消耗減少','%']],
  con:[['getConGrowth','每級 HP 成長',''],['getConHpRegenMax','HP 自然恢復量上限',''],['getConPotionPct','藥水恢復加成','%']],
  wis:[['getWisGrowth','每級 MP 成長',''],['getWisMpRegen','MP 自然恢復量',''],['getWisMR','魔法防禦 MR',''],['getWisBlueBonus','藍色藥水回魔加成',''],['wisMpRegenIntervalTicks','自然回魔間隔','秒']],cha:[]
 };
 const fmt=n=>String(Math.round(n*10000)/10000),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function describe(stat){
  if(!names[stat]||typeof player==='undefined'||!player?.d)return null;
  const p=player,cap=W.__afkAttrCap?W.__afkAttrCap():100,nat=typeof naturalStat==='function'?naturalStat(stat):0;
  const total=W.__afkStatTotal?W.__afkStatTotal(stat):p.d[stat],effective=Number(p.d[stat])||0;
  const entries=(specs[stat]||[]).map(([key,label,unit,overflow])=>({key,label,unit,overflow,fn:v=>W[key](v,p.cls)})).filter(e=>typeof W[e.key]==='function');
  if(stat==='cha'){
   const owner=v=>({...p,d:{...p.d,cha:v}});
   if(W.petCharmCombatBonus)entries.push({key:'petCharmCombatBonus',label:'每隻寵物基礎傷害／命中',unit:'',fn:v=>W.petCharmCombatBonus(owner(v)).dmg});
   if(W._sumDefaultForm&&W._sumCountFor){const form=p.summon?.n||W._sumDefaultForm(p);if(form)entries.push({key:'summonCount',label:form+'召喚數量上限',unit:'隻',fn:v=>W._sumCountFor(form,owner(v))});}
  }
  const rows=entries.map(e=>{
   const uncapped=!!(p.rebirth>0&&!p.classicMode&&e.overflow),current=uncapped?total:effective,limit=uncapped?current+100:Math.max(effective,cap);
   const scale=e.key==='wisMpRegenIntervalTicks'?10:1,base=e.fn(current)/scale;let next=null;
   for(let add=1;add<=100&&current+add<=limit;add++){const gain=e.fn(current+add)/scale-base;if(Math.abs(gain)>1e-8){next={points:add,at:current+add,gain};break;}}
   return {key:e.key,label:e.label,unit:e.unit,current,base,next};
  });
  return{stat,name:names[stat],natural:nat,total,effective,cap,allocationCap:W.__afkAllocCap?W.__afkAllocCap():60,rows};
 }
 let modal=null,layer=null,previous=null;
 function dismiss(){modal?.remove();modal=null;layer=null;previous?.focus?.({preventScroll:true});}
 function close(){if(layer&&W.AFK_UI)W.AFK_UI.closeLayer(layer);else dismiss();}
 function open(stat){const data=describe(stat);if(!data)return;if(modal)return;previous=document.activeElement;
  modal=document.createElement('div');modal.id='attribute-help';modal.innerHTML='<section role="dialog" aria-modal="true" aria-labelledby="attribute-help-title"><header><h2 id="attribute-help-title">'+esc(data.name)+'・下一個能力門檻</h2><button type="button" aria-label="關閉屬性說明">關閉</button></header><div class="attribute-layout"><aside class="attribute-portrait"><img src="assets/ui/interface-v6/attribute-'+stat+'.svg" alt=""><b>'+esc(data.name)+' '+fmt(data.total)+'</b><small>角色能力・成長門檻</small></aside><div class="attribute-help-body"><p>基本值 '+fmt(data.natural)+' ＋ 其他加成 '+fmt(data.total-data.natural)+' ＝ 總值 '+fmt(data.total)+'</p><p>以目前角色與裝備的屬性公式計算；以下增益為屬性本身的基礎加成，套裝與戰鬥倍率另計。</p>'+data.rows.map(r=>'<article><b>'+esc(r.label)+'</b><span>'+(r.next?'再增加 <strong>'+r.next.points+' 點'+esc(data.name)+'</strong>：'+(r.next.gain>0?'+':'')+fmt(r.next.gain)+esc(r.unit)+'<small>屬性達 '+fmt(r.next.at)+'；目前此項基礎加成 '+fmt(r.base)+esc(r.unit)+'</small>':'目前此項基礎加成 '+fmt(r.base)+esc(r.unit)+'<small>目前公式與屬性上限內，沒有更高門檻。</small>')+'</span></article>').join('')+(data.natural>=data.allocationCap?'<p class="attribute-help-note">基本值已達配點上限 '+data.allocationCap+'。仍可查看裝備與增益能達到的門檻。</p>':'')+(document.querySelector('#tab-stats.is-respec')?'<p>目前正在重新配點；本說明顯示確認配點前的角色數值。</p>':'')+'<p>每項「再增加」都從目前數值起算，不是接續上一列加點。</p></div></div></section>';
  modal.querySelector('button').onclick=close;modal.addEventListener('click',e=>{if(e.target===modal)close();});modal.addEventListener('keydown',e=>{if(e.key==='Tab'){e.preventDefault();modal.querySelector('button').focus();}if(e.key==='Escape'&&!W.AFK_UI){e.preventDefault();close();}});document.body.append(modal);layer=W.AFK_UI?.openLayer(dismiss);modal.querySelector('button').focus();
 }
 function statOf(el){return Object.keys(names).find(s=>el.classList.contains('ability-primary-'+s));}
 function init(){const tab=document.getElementById('tab-stats');if(!tab)return;tab.querySelectorAll('.ability-primary-control').forEach(el=>{const s=statOf(el);el.tabIndex=0;el.setAttribute('aria-label',names[s]+'，查看下一個能力門檻');el.setAttribute('aria-haspopup','dialog');});
  tab.addEventListener('click',e=>{if(e.target.closest('button,input,select'))return;const el=e.target.closest('.ability-primary-control');if(el)open(statOf(el));});
  tab.addEventListener('keydown',e=>{if(e.target.matches('.ability-primary-control')&&(e.key==='Enter'||e.key===' ')){e.preventDefault();open(statOf(e.target));}});
 }
 const style=document.createElement('style');style.textContent='#attribute-help{position:fixed;inset:0;z-index:104000;display:flex;align-items:center;justify-content:center;padding:12px;box-sizing:border-box;background:#05070bd9}#attribute-help section{width:500px;max-width:100%;max-height:calc(100dvh - 24px);display:flex;flex-direction:column;background:linear-gradient(140deg,#29313a,#12171e);border:1px solid #a49162;box-shadow:inset 0 0 0 3px #181b21,0 15px 50px #000;color:#d9d7c7}#attribute-help header{display:flex;align-items:center;gap:12px;padding:14px;border-bottom:1px solid #766846;flex:none}#attribute-help h2{font:600 19px Georgia,"PMingLiU",serif;color:#dcc58e;margin:0;flex:1}#attribute-help button{background:#292722;color:#e5d9b4;border:1px solid #9f8c63;padding:9px 14px;cursor:pointer}#attribute-help .attribute-help-body{padding:14px;overflow:auto;overscroll-behavior:contain;min-height:0;font:14px/1.7 "Microsoft JhengHei",sans-serif}#attribute-help p{margin:0 0 12px;color:#b3b5b0}#attribute-help article{border:1px solid #48525d;background:#101a23;padding:12px;margin-bottom:8px}#attribute-help b,#attribute-help span,#attribute-help small{display:block}#attribute-help b{color:#d3bd85}#attribute-help strong{color:#89d9c4}#attribute-help small{color:#9da7ac;font-size:12px}#attribute-help .attribute-help-note{color:#e0bf80}.ability-primary-control[aria-haspopup="dialog"]{cursor:help}.ability-primary-control[aria-haspopup="dialog"]:focus-visible{outline:2px solid #d3bd85;outline-offset:2px}@media(max-width:820px){#attribute-help section{background:linear-gradient(140deg,#263930,#101d18)}#attribute-help article{background:#10251d;border-color:#465e50}}';document.head.append(style);
 W.LineageAttributeHelp={describe,open,close};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})(window);

}catch(e){try{console.error("[pack] merged/attribute-help.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ merged/save-health.js */
/* Read-only, incremental diagnostics. Repairs remain in the verified-backup recovery flow. */
(function(root,factory){
 'use strict';
 if(typeof module==='object'&&module.exports){module.exports=factory;return;}
 if(!root.LineageRecovery)return;
 const idle=()=>new Promise(resolve=>root.requestIdleCallback?root.requestIdleCallback(resolve,{timeout:3000}):setTimeout(resolve,32));
 const checker=factory(root.LineageRecovery,localStorage,idle);
 let timer=0;
 function display(result){
  const bad=result.issues.some(x=>['critical','warning','repairable'].includes(x.severity));
  const title=bad?'自動檢查發現資料或顯示設定問題，請開啟存檔與修復查看。':'自動檢查完成；可開啟存檔與修復進行完整檢查。';
  ['merge-recovery-entry','merge-recovery-game-entry','lm-recovery'].forEach(id=>{
   const a=document.getElementById(id);if(!a)return;
   a.title=title;a.dataset.saveHealth=bad?'attention':'ok';
   if(id==='lm-recovery'){const label=a.querySelector('span');if(label)label.textContent=bad?'檢查':'存檔';}
   else a.textContent=bad?'存檔與修復 · 待檢查':'存檔與修復';
  });
 }
 async function checkNow(){
  const result=await checker.check();
  if(root.LineageBoot&&root.LineageBoot.events.some(e=>e.type==='resource'))result.issues.push({code:'PROGRAM_RESOURCE',severity:'warning',automatic:false,message:'有程式資源載入失敗，請到修復頁檢查網路與程式版本。'});
  display(result);return result;
 }
 function schedule(delay=60000){if(timer)return;timer=setTimeout(()=>{timer=0;checkNow().catch(()=>{});},delay);}
 const save=root.saveGame;
 if(typeof save==='function')root.saveGame=function(){const result=save.apply(this,arguments);if(result===true)schedule();return result;};
 root.addEventListener('storage',e=>{if(!e.key||checker.accepts(e.key))schedule(3000);});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule(3000);});
 root.LineageSaveHealth=Object.freeze({checkNow,status:checker.status});
 schedule(4000);
})(typeof globalThis!=='undefined'?globalThis:this,function(recovery,store,yieldTask){
 'use strict';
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
 function check(){if(!pending)pending=run().finally(()=>{pending=null;});return pending;}
 return Object.freeze({check,accepts,status:()=>structuredClone(last)});
});

}catch(e){try{console.error("[pack] merged/save-health.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
