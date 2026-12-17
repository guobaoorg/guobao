import urllib.request, urllib.parse, json, os, re, time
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
QUERIES=['Chinese paper cutting','Chinese New Year woodblock print','Chinese shadow puppetry','Chinese embroidery','Chinese weaving brocade','Chinese batik','Chinese tea processing','Chinese liquor brewing','Chinese porcelain vase','Chinese pottery','Chinese wood carving','Chinese jade carving','Chinese lacquerware','Chinese opera performance','Chinese theatre costume','Chinese folk dance','Chinese waist drum','Chinese martial arts','Chinese temple festival','Chinese calligraphy','Chinese bronze vessel','ginkgo tree','Chinese temple ancient tree','Chinese ancient cypress','Chinese pine tree','Chinese plum blossom','Chinese mountain landscape','Chinese traditional medicine','Chinese folk music','Chinese ancient architecture','Chinese silk brocade textile','Chinese weaving loom','Chinese distillery baijiu','Chinese tea ceremony','Chinese woodblock printing','Chinese New Year picture','Chinese jade artifact','Chinese seal carving','Chinese teapot','Chinese mask opera','Chinese dragon dance','Chinese lion dance','Chinese ceremony ritual','Chinese textile pattern','Chinese bamboo weaving','Chinese kite','Chinese shadow puppet','Chinese porcelain bowl','Chinese ancient tree','Chinese ginkgo temple']
found={}
for q in QUERIES:
    d=get('https://commons.wikimedia.org/w/rest.php/v1/search/page?'+urllib.parse.urlencode({'q':q,'limit':'50'}))
    for p in d.get('pages',[]):
        t=p.get('title','')
        if t.startswith('File:') and not t.lower().endswith(('.svg','.ogv','.webm','.gif','.pdf','.djvu')):
            found.setdefault(q,[]).append(t)
titles=sorted({t for v in found.values() for t in v})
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
pool=[]
used=set()
for q in QUERIES:
    n=0
    for t in found.get(q,[]):
        m=meta.get(t)
        if not m or not allowed.match(m.get('license','')) or m.get('width',0)<600 or not re.search('image/(jpeg|png)',m.get('mime','')) or not (m.get('artist') or '').strip(): continue
        if t in used: continue
        used.add(t); pool.append({'group':q,'title':t,'meta':m}); n+=1
        if n>=45: break
json.dump(pool,open(os.path.join(ROOT,'data/image-group-candidates.json'),'w',encoding='utf8'),ensure_ascii=False,indent=1)
print('pool',len(pool),{q:sum(1 for x in pool if x['group']==q) for q in QUERIES})

