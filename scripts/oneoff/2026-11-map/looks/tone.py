import io,sys,numpy as np
from PIL import Image
from pathlib import Path
from scipy.ndimage import gaussian_filter
from pmtiles.reader import MmapSource,Reader
sys.path.insert(0,'.')
from sandtocity import country as c
T=Path('../apps/web/public/tiles'); Z=9
_c={}
def z9(region,year):
    if (region,year) in _c: return _c[region,year]
    b=c.REGIONS[region]; x0,x1=c._tile_x(b[0],Z),c._tile_x(b[2],Z); y0,y1=c._tile_y(b[3],Z),c._tile_y(b[1],Z)
    o=np.full(((y1-y0+1)*256,(x1-x0+1)*256,3),np.nan,'float32')
    with open(T/f'{region}_{year}.pmtiles','rb') as f:
        r=Reader(MmapSource(f))
        for x in range(x0,x1+1):
            for y in range(y0,y1+1):
                d=r.get(Z,x,y)
                if d is None: continue
                a=np.asarray(Image.open(io.BytesIO(d)).convert('RGBA')).astype('float32'); p=a[...,:3].copy(); p[a[...,3]<250]=np.nan
                o[(y-y0)*256:(y-y0+1)*256,(x-x0)*256:(x-x0+1)*256]=p
    _c[region,year]=o; return o
def ref(region,groups):
    import warnings; warnings.simplefilter('ignore')
    return np.mean([np.nanmedian([z9(region,y) for y in g],0) for g in groups],0)
def smooth(v,w,s):
    return gaussian_filter(np.where(w>0,v,0)*w,s)/np.maximum(gaussian_filter(w,s),1e-6)
def field(t,r,sc=6,sl=25,kl=1.0,cap=.45):
    """log gains (H,W,3) for land and for sea."""
    e=6.; ok=np.isfinite(t).all(-1)&np.isfinite(r).all(-1)
    lr=np.log((np.nan_to_num(r)+e)/(np.nan_to_num(t)+e)); lum=lr.mean(-1)
    land=np.nan_to_num(r)[...,0]>70
    res={}
    for name,m,(s1,s2) in(('land',land,(sc,sl)),('sea',~land,(sc*1.5,sl))):
        w=(ok&m&(t.max(-1)<252)).astype('float32')
        med=np.median(lum[w>0]) if (w>0).any() else 0
        w*=np.exp(-((lum-med)/.25)**2)                        # what changed between the years does not vote
        L=smooth(lum,w,s2)
        ch=np.stack([smooth(lr[...,i]-lum,w,s1) for i in range(3)],-1)
        res[name]=np.clip(L[...,None]*kl+ch,-cap,cap)
    return res['land'],res['sea']
def apply(t,f,shift=None):
    land,sea=f; w=np.clip((np.nan_to_num(t)[...,0]-35)/45,0,1)[...,None]
    e=6.; g=land*w+sea*(1-w)
    return np.clip((t+e)*np.exp(g)-e,0,255)
