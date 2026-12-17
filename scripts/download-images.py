import urllib.request, urllib.parse, json, os, re, time, concurrent.futures, sys
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PROXY='http://127.0.0.1:7890'
def opener():
    o=urllib.request.build_opener(urllib.request.ProxyHandler({'http':PROXY,'https':PROXY}))
    o.addheaders=[('User-Agent','guobao.org cultural image curator/1.0 (https://guobao.org; ops@guobao.org)')]
    return o
O=opener()
sel=json.load(open(os.path.join(ROOT,'data/image-selection-final.json'),encoding='utf8'))
outdir=os.path.join(ROOT,'data/image-downloads'); os.makedirs(outdir,exist_ok=True)
def work(x):
    site,slug=x['site'],x['slug']; ext='png' if 'png' in (x['meta'].get('mime') or '') else 'jpg'
    d=os.path.join(outdir,site); os.makedirs(d,exist_ok=True)
    fp=os.path.join(d,slug+'.'+ext)
    if os.path.exists(fp) and os.path.getsize(fp)>20000: return (site,slug,'cached',os.path.getsize(fp))
    url=x['meta'].get('thumb') or x['meta'].get('url')
    for i in range(6):
        try:
            with O.open(url,timeout=45) as r:
                data=r.read()
            if len(data)<8000: raise Exception('small '+str(len(data)))
            open(fp,'wb').write(data)
            return (site,slug,'ok',len(data))
        except Exception as e:
            err=repr(e); time.sleep(8 if '429' in err else 2+i)
    return (site,slug,'ERR',err)
ok=err=0
with concurrent.futures.ThreadPoolExecutor(max_workers=2) as ex:
    for i,r in enumerate(ex.map(work,sel)):
        if r[2]=='ERR': err+=1; print('ERR',r,flush=True)
        else: ok+=1
        if i%50==0: print(i,ok,err,flush=True)
print('DONE',ok,err)
