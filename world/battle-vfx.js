'use strict';
window.GiranBattleFx = (() => {
  const {elements, legacy, special, other, monsters = {}, deaths = {}} = window.GiranBattleFxArt;
  const mobile = matchMedia('(max-width: 820px), (pointer: coarse)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const live = new Map(), batches = new Map(), impressed = new WeakMap();
  const imageCache = new Map(), skillNames = new Map();
  const tones = {
    fire:'#ffac58',water:'#91e6ff',wind:'#a9e6b3',earth:'#e1af78',
    light:'#ffe8a1',dark:'#c097f1',lightning:'#a6acff',arcane:'#dfa9ee',steel:'#e8cdb7'
  };
  const names = [
    ['lightning', /雷|電|霆/], ['fire', /焰|炎|火|熾|灼|燃燒|流星|熔/], ['water', /冰|雪|霜|水|海潮|寒/],
    ['wind', /氣旋|風|疾走|旋刃/], ['earth', /大地|地裂|崩裂|岩|震裂|巨石|沙暴|石化/],
    ['dark', /黑闇|黑暗|闇|暗影|黑霧|冥|幽|吸血|詛咒|毒|夜|骸/],
    ['light', /聖|光|治癒|回復|恢復|復活|庇護|屏障|保護|結界|返生/]
  ];
  const mappedElements = {fire:'fire',water:'water',ice:'water',wind:'wind',earth:'earth',
    light:'light',holy:'light',dark:'dark',shadow:'dark',lightning:'lightning',thunder:'lightning'};
  let generation = 0, queued = false, nameSource;
  let shake = null, observedLayer = null;

  const limit = () => mobile.matches || window.GiranPartyView?.mobile() ? 24 : 150;
  const visible = () => !document.hidden && !window.__vfxOff &&
    (typeof state === 'undefined' || !state.ff);
  const validRect = r => r?.width>0 && r?.height>0;
  const center = (r,f=.45) => ({x:r.left+r.width/2,y:r.top+r.height*f});
  const map = () => typeof mapState === 'undefined' ? '' : mapState.current;
  const zone = () => document.getElementById('battle-view');
  const zoneRect = () => zone()?.getBoundingClientRect();
  const seed = value => {
    let hash=2166136261;
    for(const c of String(value))hash=Math.imul(hash^c.codePointAt(0),16777619);
    return hash>>>0;
  };
  function rune(hash) {
    const stops=Array.from({length:8},(_,i)=>((hash>>>i)&1)?
      'white '+(i*45)+'deg '+(i*45+10)+'deg,transparent '+(i*45+10)+'deg '+(i*45+45)+'deg':
      'transparent '+(i*45)+'deg '+(i*45+45)+'deg');
    return 'conic-gradient(from '+(hash%90)+'deg,'+stops.join(',')+')';
  }
  function drop(el) {
    const release=live.get(el)||el.dmRelease;
    if(release)release();
    else el.remove();
  }
  const trackLegacy=new MutationObserver(() => {
    if(!observedLayer||observedLayer.childElementCount<=limit())return;
    const excess=Array.from(observedLayer.children)
      .sort((a,b)=>Number(a.dataset.fxPriority||0)-Number(b.dataset.fxPriority||0))
      .slice(0,observedLayer.childElementCount-limit());
    for(const el of excess)drop(el);
  });

  function attach(el, parent, priority = 1, evenNumbers = false) {
    if (document.hidden || (!evenNumbers && window.__vfxOff)) return false;
    const layer = _vfxLayer();
    if(observedLayer!==layer){
      trackLegacy.disconnect();
      trackLegacy.observe(layer,{childList:true});
      observedLayer=layer;
    }
    const count = layer.childElementCount + (parent?.nodeType===11 ? parent.childElementCount : 0);
    if (count >= limit()) {
      if (priority < 3 || parent?.nodeType===11) return false;
      const lower = Array.from(layer.children).find(node => Number(node.dataset.fxPriority||0)<priority);
      if (!lower) return false;
      drop(lower);
    }
    el.dataset.fxPriority=String(priority);
    (parent||layer).appendChild(el);
    return true;
  }
  function transient(el, life, priority) {
    if(!attach(el,null,priority))return null;
    const release = () => {
      clearTimeout(watchdog);
      live.delete(el);
      for (const animation of el.getAnimations()) animation.cancel();
      el.remove();
    };
    const watchdog = setTimeout(release,life+80);
    live.set(el,release);
    return release;
  }
  function clear() {
    ++generation;
    queued=false;
    batches.clear();
    for(const release of live.values())release();
    shake?.cancel();
    shake=null;
  }

  function warm(art) {
    if(!art)return;
    const url=art[0];
    let im=imageCache.get(url);
    if(im)return im;
    im=new Image();
    im.decoding='async';
    im.src=url;
    imageCache.set(url,im);
    if(imageCache.size>40)imageCache.delete(imageCache.keys().next().value);
    return im;
  }
  function framePosition(el, art, index) {
    if(!art)return;
    const [url,,,cols,rows,frames]=art;
    const f=frames[index]??frames[0];
    if(el.gFxSheet!==url){
      el.style.backgroundImage='url("'+url+'")';
      el.style.backgroundSize=(100*cols)+'% '+(100*rows)+'%';
      el.gFxSheet=url;
    }
    el.style.backgroundPosition=position(f,cols,rows);
  }
  function position(i,cols,rows) {
    return (cols===1?0:100*(i%cols)/(cols-1))+'% '+(rows===1?0:100*Math.floor(i/cols)/(rows-1))+'%';
  }
  function sequence(el,art,indices,ms) {
    framePosition(el,art,indices[0]);
    const [,,,cols,rows,frames]=art;
    const keys=indices.map((i,n)=>({
      backgroundPosition:position(frames[i],cols,rows),
      offset:n/indices.length,easing:'steps(1,end)'
    }));
    keys.push({...keys.at(-1),offset:1});
    return el.animate(keys,{duration:ms,fill:'both'});
  }
  const strip = phase => Array.from({length:8},(_,i)=>phase*8+i);

  function getSkill(name) {
    if(typeof DB==='undefined'||!DB.skills)return undefined;
    if(nameSource!==DB.skills){
      nameSource=DB.skills;
      skillNames.clear();
      for(const [id,skill] of Object.entries(DB.skills))if(skill?.n)skillNames.set(skill.n,{skill,id});
    }
    let match=skillNames.get(name);
    if(!match && !skillNames.has(name)){
      const entry=Object.entries(DB.skills).find(([,skill])=>skill?.n===name);
      match=entry?{skill:entry[1],id:entry[0]}:null;
      skillNames.set(name,match);
    }
    return match;
  }
  function profile(name, options = {}) {
    const known=options.skill?null:getSkill(name);
    const skill=options.skill||known?.skill;
    const ops=skill?.plan?.ops||[];
    const textual=names.find(([,test])=>test.test(name))?.[0];
    const fromOps=ops.find(op=>mappedElements[op.element])?.element;
    const e=mappedElements[options.element] || (textual==='lightning'?'lightning':null) ||
      mappedElements[skill?.ele] || mappedElements[fromOps] || textual ||
      (options.kind==='heal'||options.kind==='buff'||options.kind==='guard'?'light':
        skill?.plan?.channel==='melee'||skill?.weaponDmg?'steel':'arcane');
    const ult=!!(options.ultimate||['大絕','龍魔法'].includes(skill?.type)||skill?.ultimate||
      /^(?:究極光裂術|流星雨|寒冰氣息|雷霆風暴)$/.test(name));
    const hash=seed(options.id||skill?.id||known?.id||name);
    return {e,ult,skill,hash,area:!!(options.area||skill?.target==='all'||
      ops.some(op=>op.all||op.target==='others'||op.target==='area')||
      (/治癒能量風暴|全部治癒術/.test(name))),
      cast:ult?205:125+(hash%5)*10, impact:ult?710:380+((hash>>>9)%6)*26};
  }

  function actorRect(who) {
    if(!who)return null;
    if(typeof player!=='undefined' && (who===player||player.allies?.includes(who))){
      const party=_partyMemberRect(who);
      if(validRect(party))return party;
    }
    const world=window.GiranCombat?.field;
    const located=world?.mobRect(who.uid,'body');
    if(validRect(located))return located;
    const rect=_vfxSlotRect(who.uid);
    return validRect(rect)?rect:null;
  }
  function localCaster() {
    return typeof player!=='undefined'?actorRect(player):null;
  }
  function pointOnStage(p,bounds) {
    return {x:Math.max(bounds.left+8,Math.min(bounds.right-8,p.x)),
      y:Math.max(bounds.top+8,Math.min(bounds.bottom-8,p.y))};
  }
  function phasedNode(cls) {
    const node=document.createElement('div');
    node.className='g-battle-vfx '+cls;
    node.setAttribute('aria-hidden','true');
    return node;
  }
  function place(el,x,y,w,h) {
    el.style.left=x+'px';
    el.style.top=y+'px';
    el.style.width=w+'px';
    el.style.height=h+'px';
  }
  function animate(el,frames,duration) {
    return el.animate(frames,{duration,easing:'linear',fill:'both'});
  }
  function graphic(name, mob, from, to, self) {
    let cfg=self?SELF_FX[name]:SPELL_FX[name];
    if(!cfg)cfg=SPELL_FX[name]||SELF_FX[name];
    if(!cfg)return other?.[name]?{art:other[name],cfg:{blend:'screen'},flip:false}:null;
    if(cfg.byEle){
      const variant=cfg.byEle[mob?.e];
      if(!variant)return null;
      cfg={...cfg,...variant};
    }
    let prefix=cfg.prefix,flip=false;
    if(cfg.dirPrefix){
      const dir=(Math.round(Math.atan2(to.x-from.x,from.y-to.y)/(Math.PI/4))+8)%8;
      const pick=_pickFxDir(cfg.dirs,dir);
      prefix=cfg.dirPrefix+pick.idx;
      flip=pick.flip;
    }
    const art=legacy[cfg.dir+'/'+prefix];
    return art?{art,cfg,flip}:null;
  }

  function spell(name, caster, records, options = {}) {
    if(!visible()||!name)return false;
    const bounds=zoneRect();
    if(!validRect(bounds))return false;
    const targets=records.map(rec=>({who:rec.who,r:rec.rect||actorRect(rec.who)})).filter(t=>validRect(t.r));
    const source=options.source||actorRect(caster)||localCaster();
    if(!targets.length && !validRect(source) && !options.self)return false;
    const p=profile(name,options), secondary=name==='能量感測'?mappedElements[targets[0]?.who?.e]:null;
    if(secondary)p.e=secondary;
    const art=elements[p.e], scale=Math.max(.72,Math.min(1.12,bounds.width/412));
    if(targets.length>1 && options.area!==false)p.area=true;
    const world=window.GiranCombat?.field;
    const primary=p.area?(options.primary||mapState.mobs?.[mapState.targetIdx]):null;
    const anchor=targets.find(t=>t.who===primary)||targets[0];
    const from=pointOnStage(validRect(source)?center(source,.47):{
      x:bounds.left+bounds.width*.5,y:bounds.top+bounds.height*.71},bounds);
    const to=pointOnStage(anchor?center(anchor.r,.49):from,bounds);
    const foot=pointOnStage(anchor?center(anchor.r,.97):from,bounds);
    const dx=to.x-from.x, dy=to.y-from.y, distance=Math.hypot(dx,dy);
    const standing=distance<18;
    const travel=Math.round(standing?135:Math.max(150,Math.min(285,105+distance*.38))+(p.hash%19));
    const angle=standing?-90:Math.atan2(dy,dx)*180/Math.PI;
    const curve=(10+((p.hash>>>5)%14))*(p.hash&1?1:-1);
    const fromXY=(s=1,r=0)=>'translate(-50%,-50%) rotate('+r+'deg) scale('+s+')';
    const node=phasedNode('g-battle-spell');
    node.dataset.spell=name;
    node.dataset.element=p.e;
    node.dataset.ultimate=p.ult?'1':'0';
    node.style.setProperty('--g-fx-tone',tones[p.e]);
    node.style.setProperty('--g-fx-rune',rune(p.hash));
    const release=transient(node,p.cast+travel+p.impact,p.ult?4:2);
    if(!release)return false;
    const native=graphic(name,anchor?.who,from,to,options.self);
    warm(art);
    if(native)warm(native.art);
    const capture=generation;
    const area=()=>p.area && !options.miss && paintArea(bounds,targets,anchor?.who,foot,p,world,scale);
    const accents=targets.filter(t=>t!==anchor).slice(0,mobile.matches?2:5);
    const impactSize=(p.ult?149:101+((p.hash>>>4)%17))*scale;
    const alive=()=>node.isConnected&&generation===capture&&visible();
    const end=()=>{
      if(!alive()){release();return;}
      for(const animation of node.getAnimations())animation.cancel();
      node.dataset.phase=options.miss?'dissipate':'impact';
      const at=!options.miss&&['earth','light'].includes(p.e)?foot:to;
      place(node,at.x,at.y-(p.e==='earth'||p.e==='light'?8*scale:0),impactSize,impactSize);
      sequence(node,art,strip(options.miss?0:2),p.impact);
      animate(node,[{transform:fromXY(options.miss?.54:.79),opacity:options.miss?.42:1},
        {transform:fromXY(options.miss?.65:1.13),opacity:options.miss?.27:.9,offset:.24},
        {transform:fromXY(options.miss?.70:1.19),opacity:0}],p.impact).onfinish=release;
      if(options.miss)return;
      if(native)detail(native,p,to,foot,scale);
      for(const target of accents){
        const q=center(target.r,.52);
        burst(art,q.x,q.y,64*scale,260,1);
      }
      if(p.ult)pulse(bounds,tones[p.e],false);
    };
    const flight=()=>{
      if(!alive()){release();return;}
      for(const animation of node.getAnimations())animation.cancel();
      node.dataset.phase='flight';
      const s=(p.ult?93:76+((p.hash>>>8)%12))*scale;
      const reuseProjectile=native?.cfg.proj && imageCache.get(native.art[0])?.naturalWidth;
      const flip=reuseProjectile&&native.flip?-1:1;
      const path=(x,y,r)=>'translate(calc(-50% + '+x+'px),calc(-50% + '+y+'px)) rotate('+r+'deg) scaleX('+flip+')';
      const mid=standing?{x:9,y:-18}:{x:dx*.52,y:dy*.52-curve};
      const ratio=reuseProjectile?native.art[1]/native.art[2]:1;
      place(node,from.x,from.y,s*Math.min(1,ratio),s*Math.min(1,1/ratio));
      if(reuseProjectile){
        sequence(node,native.art,native.art[5].map((_,i)=>i),travel);
      }else sequence(node,art,strip(1),travel);
      animate(node,[{transform:path(0,0,reuseProjectile?0:angle),opacity:.98},
        {transform:path(mid.x,mid.y,reuseProjectile?0:angle),opacity:1,offset:.48},
        {transform:path(dx,dy,reuseProjectile?0:angle),opacity:.9}],travel).onfinish=end;
    };
    area();
    node.dataset.phase='cast';
    const size=(p.ult?127:91+((p.hash>>>22)%18))*scale;
    place(node,from.x,from.y+8*scale,size,size);
    sequence(node,art,strip(0),p.cast);
    animate(node,[{transform:fromXY(.77,(p.hash%11)-5),opacity:.78},
      {transform:fromXY(1.06),opacity:1,offset:.64},{transform:fromXY(.98),opacity:.82}],p.cast).onfinish=flight;
    return true;
  }

  function detail(native,p,to,foot,scale) {
    if(native.cfg.proj || !imageCache.get(native.art[0])?.naturalWidth)return;
    const {art,cfg,flip}=native;
    const node=phasedNode('g-vfx-detail');
    const ratio=art[1]/art[2],size=Math.min(p.ult?164:105, Math.max(60,(cfg.h||1.1)*71))*scale;
    const w=Math.min(208,size*ratio);
    const h=w/ratio;
    const a=cfg.targetVc==null?to:foot;
    place(node,a.x-w*(cfg.ax??.5),a.y-h*(cfg.ay??.55),w,h);
    if(flip)node.style.transform='scaleX(-1)';
    const ms=Math.min(1000,Math.max(240,art[5].length/(cfg.fps||14)*1000));
    const release=transient(node,ms,1);
    if(!release)return;
    if(cfg.blend)node.style.mixBlendMode=cfg.blend;
    sequence(node,art,art[5].map((_,i)=>i),ms);
    animate(node,[{opacity:.72},{opacity:.82,offset:.49},{opacity:0}],ms).onfinish=release;
  }
  function burst(art,x,y,size,ms,priority,row=2) {
    const node=phasedNode('g-vfx-burst');
    place(node,x,y,size,size);
    const release=transient(node,ms,priority);
    if(!release)return;
    sequence(node,art,strip(row),ms);
    animate(node,[{opacity:.9},{opacity:.95,offset:.27},{opacity:0}],ms).onfinish=release;
  }
  function paintArea(bounds,targets,who,at,p,world,scale) {
    const cell=who&&world?.ready?.()&&world.point(who);
    const node=phasedNode('g-vfx-area');
    node.dataset.spellArea='1';
    node.style.setProperty('--g-fx-tone',tones[p.e]);
    if(cell){
      const corners=[[-1.5,-1.5],[1.5,-1.5],[1.5,1.5],[-1.5,1.5]].map(([a,b])=>{
        const r=world.screenRect(...world.terrain.project(cell.x+a,cell.y+b),1,1);
        return {x:r.left,y:r.top};
      });
      const left=Math.min(...corners.map(c=>c.x)), right=Math.max(...corners.map(c=>c.x));
      const top=Math.min(...corners.map(c=>c.y)), bottom=Math.max(...corners.map(c=>c.y));
      node.classList.add('g-vfx-grid');
      node.style.clipPath='polygon('+corners.map(c=>((c.x-left)/(right-left)*100)+'% '+((c.y-top)/(bottom-top)*100)+'%').join(',')+')';
      place(node,left,top,right-left,bottom-top);
    }else{
      const points=targets.map(t=>center(t.r,.93));
      const lowX=Math.min(at.x,...points.map(c=>c.x)), highX=Math.max(at.x,...points.map(c=>c.x));
      const lowY=Math.min(at.y,...points.map(c=>c.y)), highY=Math.max(at.y,...points.map(c=>c.y));
      const length=Math.min(bounds.width-12,Math.max(126*scale,highX-lowX+72*scale));
      const height=Math.max(35*scale,Math.min(105*scale,highY-lowY+48*scale));
      place(node,Math.max(bounds.left+5,Math.min(bounds.right-length-5,(lowX+highX-length)/2)),(highY+lowY-height)/2,length,height);
    }
    const ms=p.cast+340+(p.ult?500:310);
    const release=transient(node,ms,p.ult?3:2);
    if(!release)return;
    animate(node,[{opacity:.12},{opacity:.84,offset:.23},{opacity:.72,offset:.64},{opacity:0}],ms).onfinish=release;
  }
  function pulse(bounds,color,worldBoss) {
    if(reduced.matches)return;
    const el=phasedNode('g-vfx-pulse');
    el.style.setProperty('--g-fx-tone',color);
    place(el,bounds.left,bounds.top,bounds.width,bounds.height);
    const ms=worldBoss?420:240, release=transient(el,ms,3);
    if(!release)return;
    animate(el,[{opacity:.55},{opacity:.28,offset:.28},{opacity:0}],ms).onfinish=release;
    shake?.cancel();
    const amplitude=worldBoss?4:2;
    shake=zone().animate([{translate:'0 0'},{translate:amplitude+'px -1px',offset:.21},
      {translate:-amplitude+'px 1px',offset:.45},{translate:'0 0'}],{duration:ms*.78,easing:'ease-out'});
  }

  function queue(name,caster,target,options={}) {
    if(!visible()||!name)return false;
    const rect=options.rect||actorRect(target);
    if(target && !validRect(rect))return false;
    let byName=batches.get(caster);
    if(!byName){byName=new Map();batches.set(caster,byName);}
    const key=name+'|'+(options.self?'support':'attack');
    let entry=byName.get(key);
    if(!entry){
      entry={name,caster,options:{...options,primary:mapState.mobs?.[mapState.targetIdx]},records:[]};
      byName.set(key,entry);
    }
    if(!entry.records.some(r=>r.who===target&&r.rect?.left===rect?.left&&r.rect?.top===rect?.top))
      entry.records.push({who:target,rect});
    if(!queued){
      queued=true;
      const ticket=generation;
      queueMicrotask(()=>{
        if(ticket!==generation)return;
        queued=false;
        const entries=[...batches.values()].flatMap(row=>[...row.values()]);
        batches.clear();
        for(const e of entries){
          try { spell(e.name,e.caster,e.records,e.options); } catch(error) { console.warn('Battle effect',error); }
        }
      });
    }
    return true;
  }
  function classSkill(who, skill, records = [], result, aimedAt) {
    if(!visible()||!skill?.name||!result&&!records?.length||!GiranPartyView.shows(who))return;
    const kind=records.find(rec=>rec.kind==='hit')?'hit':records[0]?.kind;
    const targets=records.filter(r=>r.kind===kind&&GiranPartyView.shows(r.who));
    const aim=aimedAt&&skill.plan?.ops.some(op=>['hit','mark','debuff','status'].includes(op.kind));
    spell(skill.name,who,targets.length?targets:[{who:aim?aimedAt:who}],{
      skill,kind:kind||'buff',primary:aimedAt,miss:kind==='aim'||!targets.length&&aim&&!result?.actual
    });
  }

  function tier(mob) {
    if(mob._weBoss||mob._worldBoss||mob._rbBoss||mob._afkKurtBoss||mob._afkKurt==='hunt')return 'world';
    if(mob._nzBoss||mob._afkFinal||mob._riftBoss||window.GiranBossRooms?.room(map())||
       /^(?:antharas_(?:nest|lair)|afk_(?:riftdg|final|ghostship)|dv_dungeon_[5-7])/.test(map())||
       typeof state!=='undefined' && (state.riftRun||state._afkFinal||state.antharas||state.prideClimb))return 'dungeon';
    return 'boss';
  }
  function entrance(mob, cfg, opts, normal = false) {
    if(!visible()||!mob || impressed.has(mob))return;
    const now=performance.now(),ticket=generation,key=map();
    impressed.set(mob,now);
    const show=()=>{
      if(!visible()||generation!==ticket||key!==map())return;
      const bounds=zoneRect();
      if(!validRect(bounds))return;
      const r=actorRect(mob);
      const card=Array.from(document.querySelectorAll('#mob-list .mob-target[data-uid]')).find(el=>el.dataset.uid===String(mob.uid));
      if(!r&&!card){
        if(performance.now()-now<520)setTimeout(show,50);
        return;
      }
      const body=card?.querySelector('.mob-img-inner');
      const level=normal?'normal':tier(mob);
      const major=level==='world'||level==='dungeon', ms=normal?385:major?1940:1720;
      if(body&&!reduced.matches){
        const motion=body.animate([{opacity:normal?.32:.38,translate:normal?'0 5px':'0 2px'},
          {opacity:1,translate:'0 0'}],{id:'giran-spawn-reveal',duration:normal?325:430,easing:'ease-out'});
        // Attach the reveal to the same cancellation path as the intro.
        const onHide=()=>{if(document.hidden)motion.cancel();};
        document.addEventListener('visibilitychange',onHide);
        motion.finished.then(()=>document.removeEventListener('visibilitychange',onHide),()=>document.removeEventListener('visibilitychange',onHide));
      }
      if(normal)return;
      const name=opts?.name||cfg?.label||mob.n;
      const specialTone=cfg?.m;
      const element=specialTone||mappedElements[mob.e]||names.find(([,rx])=>rx.test(mob.n||''))?.[0]||'dark';
      const art=elements[element];
      const color=cfg?.a||tones[element];
      const x=r?center(r).x:bounds.left+bounds.width*.5;
      const y=r?r.bottom:bounds.top+bounds.height*.71;
      const size=Math.min(bounds.width*(major?.80:.60),major?280:190);
      const stage=phasedNode('g-vfx-entrance');
      stage.dataset.entrance=level;
      stage.dataset.motif=element;
      stage.style.setProperty('--g-fx-tone',color);
      stage.style.setProperty('--g-fx-rune',rune(seed(mob.n)));
      place(stage,pointOnStage({x,y},bounds).x,Math.min(bounds.bottom-10,y+6)-size*.38,size,size);
      const release=transient(stage,ms,5);
      if(release){
        warm(art);
        sequence(stage,art,strip(3),ms);
        animate(stage,[{opacity:0,transform:'translate(-50%,-50%) scale(.70)'},
          {opacity:1,transform:'translate(-50%,-50%) scale(1.04)',offset:.16},
          {opacity:.91,transform:'translate(-50%,-50%) scale(1.12)',offset:.61},
          {opacity:0,transform:'translate(-50%,-50%) scale(1.21)'}],ms).onfinish=release;
      }
      const banner=phasedNode('g-vfx-boss-name');
      banner.dataset.entrance=level;
      banner.dataset.motif=element;
      banner.style.setProperty('--g-fx-tone',color);
      banner.style.left=(bounds.left+bounds.width/2)+'px';
      banner.style.top=(bounds.top+Math.min(62,bounds.height*.25))+'px';
      banner.style.maxWidth=(bounds.width-22)+'px';
      const line=document.createElement('span'),title=document.createElement('strong');
      line.textContent=opts?.sub||(level==='world'?'世界王降臨':level==='dungeon'?'副本頭目降臨':'頭目現身');
      title.textContent=name;
      banner.append(line,title);
      const discard=transient(banner,ms,5);
      if(discard)animate(banner,[{opacity:0,transform:'translate(-50%,-53%) scale(.96)'},
        {opacity:1,transform:'translate(-50%,-50%) scale(1)',offset:.13},
        {opacity:1,transform:'translate(-50%,-50%) scale(1)',offset:.81},
        {opacity:0,transform:'translate(-50%,-46%) scale(1)'}],ms).onfinish=discard;
      if(major)pulse(bounds,color,true);
    };
    queueMicrotask(show);
  }
  function observe(mobs, born) {
    for(const mob of mobs) {
      if(!mob||mob._dead||mob.curHp<=0||impressed.has(mob))continue;
      if(document.hidden||window.__vfxOff || mob._bornMs&&Date.now()-mob._bornMs>2500){
        impressed.set(mob,0);
        continue;
      }
      if(mob.boss){born(mob);continue;}
      entrance(mob,null,null,true);
    }
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
  if(document.documentElement.dataset.playMode==='dimension')
    window.__dimMapSkillPerformed=classSkill;
  return {attach,clear,profile,spell,queue,classSkill,entrance,observe,framePosition,sequence,special,legacy,monsters,deaths,visible,
    hasQueued:(name,who)=>[...(batches.get(who)?.values()||[])].some(entry=>entry.name===name)};
})();
