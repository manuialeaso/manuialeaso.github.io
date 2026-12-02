var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());'use strict';
// 12-01 Ping：物理、法術因為攻速／冷卻造成的傷害落差（測試版，只開給測試裝置）
//   現況：一般攻擊吃加速、勇水、三段加速等所有攻速，間隔低於 0.05 秒還會多打（最多一次 10 下）；
//         攻擊魔法的施法間隔完全不吃攻速。法系越後期越追不上。
//   測試方案：法系流派（招式走魔法）的攻擊施法間隔，吃一半的加速效果。
//     加速類（加速、勇水／精靈餅乾／糖果、三段加速）全部乘起來的攻速倍率 F，施法間隔 ÷ (1 + 0.5 ×(F − 1))。
(function(W){var __pi=__P.e(18431);try{
 if(W.__afkCastPace)return;
 const K=0.5;
 const on=()=>true;   // 12-02 Ping：正式推出給所有玩家
 const magicPath=p=>{var __pi=__P.e(18428);try{try{const t=W.LineageClassCore&&LineageClassCore.tree(p);if(t)return t.channel==='magic';}catch(e){}return p&&(p.cls==='mage'||p.cls==='illusion');}finally{__P.x(__pi)}};
 function speedF(p){var __pi=__P.e(18429);try{const b=p&&p.buffs||{};let f=1;
  if((b.haste||0)>0||p._equipHaste||p._wpnHaste)f*=4/3;
  if((b.brave||0)>0||(b.elfcookie||0)>0||(b.wafer||0)>0||(b.holyWalk||0)>0)f*=4/3;
  if((b.ttmi_haste3||0)>0)f*=1.1;
  return f;}finally{__P.x(__pi)}}
 if(typeof W.castIntervalTicks!=='function')return;
 const o=W.castIntervalTicks;
 W.castIntervalTicks=function(p,support){var __pi=__P.e(18430);try{const v=o.apply(this,arguments);
  try{if(!support&&on()&&p&&typeof player!=='undefined'&&p===player&&magicPath(p)){const f=speedF(p);if(f>1)return Math.max(0.000001,v/(1+K*(f-1)));}}catch(e){}
  return v;}finally{__P.x(__pi)}};
 try{(0,eval)('castIntervalTicks = window.castIntervalTicks');}catch(e){}
 W.__afkCastPace={K,speedF,magicPath};
}finally{__P.x(__pi)}})(window);
