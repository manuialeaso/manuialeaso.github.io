var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* Reuses the real map selectors and their existing handlers. No game-state writes. */
(function(){
 'use strict';var __pi=__P.e(16880);try{
 function mount(root,options={}){var __pi=__P.e(16873);try{
  const query=selector=>root.querySelector(selector),panel=query('#map-view-panel'),category=query('#map-category'),maps=query('#map-select');
  if(!panel||!category||!maps)return null;
  if(panel.dataset.mobileMapMounted==='true')return null;
  panel.dataset.mobileMapMounted='true';
  const controls=maps.parentElement;controls.id='lm-map-controls';
  category.setAttribute('aria-label','地區');maps.setAttribute('aria-label','目的地');
  function refresh(){var __pi=__P.e(16872);try{
   panel.dataset.safeArea=String(String(maps.value||'').startsWith('town_'));
  }finally{__P.x(__pi)}}
  for(const select of [category,maps])select.addEventListener('change',refresh);
  if(options.observe!==false&&typeof MutationObserver!=='undefined'){
   const observer=new MutationObserver(refresh);observer.observe(category,{childList:true,subtree:true});observer.observe(maps,{childList:true,subtree:true,attributes:true,attributeFilter:['selected']});
  }
  refresh();return {refresh};
 }finally{__P.x(__pi)}}
 function mountStatus(root,options={}){var __pi=__P.e(16879);try{
  const bar=root.querySelector('#status-icon-bar');if(!bar)return null;
  let stage=bar.parentElement;
  const doc=bar.ownerDocument;
  if(stage.querySelector('#lm-status-toggle'))return null;
  const toggle=doc.createElement('button');toggle.type='button';toggle.id='lm-status-toggle';
  toggle.setAttribute('aria-label','角色狀態');toggle.setAttribute('aria-controls','status-icon-bar');toggle.setAttribute('aria-expanded','false');
  toggle.innerHTML='<span aria-hidden="true">✧</span><small>0</small>';stage.appendChild(toggle);
  bar.setAttribute('role','group');bar.setAttribute('aria-label','目前角色狀態');
  function setExpanded(open){var __pi=__P.e(16874);try{stage.classList.toggle('lm-status-expanded',open);toggle.setAttribute('aria-expanded',String(open));}finally{__P.x(__pi)}}
  function refresh(){var __pi=__P.e(16875);try{const count=bar.querySelectorAll('.status-icon').length;toggle.querySelector('small').textContent=String(count);toggle.setAttribute('aria-label','角色狀態，'+count+' 項');bar.dataset.empty=String(!count);}finally{__P.x(__pi)}}
  toggle.addEventListener('click',()=>setExpanded(toggle.getAttribute('aria-expanded')!=='true'));
  // Keep the native nodes and their titles: the combat renderer owns buff durations.
  bar.addEventListener('click',event=>{var __pi=__P.e(16876);try{const icon=event.target.closest('.status-icon');if(!icon)return;bar.dataset.selectedStatus=icon.getAttribute('title')||icon.querySelector('img')?.alt||'';bar.querySelectorAll('.status-icon').forEach(el=>el.classList.toggle('lm-status-selected',el===icon));}finally{__P.x(__pi)}});
  function escape(event){var __pi=__P.e(16877);try{if(event.key==='Escape'&&toggle.getAttribute('aria-expanded')==='true'){setExpanded(false);toggle.focus();}}finally{__P.x(__pi)}}
  stage.addEventListener('keydown',escape);
  function moveTo(host){var __pi=__P.e(16878);try{
   if(stage===host)return;
   setExpanded(false);stage.removeEventListener('keydown',escape);
   stage=host;stage.append(bar,toggle);stage.addEventListener('keydown',escape);
  }finally{__P.x(__pi)}}
  if(options.observe!==false&&typeof MutationObserver!=='undefined')new MutationObserver(refresh).observe(bar,{childList:true});
  refresh();return {refresh,setExpanded,moveTo};
 }finally{__P.x(__pi)}}
 window.LineageAdventure={mount,mountStatus};
 if(!window.__LINEAGE_PREVIEW__){mount(document);window.LineageAdventure.status=mountStatus(document);}
}finally{__P.x(__pi)}})();
