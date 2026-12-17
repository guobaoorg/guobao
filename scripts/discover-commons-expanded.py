import urllib.request, urllib.parse, json, os, re, time, concurrent.futures
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PROXY='http://127.0.0.1:7890'
o=urllib.request.build_opener(urllib.request.ProxyHandler({'http':PROXY,'https':PROXY}))
o.addheaders=[('User-Agent','guobao.org cultural image curator/1.0 (https://guobao.org; ops@guobao.org)')]
def get(url, tries=3):
    for i in range(tries):
        try:
            with o.open(url,timeout=25) as r: return json.loads(r.read().decode())
        except Exception: time.sleep(1+i)
    return {}
allowed=re.compile(r'^(cc0|public domain|pd|cc by(-sa)?\s*\d(\.\d)?)$',re.I)
def okmeta(m): return m and allowed.match(m.get('license','')) and m.get('width',0)>=600 and ('image/jpeg' in m.get('mime','') or 'image/png' in m.get('mime',''))
w=json.load(open(os.path.join(ROOT,'data/image-candidates-wiki.json'),encoding='utf8'))
s=json.load(open(os.path.join(ROOT,'data/image-candidates-search.json'),encoding='utf8'))
c=json.load(open(os.path.join(ROOT,'data/image-candidates-commons.json'),encoding='utf8'))
man=json.load(open(os.path.join(ROOT,'data/image-manifest.json'),encoding='utf8'))
covered={(x['itemSite'],x['itemId']) for x in man.get('images',[])}
for it in w:
    if any(okmeta(x.get('meta')) for x in it.get('wiki',[])): covered.add((it['site'],it['slug']))
for k,ws in s['results'].items():
    if any(okmeta(s['meta'].get(t)) for x in ws for t in ([('File:'+x['file']) if x.get('file') else None]+x.get('images',[])) if t): covered.add(tuple(k.split('/')))
for k,ts in c['results'].items():
    if any(okmeta(c['meta'].get(t)) for t in ts): covered.add(tuple(k.split('/')))
todo=[it for it in w if (it['site'],it['slug']) not in covered]
print('remaining',len(todo),flush=True)
SUF=['制作技艺','酿造技艺','酿制技艺','烧制技艺','髹饰技艺','锻制技艺','建筑营造技艺','营造技艺','制作工艺','采制技艺','传统技艺','技艺','习俗','祭典','庆典','文化','传统音乐','传统舞蹈','传统戏剧','传统美术','传统医药','民俗','艺术']
def queries(it):
    qs=[]
    for q in [it['en'],it['zh']]:
        if not q: continue
        qs.append(q)
        b=re.sub(r'[（(].*?[）)]','',q).strip()
        if b and b!=q: qs.append(b)
        if re.search('[\u4e00-\u9fff]',b):
            for suf in SUF:
                if b.endswith(suf) and len(b)-len(suf)>=2:
                    qs.append(b[:-len(suf)]); break
            # chunks separated by delimiters
            for part in re.split('[、，,·/]',b):
                if len(part)>=2 and part not in qs: qs.append(part)
        else:
            toks=re.findall('[A-Za-z0-9-]+',b)
            if len(toks)>=3:
                qs.append(' '.join(toks[:2])); qs.append(' '.join(toks[-2:]))
    seen=[]; [seen.append(x) for x in qs if x and x not in seen]
    return seen[:6]
STOP={'the','of','and','in','with','a','an','on','for','at','by','from','dynasty','china','chinese','ancient','site','temple'}
def score(it,t,excerpt):
    hay=(t+' '+(excerpt or '')).lower()
    if re.search('[\u4e00-\u9fff]',it['zh']):
        ch=[it['zh'][i:i+2] for i in range(len(it['zh'])-1)]
        return sum(1 for x in set(ch) if x in hay)
    toks=[x for x in re.findall('[a-z0-9]+',it['en'].lower()) if x not in STOP and len(x)>1]
    return sum(1 for x in set(toks) if x in hay)
def work(it):
    out={}
    for q in queries(it):
        url='https://commons.wikimedia.org/w/rest.php/v1/search/page?'+urllib.parse.urlencode({'q':q,'limit':'8'})
        d=get(url)
        for p in d.get('pages',[]):
            t=p.get('title','')
            if not t.startswith('File:') or t.lower().endswith(('.svg','.ogv','.webm','.gif','.pdf','.djvu')): continue
            sc=score(it,t,p.get('excerpt',''))
            if sc>=1: out[t]=max(out.get(t,0),sc)
    return sorted(out.items(), key=lambda x:-x[1])[:12]
res={}
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:
    futs={ex.submit(work,it):it['site']+'/'+it['slug'] for it in todo}
    for i,f in enumerate(concurrent.futures.as_completed(futs)):
        k=futs[f]; r=f.result(); res[k]=[t for t,_ in r]
        if i%30==0: print(i,flush=True)
titles=sorted({t for v in res.values() for t in v})
print('titles',len(titles),flush=True)
meta={}
for start in range(0,len(titles),40):
    batch=titles[start:start+40]
    d=get('https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode({'action':'query','format':'json','titles':'|'.join(batch),'prop':'imageinfo','iiprop':'url|extmetadata|size|mime','iiurlwidth':'1600'}))
    q=d.get('query',{}); norm={}
    for n in q.get('normalized',[]): norm[n['from']]=n['to']
    for n in q.get('redirects',[]): norm[n['from']]=n['to']
    byt={p['title']:p for p in q.get('pages',{}).values()}
    for t in batch:
        tg=norm.get(t,t); tg=norm.get(tg,tg); p=byt.get(tg) or byt.get(t) or {}
        ii=(p.get('imageinfo') or [{}])[0]; em=ii.get('extmetadata',{})
        def val(k): return re.sub('<[^>]+>','',em.get(k,{}).get('value') or '').strip()
        meta[t]={'title':p.get('title',t),'mime':ii.get('mime',''),'width':ii.get('width',0),'height':ii.get('height',0),'url':ii.get('url',''),'thumb':ii.get('thumburl',''),'page':ii.get('descriptionurl',''),'license':val('LicenseShortName'),'artist':val('Artist')[:200],'desc':val('ImageDescription')[:300]}
    time.sleep(0.12)
json.dump({'results':res,'meta':meta},open(os.path.join(ROOT,'data/image-candidates-commons-expanded.json'),'w',encoding='utf8'),ensure_ascii=False,indent=1)
ok=sum(1 for k,ts in res.items() if any(okmeta(meta.get(t)) for t in ts))
print('new with allowed',ok)