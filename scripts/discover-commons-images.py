import urllib.request, urllib.parse, json, os, re, time, sys, concurrent.futures
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PROXY='http://127.0.0.1:7890'
opener=urllib.request.build_opener(urllib.request.ProxyHandler({'http':PROXY,'https':PROXY}))
opener.addheaders=[('User-Agent','guobao.org cultural image curator/1.0 (https://guobao.org; ops@guobao.org)')]
CACHE=os.path.join(ROOT,'data','commons-cache.json')
cache=json.load(open(CACHE,encoding='utf8')) if os.path.exists(CACHE) else {}
lock=__import__('threading').Lock()

def api(params, tries=4):
    key=urllib.parse.urlencode(sorted(params.items()))
    with lock:
        if key in cache: return cache[key]
    url='https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(params)
    out=None
    for i in range(tries):
        try:
            with opener.open(url,timeout=25) as r: out=json.loads(r.read().decode())
            if out.get('error',{}).get('code')=='cirrussearch-too-busy-error':
                out=None; time.sleep(2.5*(i+1)); continue
            break
        except Exception as e:
            out=None; time.sleep(1.5*(i+1))
    with lock:
        cache[key]=out
        if len(cache)%50==0: json.dump(cache,open(CACHE,'w',encoding='utf8'),ensure_ascii=False)
    return out

def extract(d):
    res=[]
    for p in d.get('query',{}).get('pages',{}).values():
        ii=(p.get('imageinfo') or [{}])[0]
        if not ii: continue
        em=ii.get('extmetadata',{})
        res.append({'title':p.get('title',''),'mime':ii.get('mime',''),'width':ii.get('width',0),'height':ii.get('height',0),
            'url':ii.get('url',''),'thumb':ii.get('thumburl',''),'page':ii.get('descriptionurl',''),
            'license':(em.get('LicenseShortName',{}).get('value') or '').strip(),
            'artist':re.sub('<[^>]+>','',em.get('Artist',{}).get('value') or '').strip()[:160],
            'desc':re.sub('<[^>]+>','',em.get('ImageDescription',{}).get('value') or '').strip()[:240]})
    return res

def item_names(site,slug):
    en=open(os.path.join(ROOT,'src/content/en',site,slug),encoding='utf8').read()
    zh=open(os.path.join(ROOT,'src/content/zh',site,slug),encoding='utf8').read()
    def g(t,k):
        m=re.search(r'^'+k+r':\s*"?(.*?)"?\s*$',t,re.M); return m.group(1).strip() if m else ''
    return g(en,'name'), g(zh,'name')

def probe(args):
    site,fn=args; slug=fn[:-3]; en,zh=item_names(site,fn)
    files={}
    def add(d):
        for x in extract(d):
            files[x['title']]=x
    # category exact guesses
    cat=(en if en and not re.search('[\u4e00-\u9fff]',en) else zh).replace(' ','_')
    for q in [en, zh]:
        if not q: continue
        for mode in ['search','category']:
            p={'action':'query','format':'json','prop':'imageinfo','iiprop':'url|extmetadata|size|mime','iiurlwidth':'1200'}
            if mode=='search': p.update({'generator':'search','gsrsearch':q,'gsrnamespace':'6','gsrlimit':'8'})
            else: p.update({'generator':'categorymembers','gcmtitle':'Category:'+q.replace(' ','_'),'gcmtype':'file','gcmlimit':'8'})
            d=api(p)
            if d: add(d)
    return {'site':site,'slug':slug,'en':en,'zh':zh,'files':list(files.values())}

def main():
    tasks=[]
    for site in ['relics','nature','craft']:
        for fn in sorted(os.listdir(os.path.join(ROOT,'src/content/zh',site))):
            if fn.endswith('.md'): tasks.append((site,fn))
    out=[]
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:
        for i,r in enumerate(ex.map(probe,tasks)):
            out.append(r)
            if i%25==0: print(i,len(out),flush=True)
    json.dump(out,open(os.path.join(ROOT,'data','commons-candidates.json'),'w',encoding='utf8'),ensure_ascii=False,indent=1)
    json.dump(cache,open(CACHE,'w',encoding='utf8'),ensure_ascii=False)
    have=sum(1 for r in out if r['files'])
    print('items',len(out),'with_candidates',have)
if __name__=='__main__': main()