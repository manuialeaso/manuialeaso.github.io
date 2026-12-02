var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());'use strict';
// The game tick and the world renderer resolve the same live objects. No combat copies.
window.GiranCombat = (() => {var __pi=__P.e(20092);try{
  const game=document.getElementById('game-screen');
  let field=null, suspendedField=null;
  let pinned=null;
  const pending=new Map();
  function offline() {var __pi=__P.e(20078);try{
    if(document.hidden || window.__afkOfflineNow?.())return true;
    // The running map keeps its positions when the visible tab catches up after a slow frame.
    if(typeof _ffAcc!=='undefined' && _ffAcc?.spatial)return false;
    return state.ff || (typeof catchupActive==='function' && catchupActive());
  }finally{__P.x(__pi)}}
  function inWorld() {var __pi=__P.e(20079);try{
    return document.documentElement.dataset.playMode!=='dimension' && typeof state==='object' && typeof mapState==='object' && !!mapState.current &&
      !mapState.current.startsWith('town_') && !offline() && !game.classList.contains('hidden');
  }finally{__P.x(__pi)}}
  function attach(value,paused=null) {var __pi=__P.e(20080);try{ field=value; suspendedField=paused; pending.clear(); }finally{__P.x(__pi)}}
  function earthRaid(){var __pi=__P.e(20081);try{
    if(document.documentElement.dataset.playMode==='dimension')return false;
    const key=mapState.current;
    return !!state.antharas && (key==='antharas_lair'||key?.startsWith('antharas_nest_')) ||
      key==='afk_riftdg' && !!window.__afkRiftDg?.earthField?.(window.__afkRiftDg.run());
  }finally{__P.x(__pi)}}
  function usesBow(who) {var __pi=__P.e(20082);try{
    const w=DB.items[who?.eq?.wpn?.id];
    return !!(w?.isBow || w?.animFam==='bow' || who?.ranged || (!who?.cls && /弓箭手|弓箭兵|弓手|弓兵|神射手|弩手|弩兵|弓騎兵/.test(who?.n||'')));
  }finally{__P.x(__pi)}}
  function reach(who,mode) {var __pi=__P.e(20083);try{
    if(mode==='magic')return 7;
    if(mode==='ranged')return 6;
    // A mercenary mage's ordinary attack in giranAllyImpact is a magic bolt.
    if(who?.cls==='mage' && player?.allies?.includes(who))return 7;
    const gear=who?.eq?.wpn?.id, w=gear && DB.items[gear];
    if (usesBow(who) || who?.range>=4) return 6;
    if (w?.animFam==='spear' || (w?.n && /長矛|長槍|騎士長槍/.test(w.n))) return 2;
    return 1;
  }finally{__P.x(__pi)}}
  function point(who) { return field?.point(who); }
  function permits(who,to,mode) {var __pi=__P.e(20084);try{
    if(to&&mapState.mobs.includes(to)){
      if(window.GiranRoam?.manual()){
        const selected=GiranRoam.locked();
        if(!inWorld()||!selected||(to!==selected&&to!==window.__afkHardin?.protectingClone?.(selected)))return false;
      }else if(player.giranHunt&&!GiranHunt.allows(to))return false;
    }
    return onTerrain(who,to,mode);
  }finally{__P.x(__pi)}}
  function onTerrain(who,to,mode){var __pi=__P.e(20085);try{
    if(!GiranPartyView.canFight(who)||!GiranPartyView.canFight(to))return false;
    const live=inWorld();
    if(!live && !earthRaid())return true;
    const positionField=live?field:field||suspendedField;
    if (!positionField?.ready() || !who || !to || positionField.hold(who) || who._downed || who.dead || to._dead || to._downed) return false;
    return GiranGeometry.canHit(positionField.terrain.world,positionField.point(who),positionField.point(to),reach(who,mode));
  }finally{__P.x(__pi)}}
  function target(who,preferred,mode) {var __pi=__P.e(20086);try{
    if(!GiranPartyView.canFight(who))return null;
    if(window.GiranRoam?.manual()){
      const choice=inWorld()?GiranRoam.locked():null;
      return choice?(window.__afkHardin?.protectingClone?.(choice)||choice):null;
    }
    if(!inWorld() || who===player) return preferred;
    if(!field?.ready()) return null;
    const boss=player.giranHunt?.bossFirst&&mapState.mobs[mapState.targetIdx];
    if(boss?.boss&&!boss._dead&&boss.curHp>0&&GiranHunt.allows(boss))return boss;
    if(permits(who,preferred,mode))return preferred;
    const from=point(who),world=field.terrain.world;
    if(!from || field.hold(who) || who?._downed || who?.dead)return null;
    const range=reach(who,mode);
    let nearest=null,best=Infinity;
    for(const mob of mapState.mobs) {
      if(!mob || mob._dead || mob._downed || mob.curHp<=0)continue;
      const pos=point(mob);if(!pos)continue;
      const d=GiranGeometry.distance(from,pos);
      if(d>=best||d>range+(range<=2?(from.footprint||0)+(pos.footprint||0):0))continue;
      if(player.giranHunt && !GiranHunt.allows(mob))continue;
      if(GiranGeometry.visible(world,from,pos,range>2)){best=d;nearest=mob;}
    }
    return nearest;
  }finally{__P.x(__pi)}}
  function bind(to,fn) {var __pi=__P.e(20087);try{
    const mobs=mapState.mobs,impactSlot=mobs.indexOf(to);
    if(impactSlot<0)return;
    const previous=pinned,selection=mapState.targetIdx,focus=mobs[selection];
    pinned=to;mapState.targetIdx=impactSlot;
    try{return fn();}
    finally{
      pinned=previous;
      if(mobs===mapState.mobs&&selection!==impactSlot){
        if(selection<0 || (focus&&mobs[selection]===focus&&!focus._dead&&focus.curHp>0))mapState.targetIdx=selection;
        else if(mapState.targetIdx===impactSlot)mapState.targetIdx=-1;
      }
    }
  }finally{__P.x(__pi)}}
  // Arm a single strike per actor. Native cooldowns, rolls, loot, and experience run once at contact.
  function strike(who,aim,perform,label) {var __pi=__P.e(20088);try{
    if(!GiranPartyView.canFight(who))return;
    if(!inWorld()){
      if(window.GiranRoam?.manual())return;
      if(!earthRaid())return perform();
      if(aim&&permits(who,aim,'basic'))return bind(aim,perform);
      return;
    }
    if(pending.has(who))return;
    const victim=target(who,aim,'basic');
    if(!victim || !permits(who,victim,'basic'))return;
    const origin=field, key=mapState.current;
    const a=point(who),b=point(victim);
    const dist=GiranGeometry.distance(a,b);
    const heading=GiranGeometry.directions.findIndex(([x,y])=>x===Math.sign(b.x-a.x)&&y===Math.sign(b.y-a.y));
    if(heading>=0){a.heading=heading;who._faceD=heading;}
    window.__dimMapNative?.(who,label,victim,'basic');
    pending.set(who,{victim,origin,key,perform,ally:player.allies?.includes(who),land:performance.now()+Math.min(450,145+dist*34)});
  }finally{__P.x(__pi)}}
  function update(now) {var __pi=__P.e(20089);try{
    for(const [who,hit] of pending) {
      if(hit.land>now)continue;
      pending.delete(who);
      if(hit.origin!==field || hit.key!==mapState.current || !state.running || (hit.ally&&!GiranPartyView.combatAllies().includes(who)) || !mapState.mobs.includes(hit.victim) ||
         hit.victim.curHp<=0 || !permits(who,hit.victim,'basic'))continue;
      bind(hit.victim,hit.perform);
    }
  }finally{__P.x(__pi)}}
  const exploring=()=>field?.map===mapState.current && !offline() && (!!field.commanded || !!window.GiranRoam?.manual());
  // 11-27 Ping：自由走動的範圍技只打「主目標周圍 ±1 格」的怪（3×3，以目標為中心）。
  // 主目標打不到時改用施放者打得到的最近一隻；一隻都打不到＝整招落空，不再全場開花。
  const AREA=1;
  function area(who,list,mode='magic'){var __pi=__P.e(20091);try{
    if(!inWorld()||!field?.ready?.()||!Array.isArray(list))return list;
    const live=list.filter(m=>m&&m.curHp>0&&!m._dead);
    let center=typeof getTarget==='function'?getTarget():null;
    if(!center||!live.includes(center)||!onTerrain(who,center,mode)){
      const me=point(who);center=null;
      if(me){let best=1e9;for(const m of live){const q=point(m);if(!q||!onTerrain(who,m,mode))continue;const d=GiranGeometry.distance(me,q);if(d<best){best=d;center=m;}}}
    }
    const c=center&&point(center);if(!c)return [];
    return live.filter(m=>{var __pi=__P.e(20090);try{const q=point(m);return q&&GiranGeometry.distance(c,q)<=AREA+(q.footprint||0);}finally{__P.x(__pi)}});
  }finally{__P.x(__pi)}}
  window.giranArea=area;
  return {area,exploring,attach,point,reach,usesBow,permits,onTerrain,target,strike,update,bind,get pinned(){return pinned;},get field(){return field;},get suspendedField(){return suspendedField;},inWorld,offline};
}finally{__P.x(__pi)}})();
