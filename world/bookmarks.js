var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());'use strict';
window.GiranBookmarks=(()=>{var __pi=__P.e(20143);try{
  const panel=document.getElementById('giran-bookmarks');
  let escaping=false,arrived=false,flight=null;
  function terrain(){var __pi=__P.e(20123);try{return mapState.current.startsWith('town_')?GiranTown.terrain:GiranCombat.field?.terrain;}finally{__P.x(__pi)}}
  function acceptKey(key){var __pi=__P.e(20124);try{
    if(typeof key!=='string'||/^pride_f\d/.test(key)||key==='rift_battle'||KING_ROOMS[key]||PURE_BOSS_MAPS.includes(key))return false;
    const castle=Object.values(SIEGE_CITY).find(c=>c.castle===key);
    if(castle)return GiranGates.allowed(key);
    const entry=mapEntryOf(key);
    return !!entry&&(!/^afk_|^siege_|^cr_|^dom_|^hidden_/.test(key)||/^dom_tower_/.test(key));
  }finally{__P.x(__pi)}}
  function canTravel(){var __pi=__P.e(20125);try{
    return !player.dead&&!document.body.classList.contains('giran-guest')&&!prideTeleportBlocked()&&!KING_ROOMS[mapState.current]&&!state.antharas&&!state.oblivion&&!window.pvpArenaTravelLocked?.();
  }finally{__P.x(__pi)}}
  function restrained(){var __pi=__P.e(20126);try{
    return inAbsBarrier()||['stone','paralyze','freeze','stun','sleep'].some(k=>player.statuses?.[k]>0);
  }finally{__P.x(__pi)}}
  function enterPassage(target){var __pi=__P.e(20127);try{
    if(canTravel()&&!restrained()&&target&&HIDDEN_AREA_PARENT[mapState.current]===target)enterHiddenArea(target);
  }finally{__P.x(__pi)}}
  function add(label){var __pi=__P.e(20128);try{
    const g=player.giranWorld,labelText=String(label||'').trim().slice(0,32);
    if(!labelText)throw Error('請為這個地點取名。');
    const t=terrain();
    if(!canTravel()||!acceptKey(mapState.current)||!g||g.key!==mapState.current||!t?.camera||t.resolving||t.pending||t.hasTileEntry&&t.kind!=='tiles')throw Error('請在可自由探索的地圖站穩後再記憶位置。');
    const list=player.giranBookmarks||=[];
    if(list.some(p=>p.name===labelText))throw Error('已經有同名書籤。');
    list.push({id:LineageClientCrypto.uuid(),name:labelText,color:0,...g});
    saveGame();
  }finally{__P.x(__pi)}}
  function owned(id){var __pi=__P.e(20129);try{return player.giranBookmarks?.find(b=>b.id===id);}finally{__P.x(__pi)}}
  function travel(id){var __pi=__P.e(20130);try{
    const b=owned(id);
    if(!canTravel()||restrained()||!b||!acceptKey(b.key)||!GiranGates.allowed(b.key))throw Error('目前無法傳送至這個位置。');
    if(terrain()?.key!==mapState.current||!terrain()?.camera)throw Error('請等候目前地圖載入。');
    if(!GiranGates.travel({...b,tx:b.x,ty:b.y},terrain()))throw Error('目前無法傳送至這個位置。');
    player.giranWorld={key:b.key,map:b.map,sourceMap:b.sourceMap,x:b.x,y:b.y};
    playTeleportFx();
    saveGame();return b;
  }finally{__P.x(__pi)}}
  function selectable(entry){var __pi=__P.e(20131);try{
    if(!entry?.v)return false;
    const group=mapRegionOf(entry.v);
    return !!group && regionMapList(group).some(row=>row.v===entry.v && !mapOptDisabled(row));
  }finally{__P.x(__pi)}}
  function mapReason(entry,fromRegionList=false){var __pi=__P.e(20132);try{
    if(!entry||mapOptDisabled(entry)||document.body.classList.contains('giran-guest'))return entry&&GiranDirectory.lockReason(entry)||'此地無法直達';
    if(!canTravel())return player.dead?'請先復活':'目前挑戰中無法傳送';
    if(restrained())return '目前無法行動';
    if(!fromRegionList&&!selectable(entry))return '此地目前未開放傳送';
    return '';
  }finally{__P.x(__pi)}}
  function goToMap(entry){var __pi=__P.e(20133);try{
    const why=mapReason(entry);if(why){logSys(why);return false;}
    if(entry.v===mapState.current)return false;
    setMapSelectors(entry.v);changeMap();
    if(mapState.current!==entry.v)return false;
    playTeleportFx();saveGame();return true;
  }finally{__P.x(__pi)}}
  function activate(){var __pi=__P.e(20134);try{
    if(!escaping)return false;
    arrived=doTeleport(false)!==false;return arrived;
  }finally{__P.x(__pi)}}
  function escapeSpell(){var __pi=__P.e(20135);try{
    escaping=true;arrived=false;
    try{manualCast('sk_teleport');return arrived;}finally{escaping=false;}
  }finally{__P.x(__pi)}}
  function randomScroll(item, silent, finish){var __pi=__P.e(20136);try{
    const key=mapState.current,owner=player,town=key.startsWith('town_');
    if(!canTravel()||restrained())return false;
    if(document.documentElement.dataset.playMode==='dimension'){
      if(!town&&HIDDEN_AREA_PARENT[key]&&!silent)enterHiddenArea(HIDDEN_AREA_PARENT[key]);
      else {
        const forceBoss=!silent&&hasTeleportRing();
        doTeleport(forceBoss);
        if(!silent)logSys('使用瞬間移動卷軸，當前的怪物消失了'+(forceBoss?'；傳送控制戒指引動了強敵的氣息……':'')+'。');
      }
      finish();saveGame();return true;
    }
    const scene=town?GiranTown:GiranCombat.field,t=scene?.terrain;
    if(silent&&GiranCombat.offline()){
      // Catch-up simulates encounters without loading a viewport.
      doTeleport(false);finish();return true;
    }
    if(!scene?.leader||t?.key!==key||!t.camera||t.pending||t.resolving||t.kind!=='tiles'||(!town&&scene.map!==key)){
      if(!silent)logSys('地圖載入中，請稍後再使用瞬間移動卷軸。');return false;
    }
    const generation=t.generation;
    if(flight?.owner===owner&&flight.terrain===t&&flight.generation===generation)return false;
    const trip=flight={owner,terrain:t,generation,key};
    const current=()=>flight===trip&&owner===player&&mapState.current===key&&t.generation===generation&&
      !document.hidden&&state.running&&canTravel()&&!restrained()&&player.inv.includes(item)&&item.cnt>0;
    trip.done=(async()=>{
      try{
        let cell;
        try{cell=await t.randomLanding(scene.leader,GiranGates.landingArea(t),current);}
        catch(error){
          window.GiranDiagnostics?.record('瞬間移動',error.message);
          if(current()&&!silent)logSys('落點地形載入失敗，已保留卷軸。');
          return false;
        }
        if(!cell||!current()){
          if(current()&&!silent)logSys('此處找不到可行走的落點，已保留卷軸。');
          return false;
        }
        const forceBoss=!town&&!silent&&hasTeleportRing();
        if(!scene.relocate(cell))return false;
        finish();
        try{
          if(town)playTeleportFx();else doTeleport(forceBoss,true);
          if(!silent)logSys('使用瞬間移動卷軸，抵達'+GiranUI.placeName(key)+'（'+cell.join('，')+'）'+(forceBoss?'，傳送控制戒指引動了強敵的氣息。':'。'));
        }finally{saveGame();}
        return true;
      }finally{if(flight===trip)flight=null;}
    })();
    return trip.done;
  }finally{__P.x(__pi)}}
  function draw(){var __pi=__P.e(20139);try{
    if(!panel||typeof player==='undefined'||!player?.cls)return;
    const container=panel.querySelector('ul');container.replaceChildren();
    for(const b of player.giranBookmarks||[]){
      const row=document.createElement('li'),label=document.createElement('span'),go=document.createElement('button'),remove=document.createElement('button');
      label.textContent=b.name+'　'+(DB.towns[b.key]?.n||mapDisplayName(b.key));go.type=remove.type='button';go.textContent='傳送';remove.textContent='移除';
      go.onclick=()=>run(()=>{var __pi=__P.e(20137);try{travel(b.id);return '隊伍已傳送至「'+b.name+'」。';}finally{__P.x(__pi)}});
      remove.onclick=()=>run(()=>{var __pi=__P.e(20138);try{player.giranBookmarks=player.giranBookmarks.filter(x=>x.id!==b.id);saveGame();return '已移除「'+b.name+'」。';}finally{__P.x(__pi)}});
      row.append(label,go,remove);container.append(row);
    }
  }finally{__P.x(__pi)}}
  function run(action){var __pi=__P.e(20140);try{const msg=panel.querySelector('output');try{msg.textContent=action();draw();}catch(e){msg.textContent=e.message;}}finally{__P.x(__pi)}}
  if(panel){
    panel.addEventListener('toggle',()=>{if(panel.open)draw();});
    panel.querySelector('button').onclick=()=>run(()=>{var __pi=__P.e(20141);try{const input=panel.querySelector('input');add(input.value);input.value='';return '已記住所站的位置。';}finally{__P.x(__pi)}});
  }
  return {add,travel,mapReason,goToMap,activate,escapeSpell,randomScroll,canTravel,enterPassage,draw,get pending(){return escaping;},
    get scrollFlight(){var __pi=__P.e(20142);try{return flight?.owner===player&&flight.key===mapState.current?flight.done:null;}finally{__P.x(__pi)}}};
}finally{__P.x(__pi)}})();
