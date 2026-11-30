/* 11-30 Ping：地圖列的按鈕、地圖名稱、事件文字太長時不要換行，依欄位寬度自動縮小字體，保持一行。 */
(function(){
 'use strict';
 const SEL=['#map-view-panel > .panel-header button','#lm-map-controls button','#map-category','#map-select',
  '#pride-floor-indicator','#merc-role-hint','#siege-timer','#afk-final-clock','#status-alerts','#growth-clock',
  '#lm-event-text','.lm-world-events','.ga-no-events'].join(',');
 const MIN=8,last=new WeakMap(),canvas=document.createElement('canvas').getContext('2d');
 function textOf(el){if(el.tagName==='SELECT'){const o=el.options[el.selectedIndex];return o?o.textContent:'';}return el.textContent;}
 function fit(el){
  if(!el.isConnected||el.offsetParent===null)return;
  // 11-30：快取鍵不能用元素自己的寬度——寬度跟著字體變（電腦版選單是自動寬度），縮字→變窄→再縮，會一路縮到最小
  const txt=textOf(el),key=txt+'|'+innerWidth+'|'+((el.closest('.panel')||document.body).clientWidth),prev=last.get(el);
  if(prev===key)return;
  if(el.id==='afk-final-clock'){   // 倒數框裡的字各有固定大小 → 整個框等比縮小
   el.style.removeProperty('zoom');const room=el.clientWidth,need=el.scrollWidth;
   if(room>0&&need>room+1)el.style.zoom=String(Math.max(.5,room/need));
   last.set(el,key);return;
  }
  el.style.removeProperty('font-size');
  const w=el.clientWidth;
  el.style.setProperty('white-space','nowrap','important');el.style.setProperty('text-overflow',el.tagName==='SELECT'?'ellipsis':'clip','important');
  const cs=getComputedStyle(el),base=parseFloat(cs.fontSize)||14;
  let need,room;
  if(el.tagName==='SELECT'){
   canvas.font=cs.fontWeight+' '+base+'px '+cs.fontFamily;
   need=canvas.measureText(txt).width;room=w-(parseFloat(cs.paddingLeft)||0)-(parseFloat(cs.paddingRight)||0)-22;
  }else{need=el.scrollWidth;room=el.clientWidth;}
  if(room>0&&need>room+1){
   const size=Math.max(MIN,Math.floor(base*room/need*10)/10);
   el.style.setProperty('font-size',size+'px','important');
   if(el.tagName!=='SELECT'&&el.scrollWidth>el.clientWidth+1&&size>MIN)el.style.setProperty('font-size',Math.max(MIN,size*el.clientWidth/el.scrollWidth-0.2)+'px','important');
  }
  last.set(el,key);
 }
 let queued=false;
 // 11-30 Ping：只改手機版（m-unified）；電腦版維持原樣，曾經縮過的字還原
 function clear(el){if(!last.has(el))return;last.delete(el);for(const k of ['font-size','white-space','text-overflow','zoom'])el.style.removeProperty(k);}
 function run(){queued=false;const phone=document.body.classList.contains('m-unified');document.querySelectorAll(SEL).forEach(el=>{try{phone?fit(el):clear(el);}catch(e){}});}
 function schedule(){if(!queued){queued=true;requestAnimationFrame(run);}}
 function start(){
  // 只看地圖標題列與世界事件列（不看整個遊戲畫面，避免戰鬥每幀的變動觸發重排）
  const mo=new MutationObserver(schedule),seen=new WeakSet();
  const watch=()=>{for(const q of ['#map-view-panel > .panel-header','.lm-worldbar','.ga-events','#lm-map-controls']){document.querySelectorAll(q).forEach(el=>{if(seen.has(el))return;seen.add(el);mo.observe(el,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class','hidden']});});}};
  watch();setInterval(()=>{watch();schedule();},2000);
  document.addEventListener('change',e=>{if(e.target&&e.target.matches&&e.target.matches(SEL))schedule();},true);
  window.addEventListener('resize',()=>{schedule();});
  schedule();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
