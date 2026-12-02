var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());(function(root){
  'use strict';var __pi=__P.e(31);try{
  const site=new URL('./',root.document?.baseURI||root.registration?.scope||root.location.href);
  function base(value) {var __pi=__P.e(22);try{
    if (!value) return '';
    const url=new URL(value,site);
    if (!['https:','http:'].includes(url.protocol)||url.username||url.password||url.search||url.hash) throw Error('部署網址格式錯誤');
    return url.href.replace(/\/+$/,'');
  }finally{__P.x(__pi)}}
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
  function stamp(key){var __pi=__P.e(23);try{if(saint1129.test(key))return '?v=s1129';const m=/^assets\/anim\/([^/]+)\/d[0-7]\/walk_\d+\.(?:png|webp)$/.exec(key);if(!m)return '';if(refreshed1130.has(m[1]))return '?v=w1130';if(refreshed1129.has(m[1]))return '?v=w1129';return refreshed.has(m[1])&&key.endsWith('.png')?'?v=w1128b':'';}finally{__P.x(__pi)}}
  function has(key) {var __pi=__P.e(24);try{
    const pos=key.lastIndexOf('/'), dir=key.slice(0,pos);
    if (!Object.hasOwn(data.dirs,dir)) return false;
    const id=data.dirs[dir];
    let files=sets.get(id);
    if (!files) {files=new Set(data.sets[id].split('\n'));sets.set(id,files);}
    return files.has(key.slice(pos+1));
  }finally{__P.x(__pi)}}
  function keyFor(key) {var __pi=__P.e(25);try{
    if (locals.has(key)) return null;
    let found=key;
    if (!has(key)) {
      if (!native.test(key)||!/\.(?:png|webp)$/i.test(key)) return null;
      const stem=key.replace(/\.[^.]+$/,'');
      found=[stem+'.png',stem+'.webp',...(/^assets\/area\/1920x1080\//.test(key)?[stem+'.jpg']:[])].find(has);
      if (!found) return null;
    }
    return data.actual[found]||found;
  }finally{__P.x(__pi)}}
  function underneath(url,dir) {var __pi=__P.e(26);try{
    if (url.origin!==dir.origin||!url.pathname.startsWith(dir.pathname)) return null;
    try {return decodeURIComponent(url.pathname.slice(dir.pathname.length));} catch {return null;}
  }finally{__P.x(__pi)}}
  // 12-02 效能：同一個網址每次寫進畫面都重新解析、查表一次（戰鬥中每秒上百次）。結果只跟網址有關，記下來重複用。
  const routeMemo=new Map();
  function route(value,relativeTo=site) {var __pi=__P.e(27);try{
    if (value instanceof URL)value=value.href;
    if (typeof value!=='string'||!value||/^(?:data:|blob:|#)/i.test(value)) return null;
    const mk=(relativeTo===site?'':String(relativeTo)+'\n')+value;
    if(routeMemo.has(mk)){const r=routeMemo.get(mk);return r?{url:r.url,key:r.key,crossOrigin:r.crossOrigin}:null;}
    const res=route0(value,relativeTo);
    if(routeMemo.size>6000)routeMemo.clear();
    routeMemo.set(mk,res);
    return res?{url:res.url,key:res.key,crossOrigin:res.crossOrigin}:null;
  }finally{__P.x(__pi)}}
  function route0(value,relativeTo) {var __pi=__P.e(28);try{
    let u;
    try {u=new URL(value,relativeTo);} catch {return null;}
    const input=underneath(u,site) ?? (u.origin===site.origin?underneath(u,new URL('/',site)):null);
    if (!input) return null;
    const key=keyFor(input);
    if (!key) return null;
    const target=new URL(key.split('/').map(encodeURIComponent).join('/'),remote);
    target.search=u.search||stamp(key);target.hash=u.hash;
    return {url:target.href,key,crossOrigin:target.origin!==site.origin};
  }finally{__P.x(__pi)}}
  function resolve(value,relativeTo) {var __pi=__P.e(29);try{
    const r=route(value,relativeTo);return r?r.url:value;
  }finally{__P.x(__pi)}}
  function remoteKey(value) {var __pi=__P.e(30);try{
    let url;try{url=new URL(value,site);}catch{return null;}
    const key=underneath(url,remote);
    if (!key) return null;
    return has(key)||Object.values(data.actual).includes(key)?key:null;
  }finally{__P.x(__pi)}}
  root.LineageMedia=Object.freeze({route,resolve,keyFor,remoteKey,site:site.href,mediaBase,active:!!mediaBase||!localServer});
  const traveler=base(root.LINEAGE_TRAVELER_BASE)||(localServer?site.origin+'/api/traveler':'https://lineage-heartbeat.manuialeaso.workers.dev');
  const serviceBase=localServer?site.origin+'/api':traveler;
  root.LineageSite=Object.freeze({localServer,traveler,sync:serviceBase+'/sync',
    rooms:base(root.LINEAGE_ROOMS_BASE)||serviceBase+'/rooms',roomsEnabled:root.LINEAGE_ROOMS_ENABLED===true});
}finally{__P.x(__pi)}})(self);
