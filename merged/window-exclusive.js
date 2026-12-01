'use strict';
// 12-01 Ping：電腦版自由模式，視窗會疊在一起（血盟／功能視窗、NPC 互動視窗：攻城、黑市…、遊戲廳、撲克牌桌、共用倉庫同時開著，互相蓋住）。
//   規則：這幾種浮動視窗同一時間只留一個——後開的留下，先開的自動收起。
//   遊戲廳、牌桌是「縮成小球」（遊戲進度保留），其他是關閉。
//   只在電腦版、而且視窗是浮動（position: fixed）時處理；手機版有自己的視窗管理，舊版次元的互動區是畫面的一部分，不受影響。
(function(W){
  if(W.__afkWinExclusive)return;W.__afkWinExclusive=true;
  const el=id=>document.getElementById(id);
  const fn=(name,...a)=>{try{if(typeof W[name]==='function'){W[name](...a);return true;}}catch(e){}return false;};
  const WINS={
    'giran-console':()=>{const b=el('giran-close');if(b)b.click();},
    'town-interaction-container':()=>{if(!fn('closeNpcInteraction')){const b=el('town-interaction-close');if(b)b.click();}},
    'afk-gh-win':()=>{try{const g=W.__afkGameHall;const b=el('afk-gh-win')&&el('afk-gh-win').querySelector('[data-gh="min"]');if(b)b.click();else if(g&&g.close)g.close();}catch(e){}},
    'afk-pk-win':()=>{try{if(W.__afkPoker&&W.__afkPoker.toBall)W.__afkPoker.toBall();}catch(e){}},
    'warehouse-window':()=>{fn('closeWarehouseWindow');}
  };
  const IDS=Object.keys(WINS);
  const mobile=()=>{try{return !!(W.GiranPartyView&&W.GiranPartyView.mobile&&W.GiranPartyView.mobile());}catch(e){return false;}};
  const shown=e=>{if(!e||e.hidden||e.classList.contains('hidden'))return false;const s=getComputedStyle(e);if(s.display==='none'||s.visibility==='hidden')return false;const r=e.getBoundingClientRect();return r.width>0&&r.height>0;};
  const floating=e=>{if(!e)return false;const p=getComputedStyle(e).position;return p==='fixed'||p==='absolute';};
  const openedAt={};let seq=0,busy=false;const watched=new Set();
  let mo=null;
  function hook(){
    if(!mo)mo=new MutationObserver(()=>{if(!mobile())requestAnimationFrame(check);});
    for(const id of IDS){const e=el(id);if(e&&!watched.has(e)){watched.add(e);mo.observe(e,{attributes:true,attributeFilter:['class','style','hidden','data-panel']});}}
  }
  function check(){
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
  }
  W.__afkWinExclusiveCheck=check;
  (function start(n){if(el('giran-console')||el('town-interaction-container')||n>120){hook();check();setInterval(check,500);return;}setTimeout(()=>start(n+1),500);})(0);
})(window);
