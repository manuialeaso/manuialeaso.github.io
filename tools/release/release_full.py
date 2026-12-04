# 整包發版：在「已經放好要發的檔案」的工作目錄裡執行。重算兩個入口頁所有 js/css 的 ?v=、程式清單、靜態安裝清單、sw 與 version。
import json,hashlib,re,datetime,os,sys
root=sys.argv[1];os.chdir(root)
sha=lambda p:hashlib.sha256(open(p,'rb').read()).hexdigest()
TYPE={'js':'text/javascript; charset=utf-8','mjs':'text/javascript; charset=utf-8','css':'text/css; charset=utf-8','json':'application/json; charset=utf-8'}
html={f:open(f,encoding='utf-8').read() for f in ['index.html','dimension.html']}
man=json.load(open('merged/program-manifest.json',encoding='utf-8'))
st=json.load(open('static-installation.json',encoding='utf-8'))
refs=set();missing=[];changed=0
pat=re.compile(r'((?:src|href)=")([^"?#]+\.(?:js|mjs|css))\?v=([0-9a-f]{12})(")')
for k in html:
    def sub(m):
        global changed
        path=m.group(2)
        if re.match(r'^(https?:)?//',path): return m.group(0)
        if not os.path.isfile(path): missing.append((k,path)); return m.group(0)
        v=sha(path)[:12]; refs.add(path)
        if v!=m.group(3): changed+=1
        return m.group(1)+path+'?v='+v+m.group(4)
    html[k]=pat.sub(sub,html[k])
    # 12-04：小百科這類延後載入的檔案寫在 window.__AFK_LAZY_SRC 字串裡，也要重算 ?v=
    lazy=re.compile(r'("|\')([^"\'?#\s]+\.(?:js|css))\?v=([0-9a-f]{12})(\1)')
    html[k]=re.sub(r'window\.__AFK_LAZY_SRC=\{[^<]*?\};',lambda mm:lazy.sub(sub,mm.group(0)),html[k])
if missing: print('MISSING FILES referenced by html:',missing[:10]); sys.exit(1)
for k in html: open(k,'w',encoding='utf-8').write(html[k])
by={}
for e in man['files']:
    p=e['url'].split('?')[0]
    if os.path.isfile(p): by[p]=e
    else: print('drop manifest (file gone):',p)
# 合併檔（packtool/pack.js 產生）：已經併進合併檔、兩個入口頁都不再直接引用的原始檔，從程式清單拿掉（清單上限 600 筆，修復功能會照清單逐一下載）
if os.path.isfile('packs/members.json'):
    packed=set(json.load(open('packs/members.json',encoding='utf-8'))['members'])
    gone=[p for p in list(by) if p in packed and p not in refs]
    for p in gone: del by[p]
    print('packed members dropped from manifest:',len(gone))
for p in sorted(refs):
    if p not in by: by[p]={'url':p,'sha256':'','type':TYPE.get(p.rsplit('.',1)[-1],'application/octet-stream')}; print('NEW manifest',p)
for p,e in by.items():
    h=sha(p); had='?v=' in e['url'] or p in refs
    e['sha256']=h; e['url']=p+'?v='+h[:12] if had else p
man['files']=sorted(by.values(),key=lambda e:e['url'])
open('merged/program-manifest.json','w',encoding='utf-8').write(json.dumps(man,ensure_ascii=False,indent=2)+'\n')
mh=sha('merged/program-manifest.json')
sw=open('sw.js',encoding='utf-8').read()
sw,n1=re.subn(r"const CODE_VERSION = 'code-[0-9a-f]+'","const CODE_VERSION = 'code-%s'"%mh[:12],sw)
sw,n2=re.subn(r"const BUILD_ID     = 'giran-0\.8\.25-[0-9a-f]+'","const BUILD_ID     = 'giran-0.8.25-%s'"%mh[:6],sw)
assert n1==1 and n2==1,(n1,n2)
open('sw.js','w',encoding='utf-8').write(sw)
vj=json.load(open('version.json',encoding='utf-8'))
vj['code']='code-'+mh[:12];vj['build']='giran-0.8.25-'+mh[:12]
vj['buildAt']=(datetime.datetime.now(datetime.timezone.utc)+datetime.timedelta(hours=8)).strftime('%Y-%m-%d %H:%M')
open('version.json','w',encoding='utf-8').write(json.dumps(vj,ensure_ascii=False,separators=(',',':')))
st['build']='giran-0.8.25-'+mh[:12]
for p in list(st['files'].keys()):
    if not os.path.isfile(p): del st['files'][p]; print('drop static (file gone):',p)
for p in list(by.keys())+['index.html','dimension.html','sw.js','version.json','merged/program-manifest.json']:
    st['files'][p]=[os.path.getsize(p),sha(p)]
open('static-installation.json','w',encoding='utf-8').write(json.dumps(st,ensure_ascii=False,separators=(',',':')))
# 驗證
bad=0
for k in html:
    for m in pat.finditer(open(k,encoding='utf-8').read()):
        p=m.group(2)
        if re.match(r'^(https?:)?//',p): continue
        if sha(p)[:12]!=m.group(3): bad+=1
for e in man['files']:
    p=e['url'].split('?')[0]
    if sha(p)!=e['sha256']: bad+=1
print('html refs',len(refs),'updated ?v',changed,'manifest',len(man['files']),'verify bad',bad,'code',mh[:12])
sys.exit(1 if bad else 0)
