/* 合併檔（發版時自動產生，原始檔在各自的 .js）：merged/class-core.js, merged/class-runtime.js */
;try{/*@ merged/class-core.js */
(function(root,factory){'use strict';if(typeof module==='object'&&module.exports)module.exports=factory;else root.LineageClassCore=factory(root.LineageClassCatalog);})(typeof globalThis!=='undefined'?globalThis:this,function(D){
 'use strict';
 const copy=v=>JSON.parse(JSON.stringify(v)),integer=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
 // Ping 11-12 17:07：每條路線的破除（破界式）拆成「破魔免」「破物免」兩招：第一段二選一，第二段起另一招也學會（兩段以上才會雙破除）
 for(const t of D.trees){const i=t.skills.findIndex(s=>s.breakImmunity&&!s.breachPair);if(i<0||t.skills.some(s=>s.breachPair))continue
  const s=t.skills[i],op=s.plan.ops.find(o=>o.kind==='breach');if(!op)continue
  const tag=m=>m==='magic'?'破魔':'破物',base=String(s.name).replace(/・(破魔|破物)$/,''),alt=JSON.parse(JSON.stringify(s)),other=op.mode==='magic'?'phys':'magic'
  s.name=base+'・'+tag(op.mode);s.breachPair=s.id+'_x';s.breachMode=op.mode
  alt.id=s.id+'_x';alt.name=base+'・'+tag(other);alt.breakImmunity=other==='magic'?'魔法免疫':'物理免疫';alt.breachPair=s.id;alt.breachMode=other;alt.breachAlt=true;alt.plan.ops.forEach(o=>{if(o.kind==='breach')o.mode=other})
  t.skills.splice(i+1,0,alt)}
 // Target and attack restrictions from the named route's second-stage aura.
 const routes={
  v3_knight_0:{damage:'element'}, v3_elf_8:{hit:'ranged'}, v3_elf_11:{damage:'rangedElement'},
  v3_mage_12:{hit:'magic',damage:'magic'}, v3_mage_15:{damage:'magic'},
  v3_warrior_20:{hit:'melee',damage:'heavy'}, v3_warrior_23:{damage:'melee'},
  v3_dragon_25:{reduction:'element'}, v3_illusion_28:{damage:'magic'}, v3_illusion_31:{damage:'magic'}
 };
 for(const route of D.trees){
  for(const s of route.skills.filter(s=>s.type==='光環'&&s.stage===2)){
   for(const op of s.plan.ops){
    if(routes[route.id]?.[op.key])op.filter=routes[route.id][op.key];
    if(route.id==='v3_mage_14')op.summonsOnly=true;
   }
  }
 }
 const trees=new Map(D.trees.map(t=>[t.id,t])),skills=new Map(D.trees.flatMap(t=>t.skills.map(s=>[s.id,{...s,tree:t.id}])));
 const CLS={knight:'騎士',royal:'王族',elf:'妖精',mage:'法師',dark:'黑暗妖精',warrior:'戰士',dragon:'龍騎士',illusion:'幻術士'};
 function fail(message){throw Error(message);}
 function get(p){return p&&p.classPath||null;}
 function tree(p){const v=get(p);return v&&trees.get(v.route)||null;}
 function valid(p){const v=get(p);if(!v)return true;const t=trees.get(v.route);if(!t||t.base!==p.cls||v.version!==1||!integer(v.stage,1,3)||!v.ultimates||typeof v.ultimates!=='object'||Array.isArray(v.ultimates))return false;
  if(Object.entries(v.ultimates).some(([stage,id])=>{const s=skills.get(id);return !s||s.tree!==t.id||s.type!=='大絕'||String(s.stage)!==stage||s.stage>v.stage;}))return false;
  if(v.cooldowns&&(typeof v.cooldowns!=='object'||Array.isArray(v.cooldowns)||Object.values(v.cooldowns).some(x=>!Number.isFinite(x)||x<0)))return false;
  return (!v.auto||Array.isArray(v.auto)&&v.auto.length<=8&&new Set(v.auto).size===v.auto.length&&v.auto.every(id=>canUse(p,id)))&&(!v.auras||Array.isArray(v.auras)&&v.auras.length<=2&&new Set(v.auras).size===v.auras.length&&v.auras.every(id=>canUse(p,id)&&skills.get(id).type==='光環'));
 }
 // 第一段選的破除（舊存檔沒有記錄＝原本那一招）
 function breachOf(v,s){if(v&&(v.breach==='magic'||v.breach==='phys'))return v.breach;const o=s&&s.breachAlt?skills.get(s.breachPair):s;return o?o.breachMode:''}
 function canUse(p,id){const s=skills.get(id),v=get(p);return !!(s&&v&&s.tree===v.route&&s.stage<=v.stage&&s.stage>=1&&(!s.requiresFusionTransfer||tree(p)?.requiresFusionTransfer)&& (s.type!=='大絕'||v.ultimates&&v.ultimates[s.stage]===id)&&(!s.breachMode||v.stage>=2||s.breachMode===breachOf(v,s)));}
 function requirement(t,stage){return t.requiresFusionTransfer?{cls:t.partnerKey,rebirth:2,level:200}:{cls:t.base,rebirth:stage-1,level:100};}
 function description(s){
  const breach=s.plan?.ops?.find(o=>o.kind==='breach');
  if(breach)return '命中後解除目標的'+(breach.mode==='magic'?'魔法':'物理')+'免疫，使 AC +'+breach.ac+'、魔防 '+breach.mr+'，持續 '+breach.seconds+' 秒。次元格擋率降低 '+breach.suppression+' 個百分點（頭目最低 70%、小怪最低 50%）。效果結束後 '+breach.recovery+' 秒內無法再次破除同類免疫。對無敵、封印及傷害門檻無效。';
  return String(s.description||'').replace(/包含自己、隊友與合法寵物／召喚物／守衛；同名取最高、光環不能被再次分享。/g,'作用於自己、隊友、寵物、召喚物與守衛；同名光環只取最強效果。').replace(/不生成可放置旗幟或距離判定。/g,'').replace(/不無限改目標刷首次攻擊。/g,'切換目標不會重置首次攻擊加成。').replace(/不召免費新軍/g,'需已有守衛在場').replace(/，不免費回血|；不免費學技藝/g,'').replace(/不能無屍免費再召/g,'重新召喚仍需屍骸').replace(/不能免費多召/g,'不增加召喚數量').replace(/合法/g,'').replace(/既有/g,'現有').replace(/合格直接承傷/g,'直接承傷').replace(/同名不疊/g,'同名效果不疊加').replace(/(\d+(?:\.\d+)?)([PHM])\b/g,(_,n,k)=>Math.round(Number(n)*10000)/100+'% '+({P:'技能基準傷害',H:'最大生命',M:'最大魔力'}[k])).replace(/\b[PHM]\b/g,k=>({P:'技能基準傷害',H:'最大生命',M:'最大魔力'}[k])).replace(/。{2,}/g,'。').replace(/；。/g,'。').trim().replace(/技能基準傷害\s*([^\s；，。0-9%]{1,6}?)傷害/g,'$1傷害').replace(/技能基準傷害/g,'技能傷害').replace(/本職通道傷害/g,'（本職傷害類型）').replace(/物魔分段傷害/g,'物理＋魔法分段傷害').replace(/物魔混傷/g,'物理＋魔法混傷').replace(/技能傷害\s+(物理＋魔法混傷)/g,'$1').replace(/[；，]?\s*不授予任何個人被動/g,'').replace(/對無敵、封印及傷害門檻無效/g,'對無敵、封印與限制傷害的機制無效').replace(/為本分支循環提供一次有效命中/g,'算一次這個流派的連招命中').replace(/[；，]?\s*(?:不給隊友|不分享他人|不能複製全職被動|不得跳過資源消耗|資源已用則不能再次結算|不打斷腳本|非腳本封印|頭目指定技照原規則|不改變站位|不強迫施法)/g,'').replace(/不影響血量代價/g,'扣 HP 的消耗不變').replace(/不再觸發相同循環/g,'同一輪只觸發一次').replace(/以本分支借入特色/g,'用這個流派借來的能力').replace(/受治療懲罰正常生效/g,'受到的治療減少效果照常算').replace(/不提高普通法術/g,'一般法術不加').replace(/總量不重複計算/g,'總傷害不會重複算').replace(/自己普通控制時間/g,'自己受到的一般控制時間').replace(/普通異常時間/g,'受到的異常狀態時間').replace(/普通負面/g,'一般負面狀態').replace(/普通/g,'一般').replace(/首領/g,'頭目').replace(/本職近戰主攻|本職近戰主攻擊/g,'本職近戰攻擊').replace(/主攻擊|主攻/g,'攻擊').replace(/有效命中/g,'命中').replace(/最大生命/g,'最大 HP').replace(/最大魔力/g,'最大 MP').replace(/本分支/g,'這個流派').replace(/HP\s*盾/g,'HP 護盾').replace(/最大 HP(?=護盾)/g,'最大 HP ').replace(/一般硬控|硬控/g,'控制效果').replace(/同來源刷新不疊/g,'同一來源只刷新時間').replace(/同來源不疊/g,'同一來源不疊加').replace(/每次施放只有一次特效觸發資格/g,'每次施放最多觸發一次特效').replace(/適配一種合格武器/g,'拿對應的武器').replace(/合格/g,'').replace(/後接/g,'後追加').replace(/資格/g,'機會').replace(/修正/g,'加成').replace(/[，；]\s*(?=[。]|$)/g,'').replace(/。{2,}/g,'。').trim();
 }
 function recipientGate(p,stage){if(!p||!CLS[p.cls]||p.classicMode) return '經典模式不開放職業進化';if(p.dead)return '死亡時不能進化';if(stage===1&&Number(p.rebirth||0)<1)return '本人需完成一轉';if(stage>=2&&Number(p.rebirth||0)<2)return '本人需完成二轉';if(stage===3&&p.afkFinalTier?.t3!=='win')return '本人需通過終焉第三階層';return '';}
 function freshVault(){return {version:1,souls:[],spent:{},sealed:{},revision:0};}
 const SOUL_SLOTS=8;   // Ping 11-12：魂魄簿 3 → 5 格；11-17：→ 8 格
 function validVault(v){return !!(v&&v.version===1&&integer(v.revision,0,Number.MAX_SAFE_INTEGER)&&Array.isArray(v.souls)&&v.souls.length<=SOUL_SLOTS&&v.spent&&v.sealed&&typeof v.spent==='object'&&typeof v.sealed==='object'&&!Array.isArray(v.spent)&&!Array.isArray(v.sealed)&&v.souls.every(s=>s&&typeof s==='object')&&new Set(v.souls.map(s=>s.id)).size===v.souls.length&&new Set(v.souls.map(s=>s.identity)).size===v.souls.length&&v.souls.every(s=>s&&typeof s.id==='string'&&!!s.id&&typeof s.identity==='string'&&!!s.identity&&typeof s.name==='string'&&CLS[s.cls]&&integer(s.level,1,200)&&integer(s.rebirth,0,2)&&typeof s.classic==='boolean'&&v.sealed[s.identity]===s.id&&!v.spent[s.id]));}
 function sourceIdentity(p,fingerprint){if(!p||!p.cls||!fingerprint)return '';return String(fingerprint).split('|')[0]+'|'+(p.classicMode?'classic':'normal');}
 // Ping 11-12 16:52：魂魄可以解除。解除＝直接刪掉，原本的存檔不會恢復；這顆魂魄記成已用掉（spent），同一個角色也不能再封一次
 function release(v,soulId){if(!validVault(v))fail('魂魄簿資料異常，請先修復存檔');const s=v.souls.find(x=>x.id===soulId);if(!s)fail('找不到這個魂魄');const w=copy(v);w.souls=w.souls.filter(x=>x.id!==soulId);w.spent[soulId]={released:true,name:s.name,cls:s.cls,at:Date.now()};w.revision=(Number(v.revision)||0)+1;return w;}
 function seal(v,p,meta){if(!validVault(v))fail('魂魄簿資料異常，請先修復存檔');if(v.souls.length>=SOUL_SLOTS)fail('八格魂魄已滿');if(!meta||!meta.id||!meta.identity||v.sealed[meta.identity]||v.spent[meta.id]||v.souls.some(s=>s.id===meta.id))fail('角色或魂魄已使用，不能重複封存');if(!CLS[p.cls]||!integer(p.lv,1,200)||!integer(p.rebirth||0,0,2))fail('來源角色資料不完整');
  const out=copy(v),s={id:meta.id,identity:meta.identity,name:String(p.name||'冒險者'),cls:p.cls,level:p.lv,rebirth:p.rebirth||0,classic:!!p.classicMode,sealedAt:meta.at,sourceSlot:meta.slot};out.souls.push(s);out.sealed[s.identity]=s.id;out.revision++;return out;
 }
 function eligible(p,t,stage,s){const r=requirement(t,stage);return !!(s&&s.cls===r.cls&&s.rebirth===r.rebirth&&s.level>=r.level&&s.classic===!!p.classicMode);}
 function advance(p,v,route,soulId,ultimateId,breach){if(!valid(p)||!validVault(v))fail('職業或魂魄資料異常，未消耗材料');const t=trees.get(route);if(!t||t.base!==p.cls)fail('流派與本職業不符');const old=get(p);if(!old&&p.afkEvo?.stage>0)fail('已有舊制進化，請先使用一次轉換');if(old&&old.route!==route)fail('流派永久固定，不能更換');const stage=(old?.stage||0)+1;if(stage>3)fail('已完成第三段');const gate=recipientGate(p,stage);if(gate)fail(gate);
  const soul=v.souls.find(s=>s.id===soulId),u=skills.get(ultimateId);if(!eligible(p,t,stage,soul))fail('魂魄職業、轉生次數或等級不符');if(!u||u.tree!==route||u.type!=='大絕'||u.stage!==stage)fail('請選擇本段永久大絕');
  const q=copy(p),w=copy(v);q.classPath={...(q.classPath||{version:1,route,stage:0,ultimates:{},auto:[],auras:[]}),stage};q.classPath.ultimates[stage]=ultimateId;(q.classPath.ultReselect||(q.classPath.ultReselect={}))[stage]=1;if(stage===1){if(breach!=null&&breach!==''&&breach!=='magic'&&breach!=='phys')fail('請選擇第一段要學的破除');if(breach)q.classPath.breach=breach}w.souls=w.souls.filter(s=>s.id!==soulId);w.spent[soulId]={recipient:p.enSeed||p.name,route,stage};w.revision++;return {player:q,vault:w};
 }
 function convert(p,route,knownLegacy){if(p.classicMode)fail('經典模式不支援職業進化');if(get(p)||!knownLegacy||knownLegacy.cls!==p.cls||!integer(p.afkEvo?.stage,1,3))fail('沒有可轉換的舊制進化');const t=trees.get(route);if(!t||t.base!==p.cls||t.requiresFusionTransfer)fail('免費轉換僅限本職非融合流派；融合需外職二轉 Lv200 魂魄');const q=copy(p);q.classPath={version:1,route,stage:p.afkEvo.stage,ultimates:{},auto:[],auras:[],legacy:copy(p.afkEvo)};return q;}
 function chooseUltimate(p,id){if(!valid(p))fail('職業資料異常');const q=copy(p),s=skills.get(id),v=q.classPath;if(!v||!s||s.type!=='大絕'||s.tree!==v.route||s.stage>v.stage)fail('大絕未開放');const re=v.ultReselect||(v.ultReselect={});if(v.ultimates[s.stage]&&v.ultimates[s.stage]!==id){if(re[s.stage])fail('大絕已永久選定');const old=v.ultimates[s.stage];if(Array.isArray(v.auto))v.auto=v.auto.filter(x=>x!==old);if(Array.isArray(v.auras))v.auras=v.auras.filter(x=>x!==old);}   /* 重選：舊招從自動施放拿掉，不然存檔檢查會失敗 */re[s.stage]=1;v.ultimates[s.stage]=id;return q;}   /* 第三版：之前選過的段可以免費重選一次（Ping 17:46）；新選的段直接算用掉 */
 return Object.freeze({D,CLS,trees,skills,copy,get,tree,valid,canUse,requirement,description,recipientGate,freshVault,validVault,sourceIdentity,seal,release,eligible,advance,convert,chooseUltimate});
});

}catch(e){try{console.error("[pack] merged/class-core.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ merged/class-runtime.js */
(function(W){
 'use strict';
 const C=W.LineageClassCore,KEY='lineage_character_souls_v1';let busy=false,failedBackup=null;
 const P=()=>typeof player==='undefined'?null:player;
 function vault(){const raw=localStorage.getItem(KEY);if(!raw)return C.freshVault();let v;try{v=JSON.parse(raw);}catch{}if(!C.validVault(v))throw Error('魂魄簿資料異常，請使用存檔與修復，沒有覆蓋原資料。');return v;}
 const identity=p=>C.sourceIdentity(p,_roleFingerprint(p));
 function legacyUsed(){const v=JSON.parse(localStorage.getItem('afk_evo_used_v1')||'[]');if(!Array.isArray(v))throw Error('舊制進化消耗紀錄異常，未封魂');return v;}
 function candidates(){const out=[],v=vault();for(let slot=1;slot<=(typeof SAVE_SLOT_MAX==='number'?SAVE_SLOT_MAX:16);slot++){if(slot===currentSlot)continue;const p=_roleReadSavePlayer(slot);if(!p||!!p.classicMode!==!!P()?.classicMode)continue;const id=identity(p);out.push({slot,name:p.name||'冒險者',cls:p.cls,level:p.lv,rebirth:p.rebirth||0,identity:id,sealed:!!v.sealed[id]||legacyUsed().includes(p.enSeed),employed:(P()?.allies||[]).some(a=>a&&Number(a._slot)===slot)});}return out;}
 function packed(doc){return 'LZ1:'+LZString.compressToUTF16(_saveWrap(JSON.stringify(doc)));}
 function change(changes,key,after){changes.push({key,before:localStorage.getItem(key),after,reason:'CLASS_PROGRESSION'});}
 function safe(){return !_roleOtherActiveSessions().length;}
 async function commit(label,prepare,{progression=true}={}){
  const p=P(),slot=currentSlot;if(busy||!p?.cls||p.dead)throw Error('目前不能變更職業');if(!safe())throw Error('請先讓其他遊戲分頁回到首頁');
  if(progression&&!/^town_/.test(mapState.current||''))throw Error('請回村或席琳神殿再進行永久變更');
  const running=state.running;state.running=false;busy=true;
  try{const doc=JSON.parse(saveStateJson()),v=vault(),changes=[],prepared=prepare(C.copy(doc.p),C.copy(v),changes);
   if(prepared.player){if(!C.valid(prepared.player))throw Error('職業資料檢查失敗');doc.p=prepared.player;change(changes,'lineage_idle_save_'+slot,packed(doc));}
   if(prepared.vault){if(!C.validVault(prepared.vault))throw Error('魂魄資料檢查失敗');change(changes,KEY,JSON.stringify(prepared.vault));}
   // Cancel only queued representation changes for our keys. The immediate signed
   // raw save is already durable; an old compression reply must not race the backup.
   if(typeof _lzWorkerRev!=='undefined')for(const c of changes)_lzWorkerRev[c.key]=(_lzWorkerRev[c.key]||0)+1;
   const rec=await W.LineageRecovery.transact(localStorage,changes,s=>W.LineageBackups.save({...s,label},'class-progression'),{integrity:'class',canWrite:()=>P()===p&&currentSlot===slot&&safe()});
   if(prepared.player)p.classPath=prepared.player.classPath;
   if(progression){if(typeof _petRosterKey!=='undefined')_petRosterKey=null;W.LineageClassCombat?.reset(p);}
   calcStats();updateUI();return rec;
  }catch(e){failedBackup=e.backupId||null;throw e;}finally{busy=false;state.running=running;}
 }
 async function seal(slot){const entry=candidates().find(x=>x.slot===slot);if(!entry)throw Error('來源存檔已變更');if(entry.employed)throw Error('請先解除此角色的傭兵僱用');
  return commit('扎爾封存角色魂魄',(p,v,changes)=>{const source=_roleReadSavePlayer(slot);if(!source||identity(source)!==entry.identity)throw Error('來源存檔已變更');if(source.cls===p.cls&&identity(source)===identity(p))throw Error('不能消耗自己或自己的複本');
   for(let n=1;n<=(typeof SAVE_SLOT_MAX==='number'?SAVE_SLOT_MAX:16);n++){const role=n===currentSlot?p:_roleReadSavePlayer(n);if(role&&(role.allies||[]).some(a=>a&&Number(a._slot)===slot))throw Error('此角色仍在隊伍中，請先解除傭兵僱用');}
   if(typeof _mercLedgerOutbox!=='undefined'&&_mercLedgerOutbox.some(r=>r&&String(r.slot)===String(slot)))throw Error('來源角色尚有待結算傭兵經驗，請先登入該角色領取');
   /* 11-21 Ping：只擋「這個角色登入真的領得到」的紀錄（跟 mercExpClaimPending 同條件：存檔位＋職業＋enSeed／名字）；存檔位以前的角色、領不到的舊帳不再永遠擋住封魂 */if(typeof _mercLedgerRead==='function'&&_mercLedgerRead().some(r=>{if(!r||r.claimed||String(r.slot)!==String(slot)||r.cls!==source.cls)return false;const same=!!(r.enSeed&&source.enSeed&&r.enSeed===source.enSeed);if(r.enSeed&&source.enSeed&&!same)return false;if(!same&&(r.name||'')!==(source.name||''))return false;return Math.floor(r.exp||0)>0||!!Math.trunc(Number(r.alignmentDelta)||0)||(r.questLoot||[]).length>0;}))throw Error('來源角色尚有待領傭兵經驗，請先登入該角色領取');
   const used=legacyUsed();if(source.enSeed&&used.includes(source.enSeed))throw Error('這個角色已被舊制進化消耗，不能再次封魂');if(source.enSeed)change(changes,'afk_evo_used_v1',JSON.stringify(used.concat(source.enSeed)));
   const souls=C.seal(v,source,{id:LineageClientCrypto.uuid(),identity:entry.identity,slot,at:Date.now()});
   if(typeof PET_ROSTER_KEY!=='undefined')for(const key of [PET_ROSTER_KEY,PET_ROSTER_KEY+'_classic']){
    const raw=_lzGet(key);if(!raw)continue;const u=_saveUnwrap(raw);if(!u?.ok)throw Error('寵物名冊驗證失敗，未封魂');const list=JSON.parse(u.payload);if(!Array.isArray(list))throw Error('寵物名冊格式不符');let changed=false;
    const owner=typeof _petOwnerKeyFor==='function'?_petOwnerKeyFor(source):null;
    for(const pet of list)if(pet&&(owner&&String(pet.outOwner||'')===owner||!pet.outOwner&&String(pet.outSlot)===String(slot))){pet.outOwner=null;pet.outSlot=null;pet.outV=typeof _petNowStamp==='function'?_petNowStamp():Date.now()*1024;changed=true;}
    if(changed)change(changes,key,'LZ1:'+LZString.compressToUTF16(_saveWrap(JSON.stringify(list))));
   }
   change(changes,'lineage_idle_save_'+slot,null);change(changes,'lineage_idle_save_'+slot+'_bak',null);
   const guardKey='fb5_deleted_role_guards_v1',guards=JSON.parse(localStorage.getItem(guardKey)||'{}');guards[_roleFingerprint(source)]=Date.now();change(changes,guardKey,JSON.stringify(guards));
   return {player:p,vault:souls};
  });
 }
 async function release(soulId){return commit('解除魂魄',(p,v)=>({vault:C.release(v,soulId)}))}
 async function advance(route,soul,ult,breach){return commit('職業進化／融合轉職',(p,v)=>C.advance(p,v,route,soul,ult,breach));}
 async function convert(route){return commit('舊制進化一次轉換',p=>({player:C.convert(p,route,W.__afkEvolve?.S[p.afkEvo?.school])}));}
 async function choose(id){return commit('永久選定大絕',p=>({player:C.chooseUltimate(p,id)}));}
 async function configure(id,kind){return commit('職業技能設定',p=>{if(!C.canUse(p,id))throw Error('尚未開放此技能');const s=C.skills.get(id);if(s.type==='被動')throw Error('被動常駐生效');const key=kind==='aura'?'auras':'auto';if(key==='auras'&&s.type!=='光環'||key==='auto'&&s.type==='光環')throw Error('技能類型不符');const list=p.classPath[key]||[];if(list.includes(id))p.classPath[key]=list.filter(x=>x!==id);else{if(list.length>=(key==='auras'?2:8))throw Error('自動技能最多八招，光環最多兩個');p.classPath[key]=list.concat(id);}return {player:p};},{progression:false});}
 const save=W.saveGame;W.saveGame=function(){if(busy)return false;return save.apply(this,arguments);};
 // Ordinary old evolution keeps working until its owner accepts the one-time migration.
 if(W.__afkEvolve)W.__afkEvolve.evolve=function(){W.LineageClassUI?.open('route');};
 W.LineageClasses={C,KEY,vault,candidates,identity,seal,release,advance,convert,choose,configure,commit,isBusy:()=>busy,failedBackup:()=>failedBackup};
})(window);

}catch(e){try{console.error("[pack] merged/class-runtime.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
