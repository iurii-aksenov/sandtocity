"""Low-res (1/8 of the Landsat grid) reflectance of each region and year, from chunks on disk."""
import sys,json; sys.path.insert(0,'.')
import numpy as np
from pathlib import Path
from sandtocity import look,country as c
D=Path('../data'); OUT=Path('../!Temp/looks')
F=8
def block(a,f):
    h,w=a.shape[1]//f*f,a.shape[2]//f*f
    x=a[:,:h,:w].reshape(3,h//f,f,w//f,f)
    with np.errstate(all='ignore'):
        import warnings; warnings.simplefilter('ignore')
        return np.nanmean(np.nanmean(x,axis=4),axis=2)
def low(region,year):
    d=look._layer_dir(D/region,year); z=c.MAX_Z; f=F*2**(z-12)
    P=c.CHUNK_PX
    c.use_landsat()
    box=c.REGIONS[region]; l,t,r,b=look._box(box,12); l,t=l//F*F,t//F*F; W,H=(r-l)//F,(b-t)//F
    out=np.full((3,H,W),np.nan,'float32'); k=2**(z-12)
    for p in d.glob('*.npy'):
        cx,cy=map(int,p.stem.split('_'))
        a=block(np.load(p,mmap_mode='r').astype('float32'),f)
        x0,y0=(cx*P//k-l)//F,(cy*P//k-t)//F
        h,w=a.shape[1:]
        xs,ys=max(0,x0),max(0,y0); xe,ye=min(W,x0+w),min(H,y0+h)
        if xe>xs and ye>ys: out[:,ys:ye,xs:xe]=a[:,ys-y0:ye-y0,xs-x0:xe-x0]
    return out
if __name__=='__main__':
    for region in sys.argv[1:]:
        for y in range(1986,2027):
            t=OUT/f'{region}_{y}.npy'
            if t.exists(): continue
            d=look._layer_dir(D/region,y); c.use_landsat()
            if not any(d.glob('*.npy')): continue
            np.save(t,low(region,y))
        print(region,'ok',flush=True)
