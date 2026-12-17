import json, urllib.request, urllib.parse
PROXY='http://127.0.0.1:7890'
opener=urllib.request.build_opener(urllib.request.ProxyHandler({'http':PROXY,'https':PROXY}))
opener.addheaders=[('User-Agent','guobao.org cultural image curator/1.0 (educational project)')]
qs=["Blue-and-white Underglaze-red Porcelain Granary","Self-Written Poems by Cai Xiang","Bronze Chariot and Horses","Cao Quan Stele","Bronze Square Hu with Lotus and Crane","Brocade with Cloud and Sun Patterns"]
for q in qs:
    url='https://commons.wikimedia.org/w/rest.php/v1/search/page?'+urllib.parse.urlencode({'q':q,'limit':8})
    try:
        data=json.load(opener.open(url,timeout=30))
        print('==',q)
        for p in data.get('pages',[]):
            print(' ',p.get('key'), '|', p.get('excerpt','')[:90].replace('\n',' '))
    except Exception as e:
        print('ERR',q,e)