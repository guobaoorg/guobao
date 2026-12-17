import urllib.request, urllib.parse, json, os, re, time, concurrent.futures
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PROXY='http://127.0.0.1:7890'
def opener():
    o=urllib.request.build_opener(urllib.request.ProxyHandler({'http':PROXY,'https':PROXY}))
    o.addheaders=[('User-Agent','guobao.org cultural image curator/1.0 (https://guobao.org; ops@guobao.org)')]
    return o
O=opener()
def get(url, tries=3):
    for i in range(tries):
        try:
            with O.open(url,timeout=25) as r: return json.loads(r.read().decode())
        except Exception: time.sleep(1+i)
    return {}
items=json.load(open(os.path.join(ROOT,'data/image-candidates-wiki.json'),encoding='utf8'))
# avoid already covered or wiki-allowed
man=json.load(open(os.path.join(ROOT,'data/image-manifest.json'),encoding='utf8'))
covered={(x['itemSite'],x['itemId']) for x in man.get('images',[])}
allowed=re.compile(r'^(cc0|public domain|pd|cc by(-sa)?\s*\d(\.\d)?)$',re.I)
def has_wiki_ok(it):
    return any(w.get('meta') and allowed.match(w['meta'].get('license','')) and w['meta'].get('width',0)>=600 for w in it.get('wiki',[]))
todo=[it for it in items if not has_wiki_ok(it) and (it['site'],it['slug']) not in covered]
print('todo',len(todo),flush=True)
def work(it):
    out=[]; seen=set()
    for q in [it['en'],it['zh']]:
        if not q: continue
        url='https://commons.wikimedia.org/w/rest.php/v1/search/page?'+urllib.parse.urlencode({'q':q,'limit':'6'})
        d=get(url)
        for p in d.get('pages',[]):
            t=p.get('title','')
            if not t.startswith('File:') or t in seen: continue
            if t.lower().endswith(('.svg','.ogv','.webm','.gif','.pdf','.djvu')): continue
            # relevance test against query and title/excerpt
            if re.search('[\u4e00-\u9fff]',q):
                # require at least two consecutive Han chars of query in title/excerpt
                hay=t+' '+(p.get('excerpt','') or '')
                chunks=[q[i:i+2] for i in range(len(q)-1)]
                if not any(c in hay for c in chunks): continue
            else:
                toks=[x for x in re.findall('[a-z0-9]+',q.lower()) if x not in ('the','of','and','in','with','a','an','on','for','at','by','from','dynasty','china','chinese','ancient','site','temple','mount','mountain','river','lake') and len(x)>1]
                hay=(t+' '+(p.get('excerpt','') or '')).lower()
                if not toks or sum(1 for x in toks if x in hay) < max(1,len(toks)-1): continue
            seen.add(t); out.append(t)
    return out
res={}
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:
    futs={ex.submit(work,it):it['site']+'/'+it['slug'] for it in todo}
    for i,f in enumerate(concurrent.futures.as_completed(futs)):
        res[futs[f]]=f.result()
        if i%40==0: print('q',i,flush=True)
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
    time.sleep(0.15)
json.dump({'results':res,'meta':meta},open(os.path.join(ROOT,'data/image-candidates-commons.json'),'w',encoding='utf8'),ensure_ascii=False,indent=1)
ok={}
for k,ts in res.items():
    good=[t for t in ts if (lambda m:m and allowed.match(m.get('license','')) and m.get('width',0)>=600 and 'image/jpeg' in m.get('mime','') or (m and allowed.match(m.get('license','')) and m.get('width',0)>=600 and 'image/png' in m.get('mime','')))(meta.get(t))]
    if good: ok[k]=len(good)
print('items with allowed candidates',len(ok))