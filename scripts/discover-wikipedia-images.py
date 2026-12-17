import urllib.request, urllib.parse, json, os, re, time
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PROXY='http://127.0.0.1:7890'
opener=urllib.request.build_opener(urllib.request.ProxyHandler({'http':PROXY,'https':PROXY}))
opener.addheaders=[('User-Agent','guobao.org cultural image curator/1.0 (https://guobao.org; ops@guobao.org)')]
def api(host, params, tries=4):
    url='https://'+host+'/w/api.php?'+urllib.parse.urlencode(params)
    for i in range(tries):
        try:
            with opener.open(url,timeout=30) as r: return json.loads(r.read().decode())
        except Exception as e:
            err=repr(e); time.sleep(1.5*(i+1))
    print('ERR',host,err,flush=True); return {}
def read_items():
    items=[]
    for site in ['relics','nature','craft']:
        d=os.path.join(ROOT,'src/content/en',site)
        for fn in sorted(os.listdir(d)):
            if not fn.endswith('.md'): continue
            slug=fn[:-3]
            en=open(os.path.join(d,fn),encoding='utf8').read()
            zh=open(os.path.join(ROOT,'src/content/zh',site,fn),encoding='utf8').read()
            def g(t,k):
                m=re.search(r'^'+k+r':\s*"?(.*?)"?\s*$',t,re.M); return m.group(1).strip() if m else ''
            items.append({'site':site,'slug':slug,'en':g(en,'name'),'zh':g(zh,'name')})
    return items
items=read_items()
# exact-title Wikipedia lookups in batches
lookups=[]
for i,it in enumerate(items):
    for lang,title in [('en',it['en']),('zh',it['zh'])]:
        if title and not (lang=='en' and re.search('[\u4e00-\u9fff]',title)):
            lookups.append((i,lang,title))
for host in ['en.wikipedia.org','zh.wikipedia.org']:
    lang=host[:2]; ls=[x for x in lookups if x[1]==lang]
    allq={}
    for start in range(0,len(ls),45):
        batch=ls[start:start+45]
        d=api(host,{'action':'query','format':'json','redirects':'1','titles':'|'.join(x[2] for x in batch),'prop':'pageimages','piprop':'original|thumbnail|name','pithumbsize':'1600','pilimit':'50'})
        q=d.get('query',{})
        # map normalized/redirected input to final title
        alias={}
        for n in q.get('normalized',[]): alias[n['from']]=n['to']
        for n in q.get('redirects',[]): alias[n['from']]=n['to']
        bytitle={p['title']:p for p in q.get('pages',{}).values()}
        for idx,lg,title in batch:
            t=alias.get(title,title)
            for _ in range(3): t=alias.get(t,t)
            p=bytitle.get(t) or bytitle.get(title)
            if not p or int(p.get('pageid',0))==0 or not p.get('thumbnail'): continue
            # Only accept exact title or redirect (not unrelated search); redirects are okay if title match or normalized
            orig=p.get('original',{}); th=p.get('thumbnail',{})
            allq[idx]={'lang':lg,'page':p['title'],'file':p.get('pageimage',''),'orig':orig.get('source',''),'width':orig.get('width',0),'height':orig.get('height',0),'thumb':th.get('source','')}
        time.sleep(0.1)
    for idx,obj in allq.items():
        items[idx].setdefault('wiki',[]).append(obj)
# collect files and metadata
filemap={}
for it in items:
    for w in it.get('wiki',[]):
        f=w.get('file','')
        if f and not f.lower().endswith(('.svg','.ogv','.webm','.gif')): filemap['File:'+f]=None
print('items with wiki image refs',sum(1 for it in items if it.get('wiki')),'unique files',len(filemap),flush=True)
titles=list(filemap)
for start in range(0,len(titles),40):
    batch=titles[start:start+40]
    d=api('commons.wikimedia.org',{'action':'query','format':'json','titles':'|'.join(batch),'prop':'imageinfo','iiprop':'url|extmetadata|size|mime','iiurlwidth':'1600'})
    q=d.get('query',{}); norm={}
    for n in q.get('normalized',[]): norm[n['from']]=n['to']
    for n in q.get('redirects',[]): norm[n['from']]=n['to']
    pages={p['title']:p for p in q.get('pages',{}).values()}
    for t in batch:
        target=norm.get(t,t)
        p=pages.get(target) or pages.get(t) or {}
        ii=(p.get('imageinfo') or [{}])[0]; em=ii.get('extmetadata',{})
        def val(k): return re.sub('<[^>]+>','',em.get(k,{}).get('value') or '').strip()
        filemap[t]={'title':p.get('title',t),'mime':ii.get('mime',''),'width':ii.get('width',0),'height':ii.get('height',0),'url':ii.get('url',''),'thumb':ii.get('thumburl',''),'page':ii.get('descriptionurl',''),'license':val('LicenseShortName'),'artist':val('Artist')[:200],'credit':val('Credit')[:200],'desc':val('ImageDescription')[:300],'usage':val('UsageTerms')}
    time.sleep(0.2)
for it in items:
    for w in it.get('wiki',[]):
        m=filemap.get('File:'+w.get('file',''),None)
        if m: w['meta']=m
json.dump(items,open(os.path.join(ROOT,'data','image-candidates-wiki.json'),'w',encoding='utf8'),ensure_ascii=False,indent=1)
print(json.dumps({'items':len(items),'with_wiki':sum(1 for x in items if x.get('wiki')),'with_meta':sum(1 for x in items if any(w.get('meta') for w in x.get('wiki',[])))},ensure_ascii=False))