import sys;from pathlib import Path
sys.path.insert(0,'.')
import numpy as np,rasterio
from rasterio.warp import reproject,Resampling
from sandtocity import country as c, look as L
D=Path('../data');Y=2010;T=Path('../!Temp/fine')
for pl in ['downtown']:
    with rasterio.open(D/pl/'landsat'/f'landsat_{Y}.tif') as s: print(s.count,s.descriptions,s.shape,s.crs,s.tags())
    with rasterio.open(D/pl/'pan'/f'pan_{Y}.tif') as s: print('pan',s.shape,s.tags())
c.use_landsat_fine();P=c.CHUNK_PX
places=[p for p in ['downtown','dubai_hills','al_barsha','sobha_hartland','jvc','marina_palm','dubai_south'] if (D/p/'landsat'/f'landsat_{Y}.tif').exists()]
out=T/'fine_2010';pan=T/'pan_2010'
for d in (out,pan): d.mkdir(parents=True,exist_ok=True)
then=D/'dubai'/'then_2010'
todo=[(x,y) for x,y in c.chunks((54.95,24.95,55.40,25.30))]
for x,y in todo:
    g=c._geobox(x,y)
    base=np.load(then/f'{x//2}_{y//2}.npy').astype('float32')
    oy,ox=(y%2)*1024,(x%2)*1024
    sub=base[:,oy:oy+1024,ox:ox+1024];comp=np.repeat(np.repeat(sub,2,1),2,2)
    from sandtocity import detail
    comp=detail.upsample(sub,2)
    pb=np.full((P,P),np.nan,'float32')
    for pl in places:
        with rasterio.open(D/pl/'landsat'/f'landsat_{Y}.tif') as s:
            idx=[list(s.descriptions).index(b)+1 for b in ('red','green','blue')]
            got=np.full((3,P,P),np.nan,'float32')
            for i,k in enumerate(idx): reproject(rasterio.band(s,k),got[i],dst_transform=g.affine,dst_crs=str(g.crs),resampling=Resampling.bilinear,dst_nodata=np.nan)
        ok=np.isfinite(got).all(0);comp=np.where(ok,got,comp)
        f=D/pl/'pan'/f'pan_{Y}.tif'
        if f.exists():
            with rasterio.open(f) as s:
                b=np.full((P,P),np.nan,'float32');reproject(rasterio.band(s,1),b,dst_transform=g.affine,dst_crs=str(g.crs),resampling=Resampling.cubic,dst_nodata=np.nan)
            pb=np.where(np.isfinite(b),b,pb)
    np.save(out/f'{x}_{y}.npy',comp.astype('float16'));np.save(pan/f'{x}_{y}.npy',pb)
lk=L.load(D/'dubai')
n=c.write_pmtiles(Y,out,T/'proto_2010.pmtiles',bbox=(54.95,24.95,55.40,25.30),name='Dubai',sea=True,look=lk,pan_dir=pan)
print('tiles',n)
