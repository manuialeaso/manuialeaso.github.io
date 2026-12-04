/* 合併檔（發版時自動產生，原始檔在各自的 .js）：merged/cloth-progression.js, merged/talent-catalog.js, merged/talents.js, merged/activities.js, merged/growth-views.js, merged/growth-ui.js */
;try{/*@ merged/cloth-progression.js */
(function(W){
  'use strict';
  const A=W.AFK_CARD_ASCENSION,G=W.LineageGrowth,Z=W.__afkZodiac;
  if(!A||!G||!Z)return;
  const tiers={bronze:{name:'青銅聖衣',scale:.5,next:'silver'},silver:{name:'白銀聖衣',scale:.75,next:'gold'},gold:{name:'黃金聖衣',scale:1,next:'divine'},divine:{name:'神聖衣',scale:1,next:null}};
  const special=Object.freeze(['血魔聖衣','冥聖衣','鐵聖衣','次元聖衣','匣之'].map((name,i)=>Object.freeze({id:['blood_demon','underworld','steel','dimension','casket'][i],name,enabled:false,schools:[],stage:null})));
  const rows=()=>A.catalog.samsara.filter(r=>!r.unique),p=()=>typeof player==='undefined'?null:player;
  const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function cloth(actor,id){return actor?.cardAscension?.cloth?.[id]||{};}
  function pendingInBattle(actor,id){return actor===p()&&!!state._afkFinal&&state._afkShatter===id;}
  function stage(actor,id){const c=cloth(actor,id);if(c.ex)return 'divine';if(c.broken||c.recoveryPending&&!pendingInBattle(actor,id))return 'broken';if(c.grade&&!tiers[c.grade])return 'unknown';return c.grade||'gold';}
  // 11-13（Ping 12:23／12:41）：血咒派、守護派的碎裂聖衣可以不修復，直接換成血魔聖衣／鐵聖衣（黃金修復之砂 ×5；略強於神聖衣）
  const IRON=new Set(['守護騎士','守誓君主','不屈戰衛','龍鱗守護者','王盾統帥','森林盾衛','符甲賢者','暗誓衛','鐵壁破陣者','龍盾守望','鏡盾騎士','聖騎士','光輝君主','四季詠者','星輝導師','龍語祭司']);
  const SPN={blood:'血魔聖衣',iron:'鐵聖衣'},SP_COST=5;
  function specialKind(actor){try{const C=W.LineageClassCore,v=actor&&actor.classPath,t=v&&C&&C.trees.get(v.route);if(!t)return null;if(t.category==='血咒派')return 'blood';if(IRON.has(t.name))return 'iron';}catch(e){}return null;}
  function specialForge(id,kind){const actor=p();if(!actor||actor.dead)throw Error('請先復活');if(!/^town_/.test(mapState.current||'')||state._afkFinal)throw Error('請先回村，再找星鑄師');
    if(!A.owned(id,actor))throw Error('尚未持有這件聖衣');if(stage(actor,id)!=='broken')throw Error('只有碎裂的聖衣可以換成新聖衣');const k=specialKind(actor);if(!k||k!==kind)throw Error('目前的流派不能選這件聖衣');
    if(questCountId(Z.SAND)<SP_COST)throw Error('材料不足：'+DB.items[Z.SAND].n+' ×'+SP_COST);
    G.transaction('換成'+SPN[k],()=>{const before=questCountId(Z.SAND);questConsumeId(Z.SAND,SP_COST);if(questCountId(Z.SAND)!==before-SP_COST)throw Error('材料扣除未完成');const s=actor.cardAscension;s.cloth=s.cloth||{};const c=s.cloth[id]=s.cloth[id]||{};Object.assign(c,{grade:'divine',broken:false,recoveryPending:false,ex:true,special:k,dim:false,uses:0,recoveredAt:Date.now()});});
    logSys('<span class="text-amber-200">星鑄師把碎裂的聖衣重新鍛成了 '+esc(SPN[k])+'。原有收藏與星數保留。</span>');}
  function label(actor,id){const s=stage(actor,id),sp=cloth(actor,id).special;if(sp&&SPN[sp])return SPN[sp];return s==='broken'?'碎裂聖衣・待回收':s==='unknown'?'聖衣資料待確認':tiers[s].name;}
  function canWear(id,actor){if(!rows().some(r=>r.id===id))return true;return !['broken','unknown'].includes(stage(actor,id));}
  function scale(id,actor,rule){if(!rows().some(r=>r.id===id))return rule;const factor=tiers[stage(actor,id)]?.scale??0;if(factor===1)return rule;const r={...rule};for(const k of Object.keys(r))if(typeof r[k]==='number')r[k]*=factor;return r;}
  function quote(id,actor){actor=actor||p();const rs=rows(),i=rs.findIndex(r=>r.id===id);if(i<0||!A.owned(id,actor))throw Error('尚未持有這件聖衣');const s=stage(actor,id);
    if(s==='unknown')throw Error('聖衣階級資料無法辨識，請先備份並檢查存檔');
    if(s==='divine')throw Error('已是神聖衣');
    const h=Z.H[i%12],next=s==='broken'?'bronze':tiers[s].next,req=s==='broken'?[]:[{id:Z.SAND,count:3}];
    if(next==='divine')req.push({id:h.seal,count:1});
    return {from:s,next,name:tiers[next].name,req,house:h};
  }
  function upgrade(id){const actor=p();if(!actor||actor.dead)throw Error('請先復活');if(!/^town_/.test(mapState.current||'')||state._afkFinal)throw Error('請先回村，再找星鑄師回收／升階');
    const q=quote(id,actor);for(const r of q.req)if(questCountId(r.id)<r.count)throw Error('材料不足：'+DB.items[r.id].n+' ×'+r.count);
    G.transaction(q.from==='broken'?'回收碎裂聖衣':'聖衣升階',()=>{
      for(const r of q.req){const before=questCountId(r.id);questConsumeId(r.id,r.count);if(questCountId(r.id)!==before-r.count)throw Error('材料扣除未完成');}
      const s=actor.cardAscension;s.cloth=s.cloth||{};const c=s.cloth[id]=s.cloth[id]||{};
      Object.assign(c,{grade:q.next,broken:false,recoveryPending:false,ex:q.next==='divine',dim:false,uses:0});
      if(q.from==='broken')c.recoveredAt=Date.now();
    });
    logSys('<span class="text-amber-200">星鑄師已完成：'+esc(label(actor,id))+'。原有收藏與星數保留。</span>');return q;
  }
  function renderNpc(actor){const K=W.__afkNpcKit;let h='<div class="ax-h">聖衣回收與修練</div><div class="ax-note">最終戰碎裂的舊聖衣，免費回收成青銅，再依序升為白銀、黃金、神聖衣（原 EX）。青銅／白銀的聖衣數值為原黃金的 50%／75%；黃金與神聖衣沿用原數值。原有星數與收藏保留，封印、光輝及冷卻規則照舊。</div><div class="ax-note">青銅→白銀、白銀→黃金：每階黃金修復之砂 ×3；黃金→神聖衣：砂 ×3＋對應宮之印 ×1。神聖衣不再碎裂、不耗光輝，且可升 ★4。持有砂 '+questCountId(Z.SAND)+'</div>';
    for(const row of rows()){if(!A.owned(row.id,actor))continue;const s=stage(actor,row.id),stars=actor.cardAscension.clothStars?.[row.id]||0;let desc='',buttons=[];
      if(s==='divine'){desc='已完成修練；升 ★4 需光輝碎片 ×4、黃金修復之砂 ×1。';buttons=[['star:'+row.id,'升 ★4',stars===3]];}
      else if(s==='unknown')desc='保留資料，請先備份並檢查。';
      else{const q=quote(row.id,actor),cost=q.req.map(x=>DB.items[x.id].n+' ×'+x.count).join('＋')||'不消耗材料';desc='下一階：'+q.name+'；'+cost;buttons=[['ex:'+row.id,s==='broken'?'回收為青銅':'升為'+q.name,true]];const sk=s==='broken'&&specialKind(actor);if(sk){desc+='；或不修復，換成 '+SPN[sk]+'（黃金修復之砂 ×'+SP_COST+'）';buttons.push(['sp:'+row.id+':'+sk,'換成'+SPN[sk],true]);}}
      h+=K.rowHtml({key:row.id,name:row.n+' · '+label(actor,row.id)+' ★'+stars,color:s==='broken'?'#d89488':s==='divine'?'#e7d497':s==='bronze'?'#c8a173':s==='silver'?'#bdcbd8':'#d9bc7d',desc,why:'',btns:buttons},'data-zd');
    }
    h+='<div class="ax-h">流派專屬聖衣</div><div class="ax-note">血咒派可以把碎裂的聖衣直接換成「血魔聖衣」（真實傷害 +5%），守護派（承傷、支援流派）換成「鐵聖衣」（真實減傷 +5%），各要黃金修復之砂 ×5；數值略強於神聖衣，之後一樣能升 ★4。「匣之聖衣」在第三套天賦「匣之」開啟後，所有神聖衣、血魔聖衣、鐵聖衣自動升上去。</div>';return h;
  }
  W.LineageClothProgression={tiers,special,stage,label,canWear,scale,quote,upgrade,renderNpc,canUseSpecial:()=>false,specialKind,specialForge,SPN,SP_COST};
})(window);

}catch(e){try{console.error("[pack] merged/cloth-progression.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ merged/talent-catalog.js */
window.LineageTalentCatalog={
  "branches": {
    "melee": {
      "A": "近戰直接傷害 +0.5%（第 5 顆為增強節點，見逐點說明）",
      "B": "近戰命中 +1",
      "N1": "本職近戰攻擊技能傷害 +2%",
      "N2": "近戰爆擊率 +0.5 百分點",
      "N3": [
        "近戰技能 MP 成本 −3%",
        "近戰爆擊傷害 +5 百分點",
        "近戰命中 +2"
      ],
      "K": "破軍：每三次近戰直接命中，取得 8 秒近戰技能傷害 +12%；冷卻 12 秒"
    },
    "ranged": {
      "A": "遠攻直接傷害 +0.5%（第 5 顆為增強節點，見逐點說明）",
      "B": "遠攻命中 +1",
      "N1": "遠攻攻擊技能傷害 +2%",
      "N2": "遠攻爆擊率 +0.5 百分點",
      "N3": [
        "遠攻技能 MP 成本 −3%",
        "遠攻爆擊傷害 +5 百分點",
        "遠攻命中 +2"
      ],
      "K": "貫星：對同目標連續三次普攻命中，第三次傷害 +25% 後重新計數；未命中或換目標清零"
    },
    "magic": {
      "A": "法術直接傷害 +1%",
      "B": "MP 上限 +1%",
      "N1": "本職攻擊魔法傷害 +2%",
      "N2": "MP 自然恢復量 +2%",
      "N3": [
        "法術命中 +2",
        "攻擊魔法 MP 成本 −3%",
        "法術爆擊傷害 +5 百分點"
      ],
      "K": "法潮：完成三次付費攻擊施法後，下次攻擊魔法傷害 +12%；派生攻擊不計次"
    },
    "defense": {
      "A": "HP 上限 +1%",
      "B": "魔防 +2",
      "N1": "受到普攻傷害 −0.5%",
      "N2": "火、水、風、地抗性各 +2",
      "N3": [
        "AC −1",
        "異常狀態抵抗 +2 百分點",
        "受到的治療量 +4%"
      ],
      "K": "磐石：受到攻擊後 HP 首次低於 40%，取得自身最大 HP 10% 的護盾，持續 6 秒、冷卻 30 秒；不能救回已死亡角色"
    },
    "support": {
      "A": "自己施放的治療量 +1.5%",
      "B": "自己施放的增益持續時間 +2%",
      "N1": "自己施放的數值增益效果 +1%",
      "N2": "治療技能 MP 成本 −1%",
      "N3": [
        "自己產生的護盾量 +4%",
        "輔助技能 MP 成本 −3%",
        "自己施放的治療量 +4%"
      ],
      "K": "同心：有效施放治療或增益後，存活隊友獲得 6 秒治療受益 +10%；冷卻 12 秒，不複製其他增益"
    },
    "minions": {
      "A": "自己召喚物／寵物傷害 +1.5%",
      "B": "自己召喚物／寵物 HP +2%",
      "N1": "伙伴命中 +1",
      "N2": "伙伴受到範圍傷害 −1%",
      "N3": [
        "伙伴四屬性抗性各 +5",
        "伙伴治療受益量 +4%",
        "伙伴受到普攻傷害 −2%"
      ],
      "K": "共獵：主人直接命中後標記目標 8 秒，自己伙伴對該目標傷害 +10%；冷卻 12 秒，不新增出戰格"
    },
    "movement": {
      "A": "移動速度 +1%",
      "B": "負重上限 +2%",
      "N1": "移動速度 +2%",
      "N2": "擊敗敵人後 3 秒移速額外 +2%；重複擊敗只刷新時間",
      "N3": [
        "移動速度 +10%、負重上限 +3%",
        "移動速度 +10%、負重上限 +3%",
        "捷徑：副本內每擊殺一隻符合條件的怪物，有 5% 機率直接進入下一層"
      ],
      "K": "逐風：每擊敗三個不同敵人，獲得 6 秒移速 +15%；冷卻 12 秒，不縮短固定副本等待或技能冷卻"
    }
  },
  "j": {
    "magic+melee+ranged": {
      "name": "三相戰技",
      "description": "10 秒內各完成一次近戰、遠攻、法術直接命中後，下次原生攻擊傷害 +30%；冷卻 20 秒"
    },
    "defense+melee+ranged": {
      "name": "攻守輪轉",
      "description": "近戰與遠攻交替命中後取得護盾；護盾存在期間，對該目標的近／遠直接傷害 +10%"
    },
    "melee+ranged+support": {
      "name": "雙鋒戰歌",
      "description": "近／遠交替命中後，自己下一次有效治療量 +20%；成功治療的隊友獲得近／遠直接傷害 +6%"
    },
    "melee+minions+ranged": {
      "name": "合圍狩獵",
      "description": "近／遠交替命中同目標後，自己一名伙伴對該目標協擊一次，取伙伴普通攻擊基礎 50%；全體伙伴共用冷卻"
    },
    "melee+movement+ranged": {
      "name": "游擊大師",
      "description": "近／遠交替命中後移速 +20%，且下一次近／遠攻擊命中 +8"
    },
    "defense+magic+melee": {
      "name": "魔鋼誓約",
      "description": "近戰與法術交替命中後取得護盾；護盾存在期間，近戰與法術技能 MP 成本 −10%"
    },
    "magic+melee+support": {
      "name": "聖咒武裝",
      "description": "近戰與攻擊法術交替命中後，下次治療或數值增益 +15%；施放後下一次近戰直接傷害 +15%"
    },
    "magic+melee+minions": {
      "name": "契約戰刃",
      "description": "近戰與法術交替命中同目標後，自己伙伴獲得對該目標傷害 +15%，並回復伙伴最大 HP 3% 一次"
    },
    "magic+melee+movement": {
      "name": "閃襲法刃",
      "description": "近戰與法術交替命中後移速 +20%；下次近戰或法術技能 MP 成本 −20%"
    },
    "defense+melee+support": {
      "name": "誓衛領主",
      "description": "自身護盾有效時近戰命中，使當下血量比例最低的存活隊友獲得護盾，並提高其治療受益 10%；不轉移或複製原護盾數值"
    },
    "defense+melee+minions": {
      "name": "鐵衛共獵",
      "description": "自己近戰命中後，自己與一名血量比例最低的伙伴各取得護盾；該伙伴下一次普攻傷害 +15%"
    },
    "defense+melee+movement": {
      "name": "破陣先鋒",
      "description": "近戰命中後取得移速 +20% 與護盾；不提供穿牆、無敵或直接傳送"
    },
    "melee+minions+support": {
      "name": "獸群戰歌",
      "description": "有效施放治療／增益後，下次近戰命中使自己伙伴傷害 +12%，並回復伙伴最大 HP 3% 一次"
    },
    "melee+movement+support": {
      "name": "行軍誓言",
      "description": "近戰命中後有效施放治療／增益，自己取得移速 +20%，受益隊友取得治療受益 +10%"
    },
    "melee+minions+movement": {
      "name": "獵群突進",
      "description": "主人與伙伴在 8 秒內命中同目標後，自己移速 +20%，伙伴下一次普攻傷害 +25%"
    },
    "defense+magic+ranged": {
      "name": "星幕壁壘",
      "description": "遠攻與法術交替命中後取得護盾，並使該目標對自己的下一次直接攻擊傷害 −10%"
    },
    "magic+ranged+support": {
      "name": "星詠共鳴",
      "description": "遠攻與法術交替命中後，下次有效治療／數值增益 +15%；其受益隊友下一次直接攻擊傷害 +8%"
    },
    "magic+minions+ranged": {
      "name": "星獸追獵",
      "description": "遠攻與法術交替命中同目標後，一名伙伴協擊一次，取伙伴普通攻擊基礎 50%，並獲得命中 +8"
    },
    "magic+movement+ranged": {
      "name": "流星游俠",
      "description": "遠攻與法術交替命中後移速 +20%；下次遠攻或法術直接攻擊傷害 +15%"
    },
    "defense+ranged+support": {
      "name": "守望旗手",
      "description": "遠攻命中後，下次有效治療同時給受療者護盾；自己取得魔防 +10"
    },
    "defense+minions+ranged": {
      "name": "獸衛獵陣",
      "description": "遠攻命中被自己伙伴鎖定的目標後，伙伴獲得護盾；主人對該目標遠攻傷害 +10%"
    },
    "defense+movement+ranged": {
      "name": "風牆獵手",
      "description": "遠攻命中後取得移速 +20% 與護盾；護盾失效不額外重置冷卻"
    },
    "minions+ranged+support": {
      "name": "牧獵祝福",
      "description": "有效治療／增益後，下一次遠攻命中使自己伙伴傷害 +12%，並回復伙伴最大 HP 3% 一次"
    },
    "movement+ranged+support": {
      "name": "疾風號令",
      "description": "遠攻命中後有效施放治療／增益，自己移速 +20%，受益隊友下一次原生攻擊命中 +8"
    },
    "minions+movement+ranged": {
      "name": "群獵疾行",
      "description": "主人遠攻與伙伴在 8 秒內命中同目標後，自己移速 +20%，伙伴對該目標傷害 +12%"
    },
    "defense+magic+support": {
      "name": "聖幕法典",
      "description": "攻擊法術命中後，下次有效治療量 +15% 並給受療者護盾；不把溢補重複計成治療"
    },
    "defense+magic+minions": {
      "name": "契約護壁",
      "description": "攻擊法術命中後，自己及一名血量比例最低的伙伴取得護盾；該伙伴魔防 +10"
    },
    "defense+magic+movement": {
      "name": "流光護幕",
      "description": "攻擊法術命中後取得移速 +20% 與護盾；不降低攻擊施法間隔"
    },
    "magic+minions+support": {
      "name": "靈潮共鳴",
      "description": "攻擊法術命中後有效施放治療／增益，自己伙伴傷害 +12%，且下一次受到的有效治療量 +20%"
    },
    "magic+movement+support": {
      "name": "巡風禱者",
      "description": "有效施放治療／增益後，自己移速 +20%；下一次攻擊魔法 MP 成本 −20%"
    },
    "magic+minions+movement": {
      "name": "星靈疾行",
      "description": "攻擊法術命中伙伴鎖定目標後，自己移速 +20%，一名伙伴協擊一次，取其普通攻擊基礎 40%"
    },
    "defense+minions+support": {
      "name": "萬靈庇護",
      "description": "有效治療／增益後，自己與一名血量比例最低的伙伴取得護盾；伙伴受到的治療量 +10%"
    },
    "defense+movement+support": {
      "name": "行旅聖域",
      "description": "有效治療／增益後，自己移速 +20%，當下血量比例最低的存活隊友取得護盾"
    },
    "defense+minions+movement": {
      "name": "獸衛行軍",
      "description": "伙伴命中時，自己移速 +20%，一名血量比例最低的伙伴取得護盾；同次施放或多伙伴同幀只觸發一次"
    },
    "minions+movement+support": {
      "name": "逐風牧靈",
      "description": "有效治療／增益後，自己移速 +20%，伙伴傷害 +10%、治療受益 +10%"
    }
  }
};

// Node text is derived from the same values used by combat.
window.LineageTalentCatalog.nodeDescription=window.LineageGrowthCore.nodeDescription;

}catch(e){try{console.error("[pack] merged/talent-catalog.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ merged/talents.js */
(function(W){
  'use strict';
  const G=W.LineageGrowth,C=W.LineageGrowthCore,R=W.AFK_RELIC_RUNTIME,states=new WeakMap(),events=new WeakMap(),damageEvents=new WeakSet(),allocations=new WeakMap();
  const N=n=>Number(n)||0,now=()=>N(state.ticks)/10;
  function st(p){let s=states.get(p);if(!s){s={buffs:{},cd:{},counts:{},hits:{}};states.set(p,s);}return s;}
  function allocation(p){const g=G.read(p);if(!g)return null;let a=allocations.get(g.talent);if(!a){a={nodes:new Set(g.talent.nodes),counts:{},effects:C.talentEffects(g.talent)};for(const id of g.talent.nodes){const key=id.slice(0,id.lastIndexOf('.'));a.counts[key]=(a.counts[key]||0)+1;}allocations.set(g.talent,a);}return a;}
  function count(p,d,k){const a=allocation(p);return a?a.counts[d+'.'+k]||0:0;}
  function effect(p,k){const a=allocation(p);return a?a.effects[k]||0:0;}
  function has(p,d,k,i){const a=allocation(p);return !!(a&&a.nodes.has(d+'.'+k+'.'+(i||1)));}
  function live(p){return p&&!p.dead&&!p._downed&&N(p===player?p.hp:p.curHp==null?p.hp:p.curHp)>0;}
  function hp(p){return N(p===player?p.hp:p.curHp==null?p.hp:p.curHp);}
  function maxhp(p){if(p===player||p&&p.cls)return N(p.mhp)||1;return W.AFK_RELIC_COMPANIONS?W.AFK_RELIC_COMPANIONS.maxHp(p):N(p.mhp||p.maxHp||p.hp)||1;}
  function team(){return [player].concat(GiranPartyView.combatAllies()).filter(live);}
  function companions(p){return R.api.pets(p).concat(R.api.summons(p)).filter(live);}
  function lowest(xs){return xs.slice().sort((a,b)=>hp(a)/maxhp(a)-hp(b)/maxhp(b))[0];}
  // 12-02 巔峰頂點・萬象：融會效果 +10%（測試裝置；afk-paragon10k 提供倍率）
  const fm=()=>{try{return typeof W.__afkFusionMult==='function'?Number(W.__afkFusionMult())||1:1;}catch(e){return 1;}};
  function buff(p,key,values,sec){if(!p)return;if(key==='J'){const m=fm();if(m!==1){values={...values};for(const k in values)if(typeof values[k]==='number')values[k]*=m;}}st(p).buffs[key]={...values,until:now()+sec};if(values.move||values.hit||values.mr)R.recalc(p);}
  function buffs(p){return Object.values(st(p).buffs).filter(b=>b.until>now());}
  function sum(p,k){return buffs(p).reduce((n,b)=>n+N(b[k]),0);}
  function consume(p,k,kind){let v=0;for(const b of buffs(p)){if(b[k+'Kinds']&&!b[k+'Kinds'].includes(kind))continue;v=Math.max(v,N(b[k]));if(b[k])delete b[k];}return v;}
  function cooldown(p,key,sec){const s=st(p);if(N(s.cd[key])>now())return false;s.cd[key]=now()+sec;return true;}
  function shield(p,owner,ratio){if(!live(p))return;const n=maxhp(p)*ratio*(ratio===.1?1:fm());R.api.shield(p,n,{source:'talent-'+(ratio===.1?'K':'J'),owner,cap:maxhp(p)*(ratio===.1?1:ratio*fm()),duration:6});}
  function healPet(p,n,owner){if(!live(p))return;const key=p===player?'hp':p.curHp==null?'hp':'curHp';p[key]=Math.min(maxhp(p),N(p[key])+Math.floor(n));}
  function shielded(p){return Object.values(R.state(p,'_shields')).some(s=>s.until>now()&&s.amount>0);}
  function support(p,target){
    const s=st(p);s.supportAt=now();s.supportTarget=target||p;
    if(has(p,'support','K')&&cooldown(p,'Ksupport',12))team().forEach(t=>buff(t,'Ksupport',{healingIn:.1},6));
    jEffect(p,'support',{target:target||p});
  }
  function passive(p){
    const g=G.read(p);if(!g)return;const d=p.d;
    p.mhp=Math.floor(p.mhp*(1+effect(p,'hp')/100));p.mmp=Math.floor(p.mmp*(1+effect(p,'mp')/100));
    d.meleeHit=N(d.meleeHit)+effect(p,'meleeHit')+(has(p,'melee','N3',3)?2:0)+sum(p,'hit');
    d.rangedHit=N(d.rangedHit)+effect(p,'rangedHit')+(has(p,'ranged','N3',3)?2:0)+sum(p,'hit');
    d.magicHit=N(d.magicHit)+(has(p,'magic','N3',1)?2:0)+sum(p,'hit');
    d.meleeCrit=N(d.meleeCrit)+effect(p,'meleeCrit');d.rangedCrit=N(d.rangedCrit)+effect(p,'rangedCrit');
    ['melee','ranged','magic'].forEach(k=>{d[k+'CritDmg']=N(d[k+'CritDmg'])+effect(p,k+'CritDmg')+(has(p,k,'N3',k==='magic'?3:2)?5:0);});
    d.mpR=N(d.mpR)*(1+effect(p,'mpRegen')/100);d.ac=N(d.ac)-(has(p,'defense','N3',1)?1:0);d.mr=N(d.mr)+effect(p,'mr')+sum(p,'mr');
    for(const k of ['resFire','resWater','resEarth','resWind'])d[k]=N(d[k])+effect(p,'resist');
    d.moveSpeedPct=N(d.moveSpeedPct)+sum(p,'move');
    for(const [id,b] of Object.entries(g.supportBuffs||{}))if(p.buffs&&p.buffs[id]>0){for(const [k,n] of Object.entries(b.delta||{})){if(k==='mhp'||k==='mmp')p[k]+=n*b.ratio;else d[k]=N(d[k])+n*b.ratio;}}

  }
  function direct(c){return !(typeof _royalFreeCast!=='undefined'&&_royalFreeCast)&&c.direct!==false&&!c.generated&&!c.isDot&&!c.reflection&&['normal','auto','gm'].includes(c.origin||'normal');}
  function beforeDamage(c){
    const p=c.actor,k=c.kind==='ranged'?'ranged':c.kind==='magic'?'magic':'melee';if(!direct(c))return;
    let mult=1+effect(p,k+'Direct')/100+G.pct(p,k==='magic'?'magic':'physical')/100;
    const skill=!!c.skillId||c.paid;if(skill)mult+=effect(p,k+'Skill')/100;
    if(skill&&k==='melee')mult+=sum(p,'meleeSkill');
    if(k==='ranged'&&c.main&&has(p,'ranged','K')){const s=st(p);if(s.rangedTarget!==c.target){s.rangedTarget=c.target;s.rangedCount=0;}if((N(s.rangedCount)+1)%3===0)mult+=.25;}
    for(const b of buffs(p)){if(b.requiresShield&&!shielded(p))continue;if(b.target&&b.target!==c.target)continue;if(b.outAll)mult+=b.outAll;if(b.outKind&&b.outKind.includes(k))mult+=b.out||0;}
    mult+=consume(p,'nextDamage',k);if(k==='melee')mult+=consume(p,'nextMelee');
    if(has(p,'magic','K')&&k==='magic'&&c.paid&&st(p).spellBoost)mult+=.12;
    c.damage*=mult;
  }
  function onDirect(c){
    const p=c.actor,s=st(p),k=c.kind||'melee';if(!direct(c)||!(c.actualDamage>0)||!live(p))return;
    if(s.lastDirect===c.actionId)return;s.lastDirect=c.actionId;
    s.hits[k]={at:now(),target:c.target};
    if(k==='ranged'&&c.main){if(s.rangedTarget!==c.target){s.rangedTarget=c.target;s.rangedCount=0;}s.rangedCount=N(s.rangedCount)+1;}
    if(k==='melee'&&has(p,'melee','K')){s.counts.melee=N(s.counts.melee)+1;if(s.counts.melee>=3&&cooldown(p,'Kmelee',12)){s.counts.melee=0;buff(p,'Kmelee',{meleeSkill:.12},8);}}
    if(has(p,'minions','K')&&cooldown(p,'Kminions',12)){s.hunt={target:c.target,until:now()+8};}
    jEffect(p,'hit',c);
  }
  function pair(s,a,b,same){const x=s.hits[a],y=s.hits[b];return x&&y&&Math.abs(x.at-y.at)<=8&&now()-Math.max(x.at,y.at)<.15&&(!same||x.target===y.target);}
  function jEffect(p,event,c){
    const g=G.read(p);if(!g||!g.talent.j)return;const dirs=g.talent.order,s=st(p),key=dirs.slice().sort().join('+');
    const attacks=['melee','ranged','magic'].filter(k=>dirs.includes(k)),pet=dirs.includes('minions'),sup=dirs.includes('support'),def=dirs.includes('defense'),move=dirs.includes('movement');
    const target=c.target,who=lowest(companions(p));let ready=false;
    if(attacks.length===3)ready=event==='hit'&&attacks.every(k=>s.hits[k]&&now()-s.hits[k].at<=10);
    else if(attacks.length===2)ready=event==='hit'&&pair(s,attacks[0],attacks[1],pet);
    else if(attacks.length===1){const a=attacks[0],hit=s.hits[a],recent=hit&&now()-hit.at<=8;
      if(def&&move)ready=event==='hit'&&c.kind===a;
      else if(def&&pet)ready=event==='hit'&&c.kind===a&&(a!=='ranged'||who&&st(p).petTarget===target);
      else if(def&&sup)ready=event==='hit'&&c.kind===a&&(a!=='melee'||shielded(p));
      else if(sup&&pet)ready=a==='magic'?event==='support'&&recent:event==='hit'&&c.kind===a&&now()-N(s.supportAt)<=8&&s.supportAt!=null;
      else if(sup&&move)ready=event==='support'&&(a==='magic'||recent);
      else if(pet&&move)ready=(event==='pet'||event==='hit')&&recent&&s.petTarget===hit.target&&now()-N(s.petAt)<=8&&(a!=='magic'||event==='hit');
    }else ready=event===(sup?'support':'pet');
    if(!ready||!cooldown(p,'J',attacks.length===3?20:15))return;
    if(attacks.length===3){buff(p,'J',{nextDamage:.3},20);s.hits={};return;}
    if(attacks.length===2){
      const a=attacks.join('+');
      if(def){shield(p,p,.05);if(a==='melee+ranged')buff(p,'J',{outKind:attacks,out:.1,target,requiresShield:true},6);if(a==='melee+magic')buff(p,'J',{mpKinds:attacks,mpCut:.1,requiresShield:true},6);if(a==='ranged+magic')buff(p,'J',{nextTaken:.1,from:target},6);}
      if(sup){buff(p,'J',{nextSupport:a==='melee+ranged'?.2:.15,supportHealOnly:a==='melee+ranged',afterSupport:a},15);}
      if(pet){if(a==='melee+magic')companions(p).forEach(t=>{buff(t,'J',{outAll:.15,target},6);healPet(t,maxhp(t)*.03,p);});else if(who){assist(p,who,target,.5);if(a==='ranged+magic')buff(who,'J',{hit:8},6);}}
      if(move){buff(p,'J',{move:20,...(a==='melee+ranged'?{nextHit:8,nextHitKinds:attacks}:a==='melee+magic'?{nextMp:.2,nextMpKinds:attacks}:{nextDamage:.15,nextDamageKinds:attacks})},6);}
      delete s.hits[attacks[0]];delete s.hits[attacks[1]];return;
    }
    const a=attacks[0];
    if(a&&def&&move){shield(p,p,.05);buff(p,'J',{move:20},6);}
    else if(a&&def&&pet){if(a!=='ranged')shield(p,p,.05);if(who){shield(who,p,.05);if(a==='melee')buff(who,'J',{nextDamage:.15},6);if(a==='magic')buff(who,'J',{mr:10},6);}if(a==='ranged')buff(p,'J',{outKind:['ranged'],out:.1,target},6);}
    else if(a&&def&&sup){if(a==='melee'){const t=lowest(team());shield(t,p,.05);buff(t,'J',{healingIn:.1},6);}else buff(p,'J',{healShield:true,supportHealOnly:true,nextSupport:a==='magic'?.15:0,mr:a==='ranged'?10:0},6);}
    else if(a&&sup&&pet){companions(p).forEach(t=>{buff(t,'J',{outAll:.12,nextHealing:a==='magic'?.2:0},6);if(a!=='magic')healPet(t,maxhp(t)*.03,p);});}
    else if(a&&sup&&move){buff(p,'J',{move:20,...(a==='magic'?{nextMp:.2,nextMpKinds:['magic'],attackMpOnly:true}:{})},6);if(a==='melee')buff(target,'J',{healingIn:.1},6);if(a==='ranged')buff(target,'J',{nextHit:8},6);}
    else if(a&&pet&&move){buff(p,'J',{move:20},6);if(a==='magic'&&who)assist(p,who,target,.4);else if(who)buff(who,'J',a==='melee'?{nextDamage:.25}:{outAll:.12,target},6);}
    else if(!a){if(move)buff(p,'J',{move:20},6);if(def){if(sup&&pet)shield(p,p,.05);shield(pet?who:lowest(team()),p,.05);}if(pet&&sup)companions(p).forEach(t=>buff(t,'J',{healingIn:.1,...(!def?{outAll:.1}:{})},6));}
  }
  function assist(owner,pet,target,scale){
    if(!pet||!target||target._dead||target.curHp<=0)return;
    const d=pet.form&&typeof petDerive==='function'?petDerive(pet):typeof _sumDeriveAny==='function'?_sumDeriveAny(pet,owner):pet.d||pet;
    let base=d&&d.dice?N(d.flat)+(N(d.dice)+1)/2:Array.isArray(pet.dmg)?pet.dmg[0]*(pet.dmg[1]+1)/2+N(pet.db):N(d&&d.meleeDmg)+N(pet.atk||pet.damage)||1;
    G.secondaryHit(owner,target,Math.floor(base*scale),'melee');
  }
  function beforeHeal(c){const healer=c.healer||c.caster||c.owner||player,t=c.recipient||c.actor;let mult=1+sum(t,'healingIn');if(has(t,'defense','N3',3))mult+=.04;
    const owner=W.AFK_RELIC_COMPANIONS&&W.AFK_RELIC_COMPANIONS.ownerOf(t);if(owner&&companions(owner).includes(t)&&has(owner,'minions','N3',2))mult+=.04;
    mult+=consume(t,'nextHealing');
    if(c.healSource==='spell'){mult+=effect(healer,'healing')/100+(has(healer,'support','N3',3)?.04:0)+G.pct(healer,'healing')/100;const extra=consume(healer,'nextSupport');mult+=extra;}
    c.amount*=mult;
  }
  function supportFollowup(p,t,isHeal){
    for(const b of buffs(p)){if(isHeal&&b.healShield){shield(t,p,.05);delete b.healShield;}if(b.afterSupport&&(!b.supportHealOnly||isHeal)){if(b.afterSupport==='melee+ranged')buff(t,'J-after',{outKind:['melee','ranged'],out:.06},6);else if(b.afterSupport==='melee+magic')buff(p,'J-after',{nextMelee:.15},6);else buff(t,'J-after',{nextDamage:.08},6);delete b.afterSupport;}}
  }
  function onHeal(c){if(!(c.actualHeal>0)||c.healSource!=='spell')return;const p=c.healer||c.caster||c.owner||player,t=c.recipient||c.actor;
    supportFollowup(p,t,true);
    support(p,t);
  }
  function event(name,c){
    if(!c||!c.actor||!G.read(c.actor)&&!['beforeHeal','onHeal','beforeHurt'].includes(name))return;
    let done=events.get(c);if(!done){done=new Set();events.set(c,done);}if(done.has(name))return;done.add(name);
    const p=c.actor;
    if((name==='beforeHit'||name==='beforeSkill')&&!damageEvents.has(c)){damageEvents.add(c);beforeDamage(c);}
    if(name==='directHit'){if(direct(c)&&c.actualDamage>0)st(p).hitThisAttack=true;onDirect(c);}
    if(name==='onCompanionStats'){
      c.maxHpMult*=1+effect(p,'petHp')/100;const d=c.stats||{};d.hit=N(d.hit)+effect(p,'petHit')+sum(c.companion,'hit');d.meleeHit=N(d.meleeHit)+effect(p,'petHit')+sum(c.companion,'hit');d.mr=N(d.mr)+sum(c.companion,'mr');
      if(has(p,'minions','N3',1))for(const k of ['resFire','resWater','resEarth','resWind'])d[k]=N(d[k])+5;
    }
    if(name==='onCast'&&c.success&&direct(c)){if(c.skill&&c.skill.type==='buff'&&!c.skill.summon)enhanceBuff(p,c.skillId);castFinished(p,c.skill,true,c.paidMp||0);}
    if(name==='beforeCast'){
      const sk=c.skill||{},k=sk.dmgType==='ranged'?'ranged':sk.dmgType==='phys'||sk.dmgType==='melee'?'melee':'magic';let cut=0;
      if(sk.type==='heal')cut=effect(p,'healCost')/100;
      else if(sk.type==='buff')cut=has(p,'support','N3',2)?.03:0;
      else cut=has(p,k,'N3',k==='magic'?2:1)?.03:0;
      for(const b of buffs(p)){if(b.requiresShield&&!shielded(p))continue;if(b.mpKinds&&b.mpKinds.includes(k))cut+=b.mpCut;}
      for(const b of buffs(p))if(b.nextMp&&(!b.nextMpKinds||b.nextMpKinds.includes(k))&&(!b.attackMpOnly||sk.type==='atk'))cut+=b.nextMp;
      c.mpCost*=Math.max(0,1-cut);
    }
    if(name==='beforeHurt'){
      if(c.main&&c.kind!=='magic'&&c.kind!=='dot')c.damage*=1-effect(p,'normalReduction')/100;
      const owner=W.AFK_RELIC_COMPANIONS&&W.AFK_RELIC_COMPANIONS.ownerOf(p);if(owner&&companions(owner).includes(p)){if(c.single===false||c.singleTarget===false)c.damage*=1-effect(owner,'petAreaReduction')/100;if(c.main&&c.kind!=='magic'&&has(owner,'minions','N3',3))c.damage*=.98;}
      for(const b of buffs(p))if(b.nextTaken&&b.from===c.attacker&&c.direct!==false&&c.kind!=='dot'){c.damage*=1-b.nextTaken;delete b.nextTaken;}
    }
    if(name==='afterHurt'&&live(p)&&has(p,'defense','K')&&hp(p)<maxhp(p)*.4&&cooldown(p,'Kdefense',30))shield(p,p,.1);
    if(name==='beforeHeal')beforeHeal(c);if(name==='onHeal')onHeal(c);
    if(name==='petHit'){
      if(c._module==='weapon'){let mult=1+effect(p,'petDamage')/100+G.pct(p,'companions')/100;const h=st(p).hunt;if(h&&h.until>now()&&h.target===c.target)mult+=.1;const pet=c.companion||c.pet;if(pet){for(const b of buffs(pet))if(!b.target||b.target===c.target)mult+=N(b.outAll);mult+=consume(pet,'nextDamage');}c.damage*=mult;}
      else if(c.actualDamage>0){st(p).petTarget=c.target;st(p).petAt=now();jEffect(p,'pet',c);}
    }
  }
  function killed(p,m){const g=G.read(p);if(!g)return;const s=st(p),mov=C.movement(g);if(mov.killSpeed)buff(p,'N2move',{move:mov.killSpeed},3);if(mov.core){s.counts.kills=N(s.counts.kills)+1;if(s.counts.kills>=3&&cooldown(p,'Kmovement',12)){s.counts.kills=0;buff(p,'Kmovement',{move:15},6);}}}
  function castFinished(p,sk,ok,paid){if(!ok||!sk)return;const k=sk.dmgType==='ranged'?'ranged':['phys','melee'].includes(sk.dmgType)?'melee':'magic';for(const b of buffs(p))if(b.nextMp&&(!b.nextMpKinds||b.nextMpKinds.includes(k))&&(!b.attackMpOnly||sk.type==='atk'))delete b.nextMp;if(sk.type==='buff'&&!sk.summon)support(p,p);if(paid>0&&sk.type==='atk'&&(!sk.dmgType||sk.dmgType==='magic')&&has(p,'magic','K')){const s=st(p);if(s.spellBoost)s.spellBoost=false;else{s.counts.spells=N(s.counts.spells)+1;if(s.counts.spells>=3){s.counts.spells=0;s.spellBoost=true;}}}}
  function beforeAttack(p){const s=st(p);if(s.hitThisAttack===false){s.rangedCount=0;s.rangedTarget=null;}s.hitThisAttack=false;}
  function tick(){for(const p of team().concat(companions(player))){let recalc=false;const s=st(p);for(const [k,b] of Object.entries(s.buffs))if(b.until<=now()){if(b.move||b.hit||b.mr)recalc=true;delete s.buffs[k];}if(recalc)R.recalc(p);}}
  function enhanceBuff(p,id){
    const g=G.read(p),dur=p.buffs&&p.buffs[id];if(!g||!dur)return;
    p.buffs[id]=dur*(1+effect(p,'buffDuration')/100);
    let extra=0;for(const b of buffs(p))if(!b.supportHealOnly&&b.nextSupport){extra=Math.max(extra,b.nextSupport);delete b.nextSupport;}const ratio=effect(p,'buffPower')/100+extra;if(!ratio){supportFollowup(p,p,false);return;}
    g.supportBuffs=g.supportBuffs||{};delete g.supportBuffs[id];
    const keys=['str','dex','con','int','wis','cha','ac','mr','meleeDmg','rangedDmg','magicDmg','meleeHit','rangedHit','magicHit','meleeCrit','rangedCrit','magicCrit','hpR','mpR','dr','er','resFire','resWater','resEarth','resWind','moveSpeedPct'];
    const health={hp:p.hp,mp:p.mp},left=p.buffs[id];p.buffs[id]=0;R.recalc(p);const base={...p.d,mhp:p.mhp,mmp:p.mmp};p.buffs[id]=left;R.recalc(p);const after={...p.d,mhp:p.mhp,mmp:p.mmp},delta={};
    for(const k of keys.concat(['mhp','mmp'])){const n=N(after[k])-N(base[k]);if(n&&(k==='ac'?n<0:n>0))delta[k]=n;}
    g.supportBuffs[id]={ratio,delta};R.recalc(p);p.hp=Math.min(health.hp,p.mhp);p.mp=Math.min(health.mp,p.mmp);supportFollowup(p,p,false);
  }
  W.LineageTalents={hitBonus:function(p,k,probe){const a=R.action();if(probe||a&&!['normal','auto','gm'].includes(a.origin))return 0;return consume(p,'nextHit',k);},event,passive,killed,castFinished,count,has,states:st,companions,support,shield,assist,buffs,beforeAttack,tick,reset:function(p){states.delete(p);for(const x of companions(p)){states.delete(x);}for(const x of team()){const b=R.state(x,'_shields');for(const k of Object.keys(b))if(k.startsWith('talent-'))delete b[k];}}};

})(window);

}catch(e){try{console.error("[pack] merged/talents.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ merged/activities.js */
(function(W){
  'use strict';
  const G=W.LineageGrowth,C=W.LineageGrowthCore,MAP='growth_mushroom',MOB='growth_mushroom_1000';
  const N=n=>Number(n)||0;
  let lease=0,leaseOwner=null,leaseDay=null,advancing=false,lastCheckpoint=0,seen=new WeakSet();
  // 玩家 11-11：經驗 1.7 萬 → 17 萬 → 85 萬（18:04）；能進次元裂縫的角色 170 萬（出生時依當下角色決定）
  const riftOK=()=>{try{const p=(typeof player!=='undefined'?player:null),R=W.__afkDimRift;return !!(p&&R&&typeof R.canOpen==='function'&&!R.canOpen(p));}catch(e){return false;}};
  DB.mobs[MOB]={...DB.mobs.nm_002};Object.defineProperty(DB.mobs[MOB],'exp',{enumerable:true,configurable:true,get:()=>riftOK()?1700000:850000,set:()=>{}});DB.maps[MAP]=[MOB];
  W.__afkNoOfflineMaps=(W.__afkNoOfflineMaps||[]).concat(MAP);
  if(typeof SANCTUARY_MAP_NAMES!=='undefined')SANCTUARY_MAP_NAMES[MAP]='限時蘑菇秘境';
  if(typeof SPECIAL_AREA_BG!=='undefined')SPECIAL_AREA_BG[MAP]='assets/area/1920x1080/新兵修練場.jpg';
  function key(){if(!player.enSeed)throw Error('角色識別資料未就緒，請先存檔');return 'lineage_mushroom_quota_'+String(player.enSeed);}
  function quota(){const g=G.read(player);if(!g)throw Error('成長資料異常');const disk=localStorage.getItem(key()),q=C.quota(disk?JSON.parse(disk):null,Date.now()),own=C.quota(g.mushroom,Date.now());q.used=Math.max(q.used,own.used);return q;}
  function remaining(){return Math.max(0,1800000-quota().used+(leaseOwner===player&&leaseDay===C.dayKey(Date.now())?lease:0));}
  // 11-11 15:58：當傭兵進過也算——隊伍裡每個傭兵（玩家自己的其他角色）都一起扣時間，今天用完的傭兵不能再進
  const mercs=()=>(player.allies||[]).filter(a=>a&&a.enSeed&&String(a.enSeed)!==String(player.enSeed));
  const mKey=a=>'lineage_mushroom_quota_'+String(a.enSeed);
  const mQuota=a=>{let d=null;try{d=JSON.parse(localStorage.getItem(mKey(a))||'null');}catch{}try{return C.quota(d,Date.now());}catch{return {day:C.dayKey(Date.now()),used:0};}};
  const mDone=()=>mercs().filter(a=>mQuota(a).used>=1800000);
  function chargeMercs(n){for(const a of mercs()){const q=mQuota(a);q.used=Math.min(1800000,q.used+n);try{localStorage.setItem(mKey(a),JSON.stringify(q));}catch{}}}
  function reserve(){
    if(leaseOwner!==player||leaseDay!==C.dayKey(Date.now())){lease=0;leaseOwner=player;leaseDay=C.dayKey(Date.now());}if(lease>0)return true;
    const q=quota();if(q.used>=1800000)return false;if(mDone().length)return false;const n=Math.min(1000,1800000-q.used);q.used+=n;
    const raw=JSON.stringify(q);localStorage.setItem(key(),raw);if(localStorage.getItem(key())!==raw)throw Error('副本時間無法保存');
    G.read(player).mushroom=q;lease=n;chargeMercs(n);return true;
  }
  function town(){state.antharas=0;state._afkDragon=null;setMapSelectors('town_talking');changeMap(true);}
  function enterMushroom(){if(player.dead)throw Error('請先復活');if(!remaining())throw Error('今天的 30 分鐘已用完');if(state.antharas||state.riftRun)throw Error('請先離開目前副本');
    {const d=mDone();if(d.length)throw Error('傭兵「'+d.map(a=>a.name||'?').join('、')+'」今天的蘑菇秘境時間已經用完（當主角或當傭兵進去過都算），請先讓他離隊');}
    const before={lease,leaseOwner,leaseDay};try{G.transaction('進入蘑菇秘境',()=>{if(!reserve())throw Error('今日時間已用完');enterOblivionMap(MAP);if(mapState.current!==MAP)throw Error('無法進入副本');});}catch(e){lease=before.lease;leaseOwner=before.leaseOwner;leaseDay=before.leaseDay;throw e;}
  }
  const bosses={antharas:'ant_antharas_s7',fafurion:'cr_fafurion_d7',valakas:'cr_valakas_d7',lindvior:'cr_lindvior_d7',hardin:'afk_hd_hardin',halpas:'afk_hp_halpas'};
  const names={antharas:'安塔瑞斯',fafurion:'法利昂',valakas:'巴拉卡斯',lindvior:'林德拜爾',hardin:'哈汀的時空',halpas:'闇龍的低語'};
  function special(id){
    const [type,mode,key]=id.split(':'),g=W.__afkGuardRing,z=W.__afkZodiac;
    if(type==='gr'&&g?.KN[key]&&['dream','rift'].includes(mode))return{map:g.mapOf(key),api:g,check:()=>g.canEnter(key,mode)||'',enter:()=>g.enter(key,mode),clears:()=>N(player.afkGuard?.clears?.[key]),matches:q=>q?.k===key&&q.mode===mode};
    const nz=W.__afkNewZones;
    if(type==='nz'&&nz?.SBY[key]&&['dream','rift'].includes(mode)){const x=nz.exped;return{map:nz.SBY[key].map,api:{growthCheckpoint:x.growthCheckpoint,growthRestore:x.growthRestore,run:x.run},check:()=>x.check(key,mode)||'',enter:()=>x.enter(key),clears:()=>x.clears(key),matches:q=>q?.id===key};}
    if(type==='zd'&&z?.H.some(h=>h.k===mode))return{map:z.MAP,api:z,check:()=>z.canEnter(player)||(!z.today().some(h=>h.k===mode)?'今天未開放這一宮':''),enter:()=>z.enter(mode),clears:()=>N(player.afkZodiac?.clears?.[mode]),matches:q=>q?.k===mode};
    return null;
  }
  function activityTransaction(label,fn){
    const native=[W.__afkGuardRing,W.__afkZodiac,W.__afkNewZones&&W.__afkNewZones.exped].filter(Boolean).map(api=>[api,api.growthCheckpoint()]);
    try{return G.transaction(label,fn);}catch(e){for(const [api,q] of native){try{api.growthRestore(q);}catch{api.growthRestore(null);}}throw e;}
  }
  function rows(){
    const base=Object.keys(bosses).map(id=>({id,name:names[id],points:true,kind:'dream',fee:'原生入場條件'})).concat((W.__afkRiftDg?W.__afkRiftDg.D:[]).filter(d=>!d.endless).flatMap(d=>(d.pick?d.pick.map(pk=>[':'+pk[0],'・'+pk[1]]):[['','']]).map(([ks,ns])=>({id:'rd:'+d.id+ks,name:d.n+ns,points:false,kind:d.noRift?'dream':'rift',fee:(d.fee.blood||0)+' 血龍鑽'+(d.fee.items||[]).map(x=>'、'+(DB.items[x[0]]||{}).n+' ×'+x[1]).join('')}))));   // 11-17 Ping：四龍、阿納金各形態也列入
    const g=W.__afkGuardRing,z=W.__afkZodiac;
    if(g)for(const kind of ['dream','rift'])for(const key of g.KEYS)base.push({id:'gr:'+kind+':'+key,name:'守護者之戒・'+g.DGK[key].map,points:false,kind,fee:'完成騎士劇情；每日 '+g.DG.daily[kind]+' 次，付一次費用打完今天剩下的次數'});
    const nz=W.__afkNewZones;   // 11-17（Ping）：單人副本也能付費代打；每個副本每天一次、入場費（夢域鏡 1,000 龍鑽／次元裂縫 500 血龍鑽）另付
    if(nz&&nz.exped)for(const kind of ['dream','rift'])for(const d of nz.SOLO)base.push({id:'nz:'+kind+':'+d.id,name:'單人副本・'+d.n+(d.pick?'（打'+d.pick[0][1]+'）':''),points:false,kind,fee:'每天一次；入場費 '+(kind==='rift'?'500 血龍鑽':'1,000 龍鑽')+'另付；要在'+((DB.towns[d.town]||{}).n||'村莊')+'出發（會自動移過去）'});
    if(z)for(const h of z.H)base.push({id:'zd:'+h.k,name:'黃道十二宮・'+h.n,points:false,kind:'dream',fee:'二轉後；每日開放三宮，選一宮挑戰一次'});
    return base;
  }
  function round(){const g=G.read(player);return g&&g.expedition;}
  function quote(ids){
    const allowed=new Set(rows().map(x=>x.id));ids=[...new Set(ids)].filter(id=>allowed.has(id));
    if(!ids.length)throw Error('請選擇副本');
    if(ids.filter(id=>id.startsWith('zd:')).length>1)throw Error('黃道十二宮每日三選一，一輪只能選擇一宮');
    const rift=ids.filter(id=>rows().some(x=>x.id===id&&x.kind==='rift')).length;
    if(rift&&rift!==ids.length)throw Error('一般夢域鏡與次元裂縫請分成兩輪，各付對應費用');
    return rift?{kind:'rift',currency:'blood',amount:1000,label:'1,000 血龍鑽'}:{kind:'dream',currency:'diamond',amount:10000,label:'10,000 龍鑽'};
  }
  function paidRound(r){
    if(!r||!Array.isArray(r.queue)||!r.queue.length)return false;
    // Legacy rounds already paid 10,000 diamonds, including mixed queues: honor that payment.
    if(!r.payment)return r.v===1&&r.paid===10000;
    try{const q=quote(r.queue);return r.paid===q.amount&&r.payment.amount===q.amount&&r.payment.currency===q.currency&&r.payment.kind===q.kind;}catch(e){return false;}
  }
  function why(id){
    if(player.dead)return '請先復活';
    const native=special(id);if(native)return native.check();
    if(!player.sherineDream||!player.sherineMad)return '需要開啟夢域鏡模式';
    if(bosses[id]&&W.__afkExpedition?.store(player).got[bosses[id]])return '✓ 今天已打完（遠征點數已拿）';
    if(id==='hardin')return W.__afkHardin.canEnter()||'';
    if(id==='halpas')return W.__afkHalpas.canEnter('halpas')||'';
    if(id.startsWith('rd:')){const [did,pk]=rdParts(id),d=W.__afkRiftDg.BYID[did];return d?W.__afkRiftDg.canEnter(d,pk)||'':'未知副本';}
    if(!bosses[id])return '未知副本';
    const used=id==='antharas'?antharasPartyUsedToday():W.__afkCorrupt.withCtx(id,()=>antharasPartyUsedToday());
    return used.length?'隊伍成員今天已通關此龍巢':'';
  }
  // 玩家 11-11：次元裂縫副本要在席琳神殿才進得去；上一項打完會回到別的村莊 → 下一項進不去、整輪卡在暫停。
  //   在村莊裡時先移到席琳神殿再進場。
  function rdParts(id){const s=String(id).slice(3),i=s.indexOf(':');return i<0?[s,undefined]:[s.slice(0,i),s.slice(i+1)];}
  function prep(id){{const m=/^nz:\w+:(\w+)$/.exec(String(id)),d=m&&W.__afkNewZones&&W.__afkNewZones.SBY[m[1]];if(d&&/^town_/.test(mapState.current||'')&&mapState.current!==d.town){try{setMapSelectors(d.town);changeMap(true);}catch(e){}}}const D=W.__afkRiftDg,leftRd=D&&mapState.current===D.MAP&&!D.run();if(String(id).startsWith('rd:')&&(leftRd||/^town_/.test(mapState.current||'')&&mapState.current!=='town_sherine')){try{setMapSelectors('town_sherine');changeMap(true);}catch(e){}}else if(leftRd){try{setMapSelectors('town_sherine');changeMap(true);}catch(e){}}}
  function enter(id){
    prep(id);const err=why(id);if(err)throw Error(err);const old=mapState.current,native=special(id),r=round();r.itemAt=Date.now();
    if(native){r.clearBefore=native.clears();native.enter();}
    else if(id==='antharas')antharasEnter();else if(id==='hardin')W.__afkHardin.enter();else if(id==='halpas')W.__afkHalpas.enter('halpas');else if(id.startsWith('rd:')){const [did,pk]=rdParts(id);W.__afkRiftDg.enter(did,pk);}else afkCorruptEnter(id);
    if(mapState.current===old)throw Error('未成功進入 '+(names[id]||id));
    r.map=mapState.current;r.maps=id==='antharas'?['antharas_nest_1','antharas_nest_2','antharas_nest_3','antharas_lair']:W.__afkCorrupt.areasOf[id]||[mapState.current];r.status='running';r.reason='';state.running=true;
    checkpoint();
  }
  function start(ids,choice){
    if(round()&&!['done','cancelled'].includes(round().status))throw Error('請繼續或結束已付款的這輪遠征');
    const allowed=new Set(rows().map(x=>x.id));ids=[...new Set(ids)].filter(id=>allowed.has(id));if(!ids.length)throw Error('請選擇副本');
    const payment=quote(ids);ids.sort((a,b)=>Number(!bosses[a])-Number(!bosses[b]));
    // 玩家 11-11：守護者之戒付一次錢，打滿當天的次數（用完的會自動跳過）
    ids=ids.flatMap(id=>{const m=/^gr:(dream|rift):/.exec(id),g=W.__afkGuardRing;return m&&g?Array(Math.max(1,N(g.DG.daily[m[1]]))).fill(id):[id];});
    if(!/^town_/.test(mapState.current||''))throw Error('請先回村再開始遠征');
    const here0=mapState.current;prep(ids[0]);const err=why(ids[0]);if(err){if(mapState.current!==here0){try{setMapSelectors(here0);changeMap(true);}catch(e){}}throw Error(err);}
    if((payment.currency==='blood'?G.blood():pandoraGetSharedDiamonds())<payment.amount)throw Error('餘額不足，需要 '+payment.label+'（副本門票另計）');
    return activityTransaction('啟動自動遠征',()=>{
      G.read(player).expedition={v:2,id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),queue:ids,index:0,status:'starting',paid:payment.amount,payment,choice:choice==='stop'?'stop':'ritual',completed:[],created:Date.now()};
      if(payment.currency==='blood')G.spendBlood(payment.amount);else{const pay=pandoraAdjustSharedDiamonds(-payment.amount);if(!pay||!pay.ok)throw Error('龍鑽扣款失敗');}enter(ids[0]);
    });
  }
  function checkpoint(){const r=round();if(!r||r.status!=='running')return;const id=r.queue[r.index],rd=id.startsWith('rd:')?W.__afkRiftDg.growthCheckpoint():null,native=special(id)?.api.growthCheckpoint();
    // Native load may return transient rift maps to town. Keep the actual battle with the paid checkpoint.
    if((rd||native)&&typeof normalizeFacingRefsForSave==='function')normalizeFacingRefsForSave();
    r.checkpoint={map:mapState.current,ticks:state.ticks,antharas:state.antharas,dragon:state._afkDragon,hardin:id==='hardin'?C.copy(W.__afkHardin.run()):null,halpas:id==='halpas'?C.copy(W.__afkHalpas.run()):null,rd,native:native||null,battlefield:rd||native?C.copy(mapState):null};}
  function pause(reason,failed=false){const r=round();if(r&&r.status==='running'){if(failed)r.checkpoint=null;else checkpoint();r.status='paused';r.reason=reason;state.running=false;saveGame();}}
  function resume(){const r=round();if(!paidRound(r)||r.status!=='paused')throw Error('沒有可繼續的已付款遠征');if(player.dead)throw Error('請先復活');
    const cp=r.checkpoint,id=r.queue[r.index],native=special(id);
    return activityTransaction('繼續已付款遠征',()=>{
      if(native&&native.clears()>r.clearBefore){r.status='running';finishJob();return;}
      if(native&&cp?.native&&cp.battlefield&&cp.map===native.map&&cp.battlefield.current===native.map&&native.matches(cp.native)){
        Object.keys(mapState).forEach(k=>{if(!(k in cp.battlefield))delete mapState[k];});Object.assign(mapState,C.copy(cp.battlefield));native.api.growthRestore(cp.native);
        state.antharas=cp.antharas;state._afkDragon=cp.dragon;r.status='running';r.reason='';state.running=true;syncMapSelectors();applyAreaBackground();renderMobs();return;
      }
      if(!native&&cp&&(mapState.current===cp.map||cp.rd&&cp.battlefield&&cp.map===W.__afkRiftDg.MAP&&cp.battlefield.current===cp.map&&cp.rd.id===rdParts(id)[0])){
        if(mapState.current!==cp.map){Object.keys(mapState).forEach(k=>{if(!(k in cp.battlefield))delete mapState[k];});Object.assign(mapState,C.copy(cp.battlefield));syncMapSelectors();applyAreaBackground();renderMobs();}
        state.antharas=cp.antharas;state._afkDragon=cp.dragon;
        if(cp.hardin)W.__afkHardin.growthRestore(cp.hardin);if(cp.halpas)W.__afkHalpas.growthRestore(cp.halpas);if(cp.rd)W.__afkRiftDg.growthRestore(cp.rd);
        r.status='running';r.reason='';state.running=true;
      }else if(!native&&!String(id).startsWith('rd:')&&(r.maps||[]).includes(mapState.current)&&(state.antharas=0,state._afkDragon=null,W.__afkCorrupt?.resumeHere?.())){
        // 11-28 Ping：人還在這條龍的巢穴裡（例如手機重新整理時剛好換到下一區、進度點還停在上一區），照所在地圖接著打，不要從入口重打
        r.status='running';r.reason='';state.running=true;checkpoint();
      }else{state.antharas=0;state._afkDragon=null;enter(id);}
    });
  }
  function cancel(){const r=round();if(r)G.transaction('結束本輪遠征',()=>{r.status='cancelled';r.reason='玩家結束本輪，不自動再扣款';});}
  // 玩家 11-12「遠征一直發呆不進場」：手機跟不上時（每 tick 的時間超過 100ms）遊戲會進入補跑，補跑中的存檔一律延到補跑結束才寫（saveGame 回 false），
  //   原本把這個當成「存檔失敗」→ 打完一項就暫停、或每 30 秒的進度點直接暫停。延後寫入不算失敗。
  function saved(){const ok=saveGame();if(ok===true)return true;return typeof catchupActive==='function'&&catchupActive()&&typeof _ffSavePending!=='undefined'&&_ffSavePending===true;}
  function finishJob(){const r=round();if(!r||r.status!=='running')return;r.completed.push(r.queue[r.index]);r.index++;r.checkpoint=null;
    if(r.index>=r.queue.length){r.status='done';r.reason='本輪完成';saveGame();return;}
    r.status='between';if(!saved()){r.status='paused';r.reason='通關紀錄尚未保存，已停止自動切換；請先保存再繼續';state.running=false;return;}scheduleNext(r.id);
  }
  // 守護者之戒今天的次數已經用完的那幾項：直接跳過
  function skipUsed(r){while(r.index<r.queue.length){const q=r.queue[r.index],n=special(q);if(!n||!/^gr:/.test(q))break;let w='';try{w=n.check();}catch(e){w='';}if(!/用完/.test(w))break;(r.skipped=r.skipped||[]).push(r.index);r.completed.push(q);r.index++;}if(r.index>=r.queue.length){r.status='done';r.reason='本輪完成';saveGame();return true;}return false;}
  function scheduleNext(id){setTimeout(()=>{const r=round();if(!r||r.id!==id||r.status!=='between')return;if(skipUsed(r))return;try{state.antharas=0;state._afkDragon=null;activityTransaction('進入遠征下一項',()=>enter(r.queue[r.index]));}catch(e){const current=round();current.status='paused';current.reason=e.message;saveGame();}},1800);}
  // 裂縫副本這一項打完了沒（四龍各自記；11-18 Ping）
  function rdCleared(id,q){if(!String(id).startsWith('rd:')||!W.__afkRiftDg)return false;const [did,pk]=rdParts(id),d=W.__afkRiftDg.BYID[did];return W.__afkRiftDg.store().clear[did+(d&&d.pickChain&&pk?pk:pk?'@'+pk:'')]>=(q.itemAt||q.created);}
  function checkRound(){const r=round();if(!r)return;if(r.status==='running'){
    if(rdCleared(r.queue[r.index],r)){finishJob();return;}   // 11-23 Ping：燃燼礦坑這種「撐滿時間」的副本是計時結算、不是打倒怪時結算 → 原本只在打倒怪時檢查，結算後回村就被當成「離開副本」暫停
    const native=special(r.queue[r.index]);if(native&&native.clears()>r.clearBefore){finishJob();return;}
    if(player.dead||player.hp<=0){pause('隊伍戰敗，復活後重新進場仍受每日次數限制',!!native);return;}
    if(!(r.maps||[r.map]).includes(mapState.current)){pause('已離開副本，繼續時重新進場',!!native);return;}
    if(native&&!native.api.run()){pause('試煉已結束或失敗，重新進場仍受每日次數限制',true);return;}
    if(r.queue[r.index]==='hardin'){const h=W.__afkHardin.run();if(h&&h.stage==='choice')W.__afkHardin.choose(r.choice);}
    if(r.checkpoint&&r.checkpoint.map!==mapState.current&&(r.maps||[]).includes(mapState.current)){checkpoint();lastCheckpoint=state.ticks;}   // 11-28：換到下一區就馬上記進度點
    if(state.ticks-lastCheckpoint>=300){checkpoint();if(!saved()){pause('存檔失敗，已暫停遠征');state.running=false;}lastCheckpoint=state.ticks;}
  }}
  function shortcut(before){
    if(advancing||!C.movement(G.read(player)).shortcut||Math.random()>=.05)return;
    const D=W.__afkRiftDg,r=D&&D.run();if(!r||mapState.current!==D.MAP||!D.growthCanShortcut(before))return;
    advancing=true;try{if(D.growthShortcut(before))logSys('發現捷徑，前往下一層');}finally{advancing=false;}
  }
  const oKill=W.killMob;W.killMob=function(i){const m=mapState.mobs[i],d=W.__afkRiftDg&&W.__afkRiftDg.run(),before=d?{id:d.id,si:d.si,wave:d.wave}:null;
    const r=oKill.apply(this,arguments);if(m&&m._dead&&!seen.has(m)){seen.add(m);W.LineageTalents.killed(player,m);const q=round();if(q&&q.status==='running'){
      const id=q.queue[q.index],boss=bosses[id];if(boss&&(m.mobId===boss||m.n===(DB.mobs[boss]||{}).n))finishJob();
      else if(rdCleared(id,q))finishJob();   // 11-18 Ping：四龍原本共用一個通關紀錄→打完第一條龍，後面三條一進場殺第一隻怪就被當成打完
      else {const native=special(id);if(native&&native.clears()>q.clearBefore)finishJob();}
    }if(before&&G.read(player))shortcut(before);}return r;
  };
  const oSpawn=W.spawnMob;W.spawnMob=function(i){if(mapState.current!==MAP)return oSpawn.apply(this,arguments);if(i>4||player.dead)return;
    if(mapState.mobs[i]&&!mapState.mobs[i]._dead&&mapState.mobs[i].curHp>0)return;
    const base=DB.mobs[MOB];mapState.mobs[i]={...base,mobId:MOB,curHp:base.hp,uid:uid(),_born:++_mobBornSeq,_bornMs:Date.now(),_magCd:{},justHit:false,st:newMobStatus()};
  };
  const oTick=W.tick;W.tick=function(){const inMushroom=mapState.current===MAP,t=state.ticks;
    if(inMushroom&&!player.dead&&state.running){try{if(!reserve()){town();logSys(mDone().length?'隊伍裡有傭兵今天的蘑菇秘境時間用完了，回到村莊。':'今日蘑菇秘境時間已用完。');return;}}catch(e){state.running=false;logSys(e.message);return;}}
    const r=oTick.apply(this,arguments);if(inMushroom&&state.ticks>t)lease=Math.max(0,lease-(state.ticks-t)*100);
    if(player.dead&&round()?.status==='running')checkRound();
    if(state.ticks>t&&state.ticks%10===0){checkRound();W.LineageTalents.tick();if(W.LineageGrowthUI)W.LineageGrowthUI.clock();}return r;
  };
  // 玩家 11-12「遠征一直發呆」：重新整理／手機把分頁收掉再打開／上線後自動更新，遠征都會變成「暫停、按繼續恢復」，玩家沒注意就一直停著。
  //   改成讀檔 4 秒後自動按一次「繼續」（跟手動按完全同一個流程，不會多扣錢）；繼續不了就把原因寫在本輪狀態上。
  function autoResume(id){setTimeout(()=>{try{const r=round();if(!r||r.id!==id||r.status!=='paused'||!/^已讀取已付款的遠征/.test(r.reason||''))return;if(player.dead)return;
    resume();logSys('<span class="text-violet-300">🧭 自動繼續已付款的遠征。</span>');}catch(e){const r=round();if(r&&r.id===id&&r.status==='paused')r.reason='自動繼續失敗：'+e.message+'（可以手動按繼續）';}},4000);}
  W.LineageActivities={MAP,MOB,quota,remaining,enterMushroom,rows,round,quote,paidRound,why,start,pause,resume,cancel,checkpoint,finishJob};
  // On reload, restore only through the explicit paid-round continuation button.
  const loaded=new WeakSet();const oUI=W.updateUI;W.updateUI=function(){if(player&&player.cls&&!loaded.has(player)){loaded.add(player);const r=round();if(r&&['running','between','starting'].includes(r.status)){r.status='paused';r.reason='已讀取已付款的遠征，按繼續恢復';autoResume(r.id);}}return oUI.apply(this,arguments);};
})(window);

}catch(e){try{console.error("[pack] merged/activities.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ merged/growth-views.js */
(function(W){
  'use strict';
  const C=W.LineageGrowthCore,T=W.LineageTalentCatalog;
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const marks={melee:['鋒刃','#cc8a73'],ranged:['鷹眼','#99ae7c'],magic:['星火','#9caad5'],defense:['壁壘','#c5b68c'],support:['共鳴','#c7af84'],minions:['靈契','#b29ac3'],movement:['逐風','#8fb9c0']};
  const paragonMarks={fortitude:['堅韌','#c5b68c'],mind:['心智','#9caad5'],valor:['武勇','#cc8a73'],ward:['抑咒','#9caad5']};
  function icon(k){return '<span class="growth-emblem growth-emblem--'+(marks[k]||paragonMarks[k]?k:'magic')+'" aria-hidden="true"></span>';}
  const positions={A:[[230,100],[177,126],[150,177],[177,228],[230,254]],B:[[470,100],[523,126],[550,177],[523,228],[470,254]],N1:[[230,309],[177,335],[150,386],[177,437],[230,463]],N2:[[470,309],[523,335],[550,386],[523,437],[470,463]],N3:[[350,420],[350,477],[350,534]],K:[[350,606]]};
  function graph(d){const nodes=[],edges=[];for(const [s,pts]of Object.entries(positions))pts.forEach(([x,y],i)=>{const id=d+'.'+s+'.'+(i+1);nodes.push({id,s,i:i+1,x,y,cost:C.sections[s][1]});if(i)edges.push([d+'.'+s+'.'+i,id]);});
    edges.push(['origin',d+'.A.1'],['origin',d+'.B.1'],[d+'.A.5',d+'.N1.1'],[d+'.B.5',d+'.N2.1'],[d+'.N1.5',d+'.N3.1'],[d+'.N2.5',d+'.N3.1'],[d+'.N3.3',d+'.K.1']);return {nodes,edges};}
  function state(g,draft,id,rb){const [,s]=id.split('.'),cost=C.sections[s][1];return draft.nodes.includes(id)?'lit':g.unlocked&&C.canAdd(draft,id)&&C.spent(draft)+cost<=C.earned(g,rb)?'available':'locked';}
  function description(id){const [d,s,n]=id.split('.');return C.nodeDescription(id)||(s==='N3'?T.branches[d][s][Number(n)-1]:T.branches[d][s]);}
  function reason(g,draft,id,rb){if(draft.nodes.includes(id))return '已點亮';if(!g.unlocked)return '一轉 Lv100 解鎖';if(!C.canAdd(draft,id))return '需先完成前置節點；每個方向完成 K 後，才能選下一方向（最多三系）。';if(C.spent(draft)+C.sections[id.split('.')[1]][1]>C.earned(g,rb))return '可用天賦點數不足';return '可點亮 · 點擊圓點配置';}
  function inspect(g,draft,id,rb){const [d,s,n]=id.split('.'),status=state(g,draft,id,rb);return '<span class="growth-eyebrow">'+C.directions[d]+' · '+(s==='K'?'核心':s+' · '+n)+'</span><div class="growth-insignia" style="--branch:'+marks[d][1]+'">'+icon(d)+'</div><h3>'+marks[d][0]+' · '+(s==='K'?'核心 K':s+' 節點 '+n+(C.enhanced(id)?' · 增強':''))+'</h3><p class="growth-effect">'+esc(description(id))+'</p><div class="growth-detail-cost"><span>點亮消耗</span><b>'+C.sections[s][1]+' 點</b></div><p class="growth-state '+status+'">'+esc(reason(g,draft,id,rb))+'</p><div class="growth-inspect-rule">A／B 第五顆增強<br>N1／N2 第一顆增強<br>A → N1 · B → N2<br>四組全滿 → N3 → K<br>每系 44 點 · 三系加 J 共 135 點</div>';}
  function talent(g,draft,dir,selected,rb){const earned=C.earned(g,rb),used=C.spent(draft),cores=draft.order.filter(d=>C.complete(draft,d,'K')).length,geo=graph(dir),points=new Map(geo.nodes.map(n=>[n.id,n]));points.set('origin',{x:350,y:55});
    const colors=marks[dir],sel=selected&&selected.startsWith(dir+'.')?selected:dir+'.A.1';
    let h='<div class="growth-heading"><div><span class="growth-eyebrow">TALENT CONSTELLATION</span><h3>天賦星圖</h3></div><div class="growth-balance"><b>'+Math.max(0,earned-used)+'</b><span>可用天賦點<small>已配置 '+used+' / '+earned+'</small></span></div><div class="growth-core-count"><b>'+cores+'<em> / 3</em></b><span>核心已點亮</span></div></div>';
    h+='<div class="growth-talent-layout growth-dir--'+dir+'" style="--branch:'+colors[1]+'"><aside class="growth-paths"><p class="growth-eyebrow">選擇成長方向</p>'+Object.entries(C.directions).map(([d,label])=>'<button type="button" class="growth-path '+(d===dir?'selected':'')+' '+(C.complete(draft,d,'K')?'complete':'')+'" data-growth="direction:'+d+'" aria-pressed="'+(d===dir)+'" style="--path-color:'+marks[d][1]+'"><i>'+icon(d)+'</i><span>'+label+'<small>'+marks[d][0]+'</small></span><b>'+(draft.order.includes(d)?String(draft.order.indexOf(d)+1).padStart(2,'0'):'·')+'</b></button>').join('')+'<p class="growth-path-note">點亮一系核心後<br>再從其餘方向擇一</p></aside>';
    h+='<div class="growth-star-panel"><div class="growth-star-caption"><span>'+C.directions[dir]+' · '+colors[0]+'</span><small>○ 未解鎖　◉ 可點亮　● 已點亮</small></div><div class="growth-tree-scroll" tabindex="0" aria-label="天賦星圖，可左右捲動"><div class="growth-tree"><svg class="growth-wires" viewBox="0 0 700 670" aria-hidden="true"><defs><radialGradient id="growth-halo"><stop stop-color="'+colors[1]+'" stop-opacity=".09"/><stop offset="1" stop-color="'+colors[1]+'" stop-opacity="0"/></radialGradient></defs><circle cx="350" cy="318" r="300" fill="url(#growth-halo)"/><g class="growth-etch"><circle cx="350" cy="318" r="291"/><circle cx="350" cy="318" r="282"/><path d="M350 18v600M50 318h600M138 106l424 424M138 530l424-424"/><circle cx="350" cy="318" r="92"/></g>';
    for(const [a,b]of geo.edges){const p=points.get(a),q=points.get(b),status=state(g,draft,b,rb),lit=(a==='origin'||draft.nodes.includes(a))&&draft.nodes.includes(b);h+='<path class="growth-wire '+(lit?'lit':status==='available'?'available':'')+'" d="M'+p.x+' '+p.y+' L'+q.x+' '+q.y+'"/>';}
    h+='</svg><div class="growth-origin">'+icon(dir)+'</div>';
    for(const [s,x,y]of [['A',205,177],['B',495,177],['N1',205,386],['N2',495,386]])h+='<div class="growth-cluster-label" style="left:'+x/7+'%;top:'+y/6.7+'%"><b>'+s+'</b><span>'+C.sections[s][1]+' 點／顆</span></div>';
    h+='<div class="growth-merge-label">N3 <span>3 點／顆</span></div>';
    for(const n of geo.nodes){const status=state(g,draft,n.id,rb);h+='<button type="button" data-growth="node:'+n.id+'" data-node="'+n.id+'" aria-disabled="'+(status!=='available')+'" aria-label="'+esc(C.directions[dir]+' '+n.s+' '+n.i+'，'+n.cost+' 點，'+reason(g,draft,n.id,rb)+'。'+description(n.id))+'" title="'+esc(description(n.id))+'" class="growth-node '+status+' '+(n.s==='K'?'keystone':n.s==='N3'||C.enhanced(n.id)?'notable':'')+' '+(sel===n.id?'inspected':'')+'" style="left:'+n.x/7+'%;top:'+n.y/6.7+'%">'+('<i class="growth-node-emblem">'+icon(dir)+'</i><span class="growth-node-rank">'+(n.s==='K'?'K':n.i)+'</span>')+'</button>';}
    h+='<span class="growth-core-label">'+colors[0]+'核心 · 5 點</span></div></div><p class="growth-tree-hint">游標移至圓點查看效果；點擊可用節點點亮。小視窗可橫向捲動星圖。</p></div>';
    h+='<aside class="growth-inspector" aria-label="節點說明">'+inspect(g,draft,sel,rb)+'</aside></div>';
    const j=T.j[draft.order.slice().sort().join('+')],canJ=g.unlocked&&!draft.j&&cores===3&&used+3<=earned;
    h+='<div class="growth-ultimate '+(draft.j?'lit':'')+'"><div class="growth-core-slots">'+[0,1,2].map(i=>{const d=draft.order[i];return '<i class="'+(d&&C.complete(draft,d,'K')?'lit':'')+'">'+(d?icon(d):'<span>'+(i+1)+'</span>')+'</i>';}).join('')+'</div><div><span class="growth-eyebrow">三系共鳴 · 終極 J</span><h3>'+esc(j?j.name:'三顆核心，交織命運')+'</h3><p>'+esc(j?j.description:'完成三個不同方向的核心，解鎖對應的三系混合效果。')+'</p></div><button type="button" data-growth="j" class="growth-j '+(draft.j?'lit':'')+'" '+(!canJ?'disabled':'')+' aria-label="'+(draft.j?'J 已點亮':'點亮 J，消耗 3 點')+'">J<small>'+(draft.j?'已點亮':'3 點')+'</small></button></div>';
    h+='<div class="growth-bottom"><p class="growth-note">一轉 Lv100 開放。Lv101–200 每級 1 點，一轉加 15、二轉加 20。<br>點下去就立刻生效並鎖定，不能拿掉。要重新配點請按「洗點」：花 50,000 血龍鑽，目前的點數全部退還。</p><div class="growth-actions"><button type="button" class="growth-primary" data-growth="wash:talent" '+(!g.unlocked?'disabled':'')+'>洗點（50,000 血龍鑽）</button></div></div>';
    if(draft.order.includes('minions'))h+='<p class="growth-note">馭靈強化既有召喚物與寵物，不會新增召喚資格；協律效果需有效施放治療或增益。</p>';
    return h;
  }
  // 玩家 11-11：每一項寫清楚加在哪裡
  const PDESC={bloodline:()=>{try{return W.LineageBloodline?W.LineageBloodline.desc(W.player||(typeof player!=='undefined'?player:null)):'開啟你這個職業的血脈。';}catch(e){return '開啟你這個職業的血脈。';}},
    starInherit:'要先開命脈。投入 1 點＝0 階、2 點＝1 階、3 點＝2 階、4 點＝3 階。0 階：密奧卡的光環效果 ×1.2；1 階：裝著的太陽神凱布利（日輪聖甲蟲 Lv100 在說話之島莉娜那裡換）變成「太陽神拉」，一般攻擊命中時 5% 降下火系魔法；2 階：流派技能傷害 +15%、冷卻 −1 秒（大絕、龍魔法除外）；3 階：得到神聖衣的變身效果，全部變身卡點亮。',
    abnDur:'你讓怪物陷入的異常狀態（暈眩、凍結、緩速等）持續時間變長。',abnRes:'你中異常狀態時，多一次這個機率可以抵抗掉。',dmgAll:'你造成的傷害提高。',finalDmg2:'最後再乘一次的傷害加成，跟最終傷害分開相乘。',
    minDef:'寵物、召喚物、城堡守衛受到的傷害降低。',minDmg:'寵物、召喚物、城堡守衛造成的傷害提高。',minChase:'寵物、召喚物、城堡守衛攻擊後，有這個機率再打一下同樣的傷害。',minRecast:'寵物、召喚物施放技能時，有這個機率再施放一次。',minFinalDef:'寵物、召喚物、城堡守衛最後再乘一次的減傷。',
    dmgTaken:'你受到的傷害降低。',antiCrit:'敵人對你的爆擊率降低這麼多百分點。',heavyDef:'敵人對你重擊時，多出來的那部分傷害降低。',critDef:'敵人對你爆擊時的傷害降低。',finalDef2:'最後再乘一次的減傷，跟最終減傷分開相乘。',
    minHeavyDef:'敵人對寵物、召喚物、城堡守衛重擊時，多出來的那部分傷害降低。',minCritDef:'敵人對寵物、召喚物、城堡守衛爆擊時的傷害降低。',minAntiCrit:'敵人對寵物、召喚物、城堡守衛的爆擊率降低這麼多百分點。',cdr3:'技能冷卻縮短；三項施法冷卻合計最多 15%。',pexp:'得到的巔峰經驗增加。',
movement:'移動速度提高這個百分比。',trueDamage:'每次一般攻擊命中，追加一擊真實傷害：（武器最大傷害＋主屬性換算的傷害＋對應的傷害加成）× 這個百分比。',trueDefense:'受到的傷害在最後再減少這個百分比。',hp:'最大 HP 提高這個百分比。',mp:'最大 MP 提高這個百分比。',physical:'近距離與遠距離的直接傷害提高。',magic:'魔法的直接傷害提高。',companions:'寵物、召喚物與夥伴的攻擊傷害提高。',healing:'你施放的治療法術，恢復量提高。',curse:'次元裂縫裡，火、水、風、地四屬性抗性被侵蝕後的最低保留值提高（每點 +0.5）。',spread:'你對主目標造成的傷害，其他敵人各受到這個百分比的傷害（擴散出去的不會再擴散）。',debuff:'目標身上有任何負面狀態時，造成的傷害提高這個百分比。',dot:'目標正在流血或中毒時，造成的傷害提高這個百分比。',weak:'你的攻擊屬性剋制目標，或目標身上有降屬性抗性的效果時，造成的傷害提高這個百分比。',boss:'對頭目造成的傷害提高這個百分比。',bossDef:'受到頭目的傷害減少這個百分比。',stats:'力量、敏捷、智力、精神、體質、魅力各增加這個點數。',cdr1:'技能的施法冷卻縮短這個百分比（大絕不算；跟 Ⅱ 合計最多 10%）。',lbUp:'限界解放的效果再提高這個百分比。',chase:'一般攻擊後，有這個機率再打一次（追擊出來的那一下不會再追擊）。',critDmg:'近距離、遠距離、法術的爆擊傷害都提高這個百分點。',cdr2:'技能的施法冷卻再縮短這個百分比（大絕不算）。',finalDef:'受到的傷害在所有減傷算完之後，再減少這個百分比。',finalDmg:'造成的傷害在所有加成算完之後，再提高這個百分比。',leech:'造成傷害的這個百分比轉為自己的 HP。'};
  // 限界解放（afk-limitbreak，Ping 11-13）：巔峰頁上方顯示目前效果
  function lbHtml(){try{const L=W.__afkLimitBreak,d=L&&L.describe();if(!d)return'';return'<div class="growth-lb growth-lb--'+(player&&player.cls||'')+'"><span class="growth-eyebrow">LIMIT BREAK</span><b>限界解放・'+d.cls+'</b><small>'+d.rule+'</small><em>'+(d.active?'目前：'+d.now:'二轉後生效')+'</em></div>';}catch(e){return'';}}
  // 11-20 Ping：巔峰點數「每次加」1／10／100／全部（全部＝把可用點數一次加到該項上限）
  function pgStepHtml(){const cur=W.__afkPgStep||1,k=cur>=1e9?'all':String(cur);return'<div class="growth-pgstep"><span>每按一次 ＋ 加</span>'+[['1','1 點'],['10','10 點'],['100','100 點'],['all','加滿']].map(x=>'<button type="button" data-growth="pgstep:'+x[0]+'" class="'+(x[0]===k?'is-on':'')+'">'+x[1]+'</button>').join('')+'</div>';}
  function paragon(g,pg,rb,e100){const spent=Object.values(pg).reduce((a,b)=>a+b,0),cost=C.xpCost(rb,e100,g.paragon.level+1),mult=C.levelMult?C.levelMult(g.paragon.level+1):1,icons={movement:'movement',trueDamage:'melee',trueDefense:'defense',hp:'fortitude',mp:'mind',physical:'valor',magic:'magic',companions:'minions',healing:'support',curse:'ward',spread:'valor',debuff:'ward',dot:'ward',weak:'magic',boss:'melee',bossDef:'defense',stats:'fortitude',cdr1:'mind',lbUp:'valor',chase:'melee',critDmg:'melee',cdr2:'mind',finalDef:'defense',finalDmg:'valor',leech:'minions',bloodline:'fortitude',starInherit:'magic',abnDur:'ward',abnRes:'ward',dmgAll:'valor',finalDmg2:'valor',minDef:'minions',minDmg:'minions',minChase:'minions',minRecast:'minions',minFinalDef:'minions',dmgTaken:'defense',antiCrit:'defense',heavyDef:'defense',critDef:'defense',finalDef2:'defense',minHeavyDef:'minions',minCritDef:'minions',minAntiCrit:'minions',cdr3:'mind',pexp:'fortitude'};
    let h='<div class="growth-heading"><div><span class="growth-eyebrow">PARAGON ASCENSION</span><h3>巔峰之路</h3></div><div class="growth-balance"><b>'+Math.max(0,g.paragon.level-spent)+'</b><span>可用巔峰點<small>已配置 '+spent+' / '+g.paragon.level+'</small></span></div></div><div class="growth-paragon-rank"><div class="growth-rank-seal"><span>P</span><b>'+g.paragon.level+'</b></div><div><span class="growth-eyebrow">巔峰等級上限 '+(C.PMAX||1000).toLocaleString()+'</span><h3>'+ (g.paragon.level===(C.PMAX||1000)?'已達巔峰等級上限':'向更高的境界邁進')+'</h3><div class="growth-xp"><i style="width:'+Math.min(100,g.paragon.xp/cost*100)+'%"></i></div><small>'+Math.floor(g.paragon.xp).toLocaleString()+' / '+cost.toLocaleString()+' 經驗 · '+Number(((rb>=2?3:2)*mult).toFixed(3))+' × E100</small></div></div>'+lbHtml()+pgStepHtml()+'<div class="growth-paragon-grid">';
    let sec=0;const seen=new Set([0]),NEED=k=>C.need?C.need(k):(C.paragon[k].need||0);for(const [k,d]of Object.entries(C.paragon)){if(d.tester&&!(C.tester&&C.tester()))continue;const nd=NEED(k),gk=d.grp||nd;if(gk!==sec&&!(C.tester&&C.tester()&&seen.has(gk))){sec=gk;seen.add(gk);h+='<h4 class="growth-para-sec">'+(d.grp?d.grp:'巔峰 '+nd.toLocaleString()+' 等開放')+(nd&&g.paragon.level<nd?'<small>（目前 P'+g.paragon.level+'）</small>':'')+'</h4>';}const locked=!!(nd&&g.paragon.level<nd),sign=(k==='trueDefense'||d.neg)?'−':'+',unit=k==='curse'?' 四抗保底':(d.unit||'%');const n=pg[k]||0,value=Math.min(d.cap,n*d.step),cap=isFinite(d.cap)?Math.ceil(d.cap/d.step):(C.PMAX||1000),color=(marks[icons[k]]||paragonMarks[icons[k]]||['','#c5b68c'])[1];h+='<article class="growth-stat'+(locked?' is-locked':'')+'" data-paragon="'+k+'" style="--branch:'+color+'"><div class="growth-stat-title"><i><span class="growth-emblem growth-para growth-para--'+k+'" aria-hidden="true"></span></i><div><h3>'+d.name+'</h3><span class="growth-stat-value">'+(d.once?(n>=d.once?'已開啟':'未開啟（'+n+'／'+d.once+' 點）'):sign+Number(value.toFixed(2))+unit)+'</span></div></div><p class="growth-stat-desc">'+(typeof PDESC[k]==='function'?PDESC[k]():(PDESC[k]||(()=>{const x=W.__afkPgDesc&&W.__afkPgDesc[k];return typeof x==='function'?x():(x||'');})()))+'</p><p>'+(d.once?'花 '+d.once+' 點開啟':'每點 '+d.step+unit+' · '+(isFinite(d.cap)?'上限 '+d.cap+unit:'無單項上限'))+(d.reqKey?' · 要先開'+C.paragon[d.reqKey].name:'')+(locked?' · 巔峰 '+nd.toLocaleString()+' 等開放':'')+'</p><div class="growth-stat-meter"><i style="width:'+Math.min(100,n/cap*100)+'%"></i></div><div class="growth-stat-controls"><span>投入點數</span><button type="button" hidden data-growth="pg-:'+k+'" aria-label="減少'+d.name+' 1 點" '+(n<=(Number(g.paragon.points[k])||0)?'disabled':'')+'>−</button><b>'+n+'</b><button type="button" data-growth="pg+:'+k+'" aria-label="增加'+d.name+' 1 點" '+(!g.unlocked||locked||spent>=g.paragon.level||n>=cap||(d.reqKey&&(pg[d.reqKey]||0)<d.reqPts)?'disabled':'')+'>＋</button></div></article>';}
    return h+'</div><div class="growth-bottom"><p class="growth-note">與一般等級分開。一轉 Lv100 起累積，二轉低於 Lv100 暫停。按住 ＋ 可以連續加點。<br>點下去就立刻生效並鎖定，不能拿掉。要重新配點請按「洗點」：每 1000 等 5 萬血龍鑽（巔峰等級 ÷ 1000，無條件進位），目前的點數全部退還。</p><div class="growth-actions"><button type="button" class="growth-primary" data-growth="wash:paragon" '+(!g.unlocked?'disabled':'')+'>洗點（'+(50000*Math.max(1,Math.ceil((g.paragon.level||0)/1000))).toLocaleString()+' 血龍鑽）</button></div></div>';
  }
  function updateParagon(root,g,pg){
    const text=(el,value)=>{value=String(value);if(el.textContent!==value)el.textContent=value;};
    const spent=Object.values(pg).reduce((a,b)=>a+b,0),balance=root.querySelector('.growth-balance');
    text(balance.querySelector('b'),Math.max(0,g.paragon.level-spent));text(balance.querySelector('small'),'已配置 '+spent+' / '+g.paragon.level);
    for(const el of root.querySelectorAll('[data-paragon]')){const k=el.dataset.paragon,d=C.paragon[k],n=pg[k]||0,cap=Math.min(C.PMAX||1000,Math.ceil(d.cap/d.step));
      text(el.querySelector('.growth-stat-value'),d.once?(n>=d.once?'已開啟':'未開啟（'+n+'／'+d.once+' 點）'):((k==='trueDefense'||d.neg)?'−':'+')+Number(Math.min(d.cap,n*d.step).toFixed(2))+(k==='curse'?' 四抗保底':(d.unit||'%')));
      el.querySelector('.growth-stat-meter i').style.width=Math.min(100,n/cap*100)+'%';text(el.querySelector('.growth-stat-controls b'),n);
      el.querySelector('[data-growth^="pg-:"]').disabled=n<=(Number(g.paragon.points[k])||0);el.querySelector('[data-growth^="pg+:"]').disabled=!g.unlocked||!!((C.need?C.need(k):d.need||0)>g.paragon.level)||spent>=g.paragon.level||n>=cap||!!(d.reqKey&&(pg[d.reqKey]||0)<d.reqPts);
    }
  }
  // 極意、匣之共用的星圖（Ping 11-13 16:06：要跟天賦一樣是一圈）
  // o={cmd:'ext:t2|',dirs:[{k,name,sub,color,icon,bg}],dir,order,costs:{A,B,N1,N2,N3,K},state(id),desc(id),inspect(id),selected,caption,coreLabel,note}
  function constellation(o){const D=o.dirs.find(x=>x.k===o.dir)||o.dirs[0],dir=D.k,geo=graph(dir),points=new Map(geo.nodes.map(n=>[n.id,n]));points.set('origin',{x:350,y:55});
    const em=u=>'<span class="growth-emblem" style="background-image:url('+u+')" aria-hidden="true"></span>',sel=o.selected&&o.selected.startsWith(dir+'.')?o.selected:dir+'.A.1',lit=id=>o.state(id)==='lit';
    let h='<div class="growth-talent-layout growth-xtree" style="--branch:'+D.color+'"><aside class="growth-paths"><p class="growth-eyebrow">選擇方向</p>'+o.dirs.map(x=>'<button type="button" class="growth-path '+(x.k===dir?'selected':'')+' '+(lit(x.k+'.K.1')?'complete':'')+'" data-growth="'+o.cmd+'dir|'+x.k+'" aria-pressed="'+(x.k===dir)+'" style="--path-color:'+x.color+'"><i>'+em(x.icon)+'</i><span>'+esc(x.name)+'<small>'+esc(x.sub)+'</small></span><b>'+(o.order.includes(x.k)?String(o.order.indexOf(x.k)+1).padStart(2,'0'):'·')+'</b></button>').join('')+'<p class="growth-path-note">點亮一系核心後<br>再從其餘方向擇一（最多三系）</p></aside>';
    h+='<div class="growth-star-panel"><div class="growth-star-caption"><span>'+esc(D.name+' · '+D.sub)+'</span><small>○ 未解鎖　◉ 可點亮　● 已點亮</small></div><div class="growth-tree-scroll" tabindex="0"><div class="growth-tree" style="background-image:url('+D.bg+') !important"><svg class="growth-wires" viewBox="0 0 700 670" aria-hidden="true"><defs><radialGradient id="growth-halo-x"><stop stop-color="'+D.color+'" stop-opacity=".09"/><stop offset="1" stop-color="'+D.color+'" stop-opacity="0"/></radialGradient></defs><circle cx="350" cy="318" r="300" fill="url(#growth-halo-x)"/><g class="growth-etch"><circle cx="350" cy="318" r="291"/><circle cx="350" cy="318" r="282"/><path d="M350 18v600M50 318h600M138 106l424 424M138 530l424-424"/><circle cx="350" cy="318" r="92"/></g>';
    for(const [a,b]of geo.edges){const p=points.get(a),q=points.get(b),st=o.state(b),on=(a==='origin'||lit(a))&&lit(b);h+='<path class="growth-wire '+(on?'lit':st==='available'?'available':'')+'" d="M'+p.x+' '+p.y+' L'+q.x+' '+q.y+'"/>';}
    h+='</svg><div class="growth-origin">'+em(D.icon)+'</div>';
    for(const [s,x,y]of [['A',205,177],['B',495,177],['N1',205,386],['N2',495,386]])h+='<div class="growth-cluster-label" style="left:'+x/7+'%;top:'+y/6.7+'%"><b>'+s+'</b><span>'+o.costs[s]+' 點／顆</span></div>';
    h+='<div class="growth-merge-label">N3 <span>'+o.costs.N3+' 點／顆</span></div>';
    for(const n of geo.nodes){const st=o.state(n.id),d=o.desc(n.id);h+='<button type="button" data-growth="'+o.cmd+'node|'+n.id+'" data-xnode="'+n.id+'" aria-disabled="'+(st!=='available')+'" aria-label="'+esc(D.name+' '+n.s+' '+n.i+'，'+o.costs[n.s]+' 點。'+d)+'" title="'+esc(d)+'" class="growth-node '+st+' '+(n.s==='K'?'keystone':n.s==='N3'||(n.s==='A'||n.s==='B')&&n.i===5?'notable':'')+' '+(sel===n.id?'inspected':'')+'" style="left:'+n.x/7+'%;top:'+n.y/6.7+'%"><i class="growth-node-emblem">'+em(D.icon)+'</i><span class="growth-node-rank">'+(n.s==='K'?'K':n.i)+'</span></button>';}
    h+='<span class="growth-core-label">'+esc(o.coreLabel(dir))+'</span></div></div><p class="growth-tree-hint">游標移至圓點查看效果；點擊可用節點點亮。小視窗可橫向捲動星圖。</p></div>';
    h+='<aside class="growth-inspector" aria-label="節點說明">'+o.inspect(sel)+'</aside></div>';
    return h;}
  W.LineageGrowthViews={talent,paragon,inspect,graph,state,updateParagon,constellation};
})(window);

}catch(e){try{console.error("[pack] merged/growth-views.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ merged/growth-ui.js */
(function(W){
  'use strict';const N0=n=>Number(n)||0;
  // 11-12：遠征目的地小圖（GPT 新圖；次元裂縫副本、黃道十二宮沿用已畫好的圖）
  const expThumb=id=>{const nzm=/^nz:\w+:(\w+)$/.exec(id),nzd=nzm&&window.__afkNewZones&&window.__afkNewZones.SBY[nzm[1]];if(nzd)return '<i class="growth-thumb" style="background-image:url(\''+encodeURI(nzd.bg||'')+'\')" aria-hidden="true"></i>';const m=/^gr:\w+:(\w+)$/.exec(id),z=/^zd:(\w+)$/.exec(id),r=/^rd:(\w+)/.exec(id),u=m?'assets/ui/growth-v5/exp/gr_'+m[1]+'.webp':z?'assets/icons/zodiac/zd_card_'+z[1]+'.webp':r?(r[1]==='doom'?'assets/ui/growth-v5/exp/doom.webp':r[1]==='dragons'?'assets/area/1920x1080/'+({'安塔瑞斯':'侵蝕的安塔瑞斯','法利昂':'破滅的法利昂','林德拜爾':'災厄的林德拜爾','巴拉卡斯':'深淵的巴拉卡斯'}[String(id).split(':')[2]]||'侵蝕的安塔瑞斯')+'巢穴深處.jpg':r[1]==='anakin'?'assets/area/1920x1080/rift_anakin.jpg':'assets/ui/growth-v5/exp/rd_'+r[1]+'.webp'):'assets/ui/growth-v5/exp/'+id+'.webp';return '<i class="growth-thumb'+(z?' growth-thumb--card':'')+'" style="background-image:url(\''+encodeURI(u)+'\')" aria-hidden="true"></i>'};
  const G=W.LineageGrowth,C=W.LineageGrowthCore,T=W.LineageTalentCatalog,A=W.LineageActivities,V=W.LineageGrowthViews;
  let panel=null,tab='talent',draft=null,pg=null,direction='melee',selected='melee.A.1',jobGroup='dream',inspected=null;
  // 11-17 Ping：遠征清單改分頁（王與秘境／裂縫副本／單人副本／黃道十二宮／守護者之戒），不用一直往下滑；切分頁只切顯示，勾選不會掉
  const JOB_CAT_N={boss:'王與秘境',rd:'裂縫副本',nz:'單人副本',zd:'黃道十二宮',gr:'守護者之戒'};
  const jobCat=id=>{const m=/^(rd|nz|zd|gr):/.exec(String(id));return m?m[1]:'boss';};
  W.__growthCat=function(btn,group,cat){try{(W.__growthCatSel=W.__growthCatSel||{})[group]=cat;const box=btn.parentNode;box.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));const q=box.nextElementSibling;if(q)q.dataset.cat=cat;}catch(e){}};
  const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const button=(label,action,disabled)=>'<button type="button" data-growth="'+esc(action)+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
  function error(e){const el=panel&&panel.querySelector('[role="status"]');if(el)el.textContent=e.message||e;}
  function open(kind){if(!player||!player.cls)return;tab=kind||'talent';const g=G.read(player);if(!g){alert('成長資料格式異常，請先匯出備份再進行存檔檢查。');return;}
    draft=C.copy(g.talent);pg=C.copy(g.paragon.points);if(!panel){panel=document.createElement('div');panel.id='growth-overlay';panel.innerHTML='<section role="dialog" aria-modal="true" aria-labelledby="growth-title"><header><div class="growth-title-mark" aria-hidden="true">◇</div><h2 id="growth-title">天賦・巔峰・遠征<small>CHARACTER GROWTH</small></h2>'+button('關閉','close')+'</header><nav></nav><div class="growth-body"></div><footer><div role="status" aria-live="polite"></div></footer></section>';panel.addEventListener('click',click);(()=>{let t0=null,t1=null;const stop=()=>{clearTimeout(t0);clearInterval(t1);t0=t1=null;};panel.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-growth^="pg+:"],[data-growth^="pg-:"]');if(!b)return;stop();t0=setTimeout(()=>{let n=0;t1=setInterval(()=>{n++;for(let i=0;i<(n>40?10:n>15?3:1);i++){const cur=panel.querySelector('[data-growth="'+b.dataset.growth+'"]');if(!cur||cur.disabled){stop();return;}cur.click();}},35);},350);});['pointerup','pointercancel','pointerleave'].forEach(k=>panel.addEventListener(k,stop));})();panel.addEventListener('change',e=>{if(e.target.matches('input[name="growth-job"]')){if(e.target.checked&&e.target.value.startsWith('zd:'))panel.querySelectorAll('input[name="growth-job"]').forEach(x=>{if(x!==e.target&&x.value.startsWith('zd:'))x.checked=false;});updateQuote();}});
      const inspect=e=>{const x=e.target.closest('[data-xnode]');if(x&&panel){const X=(W.LineageGrowthExtraTabs||{})[tab];if(X&&X.inspect&&inspected!==x.dataset.xnode){inspected=x.dataset.xnode;const host=panel.querySelector('.growth-inspector');if(host)try{host.innerHTML=X.inspect(inspected);}catch(er){}}return;}const b=e.target.closest('[data-node]');if(!b||!panel||inspected===b.dataset.node)return;inspected=b.dataset.node;selected=inspected;const host=panel.querySelector('.growth-inspector');if(host)host.innerHTML=V.inspect(G.read(player),draft,b.dataset.node,player.rebirth||0);};panel.addEventListener('mouseover',inspect);panel.addEventListener('focusin',inspect);panel.addEventListener('keydown',e=>{if(e.key==='Escape')close();if(e.key==='Tab'){const els=[...panel.querySelectorAll('button:not(:disabled),input,select')],first=els[0],last=els[els.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}});document.body.appendChild(panel);}render();panel.querySelector('.growth-body').scrollTop=0;panel.querySelector('header button').focus();}
  function close(){if(pgTimer)commitPg();if(panel){panel.remove();panel=null;}document.querySelector('#growth-launch button')?.focus();}
  function render(){if(!panel)return;inspected=null;panel.dataset.page=tab;const g=G.read(player);if(!g)return;
    const XT=W.LineageGrowthExtraTabs||{},xt=Object.keys(XT).filter(k=>{try{return XT[k].visible();}catch(e){return false;}}).sort((a,b)=>(XT[a].order||9)-(XT[b].order||9));if(XT[tab]&&xt.indexOf(tab)<0)tab='talent';
    panel.querySelector('nav').innerHTML=[['talent','天賦']].concat(xt.filter(k=>(XT[k].order||9)<2).map(k=>[k,XT[k].name]),[['paragon','巔峰']],xt.filter(k=>(XT[k].order||9)>=2).map(k=>[k,XT[k].name]),[['activities','秘境與遠征']]).map(x=>'<button type="button" data-growth="tab:'+x[0]+'" aria-current="'+(tab===x[0]?'page':'false')+'">'+x[1]+'</button>').join('');
    let h='';if(tab==='talent'){
      h=V.talent(g,draft,direction,selected,player.rebirth||0);
    }else if(tab==='paragon'){
      h=V.paragon(g,pg,player.rebirth||0,getExpReq(100));
    }else if(XT[tab]){
      h=XT[tab].view();
    }else{
      let left;try{left=Math.ceil(A.remaining()/1000);}catch(e){left=0;}
      h='<div class="growth-banner growth-banner--mushroom"><h3>蘑菇秘境</h3></div><p>每天共 30 分鐘 · 今日剩餘 '+Math.floor(left/60)+' 分 '+left%60+' 秒</p><p>只出現蘑菇（不掉一般道具，極少數會掉遺物「CJ的幸運符」）。基礎經驗 17 → 850,000（能進次元裂縫的角色 1,700,000）；每日台灣時間 00:00 重置。此副本不計離線戰鬥。帶進去的傭兵（你的其他角色）也一起扣時間，當傭兵進去過的角色，自己再進來時時間一樣算在內。</p>'+button('進入蘑菇秘境','mushroom',left<=0);
      h+='<div class="growth-banner growth-banner--'+(jobGroup==='rift'?'rift':'dream')+'"><h3>夢域鏡自動遠征</h3></div><p>一般夢域鏡每輪 10,000 龍鑽；次元裂縫副本每輪 1,000 血龍鑽。兩類分開啟動，不混排。各副本原有門票另計；戰敗或離場會暫停，繼續已付款輪次不再收啟動費。</p><p>守護者之戒可勾選五位騎士的試煉，每輪各挑戰一次，劇情與每日次數照原規則。黃道十二宮二轉後開放，每日三選一，當天只能挑戰一宮。</p>';
      const r=A.round();if(r)h+='<p>本輪：'+esc({running:'進行中',paused:'暫停',between:'準備下一項',done:'完成',cancelled:'已結束',starting:'準備中'}[r.status]||r.status)+' · '+r.completed.length+'/'+r.queue.length+' · '+esc(r.reason||'')+'</p>'+(()=>{const nm={};try{A.rows().forEach(x=>nm[x.id]=x.name);}catch(e){}return '<ol class="growth-round-list">'+r.queue.map((id,i)=>{const skip=(r.skipped||[]).includes(i),done=i<r.index||(r.status==='done'&&r.completed.includes(id)),cur=!done&&i===r.index&&!['done','cancelled'].includes(r.status);return '<li class="'+(done?'done':cur?'cur':'')+'"><span>'+(done?'✓':cur?'▶':'・')+'</span>'+esc(nm[id]||id)+'<small>'+(skip?'今天次數已用完':done?'已打完':cur?({running:'進行中',paused:'暫停中',between:'準備進入',starting:'準備進入'}[r.status]||'進行中'):(r.status==='cancelled'?'沒有打':'還沒打'))+'</small></li>';}).join('')+'</ol>';})()+(r.status==='paused'?button('繼續已付款的本輪','resume'):r.status==='running'?button('暫停','pause'):'')+(!['done','cancelled'].includes(r.status)?button('結束本輪','cancel'):'');
      h+='<div class="growth-job-groups">'+[['dream','一般夢域鏡 · 10,000 龍鑽'],['rift','次元裂縫 · 1,000 血龍鑽']].map(([id,n])=>'<button type="button" data-growth="jobGroup:'+id+'" aria-pressed="'+(jobGroup===id)+'">'+n+'</button>').join('')+'</div>'+(()=>{const rows=A.rows().filter(x=>(x.kind||(x.id.startsWith('rd:')?'rift':'dream'))===jobGroup),cats=[];rows.forEach(x=>{const c=jobCat(x.id);if(!cats.includes(c))cats.push(c);});let cur=W.__growthCatSel&&W.__growthCatSel[jobGroup];if(!cats.includes(cur))cur=cats[0];(W.__growthCatSel=W.__growthCatSel||{})[jobGroup]=cur;return '<div class="growth-job-cats">'+cats.map(c=>'<button type="button" onclick="__growthCat(this,\''+jobGroup+'\',\''+c+'\')" aria-pressed="'+(c===cur)+'">'+JOB_CAT_N[c]+' <small>'+rows.filter(x=>jobCat(x.id)===c).length+'</small></button>').join('')+'</div><div class="growth-queue" data-cat="'+cur+'">'+rows.map(x=>{const why=A.why(x.id);return '<label data-cat="'+jobCat(x.id)+'"><input type="checkbox" name="growth-job" value="'+esc(x.id)+'" '+(x.points&&!why?'checked':'')+(why?' disabled':'')+'>'+expThumb(x.id)+'<span>'+esc(x.name)+(x.points?' · 遠征點數':'')+'<small>'+esc(x.fee)+(why?' · '+esc(why):'')+'</small></span></label>';}).join('')+'</div>';})()+'<label>哈汀劇情選擇 <select id="growth-hardin"><option value="ritual">讓儀式完成</option><option value="stop">阻止儀式</option></select></label><div class="growth-actions">'+button('選擇副本後開始一輪','start',r&&!['done','cancelled'].includes(r.status))+'</div>';
    }
    const body=panel.querySelector('.growth-body'),top=body.scrollTop,left=body.querySelector('.growth-tree-scroll')?.scrollLeft||0,focus=document.activeElement?.dataset?.growth;
    body.innerHTML=h;body.scrollTop=top;const tree=body.querySelector('.growth-tree-scroll');if(tree)tree.scrollLeft=left;
    if(focus){const b=[...panel.querySelectorAll('[data-growth]')].find(x=>x.dataset.growth===focus);if(b&&!b.disabled)b.focus({preventScroll:true});}
    panel.querySelector('footer [role="status"]').textContent='持有血龍鑽 '+G.blood().toLocaleString();if(tab==='activities')updateQuote();
  }
  function updateQuote(){if(!panel)return;const b=panel.querySelector('[data-growth="start"]');if(!b)return;try{const q=A.quote([...panel.querySelectorAll('input[name="growth-job"]:checked')].map(x=>x.value));b.textContent='確認支付 '+q.label+'，開始一輪';b.disabled=!!A.round()&&!['done','cancelled'].includes(A.round().status);}catch(e){b.textContent=e.message;b.disabled=true;}}
  // 玩家 11-11 04:01：點了就生效並鎖定，沒有草稿與保存；只能花 5 萬血龍鑽洗點
  function commitT(){try{G.commitTalent(draft);draft=C.copy(G.read(player).talent);}catch(err){draft=C.copy(G.read(player).talent);error(err);}}
  let pgTimer=null;
  function commitPg(){clearTimeout(pgTimer);pgTimer=null;try{G.commitParagon(pg);}catch(err){error(err);}pg=C.copy(G.read(player).paragon.points);const g=G.read(player);if(panel&&g)V.updateParagon(panel,g,pg);}
  function commitPgSoon(){clearTimeout(pgTimer);pgTimer=setTimeout(commitPg,400);}
  function click(e){const b=e.target.closest('[data-growth]');if(!b||b.disabled)return;const [cmd,arg]=b.dataset.growth.split(':');try{
    if(cmd==='ext'){const a=String(b.dataset.growth.slice(4)).split('|'),X=(W.LineageGrowthExtraTabs||{})[a[0]];if(X){const r=X.click(a[1],a.slice(2).join('|'));if(r&&typeof r.then==='function')r.then(()=>{render();error('已洗點，點數全部退還');},err=>error(err));}render();return;}
    if(cmd==='backup'){G.downloadBackup();return;}if(cmd==='close'){close();return;}if(cmd==='tab'){tab=arg;panel.querySelector('.growth-body').scrollTop=0;}if(cmd==='direction'){direction=arg;selected=arg+'.A.1';}if(cmd==='jobGroup')jobGroup=arg;
    if(cmd==='node'){selected=arg;if(V.state(G.read(player),draft,arg,player.rebirth||0)==='available'){draft=C.add(draft,arg);commitT();}}if(cmd==='j'&&G.read(player).unlocked&&!draft.j&&draft.order.length===3&&draft.order.every(d=>C.complete(draft,d,'K'))&&C.spent(draft)+3<=C.earned(G.read(player),player.rebirth||0)){draft.j=true;commitT();}
    if(cmd==='clearTalent')draft=C.copy(G.read(player).talent);if(cmd==='clearParagon')pg=C.copy(G.read(player).paragon.points);
    if(cmd==='wash'){const nm=arg==='talent'?'天賦':'巔峰',wc=arg==='talent'?G.WASH:(G.paragonWash?G.paragonWash(G.read(player)):G.WASH);if(!confirm('花 '+wc.toLocaleString()+' 血龍鑽洗掉'+nm+'目前的全部點數？\n點數會全部退還，讓你重新配一次。'))return;G.respec(arg);draft=C.copy(G.read(player).talent);pg=C.copy(G.read(player).paragon.points);render();error(nm+'已洗點，點數全部退還');return;}
    if(cmd==='pgstep'){W.__afkPgStep=arg==='all'?1e9:(Number(arg)||1);panel.querySelectorAll('[data-growth^="pgstep:"]').forEach(x=>x.classList.toggle('is-on',x.dataset.growth==='pgstep:'+arg));return;}   // 11-20 Ping：每次加 1／10／100／全部
    if(cmd==='pg+'||cmd==='pg-'){const g=G.read(player),d=C.paragon[arg];if(!g||!d)return;const used=Object.values(pg).reduce((a,b)=>a+b,0),n=pg[arg]||0;if(cmd==='pg+'&&g.unlocked&&used<g.paragon.level&&!((C.need?C.need(arg):d.need||0)>g.paragon.level)&&!(d.tester&&!(C.tester&&C.tester()))&&!(d.reqKey&&(pg[d.reqKey]||0)<d.reqPts)&&n<Math.min(C.PMAX||1000,Math.ceil(d.cap/d.step))){pg[arg]=n+Math.max(1,Math.min(W.__afkPgStep||1,g.paragon.level-used,Math.min(C.PMAX||1000,Math.ceil(d.cap/d.step))-n));commitPgSoon();}else if(cmd==='pg-')pg[arg]=Math.max(N0(g.paragon.points[arg]),n-1);V.updateParagon(panel,g,pg);return;}
    if(cmd==='saveTalent'){G.commitTalent(draft);draft=C.copy(G.read(player).talent);}if(cmd==='saveParagon'){G.commitParagon(pg);pg=C.copy(G.read(player).paragon.points);}
    if(cmd==='mushroom'){A.enterMushroom();close();W.LineageMobile?.go('adventure');return;}
    if(cmd==='start'){A.start([...panel.querySelectorAll('input[name="growth-job"]:checked')].map(x=>x.value),panel.querySelector('#growth-hardin').value);close();W.LineageMobile?.go('adventure');return;}
    if(cmd==='resume'){A.resume();close();return;}if(cmd==='pause')A.pause('玩家暫停');if(cmd==='cancel')A.cancel();render();if(cmd==='saveTalent'||cmd==='saveParagon')error('配置已保存');
  }catch(err){error(err);}}
  function refreshSummary(){const host=document.getElementById('tab-stats');if(!host)return;let bar=document.getElementById('growth-launch');if(!bar){bar=document.createElement('div');bar.id='growth-launch';bar.className='growth-actions';bar.innerHTML=button('天賦・巔峰','open');bar.addEventListener('click',e=>{if(e.target.closest('button'))open('talent');});host.prepend(bar);}}
  function clock(){let el=document.getElementById('growth-clock');if(mapState.current!==A.MAP){el?.remove();return;}/* Ping 11-12：倒數移到「冒險地圖」標題列（世界事件後面），標題列看不到時（手機）才放戰場右上角 */const hd=document.getElementById('map-adventure-heading'),inHd=!!(hd&&hd.offsetParent),host=inHd?hd:document.getElementById('battle-view');if(!el){el=document.createElement('span');el.id='growth-clock';}if(host&&el.parentElement!==host)host.appendChild(el);el.classList.toggle('in-heading',inHd);try{const n=Math.ceil(A.remaining()/1000);const text='蘑菇秘境 '+Math.floor(n/60)+':'+String(n%60).padStart(2,'0');if(el.textContent!==text)el.textContent=text;}catch(e){el.textContent='副本時間紀錄異常';}}
  const npc=W.interactNPC;if(npc)W.interactNPC=function(id){const result=npc.apply(this,arguments);if(id===W.__afkExpedition?.NPC_ID){const host=document.getElementById('afk-exped');if(host&&!host.querySelector('[data-growth-entry]')){const b=document.createElement('button');b.className='btn';b.dataset.growthEntry='activities';b.textContent='秘境與自動遠征';b.onclick=()=>{W.closeNpcInteraction?.();open('activities');};host.prepend(b);}}return result;};
  W.LineageGrowthUI={open,close,render,refreshSummary,clock};refreshSummary();
  window.addEventListener('keydown',e=>{if(e.key==='Escape'&&panel)close();});
})(window);

}catch(e){try{console.error("[pack] merged/growth-ui.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
