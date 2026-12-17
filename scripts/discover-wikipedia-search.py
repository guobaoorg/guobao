import urllib.request, urllib.parse, json, os, re, time, concurrent.futures
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PROXY='http://127.0.0.1:7890'
def opener():
    o=urllib.request.build_opener(urllib.request.ProxyHandler({'http':PROXY,'https':PROXY}))
    o.addheaders=[('User-Agent','guobao.org cultural image curator/1.0 (https://guobao.org; ops@guobao.org)')]
    return o
O=opener()
def api(host, params, tries=3):
    url='https://'+host+'/w/api.php?'+urllib.parse.urlencode(params)
    for i in range(tries):
        try:
            with O.open(url,timeout=25) as r: return json.loads(r.read().decode())
        except Exception: time.sleep(1+i)
    return {}
items=json.load(open(os.path.join(ROOT,'data/image-candidates-wiki.json'),encoding='utf8'))
# also load existing manifest covered ids
man=json.load(open(os.path.join(ROOT,'data/image-manifest.json'),encoding='utf8'))
covered={(x['itemSite'],x['itemId']) for x in man.get('images',[])}
def has_wiki_ok(it):
    allowed=re.compile(r'^(cc0|public domain|pd|cc by(-sa)?\s*\d(\.\d)?)$',re.I)
    return any(w.get('meta') and allowed.match(w['meta'].get('license','')) and w['meta'].get('width',0)>=600 for w in it.get('wiki',[]))
todo=[it for it in items if not has_wiki_ok(it) and (it['site'],it['slug']) not in covered]
print('todo',len(todo),flush=True)
def work(it):
    found=[]
    for lang,title in [('en',it['en']),('zh',it['zh'])]:
        if not title: continue
        if lang=='en' and re.search('[\u4e00-\u9fff]',title): continue
        host=lang+'.wikipedia.org'
        d=api(host,{'action':'query','format':'json','list':'search','srsearch':title,'srlimit':'2','srprop':''})
        hits=d.get('query',{}).get('search',[])
        for h in hits[:1]:
            t=h['title']
            if not t.lower().startswith(title.lower()[:max(3,min(6,len(title)))]): continue
            found.append((lang,t))
    out=[]
    for lang,t in found:
        host=lang+'.wikipedia.org'
        d=api(host,{'action':'query','format':'json','redirects':'1','titles':t,'prop':'pageimages|images','piprop':'original|thumbnail|name','pithumbsize':'1600','pilimit':'1','imlimit':'12'})
        q=d.get('query',{}); p=next(iter(q.get('pages',{}).values()),{})
        w={'lang':lang,'page':p.get('title',t),'file':p.get('pageimage',''),'width':p.get('original',{}).get('width',0),'height':p.get('original',{}).get('height',0),'orig':p.get('original',{}).get('source',''),'thumb':p.get('thumbnail',{}).get('source',''),'images':[im['title'] for im in p.get('images',[]) if im.get('title','').lower().endswith(('.jpg','.jpeg','.png'))][:12]}
        if w['file'] or w['images']: out.append(w)
    return out
res={}
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:
    futs={ex.submit(work,it):(it['site'],it['slug']) for it in todo}
    for i,f in enumerate(concurrent.futures.as_completed(futs)):
        res['/'.join(futs[f])] = f.result()
        if i%25==0: print('searched',i,flush=True)
# collect all file titles
files={}
for k,ws in res.items():
    for w in ws:
        if w.get('file') and not w['file'].lower().endswith(('.svg','.ogv','.webm','.gif')): files['File:'+w['file']]=1
        for im in w.get('images',[]): files[im]=1
titles=list(files)
print('files',len(titles),flush=True)
meta={}
for start in range(0,len(titles),40):
    d=api('commons.wikimedia.org',{'action':'query','format':'json','titles':'|'.join(titles[start:start+40]),'prop':'imageinfo','iiprop':'url|extmetadata|size|mime','iiurlwidth':'1600'})
    q=d.get('query',{}); pages=q.get('pages',{}); norm={}
    for n in q.get('normalized',[]): norm[n['from']]=n['to']
    for n in q.get('redirects',[]): norm[n['from']]=n['to']
    byt={p['title']:p for p in pages.values()}
    for t in titles[start:start+40]:
        tg=norm.get(t,t); tg=norm.get(tg,tg); p=byt.get(tg) or byt.get(t) or {}
        ii=(p.get('imageinfo') or [{}])[0]; em=ii.get('extmetadata',{})
        def val(k): return re.sub('<[^>]+>','',em.get(k,{}).get('value') or '').strip()
        meta[t]={'title':p.get('title',t),'mime':ii.get('mime',''),'width':ii.get('width',0),'height':ii.get('height',0),'url':ii.get('url',''),'thumb':ii.get('thumburl',''),'page':ii.get('descriptionurl',''),'license':val('LicenseShortName'),'artist':val('Artist')[:200],'desc':val('ImageDescription')[:300]}
    time.sleep(0.15)
json.dump({'results':res,'meta':meta},open(os.path.join(ROOT,'data/image-candidates-search.json'),'w',encoding='utf8'),ensure_ascii=False,indent=1)
print('done pages',sum(1 for v in res.values() if v))