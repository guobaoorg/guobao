import json, os, re, time, urllib.request, urllib.parse
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P='http://127.0.0.1:7890'
O=urllib.request.build_opener(urllib.request.ProxyHandler({'http':P,'https':P}))
O.addheaders=[('User-Agent','guobao.org cultural image curator/1.0 (https://guobao.org; ops@guobao.org)')]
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
Q={
'bronze-square-hu-with-lotus-and-crane':['莲鹤方壶','河南博物院 莲鹤方壶','Lotus and Crane Square Hu'],
'jingyun-bronze-bell':['景云钟','景云铜钟','Jingyun Bell'],
'ding-kiln-white-glazed-dragon-head-bottle':['定窑 龙首净瓶','定窑白釉龙首净瓶','Ding kiln dragon head bottle'],
'ru-kiln-sky-blue-zun-with-bow-string-pattern':['汝窑 弦纹樽','汝窑天青釉弦纹樽','Ru kiln zun'],
'lushan-kiln-black-glazed-drum-with-blue-splashes':['鲁山窑 腰鼓','鲁山窑黑釉蓝斑腰鼓','鲁山窑花瓷腰鼓'],
'poem-on-zhang-haohao':['杜牧 张好好诗','张好好诗卷','张好好诗帖'],
'poems-on-tiaoxi-stream':['米芾 苕溪诗','苕溪诗卷','米芾苕溪帖'],
'shenxian-qiju-fa-tie':['杨凝式 神仙起居法','神仙起居法帖','神仙起居法'],
'shanjianlu-vinaya-scroll':['善见律','善见律毗婆沙','善见律卷'],
'lin-bu-self-written-poems':['林逋 自书诗','林逋自书诗卷','Lin Bu self-written poems'],
'cai-xiang-self-written-poems':['蔡襄 自书诗','蔡襄自书诗卷','Cai Xiang poems'],
'scholar-in-a-landscape':['卫贤 高士图','高士图 故宫','Scholar in a Landscape Wei Xian'],
'song-rubbing-of-hua-shan-stele':['西岳华山庙碑','华山庙碑 拓本','Hua Shan Temple Stele'],
'multi-section-jade-pendant-with-linked-rings':['十六节龙凤玉挂饰','战国 多节玉佩','曾侯乙 玉佩'],
'ivory-carving-with-double-birds-and-sun':['双鸟朝阳','河姆渡 象牙','河姆渡 双鸟朝阳'],
'jade-pendant-set-of-the-marquis-of-jin-s-wife':['晋侯夫人 玉组佩','晋侯 玉组佩','晋侯墓地 玉器'],
'dragon-pattern-si-gong':['龙纹兕觥','商 兕觥','山西博物院 兕觥'],
'large-bronze-ding-of-zhu-ke':['铸客大鼎','楚大鼎','铸客大铜鼎'],
'chunhua-large-ding':['淳化大鼎','大鼎 淳化'],
'bronze-pot-with-gold-and-silver-inlay-and-openwork-mesh':['陈璋圆壶','错金银 铜壶 南京博物院','错金银镶嵌丝网套铜壶'],
'blue-and-white-underglaze-red-porcelain-granary':['青花釉里红 仓','青花釉里红瓷仓','凌氏墓 瓷仓'],
'blue-glazed-white-dragon-meiping':['霁蓝釉白龙纹梅瓶','蓝釉白龙纹梅瓶','扬州博物馆 梅瓶'],
'changsha-kiln-celadon-jar-with-brown-and-blue-splashes':['长沙窑 双系罐','长沙窑 褐蓝彩','长沙窑青釉褐蓝彩双系罐'],
'painted-pottery-two-handled-bottle-with-human-figure':['人头形器口彩陶瓶','人形彩陶瓶','大地湾 彩陶瓶'],
'painted-pottery-two-handled-jar-with-applied-human-figures':['贴塑人纹彩陶壶','贴塑人纹双系壶','马家窑 人纹 壶'],
'tri-colour-glazed-camel-with-musicians-2':['陕西历史博物馆 三彩骆驼','骆驼载乐俑 西安','唐三彩骆驼载乐俑'],
'bronze-stupa':['法门寺 铜浮屠','法门寺 浮屠','法门寺地宫 铜塔'],
'silver-tin-staff-with-twelve-rings':['法门寺 锡杖','银花双轮十二环锡杖','法门寺 十二环'],
'jade-screen-with-dongwanggong-and-xiwangmu':['东王公西王母 玉座屏','玉座屏 定州','东王公西王母'],
'mural-of-lou-rui-s-procession':['娄睿墓 壁画','娄睿墓 鞍马出行','娄睿墓'],
'court-ladies-mural':['永泰公主墓 宫女图','永泰公主 壁画','永泰公主墓壁画'],
'polo-painting-mural':['章怀太子墓 马球图','章怀太子 马球','马球图 壁画'],
'hunting-procession-mural':['章怀太子墓 狩猎出行图','章怀太子 狩猎','狩猎出行图'],
'checkered-brocade':['方格兽纹锦','兽纹锦 新疆'],
'brocade-with-cloud-and-sun-patterns':['红地云珠日天锦','云珠日天锦','红地云珠'],
'painted-bronze-mirror-with-figures-and-chariots':['彩绘人物车马镜','人物车马镜 西安'],
'green-glass-vial':['绿玻璃小瓶','绿玻璃瓶 国博','辽宁省博物馆 绿玻璃'],
'bronze-umbrella-socket':['铜伞铤','错金银铜伞铤','狩猎纹铜伞铤'],
'lacquered-ear-cup':['犀皮漆耳杯','皮胎漆耳杯','耳杯 朱然墓'],
'chu-slips-on-confucius-and-poetry':['孔子诗论','上博楚简','楚简 孔子诗论'],
'warring-states-bamboo-slip':['金縢','清华简 金縢'],
'guan-kiln-zun-with-tubular-handles':['官窑贯耳尊','贯耳尊 吉林','官窑 贯耳'],
'herding-horses':['江山牧放图','牧放图 故宫','李公麟 牧放图'],
'seal-of-state-preceptor':['统领释教大元国师之印','大元国师之印','国师之印'],
'hongshan-culture-goddess-figure':['红山文化女神像','红山女神像','牛河梁 女神像'],
'celadon-ewer-with-phoenix-head-and-dragon-handle':['青釉凤首龙柄壶','凤首龙柄壶','唐 凤首壶'],
'celadon-granary-jar-with-applied-figurines-yong-an-third-year-mark':['永安三年 谷仓罐','青釉堆塑谷仓罐','永安三年 青釉'],
'celadon-tiger-shaped-chamber-pot-chiwu-fourteenth-year-mark':['赤乌十四年 虎子','青釉虎子 吴','赤乌十四年'],
'celadon-two-handled-ewer-with-feathered-figure':['羽人纹双系壶','青釉褐彩羽人纹','南京市博物馆 羽人'],
'embroidered-buddha':['刺绣佛像供养人','敦煌 刺绣佛像','北魏 刺绣佛像'],
'fan-zhongyan-collection':['范文正公文集','开宝藏 阿惟越致经','阿惟越致经'],
'kaibao-zang-scripture':['开宝藏 阿惟越致经','阿惟越致经'],
'kanshu-tu-collating-books':['勘书图','王齐翰 勘书图'],
'lacquer? ':[],
}
Q={k:v for k,v in Q.items() if v}
raw={}
for idx,(id,qs) in enumerate(Q.items()):
    out=[]
    for q in qs:
        for p in rest(q,10):
            key=p.get('key','')
            if not key.lower().endswith(('.jpg','.jpeg','.png','.webp')): continue
            s=re.sub(r'<[^>]+>','',p.get('excerpt',''))[:260]
            out.append({'q':q,'key':key,'excerpt':s})
        time.sleep(0.16)
    seen=set(); uniq=[]
    for p in out:
        if p['key'] in seen: continue
        seen.add(p['key']); uniq.append(p)
    raw[id]={'cands':uniq}
    if idx%10==0: print('q',idx,flush=True)
titles=list({p['key'] for v in raw.values() for p in v['cands']})
print('files',len(titles),flush=True)
meta={}
for s in range(0,len(titles),40):
    chunk=titles[s:s+40]
    d=api('commons.wikimedia.org',{'action':'query','format':'json','titles':'|'.join(chunk),'prop':'imageinfo','iiprop':'url|extmetadata|size|mime','iiurlwidth':'1600'})
    q=d.get('query',{}); pages=q.get('pages',{}); norm={}
    for n in q.get('normalized',[]): norm[n['from']]=n['to']
    for n in q.get('redirects',[]): norm[n['from']]=n['to']
    byt={p['title']:p for p in pages.values()}
    for t in chunk:
        tg=norm.get(t,t); tg=norm.get(tg,tg); p=byt.get(tg) or byt.get(t) or {}
        ii=(p.get('imageinfo') or [{}])[0]; em=ii.get('extmetadata',{})
        def val(k): return re.sub('<[^>]+>','',em.get(k,{}).get('value') or '').strip()
        meta[t]={'title':p.get('title',t),'mime':ii.get('mime',''),'width':ii.get('width',0),'height':ii.get('height',0),'url':ii.get('url',''),'thumb':ii.get('thumburl',''),'page':ii.get('descriptionurl',''),'license':val('LicenseShortName'),'artist':val('Artist')[:200],'desc':val('ImageDescription')[:400]}
    time.sleep(0.15)
json.dump({'raw':raw,'meta':meta},open(os.path.join(ROOT,'data/image-candidates-relics-extra.json'),'w',encoding='utf8'),ensure_ascii=False,indent=1)
print('done',len(meta),flush=True)