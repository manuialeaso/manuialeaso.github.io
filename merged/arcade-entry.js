var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());(function(W){'use strict';var __pi=__P.e(18694);try{
 let loading=null,request=0;
 function assets(){var __pi=__P.e(18693);try{if(W.LineageArcade)return Promise.resolve();if(loading)return loading;
  loading=(async()=>{const t=document.getElementById('arcade-assets');if(!t)throw Error('遊戲檔案清單遺失');
   for(const item of t.content.querySelectorAll('link,script')){
    const url=item.getAttribute('src')||item.getAttribute('href');
    if(document.head.querySelector('[data-arcade-asset="'+url+'"]'))continue;
    await new Promise((resolve,reject)=>{var __pi=__P.e(18692);try{const el=document.createElement(item.tagName.toLowerCase());el.dataset.arcadeAsset=url;
     if(item.tagName==='SCRIPT'){el.src=url;el.async=false;}else{el.rel='stylesheet';el.href=url;}
     el.onload=resolve;el.onerror=()=>{var __pi=__P.e(18691);try{el.remove();reject(Error('遊戲檔案載入失敗，請重試'));}finally{__P.x(__pi)}};document.head.appendChild(el);
    }finally{__P.x(__pi)}});
   }
  })().catch(e=>{loading=null;throw e;});return loading;
 }finally{__P.x(__pi)}}
 W.LineageArcadeEntry={cancel(){request++;},async open(game){const p=typeof player==='undefined'?null:player;if(!p||!p.cls||p.classicMode)return;
  const n=++request,w=document.getElementById('afk-gh-win');let note=w&&w.querySelector('.arcade-loading');if(w&&!note){note=document.createElement('p');note.className='gh-msg arcade-loading';w.appendChild(note);}if(note)note.textContent='正在載入牌桌…';
  try{await assets();if(n===request&&player===p&&(!w||w.style.display!=='none'))W.LineageArcade.open(game);}
  catch(e){if(note&&n===request)note.textContent=e.message;}
  finally{if(note&&W.LineageArcade)note.remove();}
 }};
}finally{__P.x(__pi)}})(window);
