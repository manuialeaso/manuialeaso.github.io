var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());'use strict';
// 12-01 Ping：電腦版自由模式，視窗會疊在一起（血盟／功能視窗、NPC 互動視窗：攻城、黑市…、遊戲廳、撲克牌桌、共用倉庫同時開著，互相蓋住）。
//   規則：這幾種浮動視窗同一時間只留一個——後開的留下，先開的自動收起。
//   遊戲廳、牌桌是「縮成小球」（遊戲進度保留），其他是關閉。
//   只在電腦版、而且視窗是浮動（position: fixed）時處理；手機版有自己的視窗管理，舊版次元的互動區是畫面的一部分，不受影響。
(function(W){var __pi=__P.e(18197);try{
  if(W.__afkWinExclusive)return;W.__afkWinExclusive=true;
  const el=id=>document.getElementById(id);
  const fn=(name,...a)=>{var __pi=__P.e(18185);try{try{if(typeof W[name]==='function'){W[name](...a);return true;}}catch(e){}return false;}finally{__P.x(__pi)}};
  const WINS={
    'giran-console':()=>{var __pi=__P.e(18186);try{const b=el('giran-close');if(b)b.click();}finally{__P.x(__pi)}},
    'town-interaction-container':()=>{var __pi=__P.e(18187);try{if(!fn('closeNpcInteraction')){const b=el('town-interaction-close');if(b)b.click();}}finally{__P.x(__pi)}},
    'afk-gh-win':()=>{var __pi=__P.e(18188);try{try{const g=W.__afkGameHall;const b=el('afk-gh-win')&&el('afk-gh-win').querySelector('[data-gh="min"]');if(b)b.click();else if(g&&g.close)g.close();}catch(e){}}finally{__P.x(__pi)}},
    'afk-pk-win':()=>{var __pi=__P.e(18189);try{try{if(W.__afkPoker&&W.__afkPoker.toBall)W.__afkPoker.toBall();}catch(e){}}finally{__P.x(__pi)}},
    'warehouse-window':()=>{fn('closeWarehouseWindow');}
  };
  const IDS=Object.keys(WINS);
  const mobile=()=>{var __pi=__P.e(18190);try{try{return !!(W.GiranPartyView&&W.GiranPartyView.mobile&&W.GiranPartyView.mobile());}catch(e){return false;}}finally{__P.x(__pi)}};
  const shown=e=>{var __pi=__P.e(18191);try{if(!e||e.hidden||e.classList.contains('hidden'))return false;const s=getComputedStyle(e);if(s.display==='none'||s.visibility==='hidden')return false;const r=e.getBoundingClientRect();return r.width>0&&r.height>0;}finally{__P.x(__pi)}};
  const floating=e=>{var __pi=__P.e(18192);try{if(!e)return false;const p=getComputedStyle(e).position;return p==='fixed'||p==='absolute';}finally{__P.x(__pi)}};
  const openedAt={};let seq=0,busy=false;const watched=new Set();
  let mo=null;
  function hook(){var __pi=__P.e(18194);try{
    if(!mo)mo=new MutationObserver(()=>{var __pi=__P.e(18193);try{if(!mobile())requestAnimationFrame(check);}finally{__P.x(__pi)}});
    for(const id of IDS){const e=el(id);if(e&&!watched.has(e)){watched.add(e);mo.observe(e,{attributes:true,attributeFilter:['class','style','hidden','data-panel']});}}
  }finally{__P.x(__pi)}}
  function check(){var __pi=__P.e(18195);try{
    // 12-01：手機版面本來就不做互斥 → 直接返回，不再每 0.5 秒量 5 個視窗的版面（大 DOM 上會逼瀏覽器重算樣式，手機發燙）
    if(busy||mobile())return;busy=true;
    try{
      hook();
      const open=[];const pass=++seq;
      for(const id of IDS){const e=el(id);const on=shown(e);
        if(on&&!openedAt[id])openedAt[id]=pass;
        if(!on)openedAt[id]=0;
        if(on&&floating(e))open.push(id);}
      if(open.length>1&&!mobile()){
        // 最後打開的留下；同一瞬間一起出現時，互動視窗優先（通常是從血盟、功能視窗點進去的）
        open.sort((a,b)=>(openedAt[b]-openedAt[a])||((b==='town-interaction-container')-(a==='town-interaction-container')));
        for(const id of open.slice(1)){WINS[id]();if(!shown(el(id)))openedAt[id]=0;}
      }
    }catch(e){}
    busy=false;
  }finally{__P.x(__pi)}}
  W.__afkWinExclusiveCheck=check;
  (function start(n){var __pi=__P.e(18196);try{if(el('giran-console')||el('town-interaction-container')||n>120){hook();check();setInterval(check,500);return;}setTimeout(()=>start(n+1),500);}finally{__P.x(__pi)}})(0);
}finally{__P.x(__pi)}})(window);
