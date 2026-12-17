import urllib.request, json, os, time, concurrent.futures
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PROXY='http://127.0.0.1:7890'
O=urllib.request.build_opener(urllib.request.ProxyHandler({'http':PROXY,'https':PROXY}))
O.addheaders=[('User-Agent','guobao.org cultural image curator/1.0 (https://guobao.org; ops@guobao.org)')]
sel=json.load(open(os.path.join(ROOT,'data/image-selection-relics-extra.json'),encoding='utf8'))
outdir=os.path.join(ROOT,'data/image-downloads/relics'); os.makedirs(outdir,exist_ok=True)
def work(x):
    slug=x['slug']; ext='png' if 'png' in (x['meta'].get('mime') or '') else 'jpg'
    fp=os.path.join(outdir,slug+'.'+ext)
    if os.path.exists(fp) and os.path.getsize(fp)>8000: return (slug,'cached',os.path.getsize(fp))
    url=x['meta'].get('thumb') or x['meta'].get('url')
    err=''
    for i in range(6):
        try:
            with O.open(url,timeout=60) as r: data=r.read()
            if len(data)<6000: raise Exception('small '+str(len(data)))
            open(fp,'wb').write(data); return (slug,'ok',len(data))
        except Exception as e:
            err=repr(e); time.sleep(10 if '429' in err else 2+i)
    return (slug,'ERR',err)
ok=err=0
with concurrent.futures.ThreadPoolExecutor(max_workers=2) as ex:
    for i,r in enumerate(ex.map(work,sel)):
        if r[1]=='ERR': err+=1; print('ERR',r,flush=True)
        else: ok+=1
print('DONE',ok,err,flush=True)