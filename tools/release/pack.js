// 發版時合併程式：node pack.js <site>
//   只合併「頂層沒有宣告、沒有指令、不讀自己的 <script>」的檔案（多半是 (function(){...})() 包起來的外掛），照頁面原本順序、只併相鄰的。
//   每個檔案各自包在 try 裡，一個檔案出錯不會拖累後面的；會排微任務（Promise／async）的檔案一定放在一包的最後，執行順序跟分開載入時相同。
const fs=require('fs'),path=require('path'),crypto=require('crypto'),acorn=require('acorn');
const site=process.argv[2],CAP=Number(process.argv[3]||300)*1024,MIN_FILES=2;
const MICRO=/\basync\b|\bawait\b|\.then\s*\(|\bPromise\b|queueMicrotask/;
const cache={};
function info(p){
  if(cache[p])return cache[p];
  let src;try{src=fs.readFileSync(path.join(site,p),'utf8');}catch(e){return cache[p]={c:'missing'};}
  if(src.charCodeAt(0)===0xFEFF)src=src.slice(1);
  let c='ok',vars=0;
  if(/currentScript|script\[src|sourceMappingURL|document\.write\b/.test(src))c='selfref';
  else{let ast;try{ast=acorn.parse(src,{ecmaVersion:'latest',sourceType:'script'});}catch(e){c='parse';}
    if(ast)for(const n of ast.body){
      if(n.type==='ExpressionStatement'){if(n.directive){c='directive';break;}continue;}
      if(n.type==='EmptyStatement'||n.type==='IfStatement'||n.type==='TryStatement'||n.type==='BlockStatement')continue;
      if(n.type==='VariableDeclaration'&&n.kind==='var'){vars++;continue;}
      c=n.type;break;}}
  return cache[p]={c,src,micro:MICRO.test(src),vars,size:Buffer.byteLength(src)};
}
const members=new Set(),packs={},report={};
fs.rmSync(path.join(site,'packs'),{recursive:true,force:true});fs.mkdirSync(path.join(site,'packs'));
for(const page of ['index.html','dimension.html']){
  let html=fs.readFileSync(path.join(site,page),'utf8');
  const re=/<script\b([^>]*)><\/script>/g;let m,rows=[];
  while((m=re.exec(html))){const a=m[1],s=/\bsrc="([^"]+)"/.exec(a);if(!s)continue;
    const extra=a.replace(/\bsrc="[^"]+"/,'').trim(),url=s[1],p=url.split('?')[0];
    const ok=!/^(https?:)?\/\//.test(url)&&!extra&&info(p).c==='ok';
    rows.push({p,ok,idx:m.index,len:m[0].length});}
  // 相鄰的可合併檔分組：兩個 <script> 之間只能有空白或註解
  const groups=[];let cur=null;
  const gap=(a,b)=>html.slice(a.idx+a.len,b.idx).replace(/<!--[\s\S]*?-->/g,'').trim()==='';
  rows.forEach((r,i)=>{
    if(!r.ok){cur=null;return;}
    const f=info(r.p);
    if(cur&&gap(rows[i-1],r)&&cur.size+f.size<=CAP&&!cur.closed){cur.items.push(r);cur.size+=f.size;}
    else{cur={items:[r],size:f.size,closed:false};groups.push(cur);}
    if(f.micro)cur.closed=true;
  });
  let out='',pos=0,nPack=0,nIn=0;
  for(const g of groups){
    if(g.items.length<MIN_FILES)continue;
    let body='/* 合併檔（發版時自動產生，原始檔在各自的 .js）：'+g.items.map(r=>r.p).join(', ')+' */\n';
    for(const r of g.items){body+=';try{/*@ '+r.p+' */\n'+info(r.p).src+'\n}catch(e){try{console.error("[pack] '+r.p+'",e);}catch(_){}setTimeout(function(){throw e;},0);}\n';members.add(r.p);}
    const h=crypto.createHash('sha256').update(body).digest('hex').slice(0,12),name='packs/p-'+h+'.js';
    fs.writeFileSync(path.join(site,name),body);packs[name]=g.items.map(r=>r.p);
    const first=g.items[0],last=g.items[g.items.length-1];
    out+=html.slice(pos,first.idx)+'<script src="'+name+'?v='+h+'"></script>';pos=last.idx+last.len;nPack++;nIn+=g.items.length;
  }
  out+=html.slice(pos);
  const total=(out.match(/<script\b/g)||[]).length;
  out=out.replace(/var N=\d+,t=document\.getElementById\("afk-boot-t"\)/,'var N='+total+',t=document.getElementById("afk-boot-t")');
  fs.writeFileSync(path.join(site,page),out);
  report[page]={scriptsBefore:rows.length,packs:nPack,filesPacked:nIn,scriptTagsAfter:total};
}
fs.writeFileSync(path.join(site,'packs/members.json'),JSON.stringify({members:[...members].sort(),packs},null,1));
console.log(JSON.stringify(report),'pack files',Object.keys(packs).length,'vars-in-packed',[...members].filter(p=>info(p).vars).length);
