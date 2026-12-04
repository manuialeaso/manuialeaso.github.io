/* 合併檔（發版時自動產生，原始檔在各自的 .js）：merged/dragon-workshop.js, merged/growth-core.js, merged/growth-runtime.js */
;try{/*@ merged/dragon-workshop.js */
(function(W){
  'use strict';
  const A=W.AFK_TTMI_ITEMS,crystal='ttmi_7102';if(!A)return;
  const heirs=Object.fromEntries([410,412,414,416,418,420,422].map(n=>['ttmi_'+n,true]));
  const materials=['earth','water','wind','fire'].map(k=>'afk_contempt_'+k);
  const bosses=['ant_antharas_s7','cr_fafurion_d7','cr_lindvior_d7','cr_valakas_d7'];
  const rates={};
  for(const rows of Object.values(MOB_DROPS))for(const e of rows)if(heirs[e[0]])rates[e[0]]=Math.max(rates[e[0]]||0,e[1]);
  A.dragonOnly(heirs);
  // Four alternative recipes, one crystal type per craft. Preserve native output of one.
  for(let i=A.recipes.length-1;i>=0;i--)if(A.recipes[i].result===crystal)A.recipes.splice(i,1);
  for(const id of materials){if(!DB.items[id])throw Error('Missing dragon crystal: '+id);A.recipes.push({result:crystal,req:[{id,cnt:100}],yield:1,ttmiRecipeKind:'refine',ttmiServiceFee:0,dragonCrystalOnly:true});}
  // 配方已改為四龍水晶，委託材料不能繼續顯示舊的結晶體精煉用途。
  for(const {id} of A.junk()){const d=DB.items[id];if(d)d.d=String(d.d||'').replace(/可交給材料工坊：[^。\n]*提煉為 1 個魔法結晶體。/g,'古物學者委託材料，可交給奇岩的古物學者 塞勒斯。');}
  function restrictDrops(){
    for(const table of [MOB_DROPS,DARK_WEAPON_DROPS,DARK_CRYSTAL_DROPS,DRAGON_DROPS,WARRIOR_DROPS,MEM_DROPS])for(const rows of Object.values(table))for(let i=rows.length-1;i>=0;i--)if(heirs[rows[i][0]])rows.splice(i,1);
    for(const id of bosses){const m=DB.mobs[id];if(!m)throw Error('Missing dragon final boss: '+id);const rows=MOB_DROPS[m.n]||(MOB_DROPS[m.n]=[]);for(const item of Object.keys(heirs))rows.push([item,rates[item]||.15]);}
    if(typeof buildRecipeIndex==='function')buildRecipeIndex();
  }
  for(const id of Object.keys(heirs)){const d=DB.items[id];if(d){d.ttmiDragonOnly=true;d.d=String(d.d||'')+'【取得】僅四龍副本最終頭目掉落；工匠薩克不再製作。';}}
  DB.items[crystal].d=String(DB.items[crystal].d||'')+'【薩克製作】任一種滅魔蔑視水晶（地／水／風／火）100 個合成 1 個；原有獎勵來源保留。';
  const oldFilter=W.__afkDropListFilter;W.__afkDropListFilter=function(m,list){const rows=oldFilter?oldFilter.apply(this,arguments)||list:list;const maps=['antharas_nest_1','antharas_nest_2','antharas_nest_3','antharas_lair'].concat(Object.values(W.__afkCorrupt.areasOf).flat());return maps.includes(mapState.current)?rows:rows.filter(e=>!heirs[e[0]]);};
  restrictDrops();W.addEventListener('load',restrictDrops);
  W.LineageDragonWorkshop={crystal,materials,heirs:Object.keys(heirs),bosses,restrictDrops};
})(window);

}catch(e){try{console.error("[pack] merged/dragon-workshop.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ merged/growth-core.js */
/* Pure, versioned progression rules. No storage or combat side effects. */
(function(root,factory){var api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LineageGrowthCore=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const directions={melee:'近戰',ranged:'遠攻',magic:'法術',defense:'守禦',support:'協律',minions:'馭靈',movement:'移動'};
  const sections={A:[5,1],B:[5,1],N1:[5,2],N2:[5,2],N3:[3,3],K:[1,5]};
  // One source for combat values and node tooltips. Enhanced nodes replace,
  // rather than add to, that node's ordinary grant. Existing node IDs stay valid.
  const smallNodes={
    melee:{A:[{meleeDirect:.5},{meleeDirect:3,meleeCritDmg:5}],B:[{meleeHit:1},{meleeHit:3,meleeCritDmg:5}],N1:[{meleeSkill:2},{meleeSkill:6,meleeCritDmg:5}],N2:[{meleeCrit:.5},{meleeCrit:1.5,meleeCritDmg:5}]},
    ranged:{A:[{rangedDirect:.5},{rangedDirect:3,rangedCritDmg:5}],B:[{rangedHit:1},{rangedHit:3,rangedCritDmg:5}],N1:[{rangedSkill:2},{rangedSkill:6,rangedCritDmg:5}],N2:[{rangedCrit:.5},{rangedCrit:1.5,rangedCritDmg:5}]},
    magic:{A:[{magicDirect:1},{magicDirect:3,magicCritDmg:5}],B:[{mp:1},{mp:3,mpRegen:2}],N1:[{magicSkill:2},{magicSkill:6,magicCritDmg:5}],N2:[{mpRegen:2},{mpRegen:6,mp:1}]},
    defense:{A:[{hp:1},{hp:3,mr:2}],B:[{mr:2},{mr:6,hp:1}],N1:[{normalReduction:.5},{normalReduction:1.5,mr:2}],N2:[{resist:2},{resist:6,hp:1}]},
    support:{A:[{healing:1.5},{healing:4.5,buffDuration:2}],B:[{buffDuration:2},{buffDuration:6,healing:1.5}],N1:[{buffPower:1},{buffPower:3,healing:1.5}],N2:[{healCost:1},{healCost:3,healing:1.5}]},
    minions:{A:[{petDamage:1.5},{petDamage:4.5,petHit:1}],B:[{petHp:2},{petHp:6,petHit:1}],N1:[{petHit:1},{petHit:3,petDamage:1.5}],N2:[{petAreaReduction:1},{petAreaReduction:3,petHp:2}]},
    movement:{A:[{speed:1},{speed:3,weight:2}],B:[{weight:2},{weight:6,speed:1}],N1:[{speed:2},{speed:6,weight:2}],N2:[{killSpeed:2},{killSpeed:6,weight:2}]}
  };
  const nodeLabels={meleeDirect:['近戰直接傷害','%'],rangedDirect:['遠攻直接傷害','%'],magicDirect:['法術直接傷害','%'],meleeSkill:['近戰攻擊技能傷害','%'],rangedSkill:['遠攻攻擊技能傷害','%'],magicSkill:['攻擊魔法傷害','%'],meleeHit:['近戰命中',''],rangedHit:['遠攻命中',''],meleeCrit:['近戰爆擊率',' 百分點'],rangedCrit:['遠攻爆擊率',' 百分點'],meleeCritDmg:['近戰爆擊傷害',' 百分點'],rangedCritDmg:['遠攻爆擊傷害',' 百分點'],magicCritDmg:['法術爆擊傷害',' 百分點'],hp:['HP 上限','%'],mp:['MP 上限','%'],mpRegen:['MP 自然恢復量','%'],mr:['魔防',''],resist:['火／水／風／地抗性各',''],normalReduction:['受到普攻傷害','%',true],healing:['自己施放的治療量','%'],buffDuration:['自己施放的增益持續時間','%'],buffPower:['自己施放的數值增益效果','%'],healCost:['治療技能 MP 成本','%',true],petDamage:['自己召喚物／寵物傷害','%'],petHp:['自己召喚物／寵物 HP','%'],petHit:['自己召喚物／寵物命中',''],petAreaReduction:['自己召喚物／寵物受到範圍傷害','%',true],speed:['移動速度','%'],weight:['負重上限','%'],killSpeed:['擊殺後 3 秒移速','%（重複擊殺只刷新時間）']};
  function enhanced(id){const n=node(id);return !!(n&&smallNodes[n.direction][n.section]&&n.index===(n.section==='A'||n.section==='B'?5:1));}
  function nodeEffects(id){const n=node(id),p=n&&smallNodes[n.direction][n.section];return p?{...p[enhanced(id)?1:0]}:{};}
  function nodeDescription(id){return Object.entries(nodeEffects(id)).map(([k,v])=>{const [label,unit,negative]=nodeLabels[k];return label+' '+(negative?'−':'+')+v+unit;}).join('、');}
  function talentEffects(t){const result={};for(const id of new Set(t.nodes))for(const[k,v]of Object.entries(nodeEffects(id)))result[k]=(result[k]||0)+v;return result;}
  const paragon={
    movement:{name:'移動',step:1.5,cap:150},trueDamage:{name:'真實傷害',step:.2,cap:15},trueDefense:{name:'真實減傷',step:.2,cap:15},
    hp:{name:'堅韌',step:.4,cap:15},mp:{name:'心智',step:.4,cap:15},physical:{name:'武勇',step:.2,cap:8},magic:{name:'秘法',step:.2,cap:8},
    companions:{name:'羈絆',step:.3,cap:15},healing:{name:'祝禱',step:.2,cap:15},curse:{name:'抑咒',step:.5,cap:Infinity},
    // 命脈（Ping 11-15 03:38）：花 65 點開啟自己職業的血脈；繼承繁星：要先開命脈，0～3 共四階，每階 1 點
    bloodline:{name:'命脈',step:1/65,cap:1,once:65},starInherit:{name:'繼承繁星',step:1,cap:4,unit:' 點',reqKey:'bloodline',reqPts:65},
    // 巔峰 1000 等開放（Ping 11-13 03:42）
    spread:{name:'傷害擴散',step:.1,cap:15,need:1000},debuff:{name:'對負面狀態',step:.1,cap:15,need:1000},dot:{name:'對流血中毒',step:.1,cap:15,need:1000},weak:{name:'對屬性弱點',step:.1,cap:15,need:1000},
    boss:{name:'對頭目',step:.1,cap:15,need:1000},bossDef:{name:'頭目減傷',step:.1,cap:15,need:1000,neg:true},stats:{name:'六項能力',step:1,cap:50,need:1000,unit:' 點'},cdr1:{name:'施法冷卻 Ⅰ',step:.1,cap:5,need:1000,neg:true},
    // 巔峰 2000 等開放
    lbUp:{name:'限界解放提升',step:.1,cap:15,need:2000},chase:{name:'追擊',step:.1,cap:15,need:2000},critDmg:{name:'爆擊傷害',step:.1,cap:50,need:2000},cdr2:{name:'施法冷卻 Ⅱ',step:.1,cap:5,need:2000,neg:true},
    finalDef:{name:'最終減傷',step:.1,cap:5,need:2000,neg:true},finalDmg:{name:'最終傷害',step:.1,cap:5,need:2000},leech:{name:'傷害轉換 HP',step:.1,cap:5,need:2000},
    // 巔峰 3000 等開放（Ping 11-15 02:15）
    abnDur:{name:'異常狀態持續時間',step:.1,cap:15,need:3000},abnRes:{name:'異常狀態抵抗機率',step:.1,cap:15,need:3000,unit:' 百分點'},dmgAll:{name:'造成的傷害',step:.1,cap:15,need:3000},finalDmg2:{name:'最終傷害 Ⅱ',step:.1,cap:5,need:3000},
    minDef:{name:'寵物・召喚物・守衛 受到的傷害',step:.1,cap:10,need:3000,neg:true},minDmg:{name:'寵物・召喚物・守衛 造成的傷害',step:.1,cap:10,need:3000},minChase:{name:'寵物・召喚物・守衛 追擊機率',step:.1,cap:10,need:3000},
    minRecast:{name:'寵物・召喚物 施放第二次法術',step:.1,cap:15,need:3000},minFinalDef:{name:'寵物・召喚物・守衛 最終減傷',step:.1,cap:5,need:3000,neg:true},
    // 巔峰 4000 等開放
    dmgTaken:{name:'受到的傷害',step:.1,cap:10,need:4000,neg:true},antiCrit:{name:'抗暴（敵人爆擊率）',step:.1,cap:10,need:4000,neg:true,unit:' 百分點'},heavyDef:{name:'受到的重擊傷害',step:.1,cap:20,need:4000,neg:true},critDef:{name:'受到的爆擊傷害',step:.1,cap:20,need:4000,neg:true},finalDef2:{name:'最終減傷 Ⅱ',step:.1,cap:5,need:4000,neg:true},
    minHeavyDef:{name:'寵物・召喚物・守衛 受到的重擊傷害',step:.1,cap:10,need:4000,neg:true},minCritDef:{name:'寵物・召喚物・守衛 受到的爆擊傷害',step:.1,cap:10,need:4000,neg:true},minAntiCrit:{name:'寵物・召喚物・守衛 抗暴',step:.1,cap:10,need:4000,neg:true,unit:' 百分點'},
    cdr3:{name:'施法冷卻 Ⅲ',step:.1,cap:5,need:4000,neg:true},
    // 11-23 Ping：巔峰經驗（只加巔峰經驗）
    pexp:{name:'巔峰經驗',step:.1,cap:30},
    // 12-02 Ping：巔峰開放到 10000 等（測試裝置；設計稿 claude/paragon10000-design-1202.md、bloodline-alt-1202.md）
    //   tester：只有測試裝置看得到、點得到；grp：巔峰頁的分組標題；hard：不吃「500 等全部解封」的門檻
    vein:{name:'命脈・團隊',step:1/65,cap:1,once:65,reqKey:'bloodline',reqPts:65,tester:1,grp:'命脈與星脈'},
    star:{name:'星脈・單人',step:1/100,cap:1,once:100,reqKey:'vein',reqPts:65,tester:1,grp:'命脈與星脈'},
    cBase:{name:'職業底效果',step:.1,cap:20,tester:1,grp:'A. 流派核心',sg:'A'},cCore:{name:'流派核心效果',step:.1,cap:20,tester:1,grp:'A. 流派核心',sg:'A'},
    cSkill:{name:'流派技能傷害',step:.1,cap:10,tester:1,grp:'A. 流派核心',sg:'A'},cChain:{name:'連打 2 下的機率',step:.05,cap:5,unit:' 百分點',tester:1,grp:'A. 流派核心',sg:'A'},
    cCombo:{name:'雙核共振冷卻',step:.1,cap:10,unit:' 秒',neg:true,tester:1,grp:'A. 流派核心',sg:'A'},cBlood:{name:'血脈效果',step:.1,cap:15,tester:1,grp:'A. 流派核心',sg:'A'},
    cVein:{name:'命脈・星脈效果',step:.1,cap:15,tester:1,grp:'A. 流派核心',sg:'A'},
    bMix:{name:'混傷共鳴加成',step:.05,cap:5,tester:1,grp:'B. 混傷與屬性',sg:'B'},bVuln:{name:'易傷合計上限',step:.05,cap:10,unit:' 百分點',tester:1,grp:'B. 混傷與屬性',sg:'B'},
    bEle:{name:'屬性傷害',step:.1,cap:15,tester:1,grp:'B. 混傷與屬性',sg:'B'},bPen:{name:'屬性抗性穿透',step:.2,cap:40,unit:' 點',tester:1,grp:'B. 混傷與屬性',sg:'B'},
    bWeak:{name:'屬性弱點效果',step:.1,cap:15,tester:1,grp:'B. 混傷與屬性',sg:'B'},bWpnEle:{name:'武器屬性每階加成',step:.01,cap:1,unit:' 百分點',tester:1,grp:'B. 混傷與屬性',sg:'B'},
    bDot:{name:'中毒＋出血每秒上限',step:.1,cap:10,tester:1,grp:'B. 混傷與屬性',sg:'B'},
    mStat:{name:'傭兵得到你的能力',step:.02,cap:5,tester:1,grp:'C. 同伴',share:1},mUlt:{name:'傭兵大絕冷卻',step:.1,cap:10,neg:true,tester:1,grp:'C. 同伴',share:1},
    mChain:{name:'寵物・召喚物・護衛 連打 2 下',step:.05,cap:5,unit:' 百分點',tester:1,grp:'C. 同伴',share:1},mHp:{name:'同伴最大 HP',step:.1,cap:20,tester:1,grp:'C. 同伴',share:1},
    mCap:{name:'召喚上限',step:.01,cap:2,unit:' 隻',tester:1,grp:'C. 同伴',share:1,floor:1},mRevive:{name:'同伴復活時間',step:.1,cap:15,neg:true,tester:1,grp:'C. 同伴',share:1},
    rProc:{name:'遺物特效觸發機率',step:.01,cap:2,unit:' 百分點',tester:1,grp:'D. 遺物',sg:'D'},rAsc:{name:'昇華支配效果',step:.1,cap:15,tester:1,grp:'D. 遺物',sg:'D'},
    rAffix:{name:'第二、第三詞綴效果',step:.1,cap:15,tester:1,grp:'D. 遺物',sg:'D'},rWpn:{name:'武器特效傷害',step:.1,cap:20,tester:1,grp:'D. 遺物',sg:'D'},
    rSave:{name:'遺物保命效果冷卻',step:.1,cap:20,neg:true,tester:1,grp:'D. 遺物',sg:'D'},
    xImmortal:{name:'頂點・不朽',step:1/250,cap:1,once:250,hard:2000,tester:1,grp:'E. 頂點（巔峰 2000 等）',share:1},xStop:{name:'頂點・時停',step:1/250,cap:1,once:250,hard:2000,tester:1,grp:'E. 頂點（巔峰 2000 等）',share:1},
    xAll:{name:'頂點・萬象',step:1/250,cap:1,once:250,hard:2000,tester:1,grp:'E. 頂點（巔峰 2000 等）',share:1},xAura:{name:'頂點・巔峰光環',step:1/250,cap:1,once:250,hard:2000,tester:1,grp:'E. 頂點（巔峰 2000 等）',share:1},
    shareAll:{name:'共享解放',step:1/100,cap:1,once:100,hard:3000,tester:1,grp:'共享解放（巔峰 3000 等）'},
    // 12-02 Ping：共享解放基本只共享 C（同伴）、E（頂點）；之後依序解放 A 組（300 點）→ B 組（500 點）→ D 組（800 點），不能跳著點
    shareA:{name:'共享解放・流派核心',step:1/300,cap:1,once:300,hard:3000,reqKey:'shareAll',reqPts:100,tester:1,grp:'共享解放（巔峰 3000 等）'},
    shareB:{name:'共享解放・混傷與屬性',step:1/500,cap:1,once:500,hard:3000,reqKey:'shareA',reqPts:300,tester:1,grp:'共享解放（巔峰 3000 等）'},
    shareD:{name:'共享解放・遺物',step:1/800,cap:1,once:800,hard:3000,reqKey:'shareB',reqPts:500,tester:1,grp:'共享解放（巔峰 3000 等）'}
  };
  // 12-02 Ping：巔峰超過 500 等，所有項目都可以點（頂點 2000、共享解放 3000 照舊）——測試裝置
  const tester=()=>true;   // 12-02 Ping：巔峰 10000、命脈・星脈正式推出給所有玩家
  function need(k){const d=paragon[k];if(!d)return 0;if(d.hard)return d.hard;if(!d.need)return 0;return tester()?Math.min(d.need,500):d.need;}
  const PMAX_HARD=10000;   // 12-02：存檔檢查以 10000 為準；實際上限一般 5000、測試裝置 10000
  const pmax=()=>tester()?10000:5000;   // 巔峰等級上限（Ping 11-11 12:37：700 → 1000；11-13 03:47：1000 → 3000；11-14 14:39：3000 → 5000）
  // 每一級要的經驗倍數（Ping 11-13 03:47 甲案）：1～1000 ×1、1001～2000 ×2、2001～2500 ×6、2501～3000 ×24
  // 11-14 14:39：3001～3500 ×36、3501～4000 ×48、4001～4500 ×64、4501～5000 ×96
  // 11-23 Ping：改成均勻遞增、越後面越難：1～1000 ×0.7（−30%），之後 ×0.7×等級÷1000（2000 等 ×1.4、5000 等 ×3.5）
  // 12-02：5001 等以後再乘（1＋（等級−5000）÷2000），10000 等 ×24.5
  function levelMult(lv){lv=lv||1;if(lv<=1000)return 0.7;if(lv<=5000)return Math.round(0.7*lv)/1000;return Math.round(0.7*lv*(1+(lv-5000)/2000))/1000;}
  const integer=n=>Number.isSafeInteger(n)&&n>=0;
  const copy=x=>JSON.parse(JSON.stringify(x));
  function fresh(level){return {v:1,maxLevel:Math.max(1,Math.min(200,Math.floor(Number(level)||1))),unlocked:false,talent:{order:[],nodes:[],j:false},paragon:{level:0,xp:0,points:{}}};}
  function earned(g,rebirth){return Math.max(0,Math.min(100,g.maxLevel-100))+(rebirth>=1?15:0)+(rebirth>=2?20:0);}
  function reconcile(p){const g=p.growth||fresh(Math.max(Number(p.lv)||1,p.rebirth>=2?150:p.rebirth>=1?100:1));const candidate={...g,maxLevel:Math.max(g.maxLevel,Math.min(200,Math.floor(Number(p.lv)||1))),unlocked:!!g.unlocked||Number(p.lv)>=100};return valid(candidate,Number(p.rebirth)||0)?candidate:null;}
  function node(id){const m=/^(melee|ranged|magic|defense|support|minions|movement)\.(A|B|N1|N2|N3|K)\.([1-5])$/.exec(id);if(!m||+m[3]>sections[m[2]][0])return null;return {id,direction:m[1],section:m[2],index:+m[3],cost:sections[m[2]][1]};}
  function spent(t){return t.nodes.reduce((n,id)=>n+(node(id)||{cost:Infinity}).cost,0)+(t.j?3:0);}
  function complete(t,d,s){return Array.from({length:sections[s][0]},(_,i)=>`${d}.${s}.${i+1}`).every(id=>t.nodes.includes(id));}
  function canAdd(t,id){
    const n=node(id);if(!n||t.nodes.includes(id))return false;
    const pos=t.order.indexOf(n.direction);
    if(pos<0){if(t.order.length>=3||t.order.length&&!complete(t,t.order[t.order.length-1],'K'))return false;}
    if(pos>=0&&t.order.slice(0,pos).some(d=>!complete(t,d,'K')))return false;
    if(n.index>1&&!t.nodes.includes(`${n.direction}.${n.section}.${n.index-1}`))return false;
    const pre={N1:['A'],N2:['B'],N3:['A','B','N1','N2'],K:['N3']}[n.section]||[];
    return pre.every(s=>complete(t,n.direction,s));
  }
  function add(t,id){if(!canAdd(t,id))throw Error('尚未滿足前置節點');const out=copy(t),n=node(id);if(!out.order.includes(n.direction))out.order.push(n.direction);out.nodes.push(id);return out;}
  function validTalent(t){
    if(!t||!Array.isArray(t.order)||!Array.isArray(t.nodes)||typeof t.j!=='boolean'||new Set(t.order).size!==t.order.length||t.order.length>3)return false;
    let q={order:[],nodes:[],j:false};try{for(const id of t.nodes)q=add(q,id);}catch(e){return false;}
    return JSON.stringify(q.order)===JSON.stringify(t.order)&&(!t.j||t.order.length===3&&t.order.every(d=>complete(t,d,'K')));
  }
  const N0=x=>Number(x)||0;
  function valid(g,rebirth){
    if(!g||g.v!==1||!integer(g.maxLevel)||g.maxLevel<1||g.maxLevel>200||!validTalent(g.talent)||spent(g.talent)>earned(g,rebirth))return false;
    const p=g.paragon;if(!p||!integer(p.level)||p.level>PMAX_HARD||!Number.isFinite(p.xp)||p.xp<0||!p.points||Array.isArray(p.points))return false;
    return Object.keys(p.points).every(k=>paragon[k]&&integer(p.points[k])&&p.points[k]<=Math.min(PMAX_HARD,Math.ceil(paragon[k].cap/paragon[k].step-1e-9))&&(!p.points[k]||p.level>=Math.min(paragon[k].hard||paragon[k].need||0,paragon[k].hard?paragon[k].hard:500))&&(!p.points[k]||!paragon[k].reqKey||N0(p.points[paragon[k].reqKey])>=paragon[k].reqPts))&&Object.values(p.points).reduce((a,b)=>a+b,0)<=p.level;
  }
  function value(g,k){const d=paragon[k];if(!d||g.paragon.level<need(k)||d.tester&&!tester())return 0;const v=Math.min(d.cap,Math.round((g.paragon.points[k]||0)*d.step*1000)/1000);return d.floor?Math.floor(v):v;}
  function xpCost(rebirth,e100,lv){if(!Number.isSafeInteger(e100)||e100<=0)throw Error('E100 無效');return Math.round(e100*(rebirth>=2?3:2)*levelMult(lv||1));}
  function gain(g,amount,rebirth,level,e100){
    const PMAX=pmax();if(rebirth<1||level<100||g.paragon.level>=PMAX||!Number.isFinite(amount)||amount<=0)return 0;
    const p=g.paragon;let total=p.xp+amount,n=0;
    while(p.level<PMAX){const cost=xpCost(rebirth,e100,p.level+1);if(total<cost)break;total-=cost;p.level++;n++;}
    p.xp=p.level===PMAX?0:total;return n;
  }
  function trueAmount(weaponMax,primaryConverted,panelDamage,panelPrimary,rate){return Math.max(0,Math.floor((Math.max(0,weaponMax)+primaryConverted+(panelDamage-panelPrimary))*rate/100));}
  function movement(g){const t=g.talent,e=talentEffects(t),n=['movement.N3.1','movement.N3.2'].filter(id=>t.nodes.includes(id)).length;return {speed:(e.speed||0)+n*10+value(g,'movement'),weight:(e.weight||0)+n*3,shortcut:t.nodes.includes('movement.N3.3'),killSpeed:e.killSpeed||0,core:complete(t,'movement','K')};}
  function dayKey(now){return new Date(now+8*3600000).toISOString().slice(0,10);}
  function quota(saved,now){const day=dayKey(now);if(!saved)return {day,used:0};if(saved.day>day)throw Error('系統時間早於副本紀錄，請校正時間');if(saved.day!==day)return {day,used:0};if(!Number.isFinite(saved.used)||saved.used<0||saved.used>1800000)throw Error('副本時間紀錄異常');return {...saved};}
  return {get PMAX(){return pmax();},PMAX_HARD,need,tester,levelMult,directions,sections,paragon,fresh,earned,reconcile,node,spent,complete,canAdd,add,validTalent,valid,value,xpCost,gain,trueAmount,movement,dayKey,quota,copy,enhanced,nodeEffects,nodeDescription,talentEffects};
});

}catch(e){try{console.error("[pack] merged/growth-core.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ merged/growth-runtime.js */
(function(W){
  'use strict';
  const C=W.LineageGrowthCore, backupKey='lineage_growth_transaction_backup_v1';
  // 玩家 11-11：舊版留下的整份交易備份（可能好幾 MB）一載入就清掉，騰出瀏覽器容量
  try{localStorage.removeItem(backupKey);}catch(e){}
  let busy=false, action=null, preparing=false, prepared=null;
  const checked=new WeakMap();
  const N=n=>Number(n)||0, P=()=>typeof player==='undefined'?null:player;
  function read(p){
    if(!p||!p.cls||p.classicMode)return null;   // 11-28 Ping：經典模式沒有天賦／巔峰
    // 11-16（隱藏規則）：天賦／巔峰資料被直接改過 → 實際計算當作沒有（面板、天賦視窗照常）
    try{if(W.__afkTpBad&&W.__afkTpBad(p,'growth')){const ov=document.getElementById('growth-overlay');if(!(ov&&!ov.hidden&&!ov.classList.contains('hidden')))return null;}}catch(e){}
    if(!p.growth||Number(p.lv)>p.growth.maxLevel||Number(p.lv)>=100&&!p.growth.unlocked){const next=C.reconcile(p);if(!next)return null;p.growth=next;}
    const g=p.growth;if(!g||typeof g!=='object'||!g.paragon||!g.paragon.points)return null;const mark=checked.get(g);if(!mark||mark.t!==g.talent||mark.p!==g.paragon.points){if(!C.valid(g,N(p.rebirth)))return null;checked.set(g,{t:g.talent,p:g.paragon.points});}
    return g;
  }
  function pct(p,k){const g=read(p);return g?C.value(g,k):0;}
  function sync(){const g=read(P());if(g&&W.LineageGrowthUI)W.LineageGrowthUI.refreshSummary();return g;}
  function gainOfflineXP(petExp){let n=Number(petExp)||0;const p=P();if(typeof W.__afkTtmiExpMult==='function')n*=W.__afkTtmiExpMult(p);if(typeof W.__afkExpShare==='function')n*=W.__afkExpShare(p);gainXP(Math.floor(n));}
  function gainXP(n){const p=P(),g=read(p);if(g){n=Math.floor(N(n)*(1+C.value(g,'pexp')/100)*(typeof W.__afkPgBuffMult==='function'?W.__afkPgBuffMult(p):1));C.gain(g,n,N(p.rebirth),N(p.lv),W.getExpReq(100));}}   // 11-23：巔峰經驗節點＋巔峰祝福藥水
  const trackedKey=k=>k!==backupKey&&k!=='afk_clock_v1';
  function snapshot(){const out={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(trackedKey(k))out[k]=localStorage.getItem(k);}return out;}
  function restore(before,writes,put,remove){
    for(const [k,last] of writes){if(localStorage.getItem(k)!==last)throw Error('另一個視窗已修改資料，保留較新資料並提供交易備份');}
    for(const [k] of writes){if(k in before)put.call(localStorage,k,before[k]);else remove.call(localStorage,k);}
    for(const [k] of writes)if(localStorage.getItem(k)!==(k in before?before[k]:null))throw Error('回復回讀不一致');
  }
  function transaction(label,fn,verifySaved){
    const p=P();if(busy||preparing&&!prepared||!p||p.dead||!currentSlot)throw Error('目前無法保存角色，未扣款');
    const before=snapshot(),stateBefore={antharas:state.antharas,_antAdvance:state._antAdvance,_afkDragon:state._afkDragon,running:state.running},saved=saveStateJson();
    // 玩家 11-11：整份存檔備份寫進瀏覽器會讓容量爆掉（The quota has been exceeded）→ 不再寫；失敗時用記憶體裡的 before 回復
    try{localStorage.removeItem(backupKey);}catch(e){}
    const writes=new Map(),proto=Storage.prototype,put=proto.setItem,remove=proto.removeItem;
    proto.setItem=function(k,v){const r=put.call(this,k,v);if(this===localStorage&&trackedKey(String(k)))writes.set(String(k),String(v));return r;};
    proto.removeItem=function(k){const r=remove.call(this,k);if(this===localStorage&&trackedKey(String(k)))writes.set(String(k),null);return r;};
    busy=true;
    try {
      const result=fn();if(saveGame()!==true)throw Error('存檔失敗');
      const wrapped=_saveUnwrap(_lzGet('lineage_idle_save_'+currentSlot));if(!wrapped.ok&&wrapped.signed)throw Error('存檔簽章不符');
      const disk=JSON.parse(wrapped.payload);if(JSON.stringify(disk.p.growth)!==JSON.stringify(p.growth))throw Error('成長資料回讀不符');
      if(typeof verifySaved==='function'&&verifySaved(disk,p)!==true)throw Error('交易資料回讀不符');
      return result;
    } catch(e){
      Object.assign(state,stateBefore);const q=JSON.parse(saved);Object.keys(p).forEach(k=>{if(!(k in q.p))delete p[k];});Object.assign(p,q.p);
      Object.keys(mapState).forEach(k=>{if(!(k in q.ms))delete mapState[k];});Object.assign(mapState,q.ms);
      try{restore(before,writes,put,remove);}catch(r){throw Error(e.message+'；回復失敗，請從成長視窗下載交易備份，勿繼續遊戲。');}
      throw e;
    }finally{proto.setItem=put;proto.removeItem=remove;busy=false;try{calcStats();updateUI();}catch(e){}}
  }
  async function transactionAsync(label,fn,verifySaved){
    const p=P(),slot=currentSlot;if(busy||preparing||!p||p.dead||!slot)throw Error('目前無法保存角色，未扣款');
    preparing=true;const running=state.running;state.running=false;
    try{
      sync();
      // Cancel pending compression replies, not game writes. Their raw signed
      // values are already durable and must not race the verified snapshot.
      if(typeof _lzWorkerRev!=='undefined')for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);_lzWorkerRev[k]=(_lzWorkerRev[k]||0)+1;}
      const stamp=()=>JSON.stringify({map:mapState.current,...Object.fromEntries(['cls','enSeed','name','lv','rebirth','exp','gold','inv','eq','growth','classPath','sherineMixed','dead'].map(k=>[k,p[k]]))});
      const before=snapshot(),saved=saveStateJson(),roleBefore=stamp(),receipt=await W.LineageBackups.save({format:W.LineageRecovery.ID,schema:1,createdAt:new Date().toISOString(),keys:before,changes:[],label,slot,role:saved},'game-transaction');
      if(!receipt?.verified||!receipt.id)throw Error('交易備份未驗證，未扣款');
      if(P()!==p||currentSlot!==slot)throw Error('備份期間角色已切換，未扣款');
      if(stamp()!==roleBefore){const a=JSON.parse(roleBefore),b=JSON.parse(stamp()),changed=Object.keys(a).filter(k=>JSON.stringify(a[k])!==JSON.stringify(b[k]));throw Error('備份期間角色已變更（'+changed.join('、')+'），未扣款');}
      const after=snapshot();for(const k of new Set([...Object.keys(before),...Object.keys(after)]))if(k!=='fb5_active_role_sessions_v1'&&!/^afk_diag_/.test(k)&&before[k]!==after[k])throw Error('備份期間資料已變更（'+k+'），未扣款');
      prepared=receipt;return transaction(label,fn,verifySaved);
    }finally{prepared=null;preparing=false;if(P()===p)state.running=running;}
  }
  function blood(){return (P().inv||[]).filter(i=>i.id==='afk_blood_dia').reduce((n,i)=>n+(i.cnt==null?1:N(i.cnt)),0);}
  function spendBlood(n){if(!busy||!Number.isSafeInteger(n)||n<=0)throw Error('血龍鑽扣款必須在已備份的存檔交易內執行');if(blood()<n)throw Error('血龍鑽不足，需要 '+n);for(const it of P().inv){if(it.id!=='afk_blood_dia')continue;const have=it.cnt==null?1:N(it.cnt),take=Math.min(have,n);it.cnt=have-take;n-=take;if(!n)break;}P().inv=P().inv.filter(i=>i.id!=='afk_blood_dia'||i.cnt>0);}
  function commitTalent(next){const g=read(P());if(!g||!g.unlocked)throw Error('一轉 Lv100 開放');if(!C.validTalent(next)||C.spent(next)>C.earned(g,N(P().rebirth)))throw Error('天賦點數或前置不符');
    const changed=g.talent.nodes.some(id=>!next.nodes.includes(id))||g.talent.j&&!next.j;
    if(changed)throw Error('已保存的天賦不能拿掉；要重新配點請按「洗點」（50,000 血龍鑽，全部點數退還）');
    return transaction('天賦配點',()=>{g.talent=C.copy(next);g.supportBuffs={};W.LineageTalents?.reset(P());});
  }
  function commitParagon(points){const g=read(P());if(!g||!g.unlocked||N(P().rebirth)<1||N(P().lv)<100)throw Error('一轉 Lv100 開放');const candidate=C.copy(g);candidate.paragon.points=C.copy(points);if(!C.valid(candidate,N(P().rebirth)))throw Error('巔峰點數或上限不符');
    const changed=Object.keys(g.paragon.points).some(k=>N(points[k])<g.paragon.points[k]);
    if(changed)throw Error('已保存的巔峰點數不能減少；要重新配點請按「洗點」（每 1000 等 5 萬血龍鑽，全部點數退還）');
    return transaction('巔峰配點',()=>{g.paragon.points=C.copy(points);});
  }
  // 玩家 11-11：保存後就鎖定；洗點＝花 50,000 血龍鑽把這一邊目前的點數全部退還
  const WASH=50000;
  // 巔峰洗點分層收費（Ping 11-14 14:44）：5 萬 ×（巔峰等級 ÷ 1000，無條件進位），例 5000 等＝25 萬、2300 等＝15 萬
  const paragonWash=g=>WASH*Math.max(1,Math.ceil(N(g&&g.paragon&&g.paragon.level)/1000));
  function respec(kind){const g=read(P());if(!g)throw Error('成長資料異常');if(!g.unlocked)throw Error('一轉 Lv100 開放');
    if(kind==='talent'){if(!g.talent.nodes.length&&!g.talent.j)throw Error('天賦還沒有配點');return transaction('天賦洗點',()=>{spendBlood(WASH);g.talent={order:[],nodes:[],j:false};g.supportBuffs={};W.LineageTalents?.reset(P());});}
    if(kind==='paragon'){if(!Object.values(g.paragon.points).some(v=>N(v)>0))throw Error('巔峰還沒有配點');const cost=paragonWash(g);return transaction('巔峰洗點',()=>{spendBlood(cost);g.paragon.points={};});}
    throw Error('未知分類');}
  function statBase(p){const g=read(p);if(!g)return;const m=C.movement(g);p.d.moveSpeedPct=N(p.d.moveSpeedPct)+m.speed;}
  function weight(p,n){const g=read(p);return g?Math.floor(n*(1+C.movement(g).weight/100)):n;}
  function statFinal(p){const g=read(p);if(!g)return;p.mhp=Math.floor(p.mhp*(1+C.value(g,'hp')/100));p.mmp=Math.floor(p.mmp*(1+C.value(g,'mp')/100));if(W.LineageTalents)W.LineageTalents.passive(p);}
  function finalDefense(p,n){return Math.max(0,n*(1-pct(p,'trueDefense')/100));}
  function absolute(p,t,amount,kind){
    const ticks=state.ticks||0;if(!t||t._dead||t.curHp<=0)return 0;
    if(t._afkLockUntil>ticks||t._dsHolyUntil&&t._dsHolyUntil>=ticks||t.invulnerable||t.immune||t._invulnerable||t._timeSealed)return 0;
    const wall=t._reflectWall;if(wall&&wall.block&&wall.until>=ticks&&!(W.LineageClassCombat&&W.LineageClassCombat.broken(t,kind==='magic'?'magic':'phys')))return 0;
    for(const gate of W.LineageAbsoluteDamageGates||[])amount=Math.min(amount,Math.max(0,gate(p,t,amount,kind)));
    return Math.max(0,Math.floor(amount));
  }
  function secondaryHit(p,t,amount,kind){
    if(!p||p.dead||!t||t._dead||t.curHp<=0)return 0;
    // A single derived hit. It uses target mitigation, but never the relic/card proc chain.
    amount=kind==='magic'?amount*(typeof mrMult==='function'?mrMult(N(t.mr)):1):Math.max(0,amount-(typeof mobHardSkin==='function'?mobHardSkin(t):N(t.dr)));
    amount=absolute(p,t,amount,kind);if(!amount)return 0;t.curHp-=amount;t.justHit='magic';if(typeof mobWake==='function')mobWake(t);
    if(t.curHp<=0){const i=mapState.mobs.indexOf(t);if(i>=0)killMob(i);}return amount;
  }
  function trueBase(p,t,kind){
    const d=p.d||{},w=p.eq&&p.eq.wpn&&DB.items[p.eq.wpn.id],channel=kind==='magic'?'magic':kind==='ranged'?'ranged':'melee';
    const main=p.cls==='elf'?'ranged':/^(mage|illusion)$/.test(p.cls)?'magic':'melee';
    const primary={melee:()=>getStrMeleeDmg(N(d.str)),ranged:()=>getDexRangedDmg(N(d.dex)),magic:()=>getIntMagicDmg(N(d.int))};
    return C.trueAmount(w?N(t.s==='L'?w.dmgL:w.dmgS):2,primary[main](),N(d[channel+'Dmg']),primary[channel](),pct(p,'trueDamage'));
  }
  function trueHit(c){
    const p=c.actor,t=c.target;if((typeof _royalFreeCast!=='undefined'&&_royalFreeCast)||!action||action.used||action.actor!==p||p!==P()||p.dead||!t||t._dead||t.curHp<=0||c.hit===false||c.direct===false||c.isDot||c.reflection||!['normal','auto','gm'].includes(c.origin||'normal')||c.generated)return 0;
    action.used=true;let amount=trueBase(p,t,c.kind);if(!amount)return 0;
    amount=absolute(p,t,amount,c.kind);
    if(!(amount>0))return 0;
    amount=Math.floor(amount);t.curHp-=amount;t.justHit='magic';if(typeof mobWake==='function')mobWake(t);
    if(typeof logCombat==='function'&&!state.ff)logCombat('<span class="text-cyan-300">巔峰真傷 '+amount+'</span>','player-special');
    // Dedicated packet: no card multiplier, reflection, lifesteal, relic event or recursive proc.
    if(t.curHp<=0&&!t._dead){const ix=mapState.mobs.indexOf(t);if(ix>=0)killMob(ix);}return amount;
  }
  function event(name,c){if(W.LineageTalents)W.LineageTalents.event(name,c);}
  W.LineageGrowth={read,pct,sync,gainXP,gainOfflineXP,transaction,transactionAsync,blood,spendBlood,commitTalent,commitParagon,respec,WASH,paragonWash,statBase,statFinal,weight,finalDefense,trueBase,trueHit,event,absolute,secondaryHit,backupKey};
  function wrap(name,fn){const old=W[name];if(typeof old==='function')W[name]=function(){return fn.call(this,old,arguments);};}
  for(const name of ['playerAttack','castSkill'])wrap(name,function(old,args){const parent=action;action=parent||{actor:P(),used:false};if(name==='playerAttack'&&W.LineageTalents)W.LineageTalents.beforeAttack(P());try{return old.apply(this,args);}finally{action=parent;}});
  wrap('loadGame',function(old,args){const r=old.apply(this,args);sync();return r;});
  wrap('saveGame',function(old,args){read(P());return old.apply(this,args);});
  wrap('checkLvUp',function(old,args){sync();const r=old.apply(this,args);sync();return r;});
  const R=W.AFK_RELIC_RUNTIME;if(R){
    function hookIncoming(){if(R.incoming._growthFinal)return;const old=R.incoming;
      const f=function(actor){let n;const before=GDeferred.depth;GDeferred.depth++;try{n=old.apply(this,arguments);}finally{GDeferred.depth=before;}return before?n:R.growthFinishIncoming(actor,finalDefense(actor,n));};f._growthFinal=true;R.incoming=f;
    }
    const GDeferred=W.LineageGrowthDeferred={depth:0};hookIncoming();W.addEventListener('load',hookIncoming);
  }
  // Read-only backup download remains available even if a rollback cannot complete.
  W.LineageGrowth.downloadBackup=async function(){let s=localStorage.getItem(backupKey);if(!s)return;const record=JSON.parse(s);if(record.backupId)s=(await W.LineageBackups.read(record.backupId)).text;const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([s],{type:'application/json'}));a.download='lineage-growth-transaction-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
})(window);

}catch(e){try{console.error("[pack] merged/growth-runtime.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
