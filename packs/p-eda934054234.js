/* 合併檔（發版時自動產生，原始檔在各自的 .js）：merged/media-router.js, merged/media-dom.js, merged/save-summary.js, merged/transfer-client.js */
;try{/*@ merged/media-router.js */
(function(root){
  'use strict';
  const site=new URL('./',root.document?.baseURI||root.registration?.scope||root.location.href);
  function base(value) {
    if (!value) return '';
    const url=new URL(value,site);
    if (!['https:','http:'].includes(url.protocol)||url.username||url.password||url.search||url.hash) throw Error('部署網址格式錯誤');
    return url.href.replace(/\/+$/,'');
  }
  const mediaBase=base(root.LINEAGE_MEDIA_BASE), remote=mediaBase?new URL(mediaBase+'/'):site;
  const localServer=!!root.LINEAGE_LOCAL_SERVER;
  const data=root.LineageMediaPaths, locals=new Set(data.local), sets=new Map();
  const native=/^(?:assets|public|art-fix|art-v3|brace-art|guardring-art)\//;
  // 11-28：這些怪物的方向走路圖去掉了黑底（同路徑換新圖）。R2 圖片快取一年，加上版本參數讓玩過的人也拿到新圖。
  const refreshed=new Set(["卡魯塔", "土精靈王", "地之牙", "地靈之主", "夢幻之島地精靈王", "夢幻之島大鬼火", "夢幻之島水精靈王", "夢幻之島火炎蛋", "夢幻之島火精靈王", "夢幻之島閃電球", "夢幻之島風精靈王", "夢幻之島鬼火", "恐怖的火炎蛋", "水之牙", "水精靈王", "污染的地精靈", "深淵地靈", "深淵水靈", "深淵火靈", "深淵風靈", "火之牙", "火炎蛋", "火焰之靈魂(紅)", "火焰之靈魂(藍)", "火精靈王", "紅鬼魂", "象牙塔閃電球", "風之牙", "風精靈王", "風靈之主", "鬼魂"]);
  const refreshed1129=new Set(["底比斯 斯芬克斯", "火蜥蜴", "火焰戰士", "遺忘之島卡司特王", "水靈之主", "希爾黛斯"]);
  const refreshed1130=new Set(["底比斯 巴斯", "底比斯 曼陀羅草", "底比斯 聖甲蟲", "高等蜥蜴人", "地獄束縛犬"]);   // 11-30：五隻怪換上重畫的八方向走路圖（第 77 卷）   // 11-29：斯芬克斯重畫、火蜥蜴／火焰戰士／卡司特王換對的走路圖、水靈之主／希爾黛斯縮小（第 75 卷）
  // 11-29：11 套神聖衣待機翅膀改成會擺動（第 1 格以後改讀新的單張圖）。
  const saint1129=/^assets\/morphanim\/(?:白羊|金牛|雙子|巨蟹|獅子|處女|天秤|天蠍|摩羯|水瓶|雙魚)座聖衣・神[2F]?\/idle(?:_s)?_(?:[1-9]|1[0-3])\.png$/;
  function stamp(key){if(saint1129.test(key))return '?v=s1129';const m=/^assets\/anim\/([^/]+)\/d[0-7]\/walk_\d+\.(?:png|webp)$/.exec(key);if(!m)return '';if(refreshed1130.has(m[1]))return '?v=w1130';if(refreshed1129.has(m[1]))return '?v=w1129';return refreshed.has(m[1])&&key.endsWith('.png')?'?v=w1128b':'';}
  function has(key, dirs=data.dirs) {
    const pos=key.lastIndexOf('/'), dir=pos<0?'':key.slice(0,pos);
    if (!dirs||!Object.hasOwn(dirs,dir)) return false;
    const id=dirs[dir];
    let files=sets.get(id);
    if (!files) {files=new Set(data.sets[id].split('\n'));sets.set(id,files);}
    return files.has(key.slice(pos+1));
  }
  function localAlias(key){return data.convertedLocal&&has(key,data.convertedLocal);}
  function webpAlias(key){
    if(!data.allRasterIsWebp)return data.webp&&has(key,data.webp);
    return /\.(?:png|jpe?g|gif)$/i.test(key) && !/^dimension-map\/terrain\/m\d+\/p\d+\.png$/.test(key);
  }
  function keyFor(key) {
    if (locals.has(key)||localAlias(key)) return null;
    let found=key;
    if (!has(key)) {
      if (!native.test(key)||!/\.(?:png|webp)$/i.test(key)) return null;
      const stem=key.replace(/\.[^.]+$/,'');
      found=[stem+'.png',stem+'.webp',...(/^assets\/area\/1920x1080\//.test(key)?[stem+'.jpg']:[])].find(candidate=>has(candidate));
      if (!found) return null;
    }
    return webpAlias(found)?found+'.webp':data.actual[found]||found;
  }
  function underneath(url,dir) {
    if (url.origin!==dir.origin||!url.pathname.startsWith(dir.pathname)) return null;
    try {return decodeURIComponent(url.pathname.slice(dir.pathname.length));} catch {return null;}
  }
  // 12-02 效能：同一個網址每次寫進畫面都重新解析、查表一次（戰鬥中每秒上百次）。結果只跟網址有關，記下來重複用。
  const routeMemo=new Map();
  function route(value,relativeTo=site) {
    if (value instanceof URL)value=value.href;
    if (typeof value!=='string'||!value||/^(?:data:|blob:|#)/i.test(value)) return null;
    const mk=(relativeTo===site?'':String(relativeTo)+'\n')+value;
    if(routeMemo.has(mk)){const r=routeMemo.get(mk);return r?{url:r.url,key:r.key,crossOrigin:r.crossOrigin}:null;}
    const res=route0(value,relativeTo);
    if(routeMemo.size>6000)routeMemo.clear();
    routeMemo.set(mk,res);
    return res?{url:res.url,key:res.key,crossOrigin:res.crossOrigin}:null;
  }
  function route0(value,relativeTo) {
    let u;
    try {u=new URL(value,relativeTo);} catch {return null;}
    const input=underneath(u,site) ?? (u.origin===site.origin?underneath(u,new URL('/',site)):null);
    if (!input) return null;
    const inSite=localAlias(input);
    const key=inSite?input+'.webp':keyFor(input);
    if (!key) return null;
    const target=new URL(key.split('/').map(encodeURIComponent).join('/'),inSite?site:remote);
    target.search=u.search||stamp(key);target.hash=u.hash;
    return {url:target.href,key,crossOrigin:target.origin!==site.origin};
  }
  function resolve(value,relativeTo) {
    const r=route(value,relativeTo);return r?r.url:value;
  }
  function remoteKey(value) {
    let url;try{url=new URL(value,site);}catch{return null;}
    const key=underneath(url,remote);
    if (!key) return null;
    const original=key.endsWith('.webp')?key.slice(0,-5):null;
    return has(key)||original&&has(original)&&webpAlias(original)||Object.values(data.actual).includes(key)?key:null;
  }
  root.LineageMedia=Object.freeze({route,resolve,keyFor,remoteKey,site:site.href,mediaBase,active:!!mediaBase||!localServer});
  const traveler=base(root.LINEAGE_TRAVELER_BASE)||(localServer?site.origin+'/api/traveler':'https://lineage-heartbeat.manuialeaso.workers.dev');
  const serviceBase=localServer?site.origin+'/api':traveler;
  root.LineageSite=Object.freeze({localServer,traveler,sync:serviceBase+'/sync',
    rooms:base(root.LINEAGE_ROOMS_BASE)||serviceBase+'/rooms',roomsEnabled:root.LINEAGE_ROOMS_ENABLED===true});
})(self);

}catch(e){try{console.error("[pack] merged/media-router.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ merged/media-dom.js */
(function(){
  'use strict';
  const media=LineageMedia, config=LineageMediaPaths;
  const marker='[data-lm-src],[data-lm-href],[data-lm-poster]';
  const srcNames=['src','href','poster'];
  const nativeSet=Element.prototype.setAttribute;
  const remoteOrigin=media.mediaBase&&new URL(media.mediaBase).origin!==location.origin;
  function isRemote(value) {
    return remoteOrigin&&String(value).startsWith(media.mediaBase+'/')&&media.remoteKey(value);
  }
  function assign(el,name,value) {
    const target=media.active?media.route(value,document.baseURI):null;
    if ((target?.crossOrigin||isRemote(value)) && ('crossOrigin' in el)) el.crossOrigin='anonymous';
    nativeSet.call(el,name,target?target.url:value);
  }
  function hydrate(el) {
    for (const name of srcNames) {
      const value=el.getAttribute('data-lm-'+name);
      if (value===null) continue;
      el.removeAttribute('data-lm-'+name);
      assign(el,name,value);
    }
  }
  for (const [key,value] of Object.entries(config.css)) {
    const url=media.resolve(value);
    document.documentElement.style.setProperty(key,'url('+JSON.stringify(new URL(url,document.baseURI).href)+')');
  }
  // Parser-created elements hold their logical path until we can choose the correct origin.
  const observer=new MutationObserver(records=>{
    for(const record of records) for(const node of record.addedNodes) {
      if(node.nodeType!==1)continue;
      if(node.matches(marker))hydrate(node);
      node.querySelectorAll(marker).forEach(hydrate);
    }
  });
  observer.observe(document.documentElement,{childList:true,subtree:true});
  function finish() {document.querySelectorAll(marker).forEach(hydrate);observer.disconnect();}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',finish,{once:true});else finish();
  if(!media.active)return;
  const material=/assets\/|art-fix\/|art-v3\/|brace-art\/|guardring-art\/|public\/|dimension-map\/terrain\//;
  function css(text) {
    if(typeof text!=='string'||!material.test(text))return text;
    return text.replace(/url\(\s*(?:(["'])(.*?)\1|([^)"']+))\s*\)/gi,(raw,quote,a,b)=>{
      const target=media.route((a??b).trim(),document.baseURI);
      return target?'url('+JSON.stringify(target.url)+')':raw;
    });
  }
  function property(proto,name,transform,owner=proto) {
    const desc=Object.getOwnPropertyDescriptor(owner,name);
    if(!desc?.set||!desc.configurable)return;
    Object.defineProperty(proto,name,{...desc,set(value){desc.set.call(this,transform.call(this,value));}});
  }
  function source(value) {
    const target=media.route(value,document.baseURI);
    if((target?.crossOrigin||isRemote(value))&&'crossOrigin' in this&&this.crossOrigin!=='anonymous')this.crossOrigin='anonymous';
    return target?target.url:value;
  }
  property(HTMLImageElement.prototype,'src',source);
  property(HTMLMediaElement.prototype,'src',source);
  property(HTMLSourceElement.prototype,'src',source);
  property(HTMLVideoElement.prototype,'poster',source);
  const AudioOriginal=window.Audio;
  if(AudioOriginal)window.Audio=new Proxy(AudioOriginal,{construct(type,args){
    const el=new type();
    if(args.length)el.src=args[0];
    return el;
  },apply(type,that,args){const el=new type();if(args.length)el.src=args[0];return el;}});
  function mediaElement(el,name){
    return (name==='src'&&(el instanceof HTMLImageElement||el instanceof HTMLMediaElement||el instanceof HTMLSourceElement))||
      (name==='poster'&&el instanceof HTMLVideoElement)||(name==='href'&&(el.localName==='image'||el.localName==='link'));
  }
  Element.prototype.setAttribute=function(name,value){
    const key=String(name).toLowerCase();
    if(mediaElement(this,key)){assign(this,key,value);return;}
    return nativeSet.call(this,name,key==='style'?css(value):value);
  };
  const styles=CSSStyleDeclaration.prototype;
  const imageStyles=new Set(['background','backgroundImage','mask','maskImage','webkitMaskImage','borderImage','borderImageSource','listStyle','listStyleImage','content','cursor','cssText']);
  // CSSOM exposes named properties directly on each style object in Chromium.
  const inlineStyles=new WeakMap();
  for(const proto of [HTMLElement.prototype,SVGElement.prototype]){
    const descriptor=Object.getOwnPropertyDescriptor(proto,'style');
    if(!descriptor?.get||!descriptor.configurable)continue;
    Object.defineProperty(proto,'style',{...descriptor,get(){
      const original=descriptor.get.call(this);
      if(!inlineStyles.has(original)){
        const methods=new Map();
        inlineStyles.set(original,new Proxy(original,{
          get(target,key){
            const value=Reflect.get(target,key,target);
            if(typeof value!=='function')return value;
            if(!methods.has(value))methods.set(value,value.bind(target));
            return methods.get(value);
          },
          set(target,key,value){return Reflect.set(target,key,imageStyles.has(key)?css(value):value,target);}
        }));
      }
      return inlineStyles.get(original);
    },set(value){if(descriptor.set)descriptor.set.call(this,css(value));else descriptor.get.call(this).cssText=css(value);}});
  }
  const set=styles.setProperty;
  styles.setProperty=function(name,value,priority){return set.call(this,name,css(value),priority);};
  property(HTMLStyleElement.prototype,'textContent',css,Node.prototype);
  const html=Object.getOwnPropertyDescriptor(Element.prototype,'innerHTML');
  function markup(value) {
    if(typeof value!=='string'||!material.test(value)||!/<(?:img|audio|video|source|image|link|style)\b|style\s*=/i.test(value))return value;
    const inert=document.createElement('template');
    html.set.call(inert,value);
    for(const el of inert.content.querySelectorAll('img[src],audio[src],video[src],source[src],video[poster],image[href],link[href],[style],style')) {
      for(const key of srcNames)if(el.hasAttribute(key)&&mediaElement(el,key))assign(el,key,el.getAttribute(key));
      if(el.hasAttribute('style'))nativeSet.call(el,'style',css(el.getAttribute('style')));
      if(el.localName==='style')el.textContent=css(el.textContent);
    }
    return html.get.call(inert);
  }
  property(Element.prototype,'innerHTML',markup);
  const adjacent=Element.prototype.insertAdjacentHTML;
  Element.prototype.insertAdjacentHTML=function(pos,value){return adjacent.call(this,pos,markup(value));};
  const originalFetch=window.fetch.bind(window);
  window.fetch=function(input,init){
    const request=input instanceof Request?input:null;
    const method=(init?.method||request?.method||'GET').toUpperCase();
    if(!['GET','HEAD'].includes(method))return originalFetch(input,init);
    const target=media.route(request?request.url:String(input),document.baseURI);
    if(!target)return originalFetch(input,init);
    const opts=request?new Request(request,init):init||{};
    const options=request?{method:opts.method,headers:opts.headers,signal:opts.signal,cache:opts.cache,redirect:opts.redirect,integrity:opts.integrity}:opts;
    return originalFetch(target.url,{...options,...(target.crossOrigin?{mode:'cors',credentials:'omit'}:{})});
  };
})();

}catch(e){try{console.error("[pack] merged/media-dom.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ merged/save-summary.js */
/* Derive metadata from the exact characters and shared stores being sent. */
(function (root) {
  'use strict';
  function shortId(value) {
    const text=String(value);
    return encodeURIComponent(JSON.stringify(text).slice(1,-1)).length<=40 ? text : root.LineageIdentityDigest(text).slice(0,40);
  }
  function summary(bundle, singleRole) {
    const bridge=root.LineageSaveBridge, keys=bundle?.keys || {};
    const chars=[], seen=new Set(), duplicates=new Set(), high=new Set();
    const slots=new Set(), allyCopies=new Map(), shared=new Map();
    const ac={quarantine:0,sealed:0};
    function item(it) {
      if (!it || typeof it!=='object') return;
      const def=typeof DB!=='undefined' && DB.items[it.id] || (root.LineageCurrentProfile && bridge.itemDefinition(root.LineageCurrentProfile,String(it.id)));
      const flags=root.LineageItemAudit.item(it,def);
      if(flags.sealed) ac.sealed++;
      if(it.uid==null || it.uid==='') return;
      const id=shortId(it.uid);
      if(seen.has(id) && duplicates.size<20) duplicates.add(id);
      seen.add(id);
      if(flags.high && high.size<100) high.add(id);
    }
    function equipment(actor) {
      Object.values(actor?.eq||{}).forEach(item);
      const mio=actor?.afkMio;
      for(const [slot,rank] of Object.entries(mio?.cards||{}))
        if(Number(rank)>=6 && !root.LineageItemAudit.validStamp(mio.acg?.[slot])) ac.sealed++;
    }
    function role(data,slot) {
      const p=data?.p;
      if(!p?.cls) return;
      const id=shortId(String(p.enSeed??('slot-'+slot))+':'+p.cls);
      chars.push({id,play:Number(p.afkPlay?.ms)||0,lv:Number(p.lv)||0});
      ac.quarantine+=Array.isArray(p.afkAc?.q)?p.afkAc.q.length:0;
      (p.inv||[]).forEach(item);
      equipment(p);
      if(singleRole) return;
      for(const ally of p.allies||[]) {
        if(!ally) continue;
        if(ally._slot==null) equipment(ally);
        else allyCopies.set(String(ally._slot),ally);
      }
      const suffix=p.classicMode?'_classic':'';
      if(data.wh?.items) shared.set('lineage_idle_warehouse'+suffix,data.wh);
      if(Array.isArray(data.pets)) shared.set('fb5_pet_roster'+suffix,data.pets);
    }
    function decoded(raw,key) {
      try {return bridge.decode(raw).value;}
      catch {root.GiranDiagnostics?.record('存檔摘要','無法讀取 '+key);return null;}
    }
    if(singleRole) role(singleRole,'guest');
    else {
      for(const key of bridge.roleKeys(keys)) {
        if(key==='lineage_idle_save' && keys.lineage_idle_save_1) continue;
        const slot=key.split('_')[3]||'1', data=decoded(keys[key],key);
        if(data?.p) {slots.add(slot);role(data,slot);}
      }
      for(const [slot,ally] of allyCopies) if(!slots.has(slot)) equipment(ally);
      for(const key of Object.keys(keys)) {
        if(!/^(?:lineage_idle_warehouse|fb5_pet_roster)(?:_classic|_tradonly|_trad)?$/.test(key)) continue;
        const data=decoded(keys[key],key);
        if(data) shared.set(key,data);
      }
      for(const [key,data] of shared) {
        if(key.startsWith('fb5_pet_roster') && Array.isArray(data)) data.forEach(equipment);
        else if(Array.isArray(data.items)) data.items.forEach(item);
      }
    }
    const value={v:1,chars:chars.slice(0,32),dup:[...duplicates],uids:[...high],ac};
    const encode=()=>encodeURIComponent(JSON.stringify(value));
    let header=encode();
    while(header.length>6000 && (value.uids.length||value.dup.length)) {
      (value.uids.length?value.uids:value.dup).pop();
      header=encode();
    }
    return header;
  }
  root.LineageSaveSummary=Object.freeze({bundle:pack=>summary(pack,null),role:data=>summary(null,data)});
})(window);

}catch(e){try{console.error("[pack] merged/save-summary.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ merged/transfer-client.js */
(function(){
  'use strict';
  const format=/^[A-HJKMNP-Z2-9]{8}$/;
  const normalize=code=>String(code||'').toUpperCase().replace(/[\s-]/g,'');
  const excluded=new Set(['afk_hb_id','afk_mkt_jr','afk_mkt_done','afk_clock_v1','fb5_active_role_sessions_v1','lineage_growth_transaction_backup_v1','lineage_admin_receipts_v1']);
  function forCode(keys) {
    return Object.fromEntries(Object.entries(keys).filter(([k])=>!excluded.has(k)&&!k.startsWith('afk_diag_')));
  }
  function receive(pack,storage) {
    if(!pack?.keys||Array.isArray(pack.keys)||typeof pack.keys!=='object'||(pack.keyCount!=null&&Object.keys(pack.keys).length!==pack.keyCount))throw Error('轉移存檔不完整');
    const keys=forCode(pack.keys);
    for(const name of ['afk_hb_id','afk_mkt_jr','afk_mkt_done']){
      const existing=storage.getItem(name);
      if(existing!==null)keys[name]=existing;
    }
    return {...pack,keyCount:Object.keys(keys).length,keys};
  }
  async function error(res) {
    const data=await res.json().catch(()=>({}));
    return Object.assign(new Error(data.error||'連線服務回應 '+res.status),{status:res.status});
  }
  async function identityHeaders() {
    const id=await window.AFK_HEARTBEAT?.ensureId();
    if(!id?.uid||!id.token)throw Object.assign(Error('無法取得旅人身分，請稍後再試。'),{status:401});
    return {'x-hb-uid':id.uid,'x-hb-token':id.token};
  }
  async function packBody(text) {
    const plain=new Blob([text],{type:'application/octet-stream'});
    return typeof CompressionStream==='undefined'?plain:await new Response(plain.stream().pipeThrough(new CompressionStream('gzip'))).blob();
  }
  async function unpackText(res) {
    const bytes=new Uint8Array(await res.arrayBuffer());
    if(bytes[0]!==31||bytes[1]!==139)return new TextDecoder().decode(bytes);
    if(typeof DecompressionStream==='undefined')throw Error('瀏覽器無法解開壓縮存檔，請更新瀏覽器');
    return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  }
  async function put(text) {
    const headers={'Content-Type':'application/octet-stream',...await identityHeaders(),
      'x-save-summary':LineageSaveSummary.bundle(JSON.parse(text))};
    const res=await fetch(LineageSite.traveler+'/xfer/put',{method:'POST',credentials:'omit',headers,body:await packBody(text)});
    if(!res.ok)throw await error(res);
    const code=normalize((await res.json()).code);
    if(!format.test(code))throw Error('伺服器傳回的轉移碼格式有誤');
    return code;
  }
  async function get(input) {
    const code=normalize(input);
    if(!format.test(code))throw Error('請輸入 8 碼轉移碼');
    const res=await fetch(LineageSite.traveler+'/xfer/get?code='+code,{cache:'no-store',credentials:'omit'});
    if(res.status===404)throw Object.assign(new Error('找不到轉移碼，請確認代碼、有效時間與使用次數'),{status:404});
    if(!res.ok)throw await error(res);
    return unpackText(res);
  }
  window.LineageTransfer=Object.freeze({put,get,identityHeaders,packBody,unpackText,error,normalize,valid:code=>format.test(normalize(code)),forCode,receive});
})();

}catch(e){try{console.error("[pack] merged/transfer-client.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
