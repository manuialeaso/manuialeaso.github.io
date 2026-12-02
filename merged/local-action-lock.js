var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());'use strict';
// The reward ledgers commit synchronously. An IndexedDB readwrite transaction
// serializes that critical section across tabs on LAN origins without Web Locks.
window.LineageLocalActionLock=(()=>{var __pi=__P.e(16791);try{
  let opening;
  function db(){var __pi=__P.e(16788);try{
    if(!opening)opening=new Promise((resolve,reject)=>{var __pi=__P.e(16787);try{
      const request=indexedDB.open('lineage-local-action-lock',1);
      request.onupgradeneeded=()=>request.result.createObjectStore('actions');
      request.onerror=()=>reject(request.error);
      request.onsuccess=()=>{var __pi=__P.e(16786);try{
        const connection=request.result;
        connection.onversionchange=()=>{connection.close();opening=null;};resolve(connection);
      }finally{__P.x(__pi)}};
    }finally{__P.x(__pi)}}).catch(error=>{opening=null;throw error;});
    return opening;
  }finally{__P.x(__pi)}}
  return async function withActionLock(name,action){
    if(navigator.locks)return navigator.locks.request(name,action);
    const connection=await db();
    return new Promise((resolve,reject)=>{var __pi=__P.e(16790);try{
      const tx=connection.transaction('actions','readwrite');let value,error;
      tx.objectStore('actions').get(name).onsuccess=()=>{var __pi=__P.e(16789);try{
        try{value=action();}catch(e){error=e;tx.abort();}
      }finally{__P.x(__pi)}};
      tx.oncomplete=()=>resolve(value);
      tx.onabort=()=>reject(error||tx.error||Error('交易中止'));
    }finally{__P.x(__pi)}});
  };
}finally{__P.x(__pi)}})();
