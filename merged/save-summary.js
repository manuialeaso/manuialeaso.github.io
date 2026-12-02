var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* Derive metadata from the exact characters and shared stores being sent. */
(function (root) {
  'use strict';var __pi=__P.e(61);try{
  function shortId(value) {var __pi=__P.e(55);try{
    const text=String(value);
    return encodeURIComponent(JSON.stringify(text).slice(1,-1)).length<=40 ? text : root.LineageIdentityDigest(text).slice(0,40);
  }finally{__P.x(__pi)}}
  function summary(bundle, singleRole) {var __pi=__P.e(60);try{
    const bridge=root.LineageSaveBridge, keys=bundle?.keys || {};
    const chars=[], seen=new Set(), duplicates=new Set(), high=new Set();
    const slots=new Set(), allyCopies=new Map(), shared=new Map();
    const ac={quarantine:0,sealed:0};
    function item(it) {var __pi=__P.e(56);try{
      if (!it || typeof it!=='object') return;
      const def=typeof DB!=='undefined' && DB.items[it.id] || (root.LineageCurrentProfile && bridge.itemDefinition(root.LineageCurrentProfile,String(it.id)));
      const flags=root.LineageItemAudit.item(it,def);
      if(flags.sealed) ac.sealed++;
      if(it.uid==null || it.uid==='') return;
      const id=shortId(it.uid);
      if(seen.has(id) && duplicates.size<20) duplicates.add(id);
      seen.add(id);
      if(flags.high && high.size<100) high.add(id);
    }finally{__P.x(__pi)}}
    function equipment(actor) {var __pi=__P.e(57);try{
      Object.values(actor?.eq||{}).forEach(item);
      const mio=actor?.afkMio;
      for(const [slot,rank] of Object.entries(mio?.cards||{}))
        if(Number(rank)>=6 && !root.LineageItemAudit.validStamp(mio.acg?.[slot])) ac.sealed++;
    }finally{__P.x(__pi)}}
    function role(data,slot) {var __pi=__P.e(58);try{
      const p=data?.p;
      if(!p?.cls) return;
      const id=shortId(String(p.enSeed??('slot-'+slot))+':'+p.cls);
      chars.push({id,play:Number(p.afkPlay?.ms)||0,lv:Number(p.lv)||0});
      ac.quarantine+=Array.isArray(p.afkAc?.q)?p.afkAc.q.length:0;
      (p.inv||[]).forEach(item);
      equipment(p);
      if(singleRole) return;
      for(const ally of p.allies||[]) {
        if(!ally) continue;
        if(ally._slot==null) equipment(ally);
        else allyCopies.set(String(ally._slot),ally);
      }
      const suffix=p.classicMode?'_classic':'';
      if(data.wh?.items) shared.set('lineage_idle_warehouse'+suffix,data.wh);
      if(Array.isArray(data.pets)) shared.set('fb5_pet_roster'+suffix,data.pets);
    }finally{__P.x(__pi)}}
    function decoded(raw,key) {var __pi=__P.e(59);try{
      try {return bridge.decode(raw).value;}
      catch {root.GiranDiagnostics?.record('存檔摘要','無法讀取 '+key);return null;}
    }finally{__P.x(__pi)}}
    if(singleRole) role(singleRole,'guest');
    else {
      for(const key of bridge.roleKeys(keys)) {
        if(key==='lineage_idle_save' && keys.lineage_idle_save_1) continue;
        const slot=key.split('_')[3]||'1', data=decoded(keys[key],key);
        if(data?.p) {slots.add(slot);role(data,slot);}
      }
      for(const [slot,ally] of allyCopies) if(!slots.has(slot)) equipment(ally);
      for(const key of Object.keys(keys)) {
        if(!/^(?:lineage_idle_warehouse|fb5_pet_roster)(?:_classic|_tradonly|_trad)?$/.test(key)) continue;
        const data=decoded(keys[key],key);
        if(data) shared.set(key,data);
      }
      for(const [key,data] of shared) {
        if(key.startsWith('fb5_pet_roster') && Array.isArray(data)) data.forEach(equipment);
        else if(Array.isArray(data.items)) data.items.forEach(item);
      }
    }
    const value={v:1,chars:chars.slice(0,32),dup:[...duplicates],uids:[...high],ac};
    const encode=()=>encodeURIComponent(JSON.stringify(value));
    let header=encode();
    while(header.length>6000 && (value.uids.length||value.dup.length)) {
      (value.uids.length?value.uids:value.dup).pop();
      header=encode();
    }
    return header;
  }finally{__P.x(__pi)}}
  root.LineageSaveSummary=Object.freeze({bundle:pack=>summary(pack,null),role:data=>summary(null,data)});
}finally{__P.x(__pi)}})(window);
