import json, os, re, time, urllib.request, urllib.parse, concurrent.futures
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P='http://127.0.0.1:7890'
O=urllib.request.build_opener(urllib.request.ProxyHandler({'http':P,'https':P}))
O.addheaders=[('User-Agent','guobao.org cultural image curator/1.0 (https://guobao.org; ops@guobao.org)')]
def api(host,params,tries=4):
    url='https://'+host+'/w/api.php?'+urllib.parse.urlencode(params)
    for i in range(tries):
        try:
            with O.open(url,timeout=30) as r: return json.loads(r.read().decode())
        except Exception: time.sleep(1.5+i*1.5)
    return {}
def fm(p):
    t=open(os.path.join(ROOT,p),encoding='utf8').read()
    m=re.match(r'^---\n(.*?)\n---',t,re.S); body=m.group(1) if m else ''
    def g(k):
        mm=re.search(r'^'+k+r':\s*"?(.*?)"?\s*$',body,re.M); return mm.group(1).strip() if mm else ''
    return g('name'),g('museum')
man=json.load(open(os.path.join(ROOT,'data/image-manifest.json'),encoding='utf8'))
covered={x['itemId'] for x in man['images'] if x.get('itemSite')=='relics'}
ids=[f[:-3] for f in os.listdir(os.path.join(ROOT,'src/content/zh/relics')) if f.endswith('.md')]
missing=[i for i in ids if i not in covered]
def core(zh):
    c=re.sub(r'^(新石器时代|旧石器时代|战国|秦代|秦|西汉|东汉|西晋|东晋|南北朝|北齐|北周|隋代|隋|唐代|唐|五代|北宋|南宋|宋代|宋|辽代|辽|金代|金|元代|元|明代|明|清代|清|商代|商|西周|东周|春秋|吴)','',zh)
    c=re.sub(r'^(仰韶文化|马家窑文化|龙山文化|良渚文化|红山文化|河姆渡文化)','',c)
    c=re.sub(r'^[“"][^”"]+[”"]款?','',c)
    c=re.sub(r'[（(].*?[)）]','',c)
    return c
def work(id):
    zh,_=fm(f'src/content/zh/relics/{id}.md'); en,_=fm(f'src/content/en/relics/{id}.md')
    qs=[]
    for q in [zh,core(zh),en]:
        if q and q not in qs: qs.append(q)
    out=[]
    for q in qs[:3]:
        lang='en' if not re.search(r'[\u4e00-\u9fff]',q) else 'zh'
        d=api(lang+'.wikipedia.org',{'action':'query','format':'json','list':'search','srsearch':q,'srlimit':'3','srprop':''})
        for h in d.get('query',{}).get('search',[])[:2]:
            t=h['title']
            if any(x['page']==t for x in out): continue
            pg=api(lang+'.wikipedia.org',{'action':'query','format':'json','redirects':'1','titles':t,'prop':'pageimages|images','piprop':'original|thumbnail|name','pithumbsize':'1600','pilimit':'1','imlimit':'20'})
            p=next(iter(pg.get('query',{}).get('pages',{}).values()),{})
            w={'lang':lang,'page':p.get('title',t),'file':p.get('pageimage',''),'images':[im['title'] for im in p.get('images',[]) if im.get('title','').lower().endswith(('.jpg','.jpeg','.png'))][:20]}
            if w['file'] or w['images']: out.append(w)
        time.sleep(0.2)
    return out
res={}
with concurrent.futures.ThreadPoolExecutor(max_workers=2) as ex:
    futs={ex.submit(work,id):id for id in missing}
    for i,f in enumerate(concurrent.futures.as_completed(futs)):
        res[futs[f]]=f.result()
        if i%15==0: print('searched',i,flush=True)
files={}
for id,ws in res.items():
    for w in ws:
        if w.get('file'): files['File:'+w['file']]=1
        for im in w.get('images',[]): files[im]=1
titles=list(files)
print('files',len(titles),flush=True)
meta={}
for s in range(0,len(titles),40):
    chunk=titles[s:s+40]
    d=api('commons.wikimedia.org',{'action':'query','format':'json','titles':'|'.join(chunk),'prop':'imageinfo','iiprop':'url|extmetadata|size|mime','iiurlwidth':'1600'})
    q=d.get('query',{}); pages=q.get('pages',{}); norm={}
    for n in q.get('normalized',[]): norm[n['from']]=n['to']
    for n in q.get('redirects',[]): norm[n['from']]=n['to']
    byt={p['title']:p for p in pages.values()}
    for t in chunk:
        tg=norm.get(t,t); tg=norm.get(tg,tg); p=byt.get(tg) or byt.get(t) or {}
        ii=(p.get('imageinfo') or [{}])[0]; em=ii.get('extmetadata',{})
        def val(k): return re.sub('<[^>]+>','',em.get(k,{}).get('value') or '').strip()
        meta[t]={'title':p.get('title',t),'mime':ii.get('mime',''),'width':ii.get('width',0),'height':ii.get('height',0),'url':ii.get('url',''),'thumb':ii.get('thumburl',''),'page':ii.get('descriptionurl',''),'license':val('LicenseShortName'),'artist':val('Artist')[:200],'desc':val('ImageDescription')[:400],'credit':val('Credit')[:150]}
    time.sleep(0.3)
json.dump({'results':res,'meta':meta},open(os.path.join(ROOT,'data/image-candidates-relics-wikipedia.json'),'w',encoding='utf8'),ensure_ascii=False,indent=1)
print('done',len(meta),flush=True)