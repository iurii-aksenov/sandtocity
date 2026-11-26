import io,os,sys,numpy as np
from PIL import Image
from pmtiles.reader import MmapSource,all_tiles
def n(p):
    k=0
    with open(p,'rb') as f:
        for (z,x,y),d in all_tiles(MmapSource(f)):
            if z!=12: continue
            im=Image.open(io.BytesIO(d))
            if im.mode=='RGBA': k+=int((np.asarray(im)[:,:,3]==0).sum())
    return k
y=sys.argv[1]; src=sys.argv[2]
print(y, n(f'apps/web/public/tiles/abu_dhabi_{y}.pmtiles'), n(f'!Temp/fine/{src}/abu_dhabi_{y}.pmtiles'), flush=True)
