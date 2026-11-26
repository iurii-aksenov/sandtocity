import io,os,numpy as np
from PIL import Image
from pmtiles.reader import MmapSource,Reader,all_tiles
def n(p):
    if not os.path.exists(p): return None
    f=open(p,'rb');k=0
    for (z,x,y),d in all_tiles(MmapSource(f)):
        if z!=12: continue
        im=Image.open(io.BytesIO(d))
        if im.mode=='RGBA':
            k+=int((np.asarray(im)[16:-16,16:-16,3]==0).sum()) if not edge(x,y) else 0
    return k
def edge(x,y):
    return x%8 in(0,7) and x//8 in (E[0],E[2]) and (x//8==E[0] and x%8==0 or x//8==E[2] and x%8==7) or (y//8==E[1] and y%8==0) or (y//8==E[3] and y%8==7)
for r in('dubai','north','east'):
    f=open(f'../apps/web/public/tiles/{r}_2005.pmtiles','rb');z9=[(x,y) for (z,x,y),_ in all_tiles(MmapSource(f)) if z==9]
    E=(min(x for x,_ in z9),min(y for _,y in z9),max(x for x,_ in z9),max(y for _,y in z9))
    o='../data/_replaced_2026-11-26/tiles/' if r=='dubai' else '../apps/web/public/tiles/'
    w='../apps/web/public/tiles/' if r=='dubai' else '../!Temp/fine/out10/'
    print(r,' '.join(f'{y}:{n(f"{o}{r}_{y}.pmtiles")}/{n(f"{w}{r}_{y}.pmtiles")}' for y in range(2000,2016)))
