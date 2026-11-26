import sys,os,numpy as np,rasterio,io
sys.path.insert(0,'.')
from PIL import Image,ImageFilter
from scipy import ndimage as nd
from pathlib import Path
from rasterio.warp import reproject,Resampling
from rasterio.transform import from_bounds,from_origin
from rasterio.warp import transform_bounds
from sandtocity import look as L, rasterops as ro
from sandtocity.config import get_area
OUT=os.path.dirname(os.path.abspath(__file__))
area=sys.argv[1]; years=[int(y) for y in sys.argv[2].split(',')]; box=[float(x) for x in sys.argv[3].split(',')]
A=get_area(area); lk=L.load(Path('../data/dubai')); lo,hi=L.limits(lk)
def grid(m):
    x0,y0,x1,y1=transform_bounds('EPSG:4326','EPSG:3857',*A.bbox); import math
    k=1/math.cos(math.radians((A.bbox[1]+A.bbox[3])/2)); w=round((x1-x0)/(m*k)); h=round((y1-y0)/(m*k))
    return from_bounds(x0,y0,x1,y1,w,h),w,h
def warp(a,tr,crs,m,rs):
    d,w,h=grid(m); o=np.full((a.shape[0],h,w),np.nan,'float32')
    reproject(a.astype('float32'),o,src_transform=tr,src_crs=crs,src_nodata=np.nan,dst_transform=d,dst_crs='EPSG:3857',dst_nodata=np.nan,resampling=rs); return o
def color(rgb,y):
    bad=~np.isfinite(rgb).all(0); g=L.match_frame(lk,y,A.bbox,rgb); g=np.maximum(L.to_common(lk,y,g),1e-4); g[:,bad]=1e-4
    return ro.stretch_rgb(g,lo,hi,gamma=lk['gamma'])
def rt(im,q):
    b=io.BytesIO(); im.save(b,'WEBP',quality=q,method=6); return Image.open(io.BytesIO(b.getvalue())).convert('RGB'),len(b.getvalue())
def usm_luma(im,r,p):
    y,cb,cr=im.convert('YCbCr').split(); y=y.filter(ImageFilter.UnsharpMask(radius=r,percent=p,threshold=1)); return Image.merge('YCbCr',(y,cb,cr)).convert('RGB')
def crop(im,S=640):
    w,h=im.size; return im.crop((int(w*box[0]),int(h*box[1]),int(w*box[2]),int(h*box[1]+w*(box[2]-box[0])))).resize((S,S),Image.BILINEAR)
rows=[]
for y in years:
    cur=Image.open(f'../apps/web/public/samples/{area}/{y}.webp').convert('RGB')
    with rasterio.open(f'../data/{area}/landsat/landsat_{y}.tif') as s:
        n=list(s.descriptions); c=s.read([n.index(b)+1 for b in ('red','green','blue')]).astype('float32'); tr,crs,b=s.transform,s.crs,s.bounds
    a=color(warp(c,tr,crs,10,Resampling.cubic_spline if 0 else Resampling.lanczos),y)
    a,na=rt(usm_luma(Image.fromarray(a),2.2,110),88)
    row=[crop(cur),crop(a)]
    pf=f'{OUT}/pan_{area}_{y}.npy'
    if os.path.exists(pf):
        P=np.load(pf); ok=np.isfinite(P); P=np.where(ok,P,np.nanmedian(P))
        Pl=nd.gaussian_filter(P,1.1); Pl=Pl.reshape(P.shape[0]//2,2,P.shape[1]//2,2).mean((1,3))
        Pu=nd.zoom(Pl,2,order=3,grid_mode=True,mode='nearest'); ratio=np.clip(P/np.maximum(Pu,1),.6,1.6)
        t2=from_origin(b.left,b.top,15,15)
        cu=np.stack([nd.zoom(np.nan_to_num(x),2,order=3,grid_mode=True,mode='nearest') for x in c])
        # water: pan noise is not detail
        wt=np.clip((cu[0]-.05)/.05,0,1); r=1+(ratio-1)*wt
        p=color(warp(cu*r,t2,crs,7.5,Resampling.lanczos),y)
        p,np_=rt(usm_luma(Image.fromarray(p),1.6,90),88); row.append(crop(p)); print(y,'bytes',os.path.getsize(f'../apps/web/public/samples/{area}/{y}.webp'),na,np_,p.size)
    rows.append(row)
m=max(map(len,rows)); o=Image.new('RGB',(645*m,645*len(rows)))
for j,r in enumerate(rows):
    for i,x in enumerate(r): o.paste(x,(645*i,645*j))
o.save(f'{OUT}/cmp_{area}_{sys.argv[4]}.png')
