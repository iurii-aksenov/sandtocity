"""Give Dubai's opaque edge tiles their fade back: in → !Temp/wk/out/."""
import io, sys, numpy as np
from pathlib import Path
from PIL import Image
from pmtiles.reader import MmapSource, Reader, all_tiles
from pmtiles.tile import zxy_to_tileid
from pmtiles.writer import Writer
from sandtocity import country as c
src=Path('../apps/web/public/tiles'); out=Path('../!Temp/wk/out'); out.mkdir(exist_ok=True)
def fade(z,x,y,e,w):
    if z>=9:
        k=2**(z-9); cx,cy=x//k,y//k
        l0,a0,l1,a1=c._tile_lonlat(cx,cy,9); px=256*k
        t=lambda i:((np.arange(256)+i*256)+.5)/px
        lon=l0+(l1-l0)*t(x%k); lat=a1+(a0-a1)*t(y%k)
    else:
        l0,_,l1,_=c._tile_lonlat(x,y,z); lon=l0+(l1-l0)*(np.arange(256)+.5)/256
        n=np.pi*(1-2*(y+(np.arange(256)+.5)/256)/2**z); lat=np.degrees(np.arctan(np.sinh(n)))
    d=np.minimum(np.minimum(lon-e[0],e[2]-lon)[None,:],np.minimum(lat-e[1],e[3]-lat)[:,None])/w
    d=np.clip(d,0,1); return d*d*(3-2*d)
def one(R,y):
    p=src/f'{R}_{y}.pmtiles'
    if not p.exists(): return f'{R} {y} none'
    f=open(p,'rb'); m=MmapSource(f); r=Reader(m); T=list(all_tiles(m)); z9=[(a,b) for (z,a,b),_ in T if z==9]
    xs=[a for a,_ in z9]; ys=[b for _,b in z9]
    e=(c._tile_lonlat(min(xs),0,9)[0],c._tile_lonlat(0,max(ys),9)[1],c._tile_lonlat(max(xs),0,9)[2],c._tile_lonlat(0,min(ys),9)[3])
    n=0; tiles={}
    for (z,a,b),d in T:
        l0,s0,l1,n1=c._tile_lonlat(a,b,z)
        if min(l0-e[0],e[2]-l1,s0-e[1],e[3]-n1)<.06:
            im=Image.open(io.BytesIO(d))
            if im.mode=='RGB' or R!='dubai':
                q=np.asarray(im.convert('RGBA')); fa=(q[...,3]*fade(z,a,b,e,.06)).astype('uint8')
                if (fa<q[...,3]).any():
                    g=c._webp(np.dstack([q[...,:3],fa])); n+=1
                    if g is None: continue
                    d=g
        tiles[zxy_to_tileid(z,a,b)]=d
    h=r.header(); md=r.metadata()
    with open(out/p.name,'wb') as o:
        w=Writer(o)
        for t in sorted(tiles): w.write_tile(t,tiles[t])
        keep={k:h[k] for k in('tile_type','tile_compression','min_zoom','max_zoom','min_lon_e7','min_lat_e7','max_lon_e7','max_lat_e7','center_zoom','center_lon_e7','center_lat_e7')}
        w.finalize(keep,md)
    return f'{y} fixed {n} of {len(T)}, {p.stat().st_size} → {(out/p.name).stat().st_size}'
R=sys.argv[1]
for y in map(int,sys.argv[2:]): print(R,one(R,y),flush=True)
