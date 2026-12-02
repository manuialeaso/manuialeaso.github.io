var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());(function(){
  'use strict';var __pi=__P.e(54);try{
  const media=LineageMedia, config=LineageMediaPaths;
  const marker='[data-lm-src],[data-lm-href],[data-lm-poster]';
  const srcNames=['src','href','poster'];
  const nativeSet=Element.prototype.setAttribute;
  const remoteOrigin=media.mediaBase&&new URL(media.mediaBase).origin!==location.origin;
  function isRemote(value) {var __pi=__P.e(32);try{
    return remoteOrigin&&String(value).startsWith(media.mediaBase+'/')&&media.remoteKey(value);
  }finally{__P.x(__pi)}}
  function assign(el,name,value) {var __pi=__P.e(33);try{
    const target=media.active?media.route(value,document.baseURI):null;
    if ((target?.crossOrigin||isRemote(value)) && ('crossOrigin' in el)) el.crossOrigin='anonymous';
    nativeSet.call(el,name,target?target.url:value);
  }finally{__P.x(__pi)}}
  function hydrate(el) {var __pi=__P.e(34);try{
    for (const name of srcNames) {
      const value=el.getAttribute('data-lm-'+name);
      if (value===null) continue;
      el.removeAttribute('data-lm-'+name);
      assign(el,name,value);
    }
  }finally{__P.x(__pi)}}
  for (const [key,value] of Object.entries(config.css)) {
    const url=media.resolve(value);
    document.documentElement.style.setProperty(key,'url('+JSON.stringify(new URL(url,document.baseURI).href)+')');
  }
  // Parser-created elements hold their logical path until we can choose the correct origin.
  const observer=new MutationObserver(records=>{var __pi=__P.e(35);try{
    for(const record of records) for(const node of record.addedNodes) {
      if(node.nodeType!==1)continue;
      if(node.matches(marker))hydrate(node);
      node.querySelectorAll(marker).forEach(hydrate);
    }
  }finally{__P.x(__pi)}});
  observer.observe(document.documentElement,{childList:true,subtree:true});
  function finish() {var __pi=__P.e(36);try{document.querySelectorAll(marker).forEach(hydrate);observer.disconnect();}finally{__P.x(__pi)}}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',finish,{once:true});else finish();
  if(!media.active)return;
  const material=/assets\/|art-fix\/|art-v3\/|brace-art\/|guardring-art\/|public\/|dimension-map\/terrain\//;
  function css(text) {var __pi=__P.e(38);try{
    if(typeof text!=='string'||!material.test(text))return text;
    return text.replace(/url\(\s*(?:(["'])(.*?)\1|([^)"']+))\s*\)/gi,(raw,quote,a,b)=>{var __pi=__P.e(37);try{
      const target=media.route((a??b).trim(),document.baseURI);
      return target?'url('+JSON.stringify(target.url)+')':raw;
    }finally{__P.x(__pi)}});
  }finally{__P.x(__pi)}}
  function property(proto,name,transform,owner=proto) {var __pi=__P.e(40);try{
    const desc=Object.getOwnPropertyDescriptor(owner,name);
    if(!desc?.set||!desc.configurable)return;
    Object.defineProperty(proto,name,{...desc,set(value){var __pi=__P.e(39);try{desc.set.call(this,transform.call(this,value));}finally{__P.x(__pi)}}});
  }finally{__P.x(__pi)}}
  function source(value) {var __pi=__P.e(41);try{
    const target=media.route(value,document.baseURI);
    if((target?.crossOrigin||isRemote(value))&&'crossOrigin' in this&&this.crossOrigin!=='anonymous')this.crossOrigin='anonymous';
    return target?target.url:value;
  }finally{__P.x(__pi)}}
  property(HTMLImageElement.prototype,'src',source);
  property(HTMLMediaElement.prototype,'src',source);
  property(HTMLSourceElement.prototype,'src',source);
  property(HTMLVideoElement.prototype,'poster',source);
  const AudioOriginal=window.Audio;
  if(AudioOriginal)window.Audio=new Proxy(AudioOriginal,{construct(type,args){var __pi=__P.e(42);try{
    const el=new type();
    if(args.length)el.src=args[0];
    return el;
  }finally{__P.x(__pi)}},apply(type,that,args){var __pi=__P.e(43);try{const el=new type();if(args.length)el.src=args[0];return el;}finally{__P.x(__pi)}}});
  function mediaElement(el,name){var __pi=__P.e(44);try{
    return (name==='src'&&(el instanceof HTMLImageElement||el instanceof HTMLMediaElement||el instanceof HTMLSourceElement))||
      (name==='poster'&&el instanceof HTMLVideoElement)||(name==='href'&&(el.localName==='image'||el.localName==='link'));
  }finally{__P.x(__pi)}}
  Element.prototype.setAttribute=function(name,value){var __pi=__P.e(45);try{
    const key=String(name).toLowerCase();
    if(mediaElement(this,key)){assign(this,key,value);return;}
    return nativeSet.call(this,name,key==='style'?css(value):value);
  }finally{__P.x(__pi)}};
  const styles=CSSStyleDeclaration.prototype;
  const imageStyles=new Set(['background','backgroundImage','mask','maskImage','webkitMaskImage','borderImage','borderImageSource','listStyle','listStyleImage','content','cursor','cssText']);
  // CSSOM exposes named properties directly on each style object in Chromium.
  const inlineStyles=new WeakMap();
  for(const proto of [HTMLElement.prototype,SVGElement.prototype]){
    const descriptor=Object.getOwnPropertyDescriptor(proto,'style');
    if(!descriptor?.get||!descriptor.configurable)continue;
    Object.defineProperty(proto,'style',{...descriptor,get(){var __pi=__P.e(48);try{
      const original=descriptor.get.call(this);
      if(!inlineStyles.has(original)){
        const methods=new Map();
        inlineStyles.set(original,new Proxy(original,{
          get(target,key){var __pi=__P.e(46);try{
            const value=Reflect.get(target,key,target);
            if(typeof value!=='function')return value;
            if(!methods.has(value))methods.set(value,value.bind(target));
            return methods.get(value);
          }finally{__P.x(__pi)}},
          set(target,key,value){var __pi=__P.e(47);try{return Reflect.set(target,key,imageStyles.has(key)?css(value):value,target);}finally{__P.x(__pi)}}
        }));
      }
      return inlineStyles.get(original);
    }finally{__P.x(__pi)}},set(value){var __pi=__P.e(49);try{if(descriptor.set)descriptor.set.call(this,css(value));else descriptor.get.call(this).cssText=css(value);}finally{__P.x(__pi)}}});
  }
  const set=styles.setProperty;
  styles.setProperty=function(name,value,priority){var __pi=__P.e(50);try{return set.call(this,name,css(value),priority);}finally{__P.x(__pi)}};
  property(HTMLStyleElement.prototype,'textContent',css,Node.prototype);
  const html=Object.getOwnPropertyDescriptor(Element.prototype,'innerHTML');
  function markup(value) {var __pi=__P.e(51);try{
    if(typeof value!=='string'||!material.test(value)||!/<(?:img|audio|video|source|image|link|style)\b|style\s*=/i.test(value))return value;
    const inert=document.createElement('template');
    html.set.call(inert,value);
    for(const el of inert.content.querySelectorAll('img[src],audio[src],video[src],source[src],video[poster],image[href],link[href],[style],style')) {
      for(const key of srcNames)if(el.hasAttribute(key)&&mediaElement(el,key))assign(el,key,el.getAttribute(key));
      if(el.hasAttribute('style'))nativeSet.call(el,'style',css(el.getAttribute('style')));
      if(el.localName==='style')el.textContent=css(el.textContent);
    }
    return html.get.call(inert);
  }finally{__P.x(__pi)}}
  property(Element.prototype,'innerHTML',markup);
  const adjacent=Element.prototype.insertAdjacentHTML;
  Element.prototype.insertAdjacentHTML=function(pos,value){var __pi=__P.e(52);try{return adjacent.call(this,pos,markup(value));}finally{__P.x(__pi)}};
  const originalFetch=window.fetch.bind(window);
  window.fetch=function(input,init){var __pi=__P.e(53);try{
    const request=input instanceof Request?input:null;
    const method=(init?.method||request?.method||'GET').toUpperCase();
    if(!['GET','HEAD'].includes(method))return originalFetch(input,init);
    const target=media.route(request?request.url:String(input),document.baseURI);
    if(!target)return originalFetch(input,init);
    const opts=request?new Request(request,init):init||{};
    const options=request?{method:opts.method,headers:opts.headers,signal:opts.signal,cache:opts.cache,redirect:opts.redirect,integrity:opts.integrity}:opts;
    return originalFetch(target.url,{...options,...(target.crossOrigin?{mode:'cors',credentials:'omit'}:{})});
  }finally{__P.x(__pi)}};
}finally{__P.x(__pi)}})();
