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
