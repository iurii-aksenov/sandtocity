import sys,io,numpy as np
from PIL import Image
from pmtiles.reader import Reader,MmapSource,all_tiles
from sandtocity import country as c
def edges(z9):
    xs=[x for x,_ in z9];ys=[y for _,y in z9]
    return (c._tile_lonlat(min(xs),0,9)[0],c._tile_lonlat(0,max(ys),9)[1],c._tile_lonlat(max(xs),0,9)[2],c._tile_lonlat(0,min(ys),9)[3])
for region,y in [a.split(':') for a in sys.argv[1:]]:
    f=open(f'../!Temp/wk/out/{region}_{y}.pmtiles','rb')
    T=list(all_tiles(MmapSource(f)));z9=[(x,yy) for (z,x,yy),_ in T if z==9]
    e=edges(z9);w=c.FEATHER.get(region,0);bad={};tot={}
    for (z,x,yy),d in T:
        if not w: break
        lon0,lat0,lon1,lat1=c._tile_lonlat(x,yy,z)
        a=min(lon0-e[0],e[2]-lon1,lat0-e[1],e[3]-lat1)
        tot[z]=tot.get(z,0)+1
        if a<w*.98:
            im=Image.open(io.BytesIO(d))
            if im.mode=='RGB': bad[z]=bad.get(z,0)+1
    print(region,y,w,e,len(T),'bad',bad,'of',tot)
