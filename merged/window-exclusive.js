'use strict';
// 12-01 Ping：電腦版自由模式，視窗會疊在一起（血盟／功能視窗和 NPC 互動視窗：攻城、黑市…同時開著，互相蓋住）。
//   規則：兩種浮動視窗同一時間只留一個——後開的留下，先開的自動關掉。
//   只在兩者都是浮動視窗（position: fixed）時處理；舊版次元的互動區是畫面的一部分，不受影響。
(function(W){
  if(W.__afkWinExclusive)return;W.__afkWinExclusive=true;
  const CON='giran-console',IT='town-interaction-container';
  const el=id=>document.getElementById(id);
  const shown=e=>{if(!e||e.hidden)return false;const s=getComputedStyle(e);if(s.display==='none'||s.visibility==='hidden')return false;const r=e.getBoundingClientRect();return r.width>0&&r.height>0;};
  const floating=e=>!!e&&getComputedStyle(e).position==='fixed';
  const close={
    [CON]:()=>{const b=el('giran-close');if(b)b.click();},
    [IT]:()=>{try{if(typeof W.closeNpcInteraction==='function')W.closeNpcInteraction();else{const b=el('town-interaction-close');if(b)b.click();}}catch(e){}}
  };
  const was={[CON]:false,[IT]:false};
  let busy=false;
  function check(){
    if(busy)return;busy=true;
    try{
      const a=el(CON),b=el(IT);const now={[CON]:shown(a),[IT]:shown(b)};
      if(now[CON]&&now[IT]&&floating(a)&&floating(b)){
        // 剛打開的那個留下；兩個同時出現時保留互動視窗（通常是從血盟、功能視窗點進去的）
        const keep=(!was[IT]&&now[IT])?IT:(!was[CON]&&now[CON])?CON:IT;
        const drop=keep===IT?CON:IT;
        close[drop]();now[drop]=shown(el(drop));
      }
      was[CON]=now[CON];was[IT]=now[IT];
    }catch(e){}
    busy=false;
  }
  function watch(){
    const a=el(CON),b=el(IT);if(!a||!b)return false;
    const mo=new MutationObserver(()=>{requestAnimationFrame(check);});
    [a,b].forEach(x=>mo.observe(x,{attributes:true,attributeFilter:['class','style','hidden','data-panel']}));
    check();setInterval(check,500);return true;
  }
  (function wait(n){if(watch()||n>120)return;setTimeout(()=>wait(n+1),500);})(0);
})(window);
