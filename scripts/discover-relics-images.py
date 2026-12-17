import json, os, re, time, urllib.request, urllib.parse, concurrent.futures
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PROXY='http://127.0.0.1:7890'
O=urllib.request.build_opener(urllib.request.ProxyHandler({'http':PROXY,'https':PROXY}))
O.addheaders=[('User-Agent','guobao.org cultural image curator/1.0 (https://guobao.org; ops@guobao.org)')]
def load(p): return json.load(open(os.path.join(ROOT,p),encoding='utf8'))
def api(host,params,tries=3):
    url='https://'+host+'/w/api.php?'+urllib.parse.urlencode(params)
    for i in range(tries):
        try:
            with O.open(url,timeout=30) as r: return json.loads(r.read().decode())
        except Exception: time.sleep(1+i)
    return {}
def rest(q,limit=10):
    url='https://commons.wikimedia.org/w/rest.php/v1/search/page?'+urllib.parse.urlencode({'q':q,'limit':limit})
    for i in range(3):
        try:
            with O.open(url,timeout=30) as r: return json.loads(r.read().decode()).get('pages',[])
        except Exception: time.sleep(1+i)
    return []
man=load('data/image-manifest.json')
covered={x['itemId'] for x in man['images'] if x.get('itemSite')=='relics'}
ids=[f[:-3] for f in os.listdir(os.path.join(ROOT,'src/content/zh/relics')) if f.endswith('.md')]
missing=[i for i in ids if i not in covered]
def fm(p):
    t=open(os.path.join(ROOT,p),encoding='utf8').read()
    m=re.match(r'^---\n(.*?)\n---',t,re.S); body=m.group(1) if m else ''
    def g(k):
        mm=re.search(r'^'+k+r':\s*"?(.*?)"?\s*$',body,re.M); return mm.group(1).strip() if mm else ''
    return g('name'),g('museum')
def variants(zh,en):
    qs=[]
    def add(q):
        q=re.sub(r'\s+',' ',q).strip(' 　')
        if len(q)>=2 and q not in qs: qs.append(q)
    add(zh); add(re.sub(r'[（(].*?[)）]','',zh))
    core=re.sub(r'^(新石器时代|旧石器时代|战国|秦代|秦|西汉|东汉|西晋|东晋|南北朝|北齐|北周|隋代|隋|唐代|唐|五代|北宋|南宋|宋代|宋|辽代|辽|金代|金|元代|元|明代|明|清代|清|商代|商|西周|东周|春秋|吴)','',zh)
    core=re.sub(r'^(仰韶文化|马家窑文化|龙山文化|良渚文化|红山文化|河姆渡文化)','',core)
    core=re.sub(r'^[“"][^”"]+[”"]款?','',core)
    add(core); add(re.sub(r'^[“"][^”"]+[”"]款?','',zh))
    if en and not re.search(r'[\u4e00-\u9fff]',en): add(en)
    # shortened tail
    if len(core)>=6: add(core[-max(3,min(6,len(core)//2)):])
    return qs
items=[]
for id in missing:
    zh,_=fm(f'src/content/zh/relics/{id}.md'); en,_=fm(f'src/content/en/relics/{id}.md')
    items.append({'id':id,'zh':zh,'en':en,'queries':variants(zh,en)})
print('missing',len(items),flush=True)
raw={}
for idx,it in enumerate(items):
    allpages=[]
    for q in it['queries']:
        pages=rest(q,10)
        for p in pages:
            key=p.get('key','')
            if not key.lower().endswith(('.jpg','.jpeg','.png','.webp')): continue
            s=p.get('excerpt','')
            s=re.sub(r'<[^>]+>','',s)
            allpages.append({'q':q,'key':key,'excerpt':s[:260]})
        time.sleep(0.18)
    # dedupe
    seen=set(); uniq=[]
    for p in allpages:
        if p['key'] in seen: continue
        seen.add(p['key']); uniq.append(p)
    raw[it['id']]={'zh':it['zh'],'en':it['en'],'cands':uniq}
    if idx%10==0: print('searched',idx,flush=True)
titles=list({p['key'] for v in raw.values() for p in v['cands']})
print('files',len(titles),flush=True)
meta={}
for s in range(0,len(titles),40):
    chunk=titles[s:s+40]
    titles_arg='|'.join(chunk)
    d=api('commons.wikimedia.org',{'action':'query','format':'json','titles':titles_arg,'prop':'imageinfo','iiprop':'url|extmetadata|size|mime','iiurlwidth':'1600'})
    q=d.get('query',{}); pages=q.get('pages',{}); norm={}
    for n in q.get('normalized',[]): norm[n['from']]=n['to']
    for n in q.get('redirects',[]): norm[n['from']]=n['to']
    out=[]
    for p in pages.values():
        out.append(p)
    byt={p['title']:p for p in out}
    for t in chunk:
        tg=norm.get(t,t); tg=norm.get(tg,tg); p=byt.get(tg) or byt.get(t) or {}
        ii=(p.get('imageinfo') or [{}])[0]; em=ii.get('extmetadata',{})
        def val(k): return re.sub('<[^>]+>','',em.get(k,{}).get('value') or '').strip()
        meta[t]={'title':p.get('title',t),'mime':ii.get('mime',''),'width':ii.get('width',0),'height':ii.get('height',0),'url':ii.get('url',''),'thumb':ii.get('thumburl',''),'page':ii.get('descriptionurl',''),'license':val('LicenseShortName'),'artist':val('Artist')[:200],'desc':val('ImageDescription')[:400],'credit':val('Credit')[:100]}
    time.sleep(0.15)
json.dump({'raw':raw,'meta':meta},open(os.path.join(ROOT,'data/image-candidates-relics-rest.json'),'w',encoding='utf8'),ensure_ascii=False,indent=1)
print('done',len(meta),flush=True)