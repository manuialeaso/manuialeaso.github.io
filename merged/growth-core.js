var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* Pure, versioned progression rules. No storage or combat side effects. */
(function(root,factory){var __pi=__P.e(16956);try{var api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LineageGrowthCore=api;}finally{__P.x(__pi)}})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';var __pi=__P.e(16981);try{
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
  function enhanced(id){var __pi=__P.e(16957);try{const n=node(id);return !!(n&&smallNodes[n.direction][n.section]&&n.index===(n.section==='A'||n.section==='B'?5:1));}finally{__P.x(__pi)}}
  function nodeEffects(id){var __pi=__P.e(16958);try{const n=node(id),p=n&&smallNodes[n.direction][n.section];return p?{...p[enhanced(id)?1:0]}:{};}finally{__P.x(__pi)}}
  function nodeDescription(id){var __pi=__P.e(16960);try{return Object.entries(nodeEffects(id)).map(([k,v])=>{var __pi=__P.e(16959);try{const [label,unit,negative]=nodeLabels[k];return label+' '+(negative?'−':'+')+v+unit;}finally{__P.x(__pi)}}).join('、');}finally{__P.x(__pi)}}
  function talentEffects(t){var __pi=__P.e(16961);try{const result={};for(const id of new Set(t.nodes))for(const[k,v]of Object.entries(nodeEffects(id)))result[k]=(result[k]||0)+v;return result;}finally{__P.x(__pi)}}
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
  function need(k){var __pi=__P.e(16962);try{const d=paragon[k];if(!d)return 0;if(d.hard)return d.hard;if(!d.need)return 0;return tester()?Math.min(d.need,500):d.need;}finally{__P.x(__pi)}}
  const PMAX_HARD=10000;   // 12-02：存檔檢查以 10000 為準；實際上限一般 5000、測試裝置 10000
  const pmax=()=>tester()?10000:5000;   // 巔峰等級上限（Ping 11-11 12:37：700 → 1000；11-13 03:47：1000 → 3000；11-14 14:39：3000 → 5000）
  // 每一級要的經驗倍數（Ping 11-13 03:47 甲案）：1～1000 ×1、1001～2000 ×2、2001～2500 ×6、2501～3000 ×24
  // 11-14 14:39：3001～3500 ×36、3501～4000 ×48、4001～4500 ×64、4501～5000 ×96
  // 11-23 Ping：改成均勻遞增、越後面越難：1～1000 ×0.7（−30%），之後 ×0.7×等級÷1000（2000 等 ×1.4、5000 等 ×3.5）
  // 12-02：5001 等以後再乘（1＋（等級−5000）÷2000），10000 等 ×24.5
  function levelMult(lv){var __pi=__P.e(16963);try{lv=lv||1;if(lv<=1000)return 0.7;if(lv<=5000)return Math.round(0.7*lv)/1000;return Math.round(0.7*lv*(1+(lv-5000)/2000))/1000;}finally{__P.x(__pi)}}
  const integer=n=>Number.isSafeInteger(n)&&n>=0;
  const copy=x=>JSON.parse(JSON.stringify(x));
  function fresh(level){var __pi=__P.e(16964);try{return {v:1,maxLevel:Math.max(1,Math.min(200,Math.floor(Number(level)||1))),unlocked:false,talent:{order:[],nodes:[],j:false},paragon:{level:0,xp:0,points:{}}};}finally{__P.x(__pi)}}
  function earned(g,rebirth){var __pi=__P.e(16965);try{return Math.max(0,Math.min(100,g.maxLevel-100))+(rebirth>=1?15:0)+(rebirth>=2?20:0);}finally{__P.x(__pi)}}
  function reconcile(p){var __pi=__P.e(16966);try{const g=p.growth||fresh(Math.max(Number(p.lv)||1,p.rebirth>=2?150:p.rebirth>=1?100:1));const candidate={...g,maxLevel:Math.max(g.maxLevel,Math.min(200,Math.floor(Number(p.lv)||1))),unlocked:!!g.unlocked||Number(p.lv)>=100};return valid(candidate,Number(p.rebirth)||0)?candidate:null;}finally{__P.x(__pi)}}
  function node(id){var __pi=__P.e(16967);try{const m=/^(melee|ranged|magic|defense|support|minions|movement)\.(A|B|N1|N2|N3|K)\.([1-5])$/.exec(id);if(!m||+m[3]>sections[m[2]][0])return null;return {id,direction:m[1],section:m[2],index:+m[3],cost:sections[m[2]][1]};}finally{__P.x(__pi)}}
  function spent(t){var __pi=__P.e(16968);try{return t.nodes.reduce((n,id)=>n+(node(id)||{cost:Infinity}).cost,0)+(t.j?3:0);}finally{__P.x(__pi)}}
  function complete(t,d,s){var __pi=__P.e(16969);try{return Array.from({length:sections[s][0]},(_,i)=>`${d}.${s}.${i+1}`).every(id=>t.nodes.includes(id));}finally{__P.x(__pi)}}
  function canAdd(t,id){var __pi=__P.e(16970);try{
    const n=node(id);if(!n||t.nodes.includes(id))return false;
    const pos=t.order.indexOf(n.direction);
    if(pos<0){if(t.order.length>=3||t.order.length&&!complete(t,t.order[t.order.length-1],'K'))return false;}
    if(pos>=0&&t.order.slice(0,pos).some(d=>!complete(t,d,'K')))return false;
    if(n.index>1&&!t.nodes.includes(`${n.direction}.${n.section}.${n.index-1}`))return false;
    const pre={N1:['A'],N2:['B'],N3:['A','B','N1','N2'],K:['N3']}[n.section]||[];
    return pre.every(s=>complete(t,n.direction,s));
  }finally{__P.x(__pi)}}
  function add(t,id){var __pi=__P.e(16971);try{if(!canAdd(t,id))throw Error('尚未滿足前置節點');const out=copy(t),n=node(id);if(!out.order.includes(n.direction))out.order.push(n.direction);out.nodes.push(id);return out;}finally{__P.x(__pi)}}
  function validTalent(t){var __pi=__P.e(16972);try{
    if(!t||!Array.isArray(t.order)||!Array.isArray(t.nodes)||typeof t.j!=='boolean'||new Set(t.order).size!==t.order.length||t.order.length>3)return false;
    let q={order:[],nodes:[],j:false};try{for(const id of t.nodes)q=add(q,id);}catch(e){return false;}
    return JSON.stringify(q.order)===JSON.stringify(t.order)&&(!t.j||t.order.length===3&&t.order.every(d=>complete(t,d,'K')));
  }finally{__P.x(__pi)}}
  const N0=x=>Number(x)||0;
  function valid(g,rebirth){var __pi=__P.e(16973);try{
    if(!g||g.v!==1||!integer(g.maxLevel)||g.maxLevel<1||g.maxLevel>200||!validTalent(g.talent)||spent(g.talent)>earned(g,rebirth))return false;
    const p=g.paragon;if(!p||!integer(p.level)||p.level>PMAX_HARD||!Number.isFinite(p.xp)||p.xp<0||!p.points||Array.isArray(p.points))return false;
    return Object.keys(p.points).every(k=>paragon[k]&&integer(p.points[k])&&p.points[k]<=Math.min(PMAX_HARD,Math.ceil(paragon[k].cap/paragon[k].step-1e-9))&&(!p.points[k]||p.level>=Math.min(paragon[k].hard||paragon[k].need||0,paragon[k].hard?paragon[k].hard:500))&&(!p.points[k]||!paragon[k].reqKey||N0(p.points[paragon[k].reqKey])>=paragon[k].reqPts))&&Object.values(p.points).reduce((a,b)=>a+b,0)<=p.level;
  }finally{__P.x(__pi)}}
  function value(g,k){var __pi=__P.e(16974);try{const d=paragon[k];if(!d||g.paragon.level<need(k)||d.tester&&!tester())return 0;const v=Math.min(d.cap,Math.round((g.paragon.points[k]||0)*d.step*1000)/1000);return d.floor?Math.floor(v):v;}finally{__P.x(__pi)}}
  function xpCost(rebirth,e100,lv){var __pi=__P.e(16975);try{if(!Number.isSafeInteger(e100)||e100<=0)throw Error('E100 無效');return Math.round(e100*(rebirth>=2?3:2)*levelMult(lv||1));}finally{__P.x(__pi)}}
  function gain(g,amount,rebirth,level,e100){var __pi=__P.e(16976);try{
    const PMAX=pmax();if(rebirth<1||level<100||g.paragon.level>=PMAX||!Number.isFinite(amount)||amount<=0)return 0;
    const p=g.paragon;let total=p.xp+amount,n=0;
    while(p.level<PMAX){const cost=xpCost(rebirth,e100,p.level+1);if(total<cost)break;total-=cost;p.level++;n++;}
    p.xp=p.level===PMAX?0:total;return n;
  }finally{__P.x(__pi)}}
  function trueAmount(weaponMax,primaryConverted,panelDamage,panelPrimary,rate){var __pi=__P.e(16977);try{return Math.max(0,Math.floor((Math.max(0,weaponMax)+primaryConverted+(panelDamage-panelPrimary))*rate/100));}finally{__P.x(__pi)}}
  function movement(g){var __pi=__P.e(16978);try{const t=g.talent,e=talentEffects(t),n=['movement.N3.1','movement.N3.2'].filter(id=>t.nodes.includes(id)).length;return {speed:(e.speed||0)+n*10+value(g,'movement'),weight:(e.weight||0)+n*3,shortcut:t.nodes.includes('movement.N3.3'),killSpeed:e.killSpeed||0,core:complete(t,'movement','K')};}finally{__P.x(__pi)}}
  function dayKey(now){var __pi=__P.e(16979);try{return new Date(now+8*3600000).toISOString().slice(0,10);}finally{__P.x(__pi)}}
  function quota(saved,now){var __pi=__P.e(16980);try{const day=dayKey(now);if(!saved)return {day,used:0};if(saved.day>day)throw Error('系統時間早於副本紀錄，請校正時間');if(saved.day!==day)return {day,used:0};if(!Number.isFinite(saved.used)||saved.used<0||saved.used>1800000)throw Error('副本時間紀錄異常');return {...saved};}finally{__P.x(__pi)}}
  return {get PMAX(){return pmax();},PMAX_HARD,need,tester,levelMult,directions,sections,paragon,fresh,earned,reconcile,node,spent,complete,canAdd,add,validTalent,valid,value,xpCost,gain,trueAmount,movement,dayKey,quota,copy,enhanced,nodeEffects,nodeDescription,talentEffects};
}finally{__P.x(__pi)}});
