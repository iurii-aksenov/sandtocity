import sys,re,json,urllib.request,numpy as np,rasterio,os
from concurrent.futures import ThreadPoolExecutor
from rasterio.warp import reproject,Resampling
from rasterio.windows import from_bounds
from rasterio.transform import from_origin
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',GDAL_HTTP_TIMEOUT='60',GDAL_HTTP_MAX_RETRY='2')
OUT=os.path.dirname(os.path.abspath(__file__))
G='https://storage.googleapis.com/'
def scenes(sens,pr,d0,d1):
    u=f'{G}storage/v1/b/gcp-public-data-landsat/o?prefix={sens}/01/{pr}/&delimiter=/&maxResults=1000&fields=prefixes'
    ps=json.load(urllib.request.urlopen(u,timeout=60)).get('prefixes',[])
    r=[]
    for p in ps:
        n=p.rstrip('/').split('/')[-1]
        if not n.endswith('_T1') or 'L1TP' not in n: continue
        d=n.split('_')[3]
        if d0<=d<=d1: r.append(p.rstrip('/')+'/'+n)
    return r
def grab(base,tr,w,h,crs):
    out=[]
    for b,rs in (('B8',Resampling.cubic),('BQA',Resampling.nearest)):
        with rasterio.open(f'/vsicurl/{G}gcp-public-data-landsat/{base}_{b}.TIF') as s:
            dst=np.zeros((h,w),'float32')
            from rasterio.vrt import WarpedVRT
            with WarpedVRT(s,crs=crs,transform=tr,width=w,height=h,resampling=rs) as v:
                dst=v.read(1).astype('float32')
            out.append(dst)
    return out
area,year,sens,d0,d1,prs=sys.argv[1],int(sys.argv[2]),sys.argv[3],sys.argv[4],sys.argv[5],sys.argv[6].split(',')
with rasterio.open(f'../data/{area}/landsat/landsat_{year}.tif') as s:
    t=s.transform; crs=s.crs; H,W=s.height,s.width; b=s.bounds
tr=from_origin(b.left,b.top,15,15); w,h=W*2,H*2
todo=[x for p in prs for x in scenes(sens,p,d0,d1)]
print(len(todo),'scenes',flush=True)
def one(x):
    try:
        p,q=grab(x,tr,w,h,crs)
    except Exception as e: print('ERR',x,str(e)[:100]); return None
    q=q.astype('uint16'); ok=(p>0)&((q&1)==0)&((q&16)==0)   # fill, cloud
    if ok.mean()<.3: return None
    p=np.where(ok,p,np.nan); return p
with ThreadPoolExecutor(6) as ex: st=[r for r in ex.map(one,todo) if r is not None]
print(len(st),'usable')
st=np.stack(st)
# one radiometric scale: each scene to the stack median by a line (median/IQR)
ref=np.nanmedian(st,0)
for i in range(len(st)):
    m=np.isfinite(st[i])&np.isfinite(ref); a,c=np.polyfit(st[i][m],ref[m],1); st[i]=st[i]*a+c
med=np.nanmedian(st,0); print('holes',np.isnan(med).mean())
np.save(f'{OUT}/pan_{area}_{year}.npy',med)
