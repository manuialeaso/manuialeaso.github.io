var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());(function(r,f){var __pi=__P.e(18440);try{if(typeof module==='object'&&module.exports)module.exports=f(require('./sherine-catalog'));else r.LineageSherineCore=f(r.LineageSherineCatalog);}finally{__P.x(__pi)}})(globalThis,function(D){
 'use strict';var __pi=__P.e(18445);try{
 const fresh=new Map(D.fresh.map(x=>[x.name,x])),old=new Set(D.legacy.map(x=>x.name)),mixes=new Map(D.mixes.map(x=>[x.id,x]));
 const COST=Object.freeze({forge:50,refine:100,unlock:200}),group=e=>String(e?.seteff||'').replace(/夢$/,'');
 function counts(p,defs,cut=0){var __pi=__P.e(18441);try{const base={},rift={},seen=new Set();if(!p||p.classicMode)return{base,rift,cut:0};
  for(const [slot,e] of Object.entries(p.eq||{})){if(!e||e.id==='rem_soul'||!defs[e.id]?.remains||!e.uid||seen.has(e.uid)||slot!==e.id)continue;seen.add(e.uid);const g=group(e);if(!fresh.has(g)&&!old.has(g))continue;base[g]=(base[g]||0)+1;if(e.riftRef===1&&String(e.seteff).endsWith('夢'))rift[g]=(rift[g]||0)+1;}
  return{base,rift,cut:Math.min(2,Math.max(0,Number(cut)||0))};
 }finally{__P.x(__pi)}}
 function tiers(c){var __pi=__P.e(18442);try{return Object.fromEntries([...fresh].map(([g])=>[g,(c.base[g]||0)>0?[2,3,5].filter(n=>c.base[g]+c.cut>=n):[]]));}finally{__P.x(__pi)}}
 function active(p,c){var __pi=__P.e(18443);try{const s=p?.sherineMixed,m=mixes.get(s?.active);return m&&s?.unlocked?.[m.id]===true&&(c.rift[m.old]||0)>0&&(c.rift[m.new]||0)>0&&c.rift[m.old]+c.cut>=5&&c.rift[m.new]+c.cut>=5?m:null;}finally{__P.x(__pi)}}
 function valid(p){var __pi=__P.e(18444);try{const s=p?.sherineMixed;if(s==null)return true;return s.schema===1&&s.unlocked&&typeof s.unlocked==='object'&&!Array.isArray(s.unlocked)&&Object.entries(s.unlocked).every(([k,v])=>mixes.has(k)&&v===true)&&(!s.active||mixes.has(s.active)&&s.unlocked[s.active]===true);}finally{__P.x(__pi)}}
 return{D,COST,fresh,old,mixes,group,counts,tiers,active,valid};
}finally{__P.x(__pi)}});
